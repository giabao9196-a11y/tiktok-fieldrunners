(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});
  const CACHE_KEY = 'tfr_dlc_cache_v1';
  const PREVIEW_KEY = 'tfr_dlc_dev_preview_v1';

  const DLC_CATALOG = {
    cyber_expansion: {
      id: 'cyber_expansion',
      name: 'Cyber Expansion Pack',
      price: '$1.99',
      storeId: 'CYBER_EXPANSION_ADDON_ID',
      offerToken: 'cyber_expansion_pack',
      summary: 'Mở rộng cơ chế chiến thuật: Cổng Dịch Chuyển, Ô Tăng Lực +30%, 2 Trụ mới & Map Editor chia sẻ mã.',
      items: [
        'Bản đồ Cổng Dịch Chuyển (2 cặp cổng A/B nối mê cung)',
        'Bản đồ Vực Nham Thạch (6 Ô Tăng Lực +30% DMG / +15% tầm)',
        'Trụ Laser Xuyên Phá (phím 5) & Trụ Hố Đen (phím 6)',
        '2 Chương cốt truyện mới (Chương 4 & Chương 5)',
        'Map Editor tự vẽ bản đồ & chia sẻ mã LGFD1'
      ]
    }
  };

  const state = {
    packaged: false,
    ownedIds: new Set(),
    previewUnlocked: false,
    checked: false
  };

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function loadInitialCache() {
    const cached = readJson(CACHE_KEY, []);
    if (Array.isArray(cached)) {
      cached.forEach((id) => state.ownedIds.add(String(id).toLowerCase()));
    }
    const prev = readJson(PREVIEW_KEY, false);
    state.previewUnlocked = !!prev;
  }

  function isOwnedFromStore(dlcId) {
    const item = DLC_CATALOG[dlcId];
    if (!item) return false;
    return (
      state.ownedIds.has(item.storeId.toLowerCase()) ||
      state.ownedIds.has(item.offerToken.toLowerCase()) ||
      state.ownedIds.has(item.id.toLowerCase())
    );
  }

  function isUnlocked(dlcId) {
    if (!dlcId) return true;
    if (isOwnedFromStore(dlcId)) return true;
    // Allow dev/web preview toggle only when NOT running inside a signed Microsoft Store MSIX package
    if (!state.packaged && state.previewUnlocked) return true;
    return false;
  }

  async function refreshEntitlements() {
    if (global.StoreBridge && typeof global.StoreBridge.getEntitlements === 'function') {
      try {
        const res = await global.StoreBridge.getEntitlements();
        state.packaged = !!(res && res.packaged);
        state.ownedIds = new Set();
        if (res && Array.isArray(res.owned)) {
          res.owned.forEach((id) => state.ownedIds.add(String(id).toLowerCase()));
        }
        if (state.packaged) {
          writeJson(CACHE_KEY, Array.from(state.ownedIds));
        }
      } catch (_) {
        state.packaged = false;
      }
    } else {
      state.packaged = false;
    }
    state.checked = true;
    return {
      packaged: state.packaged,
      owned: Array.from(state.ownedIds),
      previewUnlocked: state.previewUnlocked
    };
  }

  async function purchase(dlcId) {
    const item = DLC_CATALOG[dlcId];
    if (!item) return { ok: false, status: 'UnknownDlc' };
    if (!state.packaged || !global.StoreBridge || typeof global.StoreBridge.purchaseAddon !== 'function') {
      return { ok: false, status: 'NotPackaged' };
    }
    if (!item.storeId || item.storeId === 'CYBER_EXPANSION_ADDON_ID') {
      return { ok: false, status: 'AddonIdPending' };
    }
    const res = await global.StoreBridge.purchaseAddon(item.storeId);
    if (res && res.ok) {
      state.ownedIds.add(item.storeId.toLowerCase());
      writeJson(CACHE_KEY, Array.from(state.ownedIds));
    }
    return res || { ok: false, status: 'Unknown' };
  }

  function setPreviewUnlocked(flag) {
    if (state.packaged) return false;
    state.previewUnlocked = !!flag;
    writeJson(PREVIEW_KEY, state.previewUnlocked);
    return state.previewUnlocked;
  }

  function isPackagedStoreBuild() {
    return state.packaged;
  }

  loadInitialCache();

  TFR.DLC = {
    CATALOG: DLC_CATALOG,
    isUnlocked,
    isOwnedFromStore,
    isPackagedStoreBuild,
    refreshEntitlements,
    purchase,
    setPreviewUnlocked,
    getState: () => ({
      packaged: state.packaged,
      owned: Array.from(state.ownedIds),
      previewUnlocked: state.previewUnlocked,
      checked: state.checked
    })
  };
})(typeof window !== 'undefined' ? window : globalThis);
