(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});
  const CACHE_KEY = 'tfr_dlc_cache_v1';
  const PREVIEW_KEY = 'tfr_dlc_dev_preview_v1';

  const DLC_ORDER = ['cyber_expansion', 'mythic_arsenal', 'boss_rush', 'supporter_bundle'];

  const DLC_CATALOG = {
    cyber_expansion: {
      id: 'cyber_expansion',
      name: 'Cyber Expansion Pack',
      price: '$1.99',
      storeId: '9P4955K6N44Q',
      offerToken: 'cyber_expansion_pack',
      badge: 'ĐÃ LÊN KỆ',
      summary: 'Cổng Dịch Chuyển, Ô Tăng Lực +30%, 2 Trụ mới & Map Editor chia sẻ mã.',
      items: [
        'Bản đồ Cổng Dịch Chuyển (2 cặp cổng A/B nối mê cung)',
        'Bản đồ Vực Nham Thạch (6 Ô Tăng Lực +30% DMG / +15% tầm)',
        'Trụ Laser Xuyên Phá (phím 5) & Trụ Hố Đen (phím 6)',
        '2 Chương cốt truyện mới (Chương 4 & Chương 5)',
        'Map Editor tự vẽ bản đồ & chia sẻ mã LGFD1'
      ]
    },
    mythic_arsenal: {
      id: 'mythic_arsenal',
      name: 'Mythic Arsenal Pack',
      price: '$1.99',
      storeId: 'MYTHIC_ARSENAL_ADDON_ID',
      offerToken: 'mythic_arsenal_pack',
      badge: 'MỚI v1.3',
      summary: 'Tiến hóa Cấp 4 Huyền Thoại cho mọi trụ, Trụ Sóng Âm Buff & Bản đồ 4 hướng.',
      items: [
        'Trụ Sóng Âm (phím 7): buff tốc độ bắn, tầm & sát thương đồng đội',
        'Tiến hóa Cấp 4 (Mythic Tier) cho toàn bộ 7 trụ kèm hào quang riêng',
        'Bản đồ Tứ Trụ Vây Hãm (4 cổng vây tâm + 4 Ô Tăng Lực +20%)',
        'Chương cốt truyện mới: Chương 6 — Pháo Đài Trung Tâm'
      ]
    },
    boss_rush: {
      id: 'boss_rush',
      name: 'Boss Rush & Legends Pack',
      price: '$2.49',
      storeId: 'BOSS_RUSH_ADDON_ID',
      offerToken: 'boss_rush_pack',
      badge: 'MỚI v1.3',
      summary: 'Chế độ Boss Rush 10 Wave toàn Boss & 2 Siêu Boss kỹ năng hoàn toàn mới.',
      items: [
        'Chế độ Boss Rush 10 Wave toàn Boss (khởi đầu 320 Xu)',
        'Boss Rồng Lửa Neon (kỹ năng Bão Lửa làm choáng trụ gần)',
        'Boss Phượng Hoàng Băng (tạo Giáp Băng & triệu hồi phi đội UFO)',
        'Bản đồ Đấu Trường Huyền Thoại & Chương 7'
      ]
    },
    supporter_bundle: {
      id: 'supporter_bundle',
      name: 'Complete Supporter Bundle',
      price: '$4.99',
      storeId: 'SUPPORTER_BUNDLE_ADDON_ID',
      offerToken: 'supporter_complete_bundle',
      badge: 'TIẾT KIỆM NHẤT',
      unlocksAll: true,
      summary: 'Mở khóa TOÀN BỘ 3 gói DLC trên + 3 Theme/nhạc nền, Tốc độ 4x & Blueprints.',
      items: [
        'Bao gồm Cyber Expansion + Mythic Arsenal + Boss Rush Pack',
        '3 Theme giao diện & nhạc nền mới (Cyberpunk EDM, Hoàng Kim, 8-Bit)',
        'Mở khóa tốc độ siêu tốc 4x cho cày Vô Tận & Boss Rush',
        'Lưu & Nạp Sơ Đồ Mê Cung (Blueprints) nhanh chóng'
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

  function isOwnedDirect(dlcId) {
    const item = DLC_CATALOG[dlcId];
    if (!item) return false;
    return (
      state.ownedIds.has(item.storeId.toLowerCase()) ||
      state.ownedIds.has(item.offerToken.toLowerCase()) ||
      state.ownedIds.has(item.id.toLowerCase())
    );
  }

  function isOwnedFromStore(dlcId) {
    if (!dlcId) return true;
    if (isOwnedDirect(dlcId)) return true;
    if (dlcId !== 'supporter_bundle' && isOwnedDirect('supporter_bundle')) return true;
    return false;
  }

  function isUnlocked(dlcId) {
    if (!dlcId) return true;
    if (global.TFR_DEMO_MODE) return false;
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
    if (!item.storeId || /_ADDON_ID$/.test(item.storeId)) {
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
    if (state.packaged || global.TFR_DEMO_MODE) return false;
    state.previewUnlocked = !!flag;
    writeJson(PREVIEW_KEY, state.previewUnlocked);
    return state.previewUnlocked;
  }

  function isPackagedStoreBuild() {
    return state.packaged;
  }

  loadInitialCache();

  TFR.DLC = {
    ORDER: DLC_ORDER,
    CATALOG: DLC_CATALOG,
    isUnlocked,
    isOwnedDirect,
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
