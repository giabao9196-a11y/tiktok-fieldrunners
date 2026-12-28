using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Windows.Services.Store;

[ComImport]
[Guid("3E68D4BD-7135-4D10-8018-9FB6D9F33FA1")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IInitializeWithWindow
{
    void Initialize(IntPtr hwnd);
}

class StoreHelper
{
    static string EscapeJson(string s)
    {
        if (s == null) return "";
        return s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", "").Replace("\n", " ");
    }

    static string FormatStringArray(List<string> items)
    {
        var sb = new System.Text.StringBuilder();
        sb.Append("[");
        for (int i = 0; i < items.Count; i++)
        {
            if (i > 0) sb.Append(",");
            sb.Append("\"").Append(EscapeJson(items[i])).Append("\"");
        }
        sb.Append("]");
        return sb.ToString();
    }

    [STAThread]
    static int Main(string[] args)
    {
        string mode = args.Length > 0 ? args[0].ToLowerInvariant() : "check";
        try
        {
            if (mode == "check")
            {
                return RunCheck().GetAwaiter().GetResult();
            }
            else if (mode == "buy" && args.Length >= 2)
            {
                string storeId = args[1];
                IntPtr hwnd = IntPtr.Zero;
                if (args.Length >= 3)
                {
                    long raw;
                    if (long.TryParse(args[2], out raw))
                    {
                        hwnd = new IntPtr(raw);
                    }
                }
                return RunBuy(storeId, hwnd).GetAwaiter().GetResult();
            }
            Console.WriteLine("{\"ok\":false,\"error\":\"invalid_args\"}");
            return 0;
        }
        catch (Exception ex)
        {
            if (mode == "check")
            {
                Console.WriteLine("{\"packaged\":false,\"owned\":[],\"reason\":\"" + EscapeJson(ex.Message) + "\"}");
                return 0;
            }
            Console.WriteLine("{\"ok\":false,\"status\":\"Error\",\"error\":\"" + EscapeJson(ex.Message) + "\"}");
            return 0;
        }
    }

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern int GetCurrentPackageFullName(ref int packageFullNameLength, System.Text.StringBuilder packageFullName);

    static bool IsRunningAsPackagedApp()
    {
        try
        {
            int len = 0;
            int rc = GetCurrentPackageFullName(ref len, null);
            return rc != 15700; // APPMODEL_ERROR_NO_PACKAGE
        }
        catch
        {
            return false;
        }
    }

    static async Task<int> RunCheck()
    {
        if (!IsRunningAsPackagedApp())
        {
            Console.WriteLine("{\"packaged\":false,\"owned\":[]}");
            return 0;
        }
        var ctx = StoreContext.GetDefault();
        var op = ctx.GetAppLicenseAsync();
        while (op.Status == Windows.Foundation.AsyncStatus.Started)
        {
            await Task.Delay(25);
        }
        if (op.Status == Windows.Foundation.AsyncStatus.Error)
        {
            throw op.ErrorCode ?? new Exception("Store GetAppLicenseAsync failed");
        }
        var license = op.GetResults();
        var owned = new List<string>();
        if (license != null && license.AddOnLicenses != null)
        {
            foreach (var kv in license.AddOnLicenses)
            {
                var addOn = kv.Value;
                if (addOn != null && addOn.IsActive)
                {
                    owned.Add(addOn.InAppOfferToken ?? kv.Key ?? "");
                    if (!string.IsNullOrEmpty(addOn.SkuStoreId))
                    {
                        owned.Add(addOn.SkuStoreId);
                    }
                    if (!string.IsNullOrEmpty(kv.Key))
                    {
                        owned.Add(kv.Key);
                    }
                }
            }
        }
        var unique = new List<string>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var id in owned)
        {
            if (!string.IsNullOrEmpty(id) && seen.Add(id)) unique.Add(id);
        }
        Console.WriteLine("{\"packaged\":true,\"owned\":" + FormatStringArray(unique) + "}");
        return 0;
    }

    static async Task<int> RunBuy(string storeId, IntPtr hwnd)
    {
        var ctx = StoreContext.GetDefault();
        if (hwnd != IntPtr.Zero)
        {
            var initWindow = (IInitializeWithWindow)(object)ctx;
            initWindow.Initialize(hwnd);
        }
        var op = ctx.RequestPurchaseAsync(storeId);
        while (op.Status == Windows.Foundation.AsyncStatus.Started)
        {
            await Task.Delay(50);
        }
        if (op.Status == Windows.Foundation.AsyncStatus.Error)
        {
            throw op.ErrorCode ?? new Exception("Store RequestPurchaseAsync failed");
        }
        var result = op.GetResults();
        string status = result != null ? result.Status.ToString() : "Unknown";
        string extErr = (result != null && result.ExtendedError != null) ? result.ExtendedError.Message : "";
        bool ok = (status == "Succeeded" || status == "AlreadyPurchased");
        Console.WriteLine(
            "{\"ok\":" + (ok ? "true" : "false") +
            ",\"status\":\"" + EscapeJson(status) +
            "\",\"error\":\"" + EscapeJson(extErr) + "\"}"
        );
        return 0;
    }
}
