# Live Gift Field Defense — Thủ Thành Xếp Mê Cung

Game thủ thành lưới mở tự do xếp mê cung (open-grid mazing) phong cách **Phòng Live** với đồ họa Canvas 2D tự vẽ hoàn toàn nguyên bản, hỗ trợ chạy trực tiếp trên trình duyệt (PWA offline) và đóng gói thành ứng dụng Windows desktop (Electron).

## Tải bản Cài đặt Windows (`Live-Gift-Field-Defense-Setup-1.1.0.exe`)

- **Tải trực tiếp bộ cài đặt Windows (`Live-Gift-Field-Defense-Setup-1.1.0.exe`):**
  👉 [Tải Live Gift Field Defense Installer (.exe)](https://github.com/giabao9196-a11y/tiktok-fieldrunners/releases/download/v1.1.0/Live-Gift-Field-Defense-Setup-1.1.0.exe)
- **Trang Releases (xem ghi chú phát hành & tệp đính kèm):**
  👉 [Xem GitHub Releases](https://github.com/giabao9196-a11y/tiktok-fieldrunners/releases/latest)
- **Chính sách quyền riêng tư:** [PRIVACY.md](./PRIVACY.md)

**Cách cài đặt & chơi:**
1. Tải file `Live-Gift-Field-Defense-Setup-1.1.0.exe` về máy và bấm đúp để cài đặt (hỗ trợ cài đặt im lặng qua dòng lệnh với cờ `/S`).
2. Mở ứng dụng từ Desktop hoặc Start Menu (`F11` để bật/tắt toàn màn hình).
3. *Lưu ý Windows SmartScreen:* Do file chưa ký chứng chỉ thương mại (unsigned), nếu Windows hiện cảnh báo bảo vệ, bấm **More info** → **Run anyway** để chạy.

## Tính năng nổi bật

- **Cơ chế xếp mê cung lưới mở:** Đặt trụ tự do trên lưới `18×11` để kéo dài đường đi; thuật toán tìm đường BFS cập nhật đường chạy theo thời gian thực và tự động chặn thao tác bịt kín lối đi hay nhốt kín quân địch.
- **3 Chiến trường độc đáo:**
  - **Sân Cỏ Cổ Điển:** Thảo nguyên 1 làn chính, tự do xếp mê cung ngoằn ngoèo.
  - **Ngã Tư Live:** Sa mạc 2 làn giao nhau (ngang + dọc).
  - **Sân Khấu PK:** Đấu trường festival 2 làn song song kèm 6 tường `PK` cố định.
- **4 Trụ quà Live tiến hoá 3 cấp (1 → 2 → 3 nòng xoay + bệ 3D):**
  - **Hoa Hồng** → *Bó Hoa Hồng* → *Gấu Hoa Hồng* (bắn nhanh, chỉ bộ)
  - **Kem Ốc Quế** → *Kem Tuyết* → *Bông Tuyết Băng* (làm chậm, cấp 3 nổ lan băng)
  - **Pháo Hoa** → *Tên Lửa Pháo Hoa* → *Pháo Hoa Dubai* (nổ lan AoE, bắn Bộ + Bay)
  - **Ngân Hà** → *Liên Sao Interstellar* → *Siêu Vũ Trụ+* (giật sét sát thương cao, cấp 3 sét lan)
- **8 Chủng quân & Boss đa dạng:** `Heo Hồng`, `Chó Corgi`, `Gấu Trúc`, `Siêu Xe`, `Đĩa Bay UFO` (bay thẳng xuyên mê cung), `Cá Voi Bay` (bay hạng nặng), `Sư Tử` (Boss Wave 10, 20), `Vũ Trụ Neon` (Mega Boss Wave 30).
- **3 Độ khó & Hệ thống hoàn chỉnh:** `Dễ` / `Thường` / `Khó`, **cốt truyện dẫn nhập theo từng màn chơi**, 30 wave thiết kế sẵn + chế độ **Vô tận**, đổi mục tiêu từng trụ (`Gần đích` / `Máu cao` / `Máu thấp`), tự động gọi wave, nhạc nền Synth Live + SFX, lưu kỷ lục & lịch sử đấu cục bộ, và **Tuỳ chỉnh Ảnh** tự thay hình PNG/JPG cho từng nhân vật hoặc trụ.
- **DLC Cyber Expansion Pack (`v1.2.0` — Microsoft Store Durable Add-on \$1.99):**
  - **2 Bản đồ cơ chế mới:** **Cổng Dịch Chuyển** (2 cặp cổng A/B nối mê cung liên hoàn) & **Vực Nham Thạch** (6 Ô Tăng Lực `+30% DMG / +15% tầm`) kèm **Chương 4 & 5** cốt truyện mới.
  - **2 Trụ mới tiến hoá 3 cấp:** **Laser Xuyên** (phím `5`, xuyên thẳng hàng) & **Hố Đen** (phím `6`, hút gom & làm chậm).
  - **Map Editor (18×11):** Tự vẽ tường, ô tăng lực, cổng vào/ra & cổng dịch chuyển, xuất/nhập mã chia sẻ `LGFD1:...`.
  - Tích hợp kiểm tra bản quyền & mua trực tiếp qua **WinRT `StoreContext`** (`electron/StoreHelper.cs` → `store-helper.exe`).

## Phím tắt trong trận

- `1` – `4`: Chọn nhanh trụ để xây (`Esc` hoặc chuột phải để huỷ)
- `U`: Nâng cấp trụ đang chọn
- `S` / `Delete`: Bán trụ đang chọn (+70% Xu)
- `Space`: Tạm dừng / Tiếp tục
- `Enter` / `N`: Gọi Wave tiếp theo
- `F11` *(bản Electron)*: Bật / tắt toàn màn hình

## Cách chạy & đóng gói

### 1. Chơi trực tiếp trên trình duyệt (hoặc PWA)
Mở file `index.html` trực tiếp, hoặc chạy static server tại thư mục dự án:

```bash
python -m http.server 8080
```

### 2. Chạy bản Desktop (Electron)
```bash
npm install
npm start
```

### 3. Đóng gói bộ cài đặt Windows NSIS (`.exe`)
```bash
npm run build:nsis
```
File cài đặt sau khi build nằm tại `dist/Live-Gift-Field-Defense-Setup-1.1.0.exe`.
