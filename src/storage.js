(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const KEYS = {
    SETTINGS: 'tfr_settings_v2',
    SCORES: 'tfr_scores_v2',
    SKINS: 'tfr_skins_v2',
    BLUEPRINTS: 'tfr_blueprints_v1'
  };

  const DEFAULT_SETTINGS = {
    sfxVolume: 0.75,
    bgmVolume: 0.4,
    muted: false,
    autoWave: false,
    showGrid: true,
    screenShake: true,
    showStory: true,
    difficulty: 'normal',
    mapId: 'grasslands',
    theme: 'default'
  };

  function safeReadJson(key, fallback) {
    try {
      if (!global.localStorage) return fallback;
      const raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadSettings() {
    const stored = safeReadJson(KEYS.SETTINGS, {});
    return Object.assign({}, DEFAULT_SETTINGS, stored);
  }

  function saveSettings(partial) {
    const merged = Object.assign(loadSettings(), partial || {});
    safeWriteJson(KEYS.SETTINGS, merged);
    return merged;
  }

  function loadScores() {
    const data = safeReadJson(KEYS.SCORES, null);
    if (!data || typeof data !== 'object') {
      return { bestByKey: {}, history: [] };
    }
    return {
      bestByKey: data.bestByKey && typeof data.bestByKey === 'object' ? data.bestByKey : {},
      history: Array.isArray(data.history) ? data.history : []
    };
  }

  function recordMatch(entry) {
    const scores = loadScores();
    const key = `${entry.mapId}:${entry.difficulty}`;
    const prev = scores.bestByKey[key];
    const nowIso = new Date().toISOString();

    if (
      !prev ||
      entry.score > prev.bestScore ||
      (entry.score === prev.bestScore && entry.wave > prev.bestWave)
    ) {
      scores.bestByKey[key] = {
        bestScore: entry.score,
        bestWave: entry.wave,
        victory: !!entry.victory || (prev ? !!prev.victory : false),
        updatedAt: nowIso
      };
    } else if (entry.victory && !prev.victory) {
      prev.victory = true;
    }

    scores.history.unshift({
      timestamp: nowIso,
      mapId: entry.mapId,
      mapName: entry.mapName,
      difficulty: entry.difficulty,
      difficultyName: entry.difficultyName,
      wave: entry.wave,
      score: entry.score,
      kills: entry.kills,
      victory: !!entry.victory
    });
    if (scores.history.length > 12) {
      scores.history.length = 12;
    }

    safeWriteJson(KEYS.SCORES, scores);
    return scores;
  }

  function clearScores() {
    const empty = { bestByKey: {}, history: [] };
    safeWriteJson(KEYS.SCORES, empty);
    return empty;
  }

  function loadCustomSkins() {
    const data = safeReadJson(KEYS.SKINS, null);
    if (!data || typeof data !== 'object') {
      return { tower: {}, enemy: {} };
    }
    return {
      tower: data.tower && typeof data.tower === 'object' ? data.tower : {},
      enemy: data.enemy && typeof data.enemy === 'object' ? data.enemy : {}
    };
  }

  function saveCustomSkinDataUrl(category, id, dataUrl) {
    const skins = loadCustomSkins();
    if (!skins[category]) skins[category] = {};
    if (dataUrl) {
      skins[category][id] = dataUrl;
    } else {
      delete skins[category][id];
    }
    return safeWriteJson(KEYS.SKINS, skins);
  }

  function clearSavedSkins() {
    return safeWriteJson(KEYS.SKINS, { tower: {}, enemy: {} });
  }

  function loadBlueprints() {
    const data = safeReadJson(KEYS.BLUEPRINTS, []);
    return Array.isArray(data) ? data : [];
  }

  function saveBlueprint(entry) {
    const list = loadBlueprints();
    if (!entry || !Array.isArray(entry.towers)) return list;
    const item = {
      id: entry.id || 'bp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: String(entry.name || 'Sơ đồ mê cung').slice(0, 32),
      mapId: String(entry.mapId || 'grasslands'),
      towers: entry.towers.map((t) => ({ type: t.type, gx: t.gx, gy: t.gy })),
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    if (list.length > 8) list.length = 8;
    safeWriteJson(KEYS.BLUEPRINTS, list);
    return list;
  }

  function deleteBlueprint(id) {
    const list = loadBlueprints().filter((b) => b.id !== id);
    safeWriteJson(KEYS.BLUEPRINTS, list);
    return list;
  }

  TFR.Storage = {
    DEFAULT_SETTINGS,
    loadSettings,
    saveSettings,
    loadScores,
    recordMatch,
    clearScores,
    loadCustomSkins,
    saveCustomSkinDataUrl,
    clearSavedSkins,
    loadBlueprints,
    saveBlueprint,
    deleteBlueprint
  };
})(typeof window !== 'undefined' ? window : globalThis);
