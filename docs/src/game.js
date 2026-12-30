(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});
  const { GRID, ECONOMY, THEMES, DIFFICULTIES, DIFFICULTY_ORDER, MAPS, MAP_ORDER, TOWERS, TOWER_ORDER, ENEMIES, ENEMY_ORDER, STORY } = TFR;
  const PF = TFR.Pathfinding;
  const Sprites = TFR.Sprites;
  const Audio = TFR.audio;
  const Storage = TFR.Storage;
  const IS_DEMO = !!global.TFR_DEMO_MODE;
  const STORE_URL = global.TFR_STORE_URL || 'https://apps.microsoft.com/detail/9N7KKZVQ5J6L';

  const TARGET_MODES = ['closest', 'strongest', 'weakest'];
  const TARGET_MODE_LABELS = {
    closest: 'Mục tiêu: Gần',
    strongest: 'Mục tiêu: Mạnh',
    weakest: 'Mục tiêu: Yếu'
  };

  function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  function tileCenter(gx, gy) {
    return {
      x: gx * GRID.TILE + GRID.TILE / 2,
      y: gy * GRID.TILE + GRID.TILE / 2
    };
  }

  function lerpAngle(current, target, t) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * t;
  }

  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.dpr = 1;

      this.settings = Storage ? Storage.loadSettings() : {
        sfxVolume: 0.75,
        bgmVolume: 0.4,
        muted: false,
        autoWave: false,
        showGrid: true,
        screenShake: true,
        showStory: true,
        difficulty: 'normal',
        mapId: 'grasslands'
      };

      this.mapId = IS_DEMO ? 'grasslands' : (MAPS[this.settings.mapId] ? this.settings.mapId : 'grasslands');
      this.difficulty = DIFFICULTIES[this.settings.difficulty] ? this.settings.difficulty : 'normal';
      this.gameMode = 'campaign'; // 'campaign' | 'bossrush'
      this.theme = IS_DEMO ? 'default' : (THEMES && THEMES[this.settings.theme] ? this.settings.theme : 'default');
      this.map = MAPS[this.mapId];

      this.mapImages = {};
      this.preloadMapImages();

      this.autoWave = !!this.settings.autoWave;
      this.showGrid = this.settings.showGrid !== false;
      this.screenShake = this.settings.screenShake !== false;
      this.showStory = this.settings.showStory !== false;

      Audio.setSfxVolume(this.settings.sfxVolume);
      Audio.setBgmVolume(this.settings.bgmVolume);
      Audio.setMuted(this.settings.muted);

      this.status = 'menu'; // 'menu' | 'story' | 'playing' | 'victory' | 'gameover'
      this.storyState = {
        chapter: null,
        slideIndex: 0,
        charIndex: 0,
        typing: false,
        timer: null,
        onComplete: null
      };
      this.endlessMode = false;
      this.paused = false;
      this.speedMultiplier = 1;
      this.elapsedTime = 0;

      this.coins = DIFFICULTIES[this.difficulty].coins;
      this.lives = DIFFICULTIES[this.difficulty].lives;
      this.score = 0;
      this.waveNumber = 0;
      this.totalKills = 0;

      this.towers = [];
      this.blockedSet = new Set();
      this.flowFields = {};
      this.previewPaths = [];

      this.enemies = [];
      this.nextEnemyId = 1;
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.waveActive = false;
      this.autoWaveCountdown = 0;

      this.projectiles = [];
      this.lightningBolts = [];
      this.laserBeams = [];
      this.vortexes = [];
      this.shockwaves = [];
      this.particles = [];
      this.floatingTexts = [];
      this.customMapDef = null;

      this.shakeTime = 0;
      this.shakeMagnitude = 0;

      this.buildTowerType = null;
      this.selectedTower = null;
      this.hoveredTile = null;
      this.hoverValidation = null;
      this.hoverPreviewPaths = null;

      this.toastTimer = null;
      this.bannerTimer = null;

      this.dom = this.cacheDom();
      this.setupCanvas();
      this.bindEvents();
      this.buildTowerCards();
      this.buildSkinModal();
      this.syncSettingsControls();
      this.syncStartSelectionUI();
      Sprites.onSpritesUpdated(() => {
        this.refreshTowerCardIcons();
        this.updateWavePreview();
        this.updateInspector();
        this.refreshSkinModalPreviews();
      });
      if (TFR.DLC && typeof TFR.DLC.refreshEntitlements === 'function') {
        TFR.DLC.refreshEntitlements().then(() => {
          this.applyTheme(this.theme, true);
          this.refreshDlcLocksUI();
        });
      } else {
        this.applyTheme(this.theme, true);
      }
      this.resetGameState(this.mapId, true);
      window.addEventListener('load', () => this.setupCanvas());

      this.lastFrameTime = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    preloadMapImages() {
      if (typeof Image === 'undefined') return;
      MAP_ORDER.forEach((id) => {
        const img = new Image();
        img.src = `assets/maps/${id}.jpg`;
        this.mapImages[id] = img;
      });
    }

    cacheDom() {
      return {
        mapSelect: document.getElementById('mapSelect'),
        diffBadge: document.getElementById('diffBadge'),
        statCoins: document.getElementById('statCoins'),
        statLives: document.getElementById('statLives'),
        statWave: document.getElementById('statWave'),
        statScore: document.getElementById('statScore'),
        btnWave: document.getElementById('btnWave'),
        btnSpeed: document.getElementById('btnSpeed'),
        btnPause: document.getElementById('btnPause'),
        btnMute: document.getElementById('btnMute'),
        btnSkins: document.getElementById('btnSkins'),
        btnEditor: document.getElementById('btnEditor'),
        btnDlc: document.getElementById('btnDlc'),
        btnScores: document.getElementById('btnScores'),
        btnSettings: document.getElementById('btnSettings'),
        btnRestart: document.getElementById('btnRestart'),
        towerCards: document.getElementById('towerCards'),
        inspectorEmpty: document.getElementById('inspectorEmpty'),
        inspectorBody: document.getElementById('inspectorBody'),
        inspectorIcon: document.getElementById('inspectorIcon'),
        inspectorName: document.getElementById('inspectorName'),
        inspectorStars: document.getElementById('inspectorStars'),
        inspectorStats: document.getElementById('inspectorStats'),
        btnTargetMode: document.getElementById('btnTargetMode'),
        btnUpgrade: document.getElementById('btnUpgrade'),
        btnSell: document.getElementById('btnSell'),
        wavePreviewList: document.getElementById('wavePreviewList'),
        wavePreviewTitle: document.getElementById('wavePreviewTitle'),
        toastBanner: document.getElementById('toastBanner'),
        giftBanner: document.getElementById('giftBanner'),
        giftBannerIcon: document.getElementById('giftBannerIcon'),
        giftBannerTitle: document.getElementById('giftBannerTitle'),
        giftBannerSub: document.getElementById('giftBannerSub'),
        startOverlay: document.getElementById('startOverlay'),
        btnStartPlay: document.getElementById('btnStartPlay'),
        startMapCards: document.getElementById('startMapCards'),
        startModeCards: document.getElementById('startModeCards'),
        startDiffCards: document.getElementById('startDiffCards'),
        storyOverlay: document.getElementById('storyOverlay'),
        storyChapterBadge: document.getElementById('storyChapterBadge'),
        storyChapterTitle: document.getElementById('storyChapterTitle'),
        storyDots: document.getElementById('storyDots'),
        storyPortraitFrame: document.getElementById('storyPortraitFrame'),
        storyPortraitCanvas: document.getElementById('storyPortraitCanvas'),
        storySpeaker: document.getElementById('storySpeaker'),
        storyRole: document.getElementById('storyRole'),
        storyText: document.getElementById('storyText'),
        storyMission: document.getElementById('storyMission'),
        btnStorySkip: document.getElementById('btnStorySkip'),
        btnStoryPrev: document.getElementById('btnStoryPrev'),
        btnStoryNext: document.getElementById('btnStoryNext'),
        endOverlay: document.getElementById('endOverlay'),
        endTitle: document.getElementById('endTitle'),
        endSubtitle: document.getElementById('endSubtitle'),
        endStats: document.getElementById('endStats'),
        btnPlayAgain: document.getElementById('btnPlayAgain'),
        btnContinueEndless: document.getElementById('btnContinueEndless'),
        btnEndScores: document.getElementById('btnEndScores'),
        skinModal: document.getElementById('skinModal'),
        skinGrid: document.getElementById('skinGrid'),
        btnCloseSkins: document.getElementById('btnCloseSkins'),
        btnResetSkins: document.getElementById('btnResetSkins'),
        settingsModal: document.getElementById('settingsModal'),
        rngBgm: document.getElementById('rngBgm'),
        valBgm: document.getElementById('valBgm'),
        rngSfx: document.getElementById('rngSfx'),
        valSfx: document.getElementById('valSfx'),
        chkAutoWave: document.getElementById('chkAutoWave'),
        chkShowGrid: document.getElementById('chkShowGrid'),
        chkScreenShake: document.getElementById('chkScreenShake'),
        chkShowStory: document.getElementById('chkShowStory'),
        selTheme: document.getElementById('selTheme'),
        btnReplayStory: document.getElementById('btnReplayStory'),
        btnCloseSettings: document.getElementById('btnCloseSettings'),
        scoresModal: document.getElementById('scoresModal'),
        scoresBestGrid: document.getElementById('scoresBestGrid'),
        scoresHistoryList: document.getElementById('scoresHistoryList'),
        btnClearScores: document.getElementById('btnClearScores'),
        btnCloseScores: document.getElementById('btnCloseScores'),
        dlcModal: document.getElementById('dlcModal'),
        dlcGrid: document.getElementById('dlcGrid'),
        btnCloseDlc: document.getElementById('btnCloseDlc'),
        btnPreviewDlc: document.getElementById('btnPreviewDlc'),
        dlcStatusBadge: document.getElementById('dlcStatusBadge'),
        dlcStatusMsg: document.getElementById('dlcStatusMsg'),
        btnBlueprints: document.getElementById('btnBlueprints'),
        blueprintModal: document.getElementById('blueprintModal'),
        btnCloseBlueprint: document.getElementById('btnCloseBlueprint'),
        bpNameInput: document.getElementById('bpNameInput'),
        btnSaveBlueprint: document.getElementById('btnSaveBlueprint'),
        blueprintList: document.getElementById('blueprintList')
      };
    }

    setupCanvas() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = GRID.WIDTH * this.dpr;
      this.canvas.height = GRID.HEIGHT * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const frame = this.canvas.parentElement;
      const area = frame && frame.parentElement;
      if (frame && area) {
        const availW = Math.max(320, area.clientWidth);
        const availH = Math.max(200, area.clientHeight);
        const ratio = GRID.WIDTH / GRID.HEIGHT;
        let w = availW;
        let h = w / ratio;
        if (h > availH) {
          h = availH;
          w = h * ratio;
        }
        frame.style.width = Math.floor(w) + 'px';
        frame.style.height = Math.floor(h) + 'px';
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.setupCanvas());

      this.canvas.addEventListener('mousemove', (e) => this.handleCanvasMove(e));
      this.canvas.addEventListener('mouseleave', () => {
        this.hoveredTile = null;
        this.hoverValidation = null;
        this.hoverPreviewPaths = null;
      });
      this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.cancelSelection();
      });

      this.dom.mapSelect.addEventListener('change', (e) => {
        this.selectMap(e.target.value, this.status === 'playing' || this.status === 'story');
      });

      this.dom.btnStartPlay.addEventListener('click', () => this.startPlaying());
      this.dom.btnStorySkip.addEventListener('click', () => this.skipStoryIntro());
      this.dom.btnStoryPrev.addEventListener('click', () => this.prevStorySlide());
      this.dom.btnStoryNext.addEventListener('click', () => this.advanceStorySlide());
      this.dom.btnWave.addEventListener('click', () => this.triggerNextWave());
      this.dom.btnSpeed.addEventListener('click', () => this.cycleSpeed());
      this.dom.btnPause.addEventListener('click', () => this.togglePause());
      this.dom.btnMute.addEventListener('click', () => this.toggleMute());
      this.dom.btnRestart.addEventListener('click', () => {
        this.resetGameState(this.mapId, false);
        this.status = 'playing';
        Audio.ensureContext();
        Audio.startBgm();
        this.dom.startOverlay.classList.add('hidden');
        this.dom.endOverlay.classList.add('hidden');
      });

      this.dom.btnTargetMode.addEventListener('click', () => this.cycleSelectedTowerTargetMode());
      this.dom.btnUpgrade.addEventListener('click', () => this.upgradeSelectedTower());
      this.dom.btnSell.addEventListener('click', () => this.sellSelectedTower());

      this.dom.btnPlayAgain.addEventListener('click', () => {
        this.resetGameState(this.mapId, false);
        this.status = 'playing';
        Audio.ensureContext();
        Audio.startBgm();
        this.dom.endOverlay.classList.add('hidden');
      });

      this.dom.btnContinueEndless.addEventListener('click', () => {
        this.endlessMode = true;
        this.status = 'playing';
        this.paused = false;
        Audio.ensureContext();
        Audio.startBgm();
        this.dom.endOverlay.classList.add('hidden');
        this.updateUI();
        this.showToast('Chế độ Vô Tận đã mở! Hãy chuẩn bị đón sóng quái khủng!');
      });

      this.dom.btnEndScores.addEventListener('click', () => {
        this.openScoresModal();
      });

      // Skins modal
      this.dom.btnSkins.addEventListener('click', () => {
        this.refreshSkinModalPreviews();
        this.dom.skinModal.classList.remove('hidden');
      });
      this.dom.btnCloseSkins.addEventListener('click', () => {
        this.dom.skinModal.classList.add('hidden');
      });
      this.dom.btnResetSkins.addEventListener('click', () => {
        Sprites.clearCustomSkins();
        if (Storage) Storage.clearSavedSkins();
        this.refreshSkinModalPreviews();
        this.refreshTowerCardIcons();
        this.updateInspector();
        this.updateWavePreview();
        this.showToast('Đã khôi phục toàn bộ đồ họa mặc định!');
      });

      // Settings modal
      this.dom.btnSettings.addEventListener('click', () => {
        this.syncSettingsControls();
        this.dom.settingsModal.classList.remove('hidden');
      });
      this.dom.btnCloseSettings.addEventListener('click', () => {
        this.dom.settingsModal.classList.add('hidden');
      });

      this.dom.rngBgm.addEventListener('input', (e) => {
        const vol = Number(e.target.value) / 100;
        Audio.setBgmVolume(vol);
        this.dom.valBgm.textContent = `${Math.round(vol * 100)}%`;
        this.persistSettings({ bgmVolume: vol });
      });

      this.dom.rngSfx.addEventListener('input', (e) => {
        const vol = Number(e.target.value) / 100;
        Audio.setSfxVolume(vol);
        this.dom.valSfx.textContent = `${Math.round(vol * 100)}%`;
        this.persistSettings({ sfxVolume: vol });
      });

      this.dom.chkAutoWave.addEventListener('change', (e) => {
        this.autoWave = !!e.target.checked;
        if (!this.autoWave) this.autoWaveCountdown = 0;
        this.persistSettings({ autoWave: this.autoWave });
        this.updateUI();
      });

      this.dom.chkShowGrid.addEventListener('change', (e) => {
        this.showGrid = !!e.target.checked;
        this.persistSettings({ showGrid: this.showGrid });
      });

      this.dom.chkScreenShake.addEventListener('change', (e) => {
        this.screenShake = !!e.target.checked;
        this.persistSettings({ screenShake: this.screenShake });
      });

      this.dom.chkShowStory.addEventListener('change', (e) => {
        this.showStory = !!e.target.checked;
        this.persistSettings({ showStory: this.showStory });
      });

      if (this.dom.selTheme) {
        this.dom.selTheme.addEventListener('change', (e) => {
          this.applyTheme(e.target.value, false);
        });
      }

      this.dom.btnReplayStory.addEventListener('click', () => {
        this.dom.settingsModal.classList.add('hidden');
        this.dom.startOverlay.classList.add('hidden');
        this.dom.endOverlay.classList.add('hidden');
        const resumeStatus = this.status === 'menu' ? 'menu' : 'playing';
        this.openStoryIntro(this.mapId, () => {
          if (resumeStatus === 'menu') {
            this.status = 'menu';
            this.dom.startOverlay.classList.remove('hidden');
            this.updateUI();
          } else {
            this.enterPlayingState(false);
          }
        });
      });

      // DLC modal
      if (this.dom.btnDlc) {
        this.dom.btnDlc.addEventListener('click', () => this.openDlcModal());
      }
      if (this.dom.btnCloseDlc) {
        this.dom.btnCloseDlc.addEventListener('click', () => this.dom.dlcModal.classList.add('hidden'));
      }
      if (this.dom.btnPreviewDlc) {
        this.dom.btnPreviewDlc.addEventListener('click', () => this.handleTogglePreviewDlc());
      }

      // Blueprint modal
      if (this.dom.btnBlueprints) {
        this.dom.btnBlueprints.addEventListener('click', () => this.openBlueprintModal());
      }
      if (this.dom.btnCloseBlueprint) {
        this.dom.btnCloseBlueprint.addEventListener('click', () => this.dom.blueprintModal.classList.add('hidden'));
      }
      if (this.dom.btnSaveBlueprint) {
        this.dom.btnSaveBlueprint.addEventListener('click', () => this.saveCurrentBlueprint());
      }

      // Map Editor modal button
      if (this.dom.btnEditor) {
        this.dom.btnEditor.addEventListener('click', () => {
          if (!this.isDlcUnlocked('cyber_expansion')) {
            this.openDlcModal('Map Editor nằm trong gói Cyber Expansion Pack ($1.99)!');
            return;
          }
          if (TFR.Editor && typeof TFR.Editor.open === 'function') {
            TFR.Editor.open();
          }
        });
      }

      // Scores modal
      this.dom.btnScores.addEventListener('click', () => this.openScoresModal());
      this.dom.btnCloseScores.addEventListener('click', () => {
        this.dom.scoresModal.classList.add('hidden');
      });
      this.dom.btnClearScores.addEventListener('click', () => {
        if (Storage) Storage.clearScores();
        this.renderScoresModal();
        this.showToast('Đã xoá toàn bộ lịch sử đấu!');
      });

      // Start overlay map cards
      if (this.dom.startMapCards) {
        this.dom.startMapCards.querySelectorAll('.map-card').forEach((card) => {
          card.addEventListener('click', () => {
            const mapId = card.getAttribute('data-map');
            this.selectMap(mapId, false);
          });
        });
      }

      // Start overlay game mode pills
      if (this.dom.startModeCards) {
        this.dom.startModeCards.querySelectorAll('.diff-pill').forEach((pill) => {
          pill.addEventListener('click', () => {
            const modeId = pill.getAttribute('data-mode');
            this.selectGameMode(modeId);
          });
        });
      }

      // Start overlay difficulty pills
      if (this.dom.startDiffCards) {
        this.dom.startDiffCards.querySelectorAll('.diff-pill').forEach((pill) => {
          pill.addEventListener('click', () => {
            const diffId = pill.getAttribute('data-diff');
            this.selectDifficulty(diffId);
          });
        });
      }

      window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    }

    persistSettings(partial) {
      if (!Storage) return;
      this.settings = Storage.saveSettings(partial);
    }

    syncSettingsControls() {
      this.dom.rngBgm.value = Math.round(Audio.bgmVolume * 100);
      this.dom.valBgm.textContent = `${Math.round(Audio.bgmVolume * 100)}%`;
      this.dom.rngSfx.value = Math.round(Audio.sfxVolume * 100);
      this.dom.valSfx.textContent = `${Math.round(Audio.sfxVolume * 100)}%`;
      this.dom.chkAutoWave.checked = this.autoWave;
      this.dom.chkShowGrid.checked = this.showGrid;
      this.dom.chkScreenShake.checked = this.screenShake;
      this.dom.chkShowStory.checked = this.showStory;
      if (this.dom.selTheme) this.dom.selTheme.value = this.theme;
    }

    syncStartSelectionUI() {
      this.dom.mapSelect.value = this.mapId;
      if (this.dom.startMapCards) {
        this.dom.startMapCards.querySelectorAll('.map-card').forEach((card) => {
          card.classList.toggle('active', card.getAttribute('data-map') === this.mapId);
        });
      }
      if (this.dom.startModeCards) {
        this.dom.startModeCards.querySelectorAll('.diff-pill').forEach((pill) => {
          pill.classList.toggle('active', pill.getAttribute('data-mode') === this.gameMode);
        });
      }
      if (this.dom.startDiffCards) {
        this.dom.startDiffCards.querySelectorAll('.diff-pill').forEach((pill) => {
          pill.classList.toggle('active', pill.getAttribute('data-diff') === this.difficulty);
        });
      }
      const dDef = DIFFICULTIES[this.difficulty];
      this.dom.diffBadge.textContent = this.gameMode === 'bossrush' ? `${dDef.name}•BR` : dDef.name;
      this.dom.diffBadge.className = `diff-badge ${this.difficulty}`;
      const shell = document.querySelector('.app-shell');
      if (shell) {
        shell.setAttribute('data-map', this.mapId);
        shell.setAttribute('data-theme', this.theme);
      }
    }

    handleKeyDown(e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) {
        return;
      }

      if (e.key === 'Escape') {
        if (!this.dom.skinModal.classList.contains('hidden')) {
          this.dom.skinModal.classList.add('hidden');
          return;
        }
        if (!this.dom.settingsModal.classList.contains('hidden')) {
          this.dom.settingsModal.classList.add('hidden');
          return;
        }
        if (!this.dom.scoresModal.classList.contains('hidden')) {
          this.dom.scoresModal.classList.add('hidden');
          return;
        }
        if (this.dom.dlcModal && !this.dom.dlcModal.classList.contains('hidden')) {
          this.dom.dlcModal.classList.add('hidden');
          return;
        }
        if (this.dom.blueprintModal && !this.dom.blueprintModal.classList.contains('hidden')) {
          this.dom.blueprintModal.classList.add('hidden');
          return;
        }
        const edModal = document.getElementById('editorModal');
        if (edModal && !edModal.classList.contains('hidden')) {
          edModal.classList.add('hidden');
          return;
        }
        if (this.status === 'story') {
          this.skipStoryIntro();
          return;
        }
        this.cancelSelection();
        return;
      }

      if (
        !this.dom.skinModal.classList.contains('hidden') ||
        !this.dom.settingsModal.classList.contains('hidden') ||
        !this.dom.scoresModal.classList.contains('hidden') ||
        (this.dom.dlcModal && !this.dom.dlcModal.classList.contains('hidden')) ||
        (this.dom.blueprintModal && !this.dom.blueprintModal.classList.contains('hidden')) ||
        (document.getElementById('editorModal') && !document.getElementById('editorModal').classList.contains('hidden'))
      ) {
        return;
      }

      if (this.status === 'story') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.advanceStorySlide();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.prevStorySlide();
        }
        return;
      }

      if (e.key === '1') this.toggleBuildTower('rose');
      else if (e.key === '2') this.toggleBuildTower('icecream');
      else if (e.key === '3') this.toggleBuildTower('fireworks');
      else if (e.key === '4') this.toggleBuildTower('galaxy');
      else if (e.key === '5') this.toggleBuildTower('laser');
      else if (e.key === '6') this.toggleBuildTower('blackhole');
      else if (e.key === '7') this.toggleBuildTower('sonic');
      else if (e.key === 'u' || e.key === 'U') this.upgradeSelectedTower();
      else if (e.key === 's' || e.key === 'S' || e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedTower) {
          e.preventDefault();
          this.sellSelectedTower();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        if (this.status === 'playing') this.togglePause();
      } else if (e.key === 'Enter' || e.key === 'n' || e.key === 'N') {
        if (this.status === 'playing') this.triggerNextWave();
      }
    }

    isDlcUnlocked(dlcId) {
      if (!dlcId) return true;
      return !!(TFR.DLC && TFR.DLC.isUnlocked(dlcId));
    }

    getMaxWave() {
      if (IS_DEMO) return 10;
      return this.gameMode === 'bossrush' ? ECONOMY.BOSS_RUSH_MAX_WAVE : ECONOMY.MAX_WAVE;
    }

    selectGameMode(modeId) {
      if (modeId === 'bossrush' && !this.isDlcUnlocked('boss_rush')) {
        this.openDlcModal('Chế độ Boss Rush thuộc gói Boss Rush & Legends Pack ($2.49)!', 'boss_rush');
        return;
      }
      this.gameMode = modeId === 'bossrush' ? 'bossrush' : 'campaign';
      this.syncStartSelectionUI();
      if (this.status === 'menu') {
        this.resetGameState(this.mapId, true);
      }
    }

    applyTheme(themeId, silent) {
      const target = THEMES && THEMES[themeId] ? THEMES[themeId] : null;
      let nextId = target ? target.id : 'default';
      if (target && target.dlc && !this.isDlcUnlocked(target.dlc)) {
        if (!silent) {
          this.openDlcModal(`Theme "${target.name}" nằm trong Complete Supporter Bundle ($4.99)!`, 'supporter_bundle');
        }
        nextId = 'default';
      }
      this.theme = nextId;
      const shell = document.querySelector('.app-shell');
      if (shell) shell.setAttribute('data-theme', this.theme);
      if (this.dom && this.dom.selTheme) this.dom.selTheme.value = this.theme;
      if (Audio && typeof Audio.setThemeMusic === 'function') {
        Audio.setThemeMusic(this.theme);
      }
      if (!silent) {
        this.persistSettings({ theme: this.theme });
        const name = (THEMES && THEMES[this.theme] && THEMES[this.theme].name) || 'Mặc định';
        this.showToast(`Đã áp dụng theme & nhạc nền: ${name}`);
      }
    }

    openDlcModal(noticeMsg, focusDlcId) {
      if (IS_DEMO) {
        const demoModal = document.getElementById('demoStoreModal');
        if (demoModal) {
          const msgEl = document.getElementById('demoModalMsg');
          if (msgEl && noticeMsg) msgEl.textContent = noticeMsg;
          demoModal.classList.remove('hidden');
        }
        return;
      }
      if (!this.dom.dlcModal || !TFR.DLC) return;
      const st = TFR.DLC.getState();
      const order = TFR.DLC.ORDER || Object.keys(TFR.DLC.CATALOG);
      const ownedCount = order.filter((id) => TFR.DLC.isOwnedFromStore(id)).length;
      const previewOn = !st.packaged && st.previewUnlocked;

      if (this.dom.dlcStatusBadge) {
        this.dom.dlcStatusBadge.textContent = previewOn
          ? 'CHẾ ĐỘ CHƠI THỬ (4/4)'
          : ownedCount === order.length
            ? 'ĐÃ SỞ HỮU TRỌN BỘ'
            : `${ownedCount} / ${order.length} Gói`;
        this.dom.dlcStatusBadge.className =
          'dlc-badge ' + (previewOn || ownedCount > 0 ? 'owned' : 'locked');
      }
      if (this.dom.dlcStatusMsg) {
        this.dom.dlcStatusMsg.textContent =
          noticeMsg ||
          (st.packaged
            ? 'Mua một lần trên Microsoft Store để mở khóa vĩnh viễn (hỗ trợ chơi offline).'
            : 'Đang chạy cục bộ ngoài Store — bấm "Chơi Thử Tất Cả" để trải nghiệm đủ 4 gói DLC.');
      }

      if (this.dom.dlcGrid) {
        this.dom.dlcGrid.innerHTML = '';
        order.forEach((dlcId) => {
          const item = TFR.DLC.CATALOG[dlcId];
          if (!item) return;
          const owned = TFR.DLC.isOwnedFromStore(dlcId);
          const unlocked = this.isDlcUnlocked(dlcId);
          const pendingStore = !item.storeId || /_ADDON_ID$/.test(item.storeId);

          const card = document.createElement('div');
          card.className =
            'dlc-card' +
            (item.unlocksAll ? ' featured' : '') +
            (focusDlcId === dlcId ? ' focused' : '') +
            (owned ? ' owned' : '');

          const itemsHtml = (item.items || []).map((line) => `<li>${line}</li>`).join('');
          const btnText = owned
            ? 'Đã sở hữu ✓'
            : !st.packaged
              ? unlocked
                ? 'Đang Chơi Thử'
                : 'Chỉ mua trên Store'
              : pendingStore
                ? 'Sắp mở bán'
                : `Mua (${item.price})`;

          card.innerHTML = `
            <div>
              <div class="dlc-card-head">
                <div class="dlc-card-title">${item.name}${item.badge ? `<span class="dlc-card-tag">${item.badge}</span>` : ''}</div>
              </div>
              <p class="dlc-card-summary">${item.summary}</p>
            </div>
            <ul class="dlc-card-items">${itemsHtml}</ul>
            <div class="dlc-card-foot">
              <span class="dlc-card-price">${item.price}</span>
              <button type="button" class="btn ${owned ? 'btn-steel' : item.unlocksAll ? 'btn-go' : 'btn-cyan'} btn-xs" data-buy-dlc="${dlcId}" ${owned || !st.packaged || pendingStore ? 'disabled' : ''}>${btnText}</button>
            </div>
          `;
          const buyBtn = card.querySelector('[data-buy-dlc]');
          if (buyBtn && !buyBtn.disabled) {
            buyBtn.addEventListener('click', () => this.handleBuyDlc(dlcId));
          }
          this.dom.dlcGrid.appendChild(card);
        });
      }

      if (this.dom.btnPreviewDlc) {
        this.dom.btnPreviewDlc.style.display = !st.packaged && ownedCount < order.length ? 'inline-flex' : 'none';
        this.dom.btnPreviewDlc.textContent = st.previewUnlocked
          ? 'Tắt Chơi Thử (Khoá lại DLC)'
          : 'Chơi Thử Tất Cả (Dev Preview)';
      }
      this.dom.dlcModal.classList.remove('hidden');
    }

    async handleBuyDlc(dlcId) {
      if (!TFR.DLC) return;
      const item = TFR.DLC.CATALOG[dlcId];
      const res = await TFR.DLC.purchase(dlcId);
      if (res && res.ok) {
        this.refreshDlcLocksUI();
        this.openDlcModal(`Mua thành công! ${item ? item.name : dlcId} đã mở khóa!`);
        this.showToast(`Đã mở khóa ${item ? item.name : 'DLC'}!`);
      } else if (res && res.status === 'AddonIdPending') {
        this.openDlcModal('Gói Add-on này đang chờ duyệt Store ID trên Partner Center.', dlcId);
      } else {
        this.openDlcModal(`Không thể hoàn tất mua (${(res && res.status) || 'Cancelled'}).`, dlcId);
      }
    }

    handleTogglePreviewDlc() {
      if (!TFR.DLC || TFR.DLC.isPackagedStoreBuild()) return;
      const cur = TFR.DLC.getState().previewUnlocked;
      TFR.DLC.setPreviewUnlocked(!cur);
      if (cur) {
        this.applyTheme('default', true);
        if (this.gameMode === 'bossrush') this.gameMode = 'campaign';
      }
      this.refreshDlcLocksUI();
      this.openDlcModal();
      this.showToast(!cur ? 'Đã bật Chơi Thử toàn bộ 4 gói DLC!' : 'Đã khoá lại chế độ Chơi Thử DLC.');
    }

    refreshDlcLocksUI() {
      const order = (TFR.DLC && TFR.DLC.ORDER) || ['cyber_expansion'];
      const unlockedCount = order.filter((id) => this.isDlcUnlocked(id)).length;
      if (this.dom.startMapCards) {
        this.dom.startMapCards.querySelectorAll('.map-card').forEach((card) => {
          const mid = card.getAttribute('data-map');
          const m = MAPS[mid];
          const locked = IS_DEMO ? mid !== 'grasslands' : !!(m && m.dlc && !this.isDlcUnlocked(m.dlc));
          card.classList.toggle('dlc-locked', locked);
        });
      }
      if (this.dom.startModeCards) {
        const brPill = this.dom.startModeCards.querySelector('[data-mode="bossrush"]');
        if (brPill) brPill.classList.toggle('dlc-locked', !this.isDlcUnlocked('boss_rush'));
      }
      if (this.towerCardRefs) {
        TOWER_ORDER.forEach((tid) => {
          const def = TOWERS[tid];
          const ref = this.towerCardRefs[tid];
          if (!ref) return;
          const locked = !!(def.dlc && !this.isDlcUnlocked(def.dlc));
          ref.btn.classList.toggle('dlc-locked', locked);
        });
      }
      if (this.dom.btnDlc) {
        this.dom.btnDlc.textContent = IS_DEMO
          ? 'Tải Full ↗'
          : unlockedCount === order.length
            ? 'DLC ✓'
            : unlockedCount > 0
              ? `DLC (${unlockedCount}/4)`
              : 'DLC';
      }
      if (!this.isDlcUnlocked('supporter_bundle') && this.speedMultiplier > 3) {
        this.speedMultiplier = 1;
      }
      this.syncStartSelectionUI();
      this.updateUI();
    }

    openBlueprintModal() {
      if (!this.isDlcUnlocked('supporter_bundle')) {
        this.openDlcModal('Lưu & Nạp Sơ Đồ Mê Cung (Blueprints) nằm trong Complete Supporter Bundle ($4.99)!', 'supporter_bundle');
        return;
      }
      if (!this.dom.blueprintModal) return;
      this.renderBlueprintList();
      this.dom.blueprintModal.classList.remove('hidden');
    }

    renderBlueprintList() {
      if (!this.dom.blueprintList) return;
      const list = Storage ? Storage.loadBlueprints() : [];
      this.dom.blueprintList.innerHTML = '';
      if (list.length === 0) {
        this.dom.blueprintList.innerHTML = '<div class="scores-empty">Chưa có sơ đồ nào được lưu. Đặt vài trụ trên sân rồi bấm "Lưu sơ đồ hiện tại".</div>';
        return;
      }
      list.forEach((bp) => {
        const row = document.createElement('div');
        row.className = 'blueprint-row';
        const mapName = (MAPS[bp.mapId] && MAPS[bp.mapId].name) || bp.mapId;
        row.innerHTML = `
          <div class="blueprint-row-meta">
            <strong>${bp.name}</strong>
            <small>${mapName} • ${bp.towers.length} trụ</small>
          </div>
          <div class="blueprint-row-actions">
            <button type="button" class="btn btn-cyan btn-xs" data-load-bp="${bp.id}">Nạp</button>
            <button type="button" class="btn btn-ruby-outline btn-xs" data-del-bp="${bp.id}">Xoá</button>
          </div>
        `;
        row.querySelector('[data-load-bp]').addEventListener('click', () => this.applyBlueprint(bp));
        row.querySelector('[data-del-bp]').addEventListener('click', () => this.deleteBlueprint(bp.id));
        this.dom.blueprintList.appendChild(row);
      });
    }

    saveCurrentBlueprint() {
      if (!Storage) return;
      if (this.towers.length === 0) {
        this.showToast('Chưa có trụ nào trên sân để lưu!', true);
        return;
      }
      const name = (this.dom.bpNameInput && this.dom.bpNameInput.value.trim()) || `Sơ đồ ${this.map.name}`;
      Storage.saveBlueprint({
        name,
        mapId: this.mapId,
        towers: this.towers.map((t) => ({ type: t.type, gx: t.gx, gy: t.gy }))
      });
      if (this.dom.bpNameInput) this.dom.bpNameInput.value = '';
      this.renderBlueprintList();
      this.showToast(`Đã lưu sơ đồ "${name}" (${this.towers.length} trụ)!`);
    }

    applyBlueprint(bp) {
      if (!bp || !Array.isArray(bp.towers)) return;
      if (this.status !== 'playing') {
        this.showToast('Hãy vào trận trước khi nạp sơ đồ!', true);
        return;
      }
      let placed = 0;
      let skipped = 0;
      const groundEnemies = this.enemies.filter((en) => !ENEMIES[en.type].flying);
      for (let i = 0; i < bp.towers.length; i++) {
        const entry = bp.towers[i];
        const def = TOWERS[entry.type];
        if (!def || (def.dlc && !this.isDlcUnlocked(def.dlc))) {
          skipped++;
          continue;
        }
        const cost = def.levels[0].cost;
        if (this.coins < cost) {
          skipped++;
          continue;
        }
        const check = PF.canPlaceTower(this.map, GRID.COLS, GRID.ROWS, this.blockedSet, entry.gx, entry.gy, groundEnemies, GRID.TILE);
        if (!check.ok) {
          skipped++;
          continue;
        }
        this.coins -= cost;
        this.blockedSet.add(PF.tileKey(entry.gx, entry.gy));
        const center = tileCenter(entry.gx, entry.gy);
        this.towers.push({
          id: Date.now() + Math.random(),
          type: entry.type,
          gx: entry.gx,
          gy: entry.gy,
          x: center.x,
          y: center.y,
          level: 1,
          totalInvested: cost,
          targetMode: 'closest',
          angle: 0,
          cooldown: 0,
          recoil: 0,
          kills: 0,
          stunTimer: 0
        });
        placed++;
      }
      this.recomputePaths();
      this.updateUI();
      if (this.dom.blueprintModal) this.dom.blueprintModal.classList.add('hidden');
      this.showToast(`Đã nạp ${placed} trụ từ sơ đồ` + (skipped > 0 ? ` (bỏ qua ${skipped} ô thiếu Xu/bị chặn).` : '!'));
    }

    deleteBlueprint(id) {
      if (!Storage) return;
      Storage.deleteBlueprint(id);
      this.renderBlueprintList();
      this.showToast('Đã xoá sơ đồ.');
    }

    loadCustomMap(mapDef) {
      if (!mapDef || !Array.isArray(mapDef.routes) || mapDef.routes.length === 0) return;
      this.customMapDef = mapDef;
      this.mapId = 'custom';
      this.map = mapDef;
      this.resetGameState('custom', false);
      this.dom.startOverlay.classList.add('hidden');
      this.dom.endOverlay.classList.add('hidden');
      this.showToast(`Đang chơi bản đồ tuỳ chỉnh: ${mapDef.name || 'Custom Map'}`);
    }

    selectMap(mapId, startImmediately) {
      if (mapId === 'custom' && this.customMapDef) {
        this.loadCustomMap(this.customMapDef);
        return;
      }
      if (!MAPS[mapId]) return;
      if (IS_DEMO && mapId !== 'grasslands') {
        this.syncStartSelectionUI();
        this.openDlcModal(`Bản đồ "${MAPS[mapId].name}" có trong bản đầy đủ miễn phí trên Microsoft Store!`);
        return;
      }
      if (MAPS[mapId].dlc && !this.isDlcUnlocked(MAPS[mapId].dlc)) {
        const dlcId = MAPS[mapId].dlc;
        const dlcInfo = TFR.DLC && TFR.DLC.CATALOG[dlcId];
        this.syncStartSelectionUI();
        this.openDlcModal(`Bản đồ "${MAPS[mapId].name}" thuộc gói ${dlcInfo ? dlcInfo.name : 'DLC'}!`, dlcId);
        return;
      }
      this.customMapDef = null;
      this.mapId = mapId;
      this.persistSettings({ mapId });
      this.syncStartSelectionUI();
      this.resetGameState(mapId, !startImmediately);
      if (startImmediately) {
        if (this.showStory && STORY && STORY[this.mapId]) {
          this.openStoryIntro(this.mapId, () => this.enterPlayingState(true));
        } else {
          this.enterPlayingState(true);
        }
      }
    }

    selectDifficulty(diffId) {
      if (!DIFFICULTIES[diffId]) return;
      this.difficulty = diffId;
      this.persistSettings({ difficulty: diffId });
      this.syncStartSelectionUI();
      if (this.status === 'menu') {
        this.resetGameState(this.mapId, true);
      }
    }

    startPlaying() {
      Audio.ensureContext();
      this.dom.startOverlay.classList.add('hidden');
      this.dom.endOverlay.classList.add('hidden');
      if (this.showStory && STORY && STORY[this.mapId]) {
        this.openStoryIntro(this.mapId, () => this.enterPlayingState(true));
      } else {
        this.enterPlayingState(true);
      }
    }

    enterPlayingState(showStartHint) {
      Audio.ensureContext();
      if (!this.paused) Audio.startBgm();
      this.status = 'playing';
      this.dom.startOverlay.classList.add('hidden');
      this.dom.endOverlay.classList.add('hidden');
      this.dom.storyOverlay.classList.add('hidden');
      this.updateUI();
      if (showStartHint) {
        this.showToast('Đặt trụ tạo mê cung, rồi bấm "Gọi Wave" để bắt đầu!');
      }
    }

    stopStoryTypewriter() {
      if (this.storyState.timer) {
        clearInterval(this.storyState.timer);
        this.storyState.timer = null;
      }
      this.storyState.typing = false;
      if (this.dom.storyText) {
        this.dom.storyText.classList.remove('typing');
      }
    }

    openStoryIntro(mapId, onComplete) {
      const chapter = STORY && STORY[mapId];
      if (!chapter || !chapter.slides || chapter.slides.length === 0) {
        if (onComplete) onComplete();
        return;
      }

      this.stopStoryTypewriter();
      this.status = 'story';
      this.storyState.chapter = chapter;
      this.storyState.slideIndex = 0;
      this.storyState.onComplete = onComplete || (() => this.enterPlayingState(true));

      this.dom.storyChapterBadge.textContent = chapter.chapterBadge;
      this.dom.storyChapterTitle.textContent = chapter.chapterTitle;
      this.dom.storyOverlay.classList.remove('hidden');
      this.updateUI();
      this.renderStorySlide(0);
    }

    renderStorySlide(index) {
      const chapter = this.storyState.chapter;
      if (!chapter) return;
      const slides = chapter.slides;
      const idx = Math.max(0, Math.min(slides.length - 1, index));
      this.storyState.slideIndex = idx;
      const slide = slides[idx];
      const isLast = idx === slides.length - 1;

      this.stopStoryTypewriter();

      // Step indicator dots
      this.dom.storyDots.innerHTML = '';
      for (let i = 0; i < slides.length; i++) {
        const dot = document.createElement('span');
        dot.className = 'story-dot' + (i === idx ? ' active' : i < idx ? ' done' : '');
        this.dom.storyDots.appendChild(dot);
      }

      this.dom.storyPortraitFrame.className = `story-portrait-frame ${slide.side || 'ally'}`;
      if (this.dom.storyPortraitCanvas) {
        this.dom.storyPortraitCanvas.setAttribute('aria-label', slide.speaker || 'Chân dung nhân vật');
        Sprites.drawEntityIcon(
          this.dom.storyPortraitCanvas,
          slide.portraitCategory || 'tower',
          slide.portraitId || 'rose',
          slide.portraitLevel || 1
        );
      }
      this.dom.storySpeaker.textContent = slide.speaker;
      this.dom.storyRole.textContent = slide.role;
      this.dom.storyRole.className = `story-role-pill ${slide.side || 'ally'}`;

      if (isLast && chapter.missionTip) {
        this.dom.storyMission.textContent = chapter.missionTip;
        this.dom.storyMission.classList.remove('hidden');
      } else {
        this.dom.storyMission.classList.add('hidden');
      }

      this.dom.btnStoryPrev.disabled = idx === 0;
      this.dom.btnStoryNext.textContent = isLast ? 'VÀO TRẬN NGAY ▶' : 'Tiếp tục ▶';

      // Typewriter animation
      const fullText = slide.text;
      this.storyState.charIndex = 0;
      this.storyState.typing = true;
      this.dom.storyText.textContent = '';
      this.dom.storyText.classList.add('typing');

      this.storyState.timer = setInterval(() => {
        this.storyState.charIndex += 1;
        this.dom.storyText.textContent = fullText.slice(0, this.storyState.charIndex);
        if (this.storyState.charIndex % 2 === 1) {
          Audio.playTypeBlip(slide.side);
        }
        if (this.storyState.charIndex >= fullText.length) {
          this.stopStoryTypewriter();
        }
      }, 24);
    }

    advanceStorySlide() {
      if (this.status !== 'story' || !this.storyState.chapter) return;
      const slides = this.storyState.chapter.slides;
      if (this.storyState.typing) {
        this.stopStoryTypewriter();
        this.dom.storyText.textContent = slides[this.storyState.slideIndex].text;
        return;
      }
      if (this.storyState.slideIndex < slides.length - 1) {
        this.renderStorySlide(this.storyState.slideIndex + 1);
      } else {
        this.finishStoryIntro();
      }
    }

    prevStorySlide() {
      if (this.status !== 'story' || !this.storyState.chapter) return;
      if (this.storyState.slideIndex > 0) {
        this.renderStorySlide(this.storyState.slideIndex - 1);
      }
    }

    skipStoryIntro() {
      if (this.status !== 'story') return;
      this.finishStoryIntro();
    }

    finishStoryIntro() {
      this.stopStoryTypewriter();
      this.dom.storyOverlay.classList.add('hidden');
      const cb = this.storyState.onComplete;
      this.storyState.chapter = null;
      this.storyState.onComplete = null;
      if (cb) cb();
      else this.enterPlayingState(true);
    }

    resetGameState(mapId, stayInMenu) {
      this.stopStoryTypewriter();
      if (this.dom && this.dom.storyOverlay) {
        this.dom.storyOverlay.classList.add('hidden');
      }
      this.mapId = mapId || this.mapId;
      this.map = this.mapId === 'custom' && this.customMapDef ? this.customMapDef : (MAPS[this.mapId] || MAPS.grasslands);
      const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;

      this.status = stayInMenu ? 'menu' : 'playing';
      this.endlessMode = false;
      this.paused = false;
      this.speedMultiplier = 1;

      this.coins = this.gameMode === 'bossrush' ? ECONOMY.BOSS_RUSH_START_COINS : (this.map.startCoins || diff.coins);
      this.lives = this.gameMode === 'bossrush' ? ECONOMY.BOSS_RUSH_START_LIVES : (this.map.startLives || diff.lives);
      this.score = 0;
      this.waveNumber = 0;
      this.totalKills = 0;

      this.towers = [];
      this.blockedSet = new Set();
      if (this.map.obstacles) {
        this.map.obstacles.forEach((obs) => {
          this.blockedSet.add(PF.tileKey(obs.x, obs.y));
        });
      }

      this.enemies = [];
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.waveActive = false;
      this.autoWaveCountdown = 0;

      this.projectiles = [];
      this.lightningBolts = [];
      this.laserBeams = [];
      this.vortexes = [];
      this.shockwaves = [];
      this.particles = [];
      this.floatingTexts = [];
      this.customMapDef = null;
      this.shakeTime = 0;
      this.shakeMagnitude = 0;

      this.buildTowerType = null;
      this.selectedTower = null;
      this.hoverValidation = null;
      this.hoverPreviewPaths = null;

      Audio.setBossIntensity(false);
      if (stayInMenu) {
        Audio.stopBgm();
      }

      this.syncStartSelectionUI();
      this.recomputePaths();
      this.updateUI();
      this.updateWavePreview();
    }

    recomputePaths() {
      this.flowFields = PF.computeAllFlowFields(this.map, GRID.COLS, GRID.ROWS, this.blockedSet);
      this.previewPaths = [];
      for (let i = 0; i < this.map.routes.length; i++) {
        const route = this.map.routes[i];
        const path = PF.tracePreviewPath(
          this.flowFields[route.id],
          GRID.COLS,
          GRID.ROWS,
          route.previewStart,
          route.exits,
          this.map.portals
        );
        this.previewPaths.push({ color: route.color, tiles: path });
      }
    }

    buildTowerCards() {
      this.dom.towerCards.innerHTML = '';
      this.towerCardRefs = {};

      TOWER_ORDER.forEach((typeId) => {
        const def = TOWERS[typeId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tower-card';
        btn.dataset.tower = typeId;
        btn.innerHTML = `
          <span class="hotkey-badge">${def.hotkey}</span>
          <canvas width="46" height="46" class="tower-card-icon"></canvas>
          <div class="tower-card-info">
            <div class="tower-card-name">${def.name}</div>
            <div class="tower-card-role">${def.role}</div>
            <div class="tower-card-cost"><span class="coin-dot"></span> ${def.levels[0].cost} Xu</div>
          </div>
        `;
        btn.addEventListener('click', () => this.toggleBuildTower(typeId));
        this.dom.towerCards.appendChild(btn);

        const iconCanvas = btn.querySelector('canvas');
        Sprites.drawEntityIcon(iconCanvas, 'tower', typeId, 1);
        this.towerCardRefs[typeId] = { btn, iconCanvas };
      });
    }

    refreshTowerCardIcons() {
      if (!this.towerCardRefs) return;
      TOWER_ORDER.forEach((typeId) => {
        Sprites.drawEntityIcon(this.towerCardRefs[typeId].iconCanvas, 'tower', typeId, 1);
      });
    }

    toggleBuildTower(typeId) {
      if (this.status !== 'playing') return;
      const def = TOWERS[typeId];
      if (!def) return;
      if (def.dlc && !this.isDlcUnlocked(def.dlc)) {
        const dlcInfo = TFR.DLC && TFR.DLC.CATALOG[def.dlc];
        this.openDlcModal(`Trụ "${def.name}" thuộc gói ${dlcInfo ? dlcInfo.name : 'DLC'}!`, def.dlc);
        return;
      }
      Audio.ensureContext();
      if (this.buildTowerType === typeId) {
        this.buildTowerType = null;
      } else {
        this.buildTowerType = typeId;
        this.selectedTower = null;
      }
      this.updateHoverValidation();
      this.updateUI();
    }

    cancelSelection() {
      this.buildTowerType = null;
      this.selectedTower = null;
      this.hoverValidation = null;
      this.hoverPreviewPaths = null;
      this.updateUI();
    }

    getCanvasTileFromEvent(e) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const lx = ((e.clientX - rect.left) / rect.width) * GRID.WIDTH;
      const ly = ((e.clientY - rect.top) / rect.height) * GRID.HEIGHT;
      const gx = Math.floor(lx / GRID.TILE);
      const gy = Math.floor(ly / GRID.TILE);
      if (!PF.inBounds(GRID.COLS, GRID.ROWS, gx, gy)) return null;
      return { gx, gy, lx, ly };
    }

    handleCanvasMove(e) {
      const pos = this.getCanvasTileFromEvent(e);
      if (!pos) {
        this.hoveredTile = null;
        this.hoverValidation = null;
        this.hoverPreviewPaths = null;
        return;
      }
      if (
        !this.hoveredTile ||
        this.hoveredTile.gx !== pos.gx ||
        this.hoveredTile.gy !== pos.gy
      ) {
        this.hoveredTile = { gx: pos.gx, gy: pos.gy };
        this.updateHoverValidation();
      }
    }

    updateHoverValidation() {
      if (!this.hoveredTile || !this.buildTowerType) {
        this.hoverValidation = null;
        this.hoverPreviewPaths = null;
        return;
      }
      const { gx, gy } = this.hoveredTile;
      const groundEnemies = this.enemies.filter((en) => !ENEMIES[en.type].flying);
      const check = PF.canPlaceTower(
        this.map,
        GRID.COLS,
        GRID.ROWS,
        this.blockedSet,
        gx,
        gy,
        groundEnemies,
        GRID.TILE
      );
      this.hoverValidation = check;
      if (check.ok && check.fields) {
        this.hoverPreviewPaths = this.map.routes.map((route) => ({
          color: route.color,
          tiles: PF.tracePreviewPath(
            check.fields[route.id],
            GRID.COLS,
            GRID.ROWS,
            route.previewStart,
            route.exits,
            this.map.portals
          )
        }));
      } else {
        this.hoverPreviewPaths = null;
      }
    }

    handleCanvasClick(e) {
      if (this.status !== 'playing') return;
      Audio.ensureContext();

      const pos = this.getCanvasTileFromEvent(e);
      if (!pos) return;
      const { gx, gy } = pos;

      const existing = this.towers.find((t) => t.gx === gx && t.gy === gy);
      if (existing) {
        this.buildTowerType = null;
        this.selectedTower = existing;
        this.hoverValidation = null;
        this.hoverPreviewPaths = null;
        this.updateUI();
        return;
      }

      if (this.buildTowerType) {
        this.tryPlaceTower(this.buildTowerType, gx, gy);
        return;
      }

      if (this.selectedTower) {
        this.selectedTower = null;
        this.updateUI();
      }
    }

    tryPlaceTower(typeId, gx, gy) {
      const def = TOWERS[typeId];
      const cost = def.levels[0].cost;

      if (this.coins < cost) {
        Audio.playError();
        this.showToast(`Cần ${cost} Xu để đặt ${def.name}!`, true);
        return;
      }

      const groundEnemies = this.enemies.filter((en) => !ENEMIES[en.type].flying);
      const check = PF.canPlaceTower(
        this.map,
        GRID.COLS,
        GRID.ROWS,
        this.blockedSet,
        gx,
        gy,
        groundEnemies,
        GRID.TILE
      );

      if (!check.ok) {
        Audio.playError();
        this.showToast(check.reason, true);
        return;
      }

      this.coins -= cost;
      const key = PF.tileKey(gx, gy);
      this.blockedSet.add(key);

      const center = tileCenter(gx, gy);
      const tower = {
        id: Date.now() + Math.random(),
        type: typeId,
        gx,
        gy,
        x: center.x,
        y: center.y,
        level: 1,
        totalInvested: cost,
        targetMode: 'closest',
        angle: 0,
        cooldown: 0,
        recoil: 0,
        kills: 0,
        stunTimer: 0
      };
      this.towers.push(tower);
      this.recomputePaths();
      this.rerouteEnemiesAfterPlacement(gx, gy);

      this.spawnBurstParticles(center.x, center.y, def.accent, 10);
      Audio.playPlace();

      this.updateHoverValidation();
      this.updateUI();
    }

    rerouteEnemiesAfterPlacement(blockedGx, blockedGy) {
      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        if (ENEMIES[en.type].flying) continue;
        if (en.targetTile && en.targetTile.x === blockedGx && en.targetTile.y === blockedGy) {
          const curGx = Math.max(0, Math.min(GRID.COLS - 1, Math.floor(en.x / GRID.TILE)));
          const curGy = Math.max(0, Math.min(GRID.ROWS - 1, Math.floor(en.y / GRID.TILE)));
          en.targetTile = { x: curGx, y: curGy };
        }
      }
    }

    cycleSelectedTowerTargetMode() {
      if (!this.selectedTower || this.status !== 'playing') return;
      const idx = TARGET_MODES.indexOf(this.selectedTower.targetMode || 'closest');
      this.selectedTower.targetMode = TARGET_MODES[(idx + 1) % TARGET_MODES.length];
      this.updateInspector();
    }

    upgradeSelectedTower() {
      if (!this.selectedTower || this.status !== 'playing') return;
      const tower = this.selectedTower;
      const def = TOWERS[tower.type];
      if (tower.level >= def.levels.length) return;

      const nextSpec = def.levels[tower.level];
      if (nextSpec.dlc && !this.isDlcUnlocked(nextSpec.dlc)) {
        this.openDlcModal(`Tiến hóa Cấp 4 Mythic ("${nextSpec.tierName}") thuộc gói Mythic Arsenal Pack ($1.99)!`, nextSpec.dlc);
        return;
      }
      if (this.coins < nextSpec.cost) {
        Audio.playError();
        this.showToast(`Cần ${nextSpec.cost} Xu để nâng cấp!`, true);
        return;
      }

      this.coins -= nextSpec.cost;
      tower.level += 1;
      tower.totalInvested += nextSpec.cost;

      this.spawnBurstParticles(tower.x, tower.y, '#FFD166', 14);
      this.spawnShockwave(tower.x, tower.y, 44, '#FFD166');
      this.floatingTexts.push({
        x: tower.x,
        y: tower.y - 16,
        text: `Cấp ${tower.level}!`,
        color: '#FFD166',
        life: 0.9,
        maxLife: 0.9
      });
      Audio.playUpgrade();
      this.updateUI();
    }

    sellSelectedTower() {
      if (!this.selectedTower || this.status !== 'playing') return;
      const tower = this.selectedTower;
      const refund = Math.round(tower.totalInvested * ECONOMY.SELL_REFUND_RATE);
      this.coins += refund;

      if (!PF.isObstacleTile(this.map, tower.gx, tower.gy)) {
        this.blockedSet.delete(PF.tileKey(tower.gx, tower.gy));
      }
      this.towers = this.towers.filter((t) => t !== tower);
      this.selectedTower = null;

      this.recomputePaths();
      this.spawnBurstParticles(tower.x, tower.y, '#25F4EE', 10);
      this.floatingTexts.push({
        x: tower.x,
        y: tower.y - 14,
        text: `+${refund} Xu`,
        color: '#FFD166',
        life: 0.9,
        maxLife: 0.9
      });
      Audio.playSell();
      this.updateHoverValidation();
      this.updateUI();
    }

    triggerNextWave() {
      if (this.status !== 'playing') return;
      Audio.ensureContext();
      Audio.startBgm();

      if (this.waveActive && this.spawnQueue.length > 0) {
        this.showToast('Wave hiện tại vẫn đang ra quân!');
        return;
      }

      if (!this.endlessMode && this.waveNumber >= this.getMaxWave()) {
        return;
      }

      this.autoWaveCountdown = 0;

      if (this.waveActive && this.enemies.length > 0) {
        const earlyBonus = 5 + Math.floor(this.waveNumber * 0.5);
        this.coins += earlyBonus;
        this.showToast(`Gọi Wave sớm! Thưởng nóng +${earlyBonus} Xu`);
      }

      this.waveNumber += 1;
      const def = TFR.getWaveDefinition(this.waveNumber, this.gameMode);
      const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
      const hpMult = TFR.getHpMultiplier(this.waveNumber, this.gameMode) * diff.hpMult;
      const speedMult = diff.speedMult;

      this.spawnQueue = [];
      let routeCursor = 0;
      for (let g = 0; g < def.groups.length; g++) {
        const grp = def.groups[g];
        for (let c = 0; c < grp.count; c++) {
          const route = this.map.routes[routeCursor % this.map.routes.length];
          routeCursor++;
          this.spawnQueue.push({
            type: grp.type,
            interval: grp.interval,
            hpMult,
            speedMult,
            routeId: route.id
          });
        }
      }

      this.waveActive = true;
      this.spawnTimer = 0.05;
      Audio.setBossIntensity(!!def.bossBanner);

      if (def.bossBanner) {
        this.showBossBanner(def.bossBanner);
        this.triggerShake(0.45, 7);
        const firstSpawn = this.map.routes[0].spawns[0];
        const spCenter = tileCenter(firstSpawn.x, firstSpawn.y);
        this.spawnShockwave(spCenter.x, spCenter.y, 120, '#FE2C55');
        Audio.playBoss();
      }

      this.updateWavePreview();
      this.updateUI();
    }

    spawnEnemyFromItem(item) {
      const def = ENEMIES[item.type];
      const route = this.map.routes.find((r) => r.id === item.routeId) || this.map.routes[0];
      const spawnTile = route.spawns[Math.floor(Math.random() * route.spawns.length)];
      const exitTile = route.exits[Math.floor(Math.random() * route.exits.length)];
      const startPos = tileCenter(spawnTile.x, spawnTile.y);
      const endPos = tileCenter(exitTile.x, exitTile.y);

      const maxHp = Math.round(def.hp * item.hpMult);
      let angle = 0;
      if (def.flying) {
        angle = Math.atan2(endPos.y - startPos.y, endPos.x - startPos.x);
      } else {
        const firstStep = PF.getNextStepTile(
          this.flowFields[route.id],
          GRID.COLS,
          GRID.ROWS,
          spawnTile.x,
          spawnTile.y,
          null,
          route.exits
        );
        if (firstStep) {
          angle = Math.atan2(firstStep.dy, firstStep.dx);
        }
      }

      const enemy = {
        id: this.nextEnemyId++,
        type: item.type,
        routeId: route.id,
        x: startPos.x,
        y: startPos.y,
        hp: maxHp,
        maxHp,
        speed: def.speed * (item.speedMult || 1),
        angle,
        prevDir: null,
        targetTile: def.flying ? null : { x: spawnTile.x, y: spawnTile.y },
        flyTarget: def.flying ? endPos : null,
        slowFactor: 1,
        slowTimer: 0,
        hitFlash: 0,
        dustTimer: 0,
        shield: 0,
        maxShield: 0,
        skillTimer: def.skill === 'flame_stun' ? 4.5 : def.skill === 'frost_shield' ? 5.0 : 0
      };

      if (!def.flying) {
        const next = PF.getNextStepTile(
          this.flowFields[route.id],
          GRID.COLS,
          GRID.ROWS,
          spawnTile.x,
          spawnTile.y,
          null,
          route.exits
        );
        if (next) {
          enemy.targetTile = { x: next.x, y: next.y };
          enemy.prevDir = { dx: next.dx, dy: next.dy };
        }
      }

      this.enemies.push(enemy);
    }

    cycleSpeed() {
      const maxSpd = this.isDlcUnlocked('supporter_bundle') ? 4 : 3;
      this.speedMultiplier = this.speedMultiplier >= maxSpd ? 1 : this.speedMultiplier + 1;
      this.updateUI();
    }

    togglePause() {
      if (this.status !== 'playing') return;
      this.paused = !this.paused;
      if (this.paused) Audio.stopBgm();
      else Audio.startBgm();
      this.updateUI();
    }

    toggleMute() {
      const muted = Audio.toggleMute();
      this.persistSettings({ muted });
      this.updateUI();
    }

    triggerShake(duration, magnitude) {
      if (!this.screenShake) return;
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    }

    spawnShockwave(x, y, maxRadius, color) {
      this.shockwaves.push({
        x,
        y,
        maxRadius,
        color,
        life: 0.34,
        maxLife: 0.34
      });
    }

    loop(now) {
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.status === 'playing' && !this.paused) {
        if (this.shakeTime > 0) {
          this.shakeTime = Math.max(0, this.shakeTime - rawDt);
        }
        const steps = this.speedMultiplier;
        for (let s = 0; s < steps; s++) {
          if (this.status !== 'playing') break;
          this.update(rawDt);
        }
      } else {
        this.elapsedTime += rawDt * 0.4;
      }

      this.render();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      this.elapsedTime += dt;

      // 1. Spawning
      if (this.waveActive && this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const nextItem = this.spawnQueue.shift();
          this.spawnEnemyFromItem(nextItem);
          this.spawnTimer = nextItem.interval;
          if (this.spawnQueue.length === 0) {
            this.updateUI();
          }
        }
      }

      // 2. Move enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        const leaked = this.updateEnemy(en, dt);
        if (leaked) {
          const def = ENEMIES[en.type];
          this.lives = Math.max(0, this.lives - def.livesCost);
          this.enemies.splice(i, 1);
          Audio.playLeak();
          this.triggerShake(0.22, 4.5);
          this.spawnBurstParticles(en.x, en.y, '#FE2C55', 10);
          this.updateUI();
          if (this.lives <= 0) {
            this.triggerEndState(false);
            return;
          }
        }
      }

      // 3. Towers aim & fire
      for (let i = 0; i < this.towers.length; i++) {
        this.updateTower(this.towers[i], dt);
      }

      // 4. Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const done = this.updateProjectile(this.projectiles[i], dt);
        if (done) {
          this.projectiles.splice(i, 1);
        }
      }

      // 5. Visual lightning bolts, laser beams, vortexes, shockwaves, particles, floating texts
      for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
        this.lightningBolts[i].life -= dt;
        if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
      }

      for (let i = this.laserBeams.length - 1; i >= 0; i--) {
        this.laserBeams[i].life -= dt;
        if (this.laserBeams[i].life <= 0) this.laserBeams.splice(i, 1);
      }

      for (let i = this.vortexes.length - 1; i >= 0; i--) {
        const vx = this.vortexes[i];
        vx.life -= dt;
        this.applyVortexPull(vx, dt);
        if (vx.life <= 0) this.vortexes.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        this.shockwaves[i].life -= dt;
        if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 24 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      // 6. Check wave complete
      if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
        this.waveActive = false;
        Audio.setBossIntensity(false);
        const clearBonus = 10 + this.waveNumber * 2;
        const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
        this.coins += clearBonus;
        this.score += Math.round(clearBonus * 5 * diff.scoreMult);
        this.showToast(`Hoàn thành Wave ${this.waveNumber}! Thưởng +${clearBonus} Xu`);

        if (!this.endlessMode && this.waveNumber >= this.getMaxWave()) {
          this.triggerEndState(true);
          return;
        }
        if (this.autoWave) {
          this.autoWaveCountdown = 2.5;
        }
        this.updateWavePreview();
        this.updateUI();
      }

      // 7. Auto-wave countdown
      if (this.autoWave && !this.waveActive && this.autoWaveCountdown > 0) {
        this.autoWaveCountdown -= dt;
        if (this.autoWaveCountdown <= 0) {
          this.autoWaveCountdown = 0;
          this.triggerNextWave();
        } else {
          this.dom.btnWave.textContent = `Tự gọi (${this.autoWaveCountdown.toFixed(1)}s)`;
        }
      }
    }

    updateEnemy(en, dt) {
      const def = ENEMIES[en.type];
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
      if (en.slowTimer > 0) {
        en.slowTimer -= dt;
        if (en.slowTimer <= 0) {
          en.slowTimer = 0;
          en.slowFactor = 1;
        }
      }

      // Boss active skills
      if (def.skill && en.skillTimer !== undefined) {
        en.skillTimer -= dt;
        if (en.skillTimer <= 0) {
          if (def.skill === 'flame_stun') {
            en.skillTimer = 5.5;
            const rangeSq = (2.6 * GRID.TILE) ** 2;
            const nearby = this.towers
              .filter((t) => distSq(en.x, en.y, t.x, t.y) <= rangeSq)
              .sort((a, b) => distSq(en.x, en.y, a.x, a.y) - distSq(en.x, en.y, b.x, b.y))
              .slice(0, 2);
            if (nearby.length > 0) {
              Audio.playStun();
              this.spawnShockwave(en.x, en.y, 2.6 * GRID.TILE, '#FF5500');
              nearby.forEach((t) => {
                t.stunTimer = Math.max(t.stunTimer || 0, 1.6);
                this.spawnBurstParticles(t.x, t.y, '#FF5500', 8);
                this.floatingTexts.push({
                  x: t.x,
                  y: t.y - 18,
                  text: 'STUN!',
                  color: '#FF7B00',
                  life: 0.9,
                  maxLife: 0.9
                });
              });
            }
          } else if (def.skill === 'frost_shield') {
            en.skillTimer = 6.5;
            en.maxShield = 600;
            en.shield = Math.min(en.maxShield, (en.shield || 0) + 420);
            Audio.playShield();
            this.spawnShockwave(en.x, en.y, 64, '#5CE1E6');
            this.floatingTexts.push({
              x: en.x,
              y: en.y - 24,
              text: 'GIÁP BĂNG!',
              color: '#7CEEFF',
              life: 1.0,
              maxLife: 1.0
            });
            if (this.enemies.length < 36) {
              const hpMult = TFR.getHpMultiplier(Math.max(1, this.waveNumber), this.gameMode);
              for (let s = 0; s < 2; s++) {
                this.spawnEnemyFromItem({
                  type: 'ufo',
                  interval: 0.4,
                  hpMult: hpMult * 0.75,
                  speedMult: 1.05,
                  routeId: en.routeId
                });
              }
            }
          }
        }
      }

      const effectiveSpeed = en.speed * en.slowFactor;
      const moveDist = effectiveSpeed * dt;

      if (!def.flying) {
        en.dustTimer = (en.dustTimer || 0) - dt;
        if (en.dustTimer <= 0 && effectiveSpeed > 45) {
          en.dustTimer = en.type === 'corgi' || en.type === 'sportscar' ? 0.11 : 0.2;
          const dustCol =
            this.mapId === 'studio'
              ? 'rgba(195, 175, 255, 0.32)'
              : this.mapId === 'crossroads'
                ? 'rgba(255, 232, 185, 0.45)'
                : 'rgba(232, 222, 185, 0.38)';
          this.particles.push({
            x: en.x - Math.cos(en.angle) * 8 + (Math.random() - 0.5) * 6,
            y: en.y + 9 + (Math.random() - 0.5) * 3,
            vx: -Math.cos(en.angle) * 14 + (Math.random() - 0.5) * 10,
            vy: -4 - Math.random() * 10,
            radius: 2 + Math.random() * 2.2,
            color: dustCol,
            life: 0.28,
            maxLife: 0.28
          });
        }
      }

      if (def.flying) {
        const dx = en.flyTarget.x - en.x;
        const dy = en.flyTarget.y - en.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= moveDist + 4) {
          return true;
        }
        en.x += (dx / dist) * moveDist;
        en.y += (dy / dist) * moveDist;
        en.angle = lerpAngle(en.angle, Math.atan2(dy, dx), 0.2);
        return false;
      }

      const route = this.map.routes.find((r) => r.id === en.routeId) || this.map.routes[0];
      const field = this.flowFields[route.id];

      if (!en.targetTile || this.blockedSet.has(PF.tileKey(en.targetTile.x, en.targetTile.y))) {
        const curGx = Math.max(0, Math.min(GRID.COLS - 1, Math.floor(en.x / GRID.TILE)));
        const curGy = Math.max(0, Math.min(GRID.ROWS - 1, Math.floor(en.y / GRID.TILE)));
        en.targetTile = { x: curGx, y: curGy };
      }

      let remaining = moveDist;
      for (let iter = 0; iter < 4 && remaining > 0; iter++) {
        const targetPos = tileCenter(en.targetTile.x, en.targetTile.y);
        const dx = targetPos.x - en.x;
        const dy = targetPos.y - en.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= remaining) {
          en.x = targetPos.x;
          en.y = targetPos.y;
          remaining -= dist;

          if (field[en.targetTile.y][en.targetTile.x] === 0) {
            return true;
          }

          const next = PF.getNextStepTile(
            field,
            GRID.COLS,
            GRID.ROWS,
            en.targetTile.x,
            en.targetTile.y,
            en.prevDir,
            route.exits,
            this.map.portals
          );
          if (!next) {
            return false;
          }
          if (next.teleport) {
            const dest = tileCenter(next.x, next.y);
            this.spawnShockwave(en.x, en.y, 26, next.portalColor || '#25F4EE');
            this.spawnBurstParticles(en.x, en.y, next.portalColor || '#25F4EE', 6);
            en.x = dest.x;
            en.y = dest.y;
            en.prevDir = null;
            en.targetTile = { x: next.x, y: next.y };
            this.spawnShockwave(dest.x, dest.y, 32, next.portalColor || '#25F4EE');
            this.spawnBurstParticles(dest.x, dest.y, next.portalColor || '#25F4EE', 8);
            remaining = 0;
          } else {
            en.prevDir = { dx: next.dx, dy: next.dy };
            en.targetTile = { x: next.x, y: next.y };
          }
        } else {
          const stepAngle = Math.atan2(dy, dx);
          en.x += (dx / dist) * remaining;
          en.y += (dy / dist) * remaining;
          en.angle = lerpAngle(en.angle, stepAngle, 0.25);
          remaining = 0;
        }
      }

      return false;
    }

    getRemainingDistance(en) {
      const def = ENEMIES[en.type];
      if (def.flying) {
        return Math.hypot(en.flyTarget.x - en.x, en.flyTarget.y - en.y);
      }
      const field = this.flowFields[en.routeId];
      if (!field || !en.targetTile) return 99999;
      const tDist = field[en.targetTile.y]?.[en.targetTile.x] ?? 9999;
      const targetPos = tileCenter(en.targetTile.x, en.targetTile.y);
      return tDist * GRID.TILE + Math.hypot(targetPos.x - en.x, targetPos.y - en.y);
    }

    findTargetForTower(tower, rangePx) {
      const def = TOWERS[tower.type];
      const mode = tower.targetMode || 'closest';
      const maxDistSq = rangePx * rangePx;
      let best = null;
      let bestMetric = mode === 'strongest' ? -Infinity : Infinity;

      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        const eDef = ENEMIES[en.type];
        if (eDef.flying && !def.canTargetAir) continue;
        if (!eDef.flying && !def.canTargetGround) continue;

        if (distSq(tower.x, tower.y, en.x, en.y) <= maxDistSq) {
          if (mode === 'strongest') {
            if (en.hp > bestMetric) {
              bestMetric = en.hp;
              best = en;
            }
          } else if (mode === 'weakest') {
            if (en.hp < bestMetric) {
              bestMetric = en.hp;
              best = en;
            }
          } else {
            const rem = this.getRemainingDistance(en);
            if (rem < bestMetric) {
              bestMetric = rem;
              best = en;
            }
          }
        }
      }
      return best;
    }

    getBuffForTile(gx, gy) {
      if (!this.map || !Array.isArray(this.map.buffTiles)) return null;
      for (let i = 0; i < this.map.buffTiles.length; i++) {
        const b = this.map.buffTiles[i];
        if (b && b.x === gx && b.y === gy) return b;
      }
      return null;
    }

    getTowerBuffs(tower) {
      const tileBuff = this.getBuffForTile(tower.gx, tower.gy);
      let dmgMult = tileBuff && tileBuff.dmgMult ? tileBuff.dmgMult : 1;
      let rangeMult = tileBuff && tileBuff.rangeMult ? tileBuff.rangeMult : 1;
      let fireRateMult = 1;
      let sonicBoosted = false;

      if (tower.type !== 'sonic') {
        let bestAuraFr = 1;
        let bestAuraRange = 1;
        let bestAuraDmg = 1;
        for (let i = 0; i < this.towers.length; i++) {
          const other = this.towers[i];
          if (other.type !== 'sonic' || (other.stunTimer || 0) > 0) continue;
          const sDef = TOWERS.sonic.levels[other.level - 1];
          const sRangeSq = (sDef.range * GRID.TILE) ** 2;
          if (distSq(other.x, other.y, tower.x, tower.y) <= sRangeSq) {
            sonicBoosted = true;
            if ((sDef.auraFireRateMult || 1) > bestAuraFr) bestAuraFr = sDef.auraFireRateMult;
            if ((sDef.auraRangeMult || 1) > bestAuraRange) bestAuraRange = sDef.auraRangeMult;
            if ((sDef.auraDmgMult || 1) > bestAuraDmg) bestAuraDmg = sDef.auraDmgMult;
          }
        }
        fireRateMult *= bestAuraFr;
        rangeMult *= bestAuraRange;
        dmgMult *= bestAuraDmg;
      }
      return { dmgMult, rangeMult, fireRateMult, sonicBoosted, tileBuff };
    }

    updateTower(tower, dt) {
      if (tower.stunTimer > 0) {
        tower.stunTimer = Math.max(0, tower.stunTimer - dt);
        return;
      }
      if (tower.recoil > 0) tower.recoil = Math.max(0, tower.recoil - dt * 6);
      if (tower.cooldown > 0) tower.cooldown -= dt;

      const def = TOWERS[tower.type];
      if (def.projectileType === 'aura') return; // Sonic tower buffs passively via getTowerBuffs

      const spec = def.levels[tower.level - 1];
      const buffs = this.getTowerBuffs(tower);
      const rangePx = spec.range * buffs.rangeMult * GRID.TILE;

      const target = this.findTargetForTower(tower, rangePx);
      if (!target) return;

      const aimAngle = Math.atan2(target.y - tower.y, target.x - tower.x);
      tower.angle = lerpAngle(tower.angle, aimAngle, 0.35);

      if (tower.cooldown <= 0) {
        tower.cooldown = 1 / (spec.fireRate * buffs.fireRateMult);
        tower.recoil = 1;
        this.fireTower(tower, def, spec, target, buffs.dmgMult, buffs.rangeMult);
      }
    }

    fireTower(tower, def, spec, target, dmgMult = 1, rangeMult = 1) {
      const effectiveDamage = Math.round(spec.damage * dmgMult);

      if (def.projectileType === 'lightning') {
        Audio.playZap();
        this.applyDamage(target, effectiveDamage, tower);
        this.createLightningBolt(tower.x, tower.y, target.x, target.y, '#25F4EE');

        if (spec.chainCount > 0) {
          const chainMaxSq = (spec.chainRange * GRID.TILE) ** 2;
          let chained = 0;
          for (let i = 0; i < this.enemies.length && chained < spec.chainCount; i++) {
            const other = this.enemies[i];
            if (other === target || other.hp <= 0) continue;
            if (distSq(target.x, target.y, other.x, other.y) <= chainMaxSq) {
              this.applyDamage(other, Math.round(effectiveDamage * 0.65), tower);
              this.createLightningBolt(target.x, target.y, other.x, other.y, '#B66DFF');
              chained++;
            }
          }
        }
        return;
      }

      if (def.projectileType === 'laser') {
        Audio.playZap();
        const beamAngle = Math.atan2(target.y - tower.y, target.x - tower.x);
        const beamLen = (spec.range * rangeMult + 1.15) * GRID.TILE;
        const bx1 = tower.x + Math.cos(beamAngle) * 14;
        const by1 = tower.y + Math.sin(beamAngle) * 14;
        const bx2 = tower.x + Math.cos(beamAngle) * beamLen;
        const by2 = tower.y + Math.sin(beamAngle) * beamLen;
        const hitRadius = spec.beamWidth || 20;

        this.laserBeams.push({
          x1: bx1,
          y1: by1,
          x2: bx2,
          y2: by2,
          color: '#00F5D4',
          width: tower.level === 3 ? 7 : tower.level === 2 ? 5.5 : 4.2,
          life: 0.2,
          maxLife: 0.2
        });

        const dx = bx2 - bx1;
        const dy = by2 - by1;
        const segLenSq = dx * dx + dy * dy;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const en = this.enemies[i];
          const tProj = segLenSq > 0 ? Math.max(0, Math.min(1, ((en.x - bx1) * dx + (en.y - by1) * dy) / segLenSq)) : 0;
          const cx = bx1 + dx * tProj;
          const cy = by1 + dy * tProj;
          const eDef = ENEMIES[en.type];
          const dist = Math.hypot(en.x - cx, en.y - cy);
          if (dist <= hitRadius + (eDef ? eDef.radius * 0.65 : 10)) {
            this.applyDamage(en, effectiveDamage, tower);
            this.spawnBurstParticles(en.x, en.y, '#00F5D4', 3);
          }
        }
        return;
      }

      Audio.playShoot(tower.type);
      const muzzleDist = 16;
      const sx = tower.x + Math.cos(tower.angle) * muzzleDist;
      const sy = tower.y + Math.sin(tower.angle) * muzzleDist;

      this.projectiles.push({
        type: def.projectileType,
        x: sx,
        y: sy,
        targetId: target.id,
        lastTx: target.x,
        lastTy: target.y,
        speed: spec.projectileSpeed,
        damage: effectiveDamage,
        splash: (spec.splash || 0) * GRID.TILE,
        pullStrength: spec.pullStrength || 0,
        slowFactor: spec.slowFactor || 1,
        slowDuration: spec.slowDuration || 0,
        sourceTower: tower
      });
    }

    applyVortexPull(vx, dt) {
      const rSq = vx.radius * vx.radius;
      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        const dx = vx.x - en.x;
        const dy = vx.y - en.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > 16 && dSq <= rSq) {
          const d = Math.sqrt(dSq);
          const pull = vx.pullStrength * dt * (1 - d / (vx.radius * 1.35));
          const nx = en.x + (dx / d) * pull;
          const ny = en.y + (dy / d) * pull;
          const eDef = ENEMIES[en.type];
          if (eDef && eDef.flying) {
            en.x = nx;
            en.y = ny;
          } else {
            const gx = Math.floor(nx / GRID.TILE);
            const gy = Math.floor(ny / GRID.TILE);
            if (PF.inBounds(GRID.COLS, GRID.ROWS, gx, gy) && !this.blockedSet.has(PF.tileKey(gx, gy))) {
              en.x = nx;
              en.y = ny;
            }
          }
        }
      }
    }

    createLightningBolt(x1, y1, x2, y2, color) {
      const segments = 6;
      const points = [{ x: x1, y: y1 }];
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 14;
        const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 14;
        points.push({ x: px, y: py });
      }
      points.push({ x: x2, y: y2 });
      this.lightningBolts.push({ points, color, life: 0.16, maxLife: 0.16 });
    }

    updateProjectile(proj, dt) {
      const target = this.enemies.find((e) => e.id === proj.targetId);
      if (target) {
        proj.lastTx = target.x;
        proj.lastTy = target.y;
      }

      const dx = proj.lastTx - proj.x;
      const dy = proj.lastTy - proj.y;
      const dist = Math.hypot(dx, dy);
      const step = proj.speed * dt;

      if (proj.type === 'rocket' && Math.random() < 0.6) {
        this.particles.push({
          x: proj.x,
          y: proj.y,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          radius: 2.5,
          color: '#FFB800',
          life: 0.22,
          maxLife: 0.22
        });
      }

      if (dist <= step + 6) {
        this.onProjectileImpact(proj, target);
        return true;
      }

      proj.x += (dx / dist) * step;
      proj.y += (dy / dist) * step;
      return false;
    }

    onProjectileImpact(proj, directTarget) {
      const ix = proj.lastTx;
      const iy = proj.lastTy;

      if (proj.splash > 0) {
        if (proj.type === 'blackhole') {
          Audio.playSlow();
          this.spawnShockwave(ix, iy, proj.splash, '#FF4DFF');
          this.spawnBurstParticles(ix, iy, '#FF4DFF', 12);
          this.vortexes.push({
            x: ix,
            y: iy,
            radius: proj.splash,
            pullStrength: proj.pullStrength || 36,
            life: 0.9,
            maxLife: 0.9
          });
        } else if (proj.type === 'rocket') {
          Audio.playExplosion();
          this.triggerShake(0.14, 3.2);
          this.spawnShockwave(ix, iy, proj.splash, '#FFB800');
          this.spawnFireworkBurst(ix, iy);
        } else {
          Audio.playSlow();
          this.spawnShockwave(ix, iy, proj.splash, '#25F4EE');
          this.spawnBurstParticles(ix, iy, '#25F4EE', 10);
        }

        const splashSq = proj.splash * proj.splash;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const en = this.enemies[i];
          const dSq = distSq(ix, iy, en.x, en.y);
          if (dSq <= splashSq) {
            const eDef = ENEMIES[en.type];
            if (proj.type === 'frost' && eDef.flying) continue;
            const ratio = Math.max(0.65, 1 - (Math.sqrt(dSq) / proj.splash) * 0.35);
            this.applyDamage(en, Math.round(proj.damage * ratio), proj.sourceTower);
            if (proj.slowDuration > 0 && en.hp > 0) {
              this.applySlow(en, proj.slowFactor, proj.slowDuration);
            }
          }
        }
      } else if (directTarget) {
        this.applyDamage(directTarget, proj.damage, proj.sourceTower);
        if (proj.slowDuration > 0 && directTarget.hp > 0) {
          Audio.playSlow();
          this.applySlow(directTarget, proj.slowFactor, proj.slowDuration);
        }
        const color = proj.type === 'frost' ? '#25F4EE' : '#FE2C55';
        this.spawnBurstParticles(directTarget.x, directTarget.y, color, 5);
      }
    }

    applySlow(enemy, factor, duration) {
      enemy.slowFactor = Math.min(enemy.slowFactor, factor);
      enemy.slowTimer = Math.max(enemy.slowTimer, duration);
    }

    applyDamage(enemy, amount, sourceTower) {
      if (!enemy || enemy.hp <= 0) return;
      let rem = amount;
      if (enemy.shield && enemy.shield > 0) {
        const absorbed = Math.min(enemy.shield, rem);
        enemy.shield -= absorbed;
        rem -= absorbed;
      }
      enemy.hp -= rem;
      enemy.hitFlash = 0.08;

      if (enemy.hp <= 0) {
        const idx = this.enemies.indexOf(enemy);
        if (idx !== -1) this.enemies.splice(idx, 1);

        const def = ENEMIES[enemy.type];
        const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
        this.coins += def.reward;
        this.score += Math.round(def.score * diff.scoreMult);
        this.totalKills += 1;
        if (sourceTower) sourceTower.kills += 1;

        this.spawnBurstParticles(enemy.x, enemy.y, def.color, def.isBoss ? 22 : 9);
        this.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - 10,
          text: `+${def.reward} Xu`,
          color: '#FFD166',
          life: 0.75,
          maxLife: 0.75
        });
        this.updateUI();
      }
    }

    spawnBurstParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 2 + Math.random() * 2.5,
          color,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6
        });
      }
    }

    spawnFireworkBurst(x, y) {
      const palette = ['#FE2C55', '#25F4EE', '#FFB800', '#ffffff'];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 60 + Math.random() * 90;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 2.6 + Math.random() * 2,
          color: palette[i % palette.length],
          life: 0.42,
          maxLife: 0.42
        });
      }
    }

    triggerEndState(isVictory) {
      this.status = isVictory ? 'victory' : 'gameover';
      this.paused = false;
      this.autoWaveCountdown = 0;
      Audio.setBossIntensity(false);
      Audio.stopBgm();
      if (isVictory) Audio.playVictory();
      else Audio.playError();

      const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
      if (Storage) {
        Storage.recordMatch({
          mapId: this.mapId,
          mapName: this.map.name,
          difficulty: this.difficulty,
          difficultyName: diff.name,
          wave: this.waveNumber,
          score: this.score,
          kills: this.totalKills,
          victory: isVictory
        });
      }

      const storyChapter = STORY && STORY[this.mapId];
      if (IS_DEMO && isVictory) {
        this.dom.endTitle.textContent = 'PHÁ ĐẢO BẢN CHƠI THỬ!';
        this.dom.endTitle.className = 'end-title victory';
        this.dom.endSubtitle.textContent =
          `Bạn đã hạ gục Boss Sư Tử và vượt qua 10 Wave bản Demo (${diff.name})! Tải bản đầy đủ MIỄN PHÍ trên Microsoft Store để chơi tiếp 30 Wave + Vô Tận, 3 bản đồ và Custom Skins!`;
      } else {
        this.dom.endTitle.textContent = isVictory ? 'CHIẾN THẮNG RỰC RỠ!' : 'LIVE ĐÃ KẾT THÚC!';
        this.dom.endTitle.className = isVictory ? 'end-title victory' : 'end-title gameover';
        this.dom.endSubtitle.textContent = isVictory
          ? `Bạn đã phòng thủ thành công qua ${this.getMaxWave()} Wave (${this.gameMode === 'bossrush' ? 'Boss Rush' : diff.name})!` +
            (storyChapter && storyChapter.victoryQuote ? ' ' + storyChapter.victoryQuote : '')
          : `Phòng tuyến thất thủ tại Wave ${this.waveNumber} (${diff.name}). Thử lại chiến thuật mới nhé!`;
      }

      this.dom.endStats.innerHTML = `
        <div class="end-stat"><span>Wave đạt được</span><strong>${this.waveNumber}</strong></div>
        <div class="end-stat"><span>Điểm số</span><strong>${this.score.toLocaleString('vi-VN')}</strong></div>
        <div class="end-stat"><span>Quái đã hạ</span><strong>${this.totalKills}</strong></div>
        <div class="end-stat"><span>Bản đồ • Độ khó</span><strong>${this.map.name} • ${diff.name}</strong></div>
      `;

      this.dom.btnContinueEndless.classList.toggle('hidden', IS_DEMO || !isVictory);
      const demoEndBtn = document.getElementById('btnDemoEndStore');
      if (demoEndBtn) {
        demoEndBtn.href = STORE_URL;
        demoEndBtn.classList.toggle('hidden', !(IS_DEMO && isVictory));
      }
      this.dom.endOverlay.classList.remove('hidden');
      this.updateUI();
    }

    openScoresModal() {
      this.renderScoresModal();
      this.dom.scoresModal.classList.remove('hidden');
    }

    renderScoresModal() {
      const data = Storage ? Storage.loadScores() : { bestByKey: {}, history: [] };
      this.dom.scoresBestGrid.innerHTML = '';

      MAP_ORDER.forEach((mId) => {
        const m = MAPS[mId];
        const card = document.createElement('div');
        card.className = 'score-best-card';

        let bestEntry = null;
        let bestDiffName = '';
        DIFFICULTY_ORDER.forEach((dId) => {
          const rec = data.bestByKey[`${mId}:${dId}`];
          if (rec && (!bestEntry || rec.bestScore > bestEntry.bestScore)) {
            bestEntry = rec;
            bestDiffName = DIFFICULTIES[dId].name;
          }
        });

        card.innerHTML = bestEntry
          ? `<div class="best-map">${m.name}</div>
             <div class="best-val">${bestEntry.bestScore.toLocaleString('vi-VN')} điểm</div>
             <div class="best-sub">Wave ${bestEntry.bestWave} • ${bestDiffName}${bestEntry.victory ? ' • Đã thắng' : ''}</div>`
          : `<div class="best-map">${m.name}</div>
             <div class="best-val">Chưa có kỷ lục</div>
             <div class="best-sub">Chơi ngay để ghi điểm</div>`;

        this.dom.scoresBestGrid.appendChild(card);
      });

      this.dom.scoresHistoryList.innerHTML = '';
      if (!data.history || data.history.length === 0) {
        this.dom.scoresHistoryList.innerHTML =
          '<div class="scores-empty">Chưa có lịch sử trận đấu nào được lưu.</div>';
        return;
      }

      data.history.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'score-history-row';
        const d = new Date(item.timestamp);
        const timeStr = isNaN(d.getTime())
          ? ''
          : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        row.innerHTML = `
          <div>
            <strong>${item.mapName}</strong>
            <span style="color:var(--muted)"> • ${item.difficultyName} • Wave ${item.wave} • Hạ ${item.kills}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="color:var(--gold)">${item.score.toLocaleString('vi-VN')}</strong>
            <span class="hist-badge ${item.victory ? 'win' : 'loss'}">${item.victory ? 'Thắng' : 'Thua'}</span>
            <span style="color:var(--muted);font-size:11px">${timeStr}</span>
          </div>
        `;
        this.dom.scoresHistoryList.appendChild(row);
      });
    }

    showToast(msg, isError) {
      this.dom.toastBanner.textContent = msg;
      this.dom.toastBanner.className = 'toast-banner' + (isError ? ' error' : '');
      this.dom.toastBanner.classList.remove('hidden');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.dom.toastBanner.classList.add('hidden');
      }, 2200);
    }

    showBossBanner(enemyId) {
      const def = ENEMIES[enemyId];
      if (!def) return;
      this.dom.giftBannerTitle.textContent = def.bannerTitle || def.name;
      this.dom.giftBannerSub.textContent = def.bannerSub || def.role;
      Sprites.drawEntityIcon(this.dom.giftBannerIcon, 'enemy', enemyId);
      this.dom.giftBanner.classList.remove('hidden');
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        this.dom.giftBanner.classList.add('hidden');
      }, 4200);
    }

    updateUI() {
      this.dom.statCoins.textContent = this.coins;
      this.dom.statLives.textContent = this.lives;
      this.dom.statWave.textContent = this.endlessMode
        ? `${this.waveNumber} (Vô tận)`
        : `${this.waveNumber} / ${this.getMaxWave()}`;
      this.dom.statScore.textContent = this.score.toLocaleString('vi-VN');

      this.dom.btnSpeed.textContent = `${this.speedMultiplier}x`;
      this.dom.btnPause.textContent = this.paused ? 'Tiếp tục' : 'Tạm dừng';
      this.dom.btnPause.classList.toggle('active-warn', this.paused);
      this.dom.btnMute.textContent = Audio.muted ? 'Tắt tiếng' : 'Âm thanh';

      const canCallWave =
        this.status === 'playing' &&
        (!this.waveActive || this.spawnQueue.length === 0) &&
        (this.endlessMode || this.waveNumber < this.getMaxWave());
      this.dom.btnWave.disabled = !canCallWave;
      if (this.autoWaveCountdown <= 0) {
        this.dom.btnWave.textContent =
          this.waveNumber === 0
            ? 'Gọi Wave 1 ▶'
            : this.waveActive && this.spawnQueue.length === 0
              ? `Wave ${this.waveNumber + 1} (+Xu) ▶`
              : `Gọi Wave ${this.waveNumber + 1} ▶`;
      }

      TOWER_ORDER.forEach((typeId) => {
        const ref = this.towerCardRefs[typeId];
        if (!ref) return;
        const cost = TOWERS[typeId].levels[0].cost;
        ref.btn.classList.toggle('selected', this.buildTowerType === typeId);
        ref.btn.classList.toggle('unaffordable', this.coins < cost);
      });

      this.updateInspector();
    }

    updateInspector() {
      if (!this.selectedTower) {
        this.dom.inspectorEmpty.classList.remove('hidden');
        this.dom.inspectorBody.classList.add('hidden');
        return;
      }

      const tower = this.selectedTower;
      const def = TOWERS[tower.type];
      const spec = def.levels[tower.level - 1];
      const isMax = tower.level >= def.levels.length;
      const nextSpec = isMax ? null : def.levels[tower.level];
      const refund = Math.round(tower.totalInvested * ECONOMY.SELL_REFUND_RATE);

      this.dom.inspectorEmpty.classList.add('hidden');
      this.dom.inspectorBody.classList.remove('hidden');

      Sprites.drawEntityIcon(this.dom.inspectorIcon, 'tower', tower.type, tower.level);
      this.dom.inspectorName.textContent = spec.tierName || def.name;
      const maxStars = def.levels.length;
      this.dom.inspectorStars.textContent = '★'.repeat(tower.level) + '☆'.repeat(Math.max(0, maxStars - tower.level));

      if (tower.type === 'sonic') {
        this.dom.inspectorStats.innerHTML = `
          <span>TĐ+: <b>+${Math.round(((spec.auraFireRateMult || 1) - 1) * 100)}%</b></span>
          <span>Tầm+: <b>+${Math.round(((spec.auraRangeMult || 1) - 1) * 100)}%</b></span>
          <span>ST+: <b>+${Math.round(((spec.auraDmgMult || 1) - 1) * 100)}%</b></span>
          <span>Phạm vi: <b>${spec.range}</b></span>
        `;
      } else {
        const effectLabel =
          tower.type === 'icecream'
            ? `Chậm ${Math.round((1 - spec.slowFactor) * 100)}%`
            : tower.type === 'fireworks'
              ? `Nổ ${spec.splash} ô`
              : tower.type === 'laser'
                ? 'Xuyên hàng'
                : tower.type === 'blackhole'
                  ? `Hút ${spec.splash} ô`
                  : tower.type === 'galaxy' && spec.chainCount > 0
                    ? `Sét +${spec.chainCount}`
                    : def.canTargetAir
                      ? 'Bộ + Bay'
                      : 'Chỉ Bộ';

        const buffs = this.getTowerBuffs(tower);
        const bonusPct = Math.round((buffs.dmgMult - 1) * 100);
        const dispDmg = bonusPct > 0 ? `${Math.round(spec.damage * buffs.dmgMult)} (+${bonusPct}%)` : spec.damage;
        const dispRange = buffs.rangeMult > 1 ? (spec.range * buffs.rangeMult).toFixed(2) : spec.range;
        const dispFr = (spec.fireRate * buffs.fireRateMult).toFixed(2);

        this.dom.inspectorStats.innerHTML = `
          <span>ST: <b>${dispDmg}</b></span>
          <span>Tầm: <b>${dispRange}</b></span>
          <span>TĐ: <b>${dispFr}/s</b></span>
          <span>${effectLabel}</span>
        `;
      }

      const mode = tower.targetMode || 'closest';
      this.dom.btnTargetMode.textContent = TARGET_MODE_LABELS[mode] || 'Mục tiêu: Gần đích';

      if (isMax) {
        this.dom.btnUpgrade.disabled = true;
        this.dom.btnUpgrade.textContent = 'Cấp tối đa';
      } else if (nextSpec.dlc && !this.isDlcUnlocked(nextSpec.dlc)) {
        this.dom.btnUpgrade.disabled = false;
        this.dom.btnUpgrade.textContent = 'Cấp 4 Mythic (DLC)';
      } else {
        this.dom.btnUpgrade.disabled = this.coins < nextSpec.cost;
        this.dom.btnUpgrade.textContent = `Nâng cấp (${nextSpec.cost} Xu)`;
      }

      this.dom.btnSell.textContent = `Bán (+${refund} Xu)`;
    }

    updateWavePreview() {
      const nextWave = this.waveNumber + 1;
      if (!this.endlessMode && nextWave > this.getMaxWave()) {
        this.dom.wavePreviewTitle.textContent = 'Wave cuối đã xong!';
        this.dom.wavePreviewList.innerHTML = '';
        return;
      }

      this.dom.wavePreviewTitle.textContent = `Sắp tới: Wave ${nextWave}`;
      const def = TFR.getWaveDefinition(nextWave, this.gameMode);
      const counts = {};
      def.groups.forEach((g) => {
        counts[g.type] = (counts[g.type] || 0) + g.count;
      });

      this.dom.wavePreviewList.innerHTML = '';
      Object.keys(counts).forEach((typeId) => {
        const eDef = ENEMIES[typeId];
        const chip = document.createElement('div');
        chip.className = 'wave-chip' + (eDef.isBoss ? ' boss' : '') + (eDef.flying ? ' air' : '');
        chip.title = `${eDef.name} (${eDef.giftCost}) - ${eDef.role}`;
        chip.innerHTML = `
          <canvas width="28" height="28"></canvas>
          <span class="wave-chip-count">x${counts[typeId]}</span>
          <span class="wave-chip-name">${eDef.name}</span>
        `;
        this.dom.wavePreviewList.appendChild(chip);
        Sprites.drawEntityIcon(chip.querySelector('canvas'), 'enemy', typeId);
      });
    }

    buildSkinModal() {
      this.dom.skinGrid.innerHTML = '';
      this.skinPreviewCanvases = [];

      const entries = [
        ...ENEMY_ORDER.map((id) => ({
          category: 'enemy',
          id,
          name: ENEMIES[id].name,
          sub: `${ENEMIES[id].giftCost} • ${ENEMIES[id].role}`
        })),
        ...TOWER_ORDER.map((id) => ({
          category: 'tower',
          id,
          name: 'Trụ ' + TOWERS[id].name,
          sub: TOWERS[id].role
        }))
      ];

      entries.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'skin-item';
        card.innerHTML = `
          <canvas width="52" height="52"></canvas>
          <div class="skin-item-meta">
            <div class="skin-item-name">${item.name}</div>
            <div class="skin-item-sub">${item.sub}</div>
            <div class="skin-item-actions">
              <label class="skin-upload-btn">
                Chọn ảnh
                <input type="file" accept="image/*" hidden />
              </label>
              <button type="button" class="skin-clear-btn">Mặc định</button>
            </div>
          </div>
        `;

        const previewCanvas = card.querySelector('canvas');
        const fileInput = card.querySelector('input[type="file"]');
        const clearBtn = card.querySelector('.skin-clear-btn');

        this.skinPreviewCanvases.push({
          canvas: previewCanvas,
          category: item.category,
          id: item.id
        });

        fileInput.addEventListener('change', (ev) => {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              Sprites.setCustomSkin(item.category, item.id, img);
              const resized = Sprites.resizeImageToDataUrl(img, 128);
              if (Storage && resized) {
                Storage.saveCustomSkinDataUrl(item.category, item.id, resized);
              }
              Sprites.drawEntityIcon(previewCanvas, item.category, item.id, 1);
              this.refreshTowerCardIcons();
              this.updateInspector();
              this.updateWavePreview();
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        });

        clearBtn.addEventListener('click', () => {
          Sprites.setCustomSkin(item.category, item.id, null);
          if (Storage) {
            Storage.saveCustomSkinDataUrl(item.category, item.id, null);
          }
          fileInput.value = '';
          Sprites.drawEntityIcon(previewCanvas, item.category, item.id, 1);
          this.refreshTowerCardIcons();
          this.updateInspector();
          this.updateWavePreview();
        });

        this.dom.skinGrid.appendChild(card);
      });

      this.refreshSkinModalPreviews();
    }

    refreshSkinModalPreviews() {
      if (!this.skinPreviewCanvases) return;
      this.skinPreviewCanvases.forEach((p) => {
        Sprites.drawEntityIcon(p.canvas, p.category, p.id, 1);
      });
    }

    // ==================== RENDERING ====================

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, GRID.WIDTH, GRID.HEIGHT);

      if (this.shakeTime > 0 && this.screenShake) {
        const mag = this.shakeMagnitude * Math.min(1, this.shakeTime / 0.15);
        const sx = (Math.random() - 0.5) * 2 * mag;
        const sy = (Math.random() - 0.5) * 2 * mag;
        ctx.translate(sx, sy);
      }

      this.renderBoard(ctx);
      this.renderBuffTiles(ctx);
      this.renderTeleportPortals(ctx);
      this.renderObstacles(ctx);
      this.renderVortexes(ctx);
      this.renderPreviewPaths(ctx);
      this.renderHoverPreview(ctx);
      this.renderSelectedRange(ctx);
      this.renderTowers(ctx);
      this.renderEnemies(ctx);
      this.renderProjectiles(ctx);
      this.renderLaserBeams(ctx);
      this.renderLightning(ctx);
      this.renderShockwaves(ctx);
      this.renderParticles(ctx);
      this.renderFloatingTexts(ctx);
      ctx.restore();
    }

    renderBuffTiles(ctx) {
      if (!this.map || !Array.isArray(this.map.buffTiles)) return;
      const pulse = 0.72 + Math.sin(this.elapsedTime * 3.5) * 0.2;
      for (let i = 0; i < this.map.buffTiles.length; i++) {
        const b = this.map.buffTiles[i];
        const px = b.x * GRID.TILE;
        const py = b.y * GRID.TILE;
        ctx.save();
        ctx.fillStyle = `rgba(255, 190, 40, ${0.18 * pulse})`;
        ctx.strokeStyle = `rgba(255, 209, 102, ${0.72 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px + 3, py + 3, GRID.TILE - 6, GRID.TILE - 6, 7);
        ctx.fill();
        ctx.stroke();

        const pct = Math.round(((b.dmgMult || 1.3) - 1) * 100);
        ctx.fillStyle = 'rgba(255, 232, 130, 0.9)';
        ctx.font = '800 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`+${pct}%`, px + GRID.TILE / 2, py + GRID.TILE - 6);
        ctx.restore();
      }
    }

    renderTeleportPortals(ctx) {
      if (!this.map || !Array.isArray(this.map.portals)) return;
      for (let i = 0; i < this.map.portals.length; i++) {
        const pt = this.map.portals[i];
        const col = pt.color || '#25F4EE';
        [
          { cell: pt.from, tag: `${pt.id || 'A'} IN` },
          { cell: pt.to, tag: `${pt.id || 'A'} OUT` }
        ].forEach(({ cell, tag }) => {
          if (!cell) return;
          const cx = cell.x * GRID.TILE + GRID.TILE / 2;
          const cy = cell.y * GRID.TILE + GRID.TILE / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(this.elapsedTime * 2.4 * (tag.endsWith('IN') ? 1 : -1));
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 1.45);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 11, Math.PI * 0.4, Math.PI * 1.6);
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, cx, cy);
          ctx.restore();
        });
      }
    }

    renderVortexes(ctx) {
      if (!this.vortexes || this.vortexes.length === 0) return;
      for (let i = 0; i < this.vortexes.length; i++) {
        const vx = this.vortexes[i];
        const alpha = Math.max(0, vx.life / vx.maxLife);
        ctx.save();
        ctx.translate(vx.x, vx.y);
        ctx.rotate(-this.elapsedTime * 5);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, vx.radius);
        grad.addColorStop(0, `rgba(10, 2, 18, ${0.85 * alpha})`);
        grad.addColorStop(0.45, `rgba(255, 77, 255, ${0.38 * alpha})`);
        grad.addColorStop(1, 'rgba(182, 109, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, vx.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 77, 255, ${0.75 * alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, vx.radius * 0.52, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderLaserBeams(ctx) {
      if (!this.laserBeams || this.laserBeams.length === 0) return;
      for (let i = 0; i < this.laserBeams.length; i++) {
        const lb = this.laserBeams[i];
        const alpha = Math.max(0, lb.life / lb.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = lb.color;
        ctx.shadowColor = lb.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = lb.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lb.x1, lb.y1);
        ctx.lineTo(lb.x2, lb.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = lb.width * 0.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    renderBoard(ctx) {
      const theme = this.map.theme;
      const mapImg = this.mapImages && this.mapImages[this.mapId];
      if (mapImg && mapImg.complete && mapImg.naturalWidth > 0) {
        ctx.drawImage(mapImg, 0, 0, GRID.WIDTH, GRID.HEIGHT);
      } else {
        for (let y = 0; y < GRID.ROWS; y++) {
          for (let x = 0; x < GRID.COLS; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? theme.grassA : theme.grassB;
            ctx.fillRect(x * GRID.TILE, y * GRID.TILE, GRID.TILE, GRID.TILE);
          }
        }
      }

      if (this.showGrid || this.buildTowerType) {
        ctx.strokeStyle = this.buildTowerType
          ? 'rgba(255, 255, 255, 0.16)'
          : this.mapId === 'studio'
            ? 'rgba(255, 255, 255, 0.08)'
            : 'rgba(255, 255, 255, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= GRID.COLS; x++) {
          ctx.moveTo(x * GRID.TILE + 0.5, 0);
          ctx.lineTo(x * GRID.TILE + 0.5, GRID.HEIGHT);
        }
        for (let y = 0; y <= GRID.ROWS; y++) {
          ctx.moveTo(0, y * GRID.TILE + 0.5);
          ctx.lineTo(GRID.WIDTH, y * GRID.TILE + 0.5);
        }
        ctx.stroke();
      }

      const drawnSpawns = new Set();
      const drawnExits = new Set();
      for (let r = 0; r < this.map.routes.length; r++) {
        const route = this.map.routes[r];
        const isVert = route.id === 'vertical' || route.id === 'north' || route.id === 'south';
        route.spawns.forEach((sp) => {
          const sk = `${sp.x},${sp.y}`;
          if (drawnSpawns.has(sk)) return;
          drawnSpawns.add(sk);
          this.drawPortalTile(ctx, sp.x, sp.y, '#25F4EE', 'IN', isVert);
        });
        route.exits.forEach((ex) => {
          const ek = `${ex.x},${ex.y}`;
          if (drawnExits.has(ek)) return;
          drawnExits.add(ek);
          this.drawPortalTile(ctx, ex.x, ex.y, '#FE2C55', 'OUT', isVert);
        });
      }
    }

    renderObstacles(ctx) {
      if (!this.map.obstacles || this.map.obstacles.length === 0) return;
      for (let i = 0; i < this.map.obstacles.length; i++) {
        const obs = this.map.obstacles[i];
        const px = obs.x * GRID.TILE;
        const py = obs.y * GRID.TILE;

        ctx.save();
        // Grounded cast shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.roundRect(px + 6, py + 7, GRID.TILE - 6, GRID.TILE - 6, 8);
        ctx.fill();

        // 3D beveled metallic PK stage block
        const bodyGrad = ctx.createLinearGradient(px, py, px, py + GRID.TILE);
        bodyGrad.addColorStop(0, '#444c6b');
        bodyGrad.addColorStop(0.45, '#202538');
        bodyGrad.addColorStop(1, '#111421');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(px + 3, py + 3, GRID.TILE - 6, GRID.TILE - 6, 8);
        ctx.fill();

        const rimGrad = ctx.createLinearGradient(px, py, px + GRID.TILE, py + GRID.TILE);
        rimGrad.addColorStop(0, '#25F4EE');
        rimGrad.addColorStop(0.5, '#B66DFF');
        rimGrad.addColorStop(1, '#FE2C55');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Top highlight bevel & rivets
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 5);
        ctx.lineTo(px + GRID.TILE - 10, py + 5);
        ctx.stroke();

        ctx.fillStyle = '#e8ecf8';
        ctx.font = '800 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PK', px + GRID.TILE / 2, py + GRID.TILE / 2 + 1);
        ctx.restore();
      }
    }

    drawPortalTile(ctx, gx, gy, color, kind, isVertical) {
      const px = gx * GRID.TILE;
      const py = gy * GRID.TILE;
      const cx = px + GRID.TILE / 2;
      const cy = py + GRID.TILE / 2;

      ctx.save();
      // Fortified metallic/stone gate base pad
      ctx.fillStyle = 'rgba(10, 14, 22, 0.36)';
      ctx.beginPath();
      ctx.roundRect(px + 3, py + 4, GRID.TILE - 6, GRID.TILE - 6, 8);
      ctx.fill();

      ctx.fillStyle = kind === 'IN' ? 'rgba(14, 48, 56, 0.55)' : 'rgba(58, 16, 28, 0.58)';
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 2, GRID.TILE - 4, GRID.TILE - 4, 8);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corner gate posts
      const postColor = '#cfd8ec';
      const postPositions = isVertical
        ? [[px + 4, py + 4], [px + GRID.TILE - 9, py + 4], [px + 4, py + GRID.TILE - 9], [px + GRID.TILE - 9, py + GRID.TILE - 9]]
        : [[px + 4, py + 4], [px + GRID.TILE - 9, py + 4], [px + 4, py + GRID.TILE - 9], [px + GRID.TILE - 9, py + GRID.TILE - 9]];
      ctx.fillStyle = postColor;
      for (let i = 0; i < postPositions.length; i++) {
        ctx.fillRect(postPositions[i][0], postPositions[i][1], 5, 5);
      }

      const shift = Math.sin(this.elapsedTime * 4) * 2.5;
      ctx.translate(cx + (isVertical ? 0 : shift), cy + (isVertical ? shift : 0));
      if (isVertical) ctx.rotate(Math.PI / 2);

      // Dark outline behind chevron for crisp contrast on bright terrain
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawChevron = (lw, strokeCol) => {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = lw;
        ctx.beginPath();
        if (kind === 'IN') {
          ctx.moveTo(-6, -8);
          ctx.lineTo(4, 0);
          ctx.lineTo(-6, 8);
        } else {
          ctx.moveTo(-5, -7);
          ctx.lineTo(5, 0);
          ctx.lineTo(-5, 7);
          ctx.moveTo(4, -7);
          ctx.lineTo(10, 0);
          ctx.lineTo(4, 7);
        }
        ctx.stroke();
      };
      drawChevron(5, 'rgba(11, 13, 20, 0.72)');
      drawChevron(2.6, color);
      ctx.restore();
    }

    renderPreviewPaths(ctx) {
      const paths = this.hoverPreviewPaths || this.previewPaths;
      if (!paths || paths.length === 0) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -this.elapsedTime * 28;

      for (let i = 0; i < paths.length; i++) {
        const p = paths[i];
        if (!p.tiles || p.tiles.length < 2) continue;

        const strokePath = () => {
          ctx.beginPath();
          for (let j = 0; j < p.tiles.length; j++) {
            const c = tileCenter(p.tiles[j].x, p.tiles[j].y);
            if (j === 0 || p.tiles[j].teleport) ctx.moveTo(c.x, c.y);
            else ctx.lineTo(c.x, c.y);
          }
          ctx.stroke();
        };

        // High-contrast dark shadow under bright dashed route
        ctx.strokeStyle = 'rgba(10, 14, 22, 0.5)';
        ctx.lineWidth = 5.4;
        strokePath();

        ctx.strokeStyle = p.color === '#25F4EE' ? 'rgba(235, 255, 255, 0.88)' : 'rgba(255, 195, 210, 0.9)';
        ctx.lineWidth = 2.6;
        strokePath();
      }
      ctx.restore();
    }

    renderHoverPreview(ctx) {
      if (!this.hoveredTile || !this.buildTowerType || this.status !== 'playing') return;
      const { gx, gy } = this.hoveredTile;
      const px = gx * GRID.TILE;
      const py = gy * GRID.TILE;
      const center = tileCenter(gx, gy);

      const def = TOWERS[this.buildTowerType];
      const cost = def.levels[0].cost;
      const canAfford = this.coins >= cost;
      const validPlace = this.hoverValidation && this.hoverValidation.ok;
      const ok = canAfford && validPlace;

      ctx.save();
      ctx.fillStyle = ok ? 'rgba(37, 244, 238, 0.22)' : 'rgba(254, 44, 85, 0.28)';
      ctx.strokeStyle = ok ? '#25F4EE' : '#FE2C55';
      ctx.lineWidth = 2;
      ctx.fillRect(px + 1, py + 1, GRID.TILE - 2, GRID.TILE - 2);
      ctx.strokeRect(px + 1, py + 1, GRID.TILE - 2, GRID.TILE - 2);

      const rangePx = def.levels[0].range * GRID.TILE;
      ctx.fillStyle = ok ? 'rgba(37, 244, 238, 0.08)' : 'rgba(254, 44, 85, 0.08)';
      ctx.strokeStyle = ok ? 'rgba(37, 244, 238, 0.55)' : 'rgba(254, 44, 85, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(center.x, center.y, rangePx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.globalAlpha = ok ? 0.78 : 0.45;
      Sprites.drawTower(ctx, this.buildTowerType, center.x, center.y, 1, 0, 0, this.elapsedTime, true);
      ctx.restore();
    }

    renderSelectedRange(ctx) {
      if (!this.selectedTower) return;
      const tower = this.selectedTower;
      const def = TOWERS[tower.type];
      const spec = def.levels[tower.level - 1];
      const buffs = this.getTowerBuffs(tower);
      const rangePx = spec.range * buffs.rangeMult * GRID.TILE;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(tower.x, tower.y, rangePx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        tower.gx * GRID.TILE + 2,
        tower.gy * GRID.TILE + 2,
        GRID.TILE - 4,
        GRID.TILE - 4
      );
      ctx.restore();
    }

    renderTowers(ctx) {
      // Passive aura ring for sonic towers
      for (let i = 0; i < this.towers.length; i++) {
        const t = this.towers[i];
        if (t.type !== 'sonic' || (t.stunTimer || 0) > 0) continue;
        const spec = TOWERS.sonic.levels[t.level - 1];
        const r = spec.range * GRID.TILE;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.24)';
        ctx.fillStyle = 'rgba(255, 209, 102, 0.05)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < this.towers.length; i++) {
        const t = this.towers[i];
        Sprites.drawTower(ctx, t.type, t.x, t.y, t.level, t.angle, t.recoil, this.elapsedTime, false);
        const buffs = this.getTowerBuffs(t);
        if (buffs.sonicBoosted) {
          ctx.save();
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.arc(t.x + 15, t.y - 15, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0b0d14';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
        if ((t.stunTimer || 0) > 0) {
          ctx.save();
          ctx.strokeStyle = '#FF5500';
          ctx.fillStyle = 'rgba(255, 85, 0, 0.25)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    renderEnemies(ctx) {
      for (let pass = 0; pass < 2; pass++) {
        const wantFlying = pass === 1;
        for (let i = 0; i < this.enemies.length; i++) {
          const en = this.enemies[i];
          const def = ENEMIES[en.type];
          if (!!def.flying !== wantFlying) continue;

          Sprites.drawEnemy(ctx, en, this.elapsedTime, false);
          this.renderHealthBar(ctx, en, def);
        }
      }
    }

    renderHealthBar(ctx, en, def) {
      const barW = def.isBoss ? 46 : 32;
      const barH = def.isBoss ? 6 : 4.5;
      const yOff = def.flying ? -def.radius - 14 : -def.radius - 9;
      const bx = en.x - barW / 2;
      const by = en.y + yOff;
      const ratio = Math.max(0, Math.min(1, en.hp / en.maxHp));

      ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
      ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);

      ctx.fillStyle = ratio > 0.5 ? '#2fe682' : ratio > 0.25 ? '#FFD166' : '#FE2C55';
      ctx.fillRect(bx, by, barW * ratio, barH);

      if (en.shield && en.shield > 0) {
        const maxS = Math.max(en.shield, en.maxShield || 600);
        const sRatio = Math.max(0, Math.min(1, en.shield / maxS));
        ctx.fillStyle = 'rgba(10, 18, 28, 0.9)';
        ctx.fillRect(bx - 1, by - 5.5, barW + 2, 4);
        ctx.fillStyle = '#5CE1E6';
        ctx.fillRect(bx, by - 4.5, barW * sRatio, 2.5);
      }
    }

    renderProjectiles(ctx) {
      for (let i = 0; i < this.projectiles.length; i++) {
        const p = this.projectiles[i];
        ctx.save();
        if (p.type === 'petal') {
          ctx.fillStyle = '#FE2C55';
          ctx.shadowColor = '#FE2C55';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'frost') {
          ctx.fillStyle = '#25F4EE';
          ctx.shadowColor = '#25F4EE';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x - 1, p.y - 1, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'blackhole') {
          ctx.fillStyle = '#090212';
          ctx.strokeStyle = '#FF4DFF';
          ctx.lineWidth = 2.4;
          ctx.shadowColor = '#FF4DFF';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.type === 'rocket') {
          const angle = Math.atan2(p.lastTy - p.y, p.lastTx - p.x);
          ctx.translate(p.x, p.y);
          ctx.rotate(angle);
          ctx.fillStyle = '#FE2C55';
          ctx.fillRect(-6, -2.5, 11, 5);
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.moveTo(5, -3.5);
          ctx.lineTo(10, 0);
          ctx.lineTo(5, 3.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    renderLightning(ctx) {
      for (let i = 0; i < this.lightningBolts.length; i++) {
        const bolt = this.lightningBolts[i];
        const alpha = Math.max(0, bolt.life / bolt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = bolt.color;
        ctx.shadowColor = bolt.color;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        bolt.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }
    }

    renderShockwaves(ctx) {
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        const progress = 1 - sw.life / sw.maxLife;
        const r = Math.max(4, sw.maxRadius * progress);
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - progress) * 0.65);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3 * (1 - progress * 0.5);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    renderFloatingTexts(ctx) {
      ctx.save();
      ctx.font = '800 13.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.strokeStyle = 'rgba(10, 12, 18, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    TFR.game = new Game();
  });
})(typeof window !== 'undefined' ? window : globalThis);
