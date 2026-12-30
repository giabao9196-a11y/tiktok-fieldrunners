(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});
  const SAVE_KEY = 'tfr_custom_maps_v1';
  const COLS = 18;
  const ROWS = 11;

  function toBase64Utf8(str) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(str, 'utf8').toString('base64');
    }
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromBase64Utf8(b64) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(b64, 'base64').toString('utf8');
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function sanitizeCell(c) {
    if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') return null;
    const x = Math.floor(c.x);
    const y = Math.floor(c.y);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null;
    return { x, y };
  }

  function createEmptyState() {
    return {
      name: 'Bản đồ của tôi',
      startCoins: 120,
      startLives: 20,
      obstacles: [],
      buffTiles: [],
      spawns: [{ x: 0, y: 5 }],
      exits: [{ x: 17, y: 5 }],
      portalIn: null,
      portalOut: null
    };
  }

  function encodeShareCode(st) {
    const payload = {
      v: 1,
      n: String(st.name || 'Custom Map').slice(0, 40),
      c: Math.max(50, Math.min(500, Math.round(Number(st.startCoins) || 120))),
      l: Math.max(5, Math.min(50, Math.round(Number(st.startLives) || 20))),
      o: (st.obstacles || []).map((p) => [p.x, p.y]),
      b: (st.buffTiles || []).map((p) => [p.x, p.y]),
      s: (st.spawns || []).map((p) => [p.x, p.y]),
      e: (st.exits || []).map((p) => [p.x, p.y]),
      pi: st.portalIn ? [st.portalIn.x, st.portalIn.y] : null,
      po: st.portalOut ? [st.portalOut.x, st.portalOut.y] : null
    };
    return 'LGFD1:' + toBase64Utf8(JSON.stringify(payload));
  }

  function decodeShareCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('LGFD1:')) return null;
    try {
      const raw = fromBase64Utf8(trimmed.slice(6));
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || p.v !== 1) return null;
      const mapPairs = (arr) =>
        Array.isArray(arr)
          ? arr
              .map((pair) => (Array.isArray(pair) ? sanitizeCell({ x: pair[0], y: pair[1] }) : null))
              .filter(Boolean)
          : [];
      const st = {
        name: String(p.n || 'Custom Map').slice(0, 40),
        startCoins: Math.max(50, Math.min(500, Math.round(Number(p.c) || 120))),
        startLives: Math.max(5, Math.min(50, Math.round(Number(p.l) || 20))),
        obstacles: mapPairs(p.o),
        buffTiles: mapPairs(p.b),
        spawns: mapPairs(p.s),
        exits: mapPairs(p.e),
        portalIn: Array.isArray(p.pi) ? sanitizeCell({ x: p.pi[0], y: p.pi[1] }) : null,
        portalOut: Array.isArray(p.po) ? sanitizeCell({ x: p.po[0], y: p.po[1] }) : null
      };
      if (st.spawns.length === 0 || st.exits.length === 0) return null;
      return st;
    } catch (_) {
      return null;
    }
  }

  function buildGameMapDef(st) {
    const portals =
      st.portalIn && st.portalOut
        ? [{ id: 'A', from: st.portalIn, to: st.portalOut, color: '#25F4EE' }]
        : [];
    return {
      id: 'custom',
      name: st.name || 'Custom Map',
      subtitle: 'Bản đồ từ Map Editor',
      startCoins: Math.max(50, Math.min(500, Math.round(Number(st.startCoins) || 120))),
      startLives: Math.max(5, Math.min(50, Math.round(Number(st.startLives) || 20))),
      theme: {
        grassA: '#1d2b3b',
        grassB: '#182433',
        gridLine: 'rgba(37, 244, 238, 0.1)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FE2C55'
      },
      obstacles: st.obstacles.map((p) => ({ x: p.x, y: p.y })),
      buffTiles: st.buffTiles.map((p) => ({ x: p.x, y: p.y, dmgMult: 1.3, rangeMult: 1.15 })),
      portals,
      routes: [
        {
          id: 'main',
          label: 'Làn Chính',
          color: '#25F4EE',
          spawns: st.spawns.map((p) => ({ x: p.x, y: p.y })),
          exits: st.exits.map((p) => ({ x: p.x, y: p.y })),
          previewStart: { x: st.spawns[0].x, y: st.spawns[0].y }
        }
      ]
    };
  }

  function validateMapState(st) {
    if (!st.spawns || st.spawns.length === 0) return { ok: false, msg: 'Cần ít nhất 1 ô Cổng Vào (IN)!' };
    if (!st.exits || st.exits.length === 0) return { ok: false, msg: 'Cần ít nhất 1 ô Cổng Thoát (OUT)!' };
    if ((st.portalIn && !st.portalOut) || (!st.portalIn && st.portalOut)) {
      return { ok: false, msg: 'Cần đặt đủ cả Cổng Dịch Chuyển A-IN và A-OUT!' };
    }
    const PF = TFR.Pathfinding;
    if (!PF) return { ok: true };
    const mapDef = buildGameMapDef(st);
    const blocked = new Set(mapDef.obstacles.map((o) => PF.tileKey(o.x, o.y)));
    const field = PF.computeFlowField(COLS, ROWS, blocked, mapDef.routes[0].exits, mapDef.portals);
    for (let i = 0; i < mapDef.routes[0].spawns.length; i++) {
      const sp = mapDef.routes[0].spawns[i];
      if (!Number.isFinite(field[sp.y][sp.x])) {
        return { ok: false, msg: 'Đường từ IN tới OUT đang bị bịt kín!' };
      }
    }
    return { ok: true, mapDef };
  }

  class MapEditor {
    constructor() {
      this.state = createEmptyState();
      this.tool = 'wall';
      this.painting = false;
      this.initialized = false;
    }

    init() {
      if (this.initialized || typeof document === 'undefined') return;
      this.modal = document.getElementById('editorModal');
      this.gridEl = document.getElementById('editorGrid');
      this.nameEl = document.getElementById('edMapName');
      this.coinsEl = document.getElementById('edStartCoins');
      this.livesEl = document.getElementById('edStartLives');
      this.codeEl = document.getElementById('edShareCode');
      this.msgEl = document.getElementById('edStatusMsg');
      if (!this.modal || !this.gridEl) return;

      this.buildGrid();
      this.bindEvents();
      this.loadSavedState();
      this.render();
      this.initialized = true;
    }

    buildGrid() {
      this.gridEl.innerHTML = '';
      this.cells = [];
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'ed-cell';
          cell.dataset.x = String(x);
          cell.dataset.y = String(y);
          cell.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.painting = true;
            this.applyTool(x, y);
          });
          cell.addEventListener('mouseenter', () => {
            if (this.painting) this.applyTool(x, y);
          });
          this.gridEl.appendChild(cell);
          this.cells.push(cell);
        }
      }
      window.addEventListener('mouseup', () => {
        this.painting = false;
      });
    }

    bindEvents() {
      const btnClose = document.getElementById('btnCloseEditor');
      if (btnClose) btnClose.addEventListener('click', () => this.modal.classList.add('hidden'));

      document.querySelectorAll('.ed-tool').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.tool = btn.dataset.tool || 'wall';
          document.querySelectorAll('.ed-tool').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      const syncInputs = () => {
        this.state.name = this.nameEl.value || 'Custom Map';
        this.state.startCoins = Number(this.coinsEl.value) || 120;
        this.state.startLives = Number(this.livesEl.value) || 20;
      };

      const btnClear = document.getElementById('btnEdClear');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          this.state = createEmptyState();
          this.syncInputsFromState();
          this.render();
          this.setStatus('Đã xoá về bản đồ trống mặc định.');
        });
      }

      const btnExport = document.getElementById('btnEdExport');
      if (btnExport) {
        btnExport.addEventListener('click', () => {
          syncInputs();
          const code = encodeShareCode(this.state);
          this.codeEl.value = code;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).catch(() => {});
          }
          this.setStatus('Đã xuất mã LGFD1 & copy vào clipboard!');
        });
      }

      const btnImport = document.getElementById('btnEdImport');
      if (btnImport) {
        btnImport.addEventListener('click', () => {
          const decoded = decodeShareCode(this.codeEl.value);
          if (!decoded) {
            this.setStatus('Mã bản đồ không hợp lệ! (Phải bắt đầu bằng LGFD1:)', true);
            return;
          }
          this.state = decoded;
          this.syncInputsFromState();
          this.render();
          this.setStatus(`Đã nhập bản đồ: ${this.state.name}`);
        });
      }

      const btnSave = document.getElementById('btnEdSave');
      if (btnSave) {
        btnSave.addEventListener('click', () => {
          syncInputs();
          try {
            global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
            this.setStatus('Đã lưu bản đồ tuỳ chỉnh trên máy.');
          } catch (_) {
            this.setStatus('Không thể lưu vào localStorage.', true);
          }
        });
      }

      const btnPlay = document.getElementById('btnEdPlay');
      if (btnPlay) {
        btnPlay.addEventListener('click', () => {
          syncInputs();
          const check = validateMapState(this.state);
          if (!check.ok) {
            this.setStatus(check.msg, true);
            return;
          }
          try {
            global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
          } catch (_) {}
          this.modal.classList.add('hidden');
          if (TFR.game && typeof TFR.game.loadCustomMap === 'function') {
            TFR.game.loadCustomMap(check.mapDef);
          }
        });
      }
    }

    loadSavedState() {
      try {
        const raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.spawns) && Array.isArray(parsed.exits)) {
            this.state = Object.assign(createEmptyState(), parsed);
          }
        }
      } catch (_) {}
      this.syncInputsFromState();
    }

    syncInputsFromState() {
      if (this.nameEl) this.nameEl.value = this.state.name || 'Custom Map';
      if (this.coinsEl) this.coinsEl.value = this.state.startCoins || 120;
      if (this.livesEl) this.livesEl.value = this.state.startLives || 20;
    }

    setStatus(msg, isErr) {
      if (!this.msgEl) return;
      this.msgEl.textContent = msg;
      this.msgEl.style.color = isErr ? '#ff8099' : '#7ef9c2';
    }

    removeCellEverywhere(x, y) {
      const keep = (arr) => arr.filter((p) => p.x !== x || p.y !== y);
      this.state.obstacles = keep(this.state.obstacles);
      this.state.buffTiles = keep(this.state.buffTiles);
      this.state.spawns = keep(this.state.spawns);
      this.state.exits = keep(this.state.exits);
      if (this.state.portalIn && this.state.portalIn.x === x && this.state.portalIn.y === y) {
        this.state.portalIn = null;
      }
      if (this.state.portalOut && this.state.portalOut.x === x && this.state.portalOut.y === y) {
        this.state.portalOut = null;
      }
    }

    applyTool(x, y) {
      this.removeCellEverywhere(x, y);
      if (this.tool === 'wall') this.state.obstacles.push({ x, y });
      else if (this.tool === 'buff') this.state.buffTiles.push({ x, y });
      else if (this.tool === 'spawn') this.state.spawns.push({ x, y });
      else if (this.tool === 'exit') this.state.exits.push({ x, y });
      else if (this.tool === 'portalIn') this.state.portalIn = { x, y };
      else if (this.tool === 'portalOut') this.state.portalOut = { x, y };
      this.render();
    }

    render() {
      const has = (arr, x, y) => arr.some((p) => p.x === x && p.y === y);
      for (let i = 0; i < this.cells.length; i++) {
        const cell = this.cells[i];
        const x = Number(cell.dataset.x);
        const y = Number(cell.dataset.y);
        cell.className = 'ed-cell';
        cell.textContent = '';
        if (has(this.state.obstacles, x, y)) {
          cell.classList.add('wall');
          cell.textContent = '■';
        } else if (has(this.state.buffTiles, x, y)) {
          cell.classList.add('buff');
          cell.textContent = '+';
        } else if (has(this.state.spawns, x, y)) {
          cell.classList.add('spawn');
          cell.textContent = 'IN';
        } else if (has(this.state.exits, x, y)) {
          cell.classList.add('exit');
          cell.textContent = 'OUT';
        } else if (this.state.portalIn && this.state.portalIn.x === x && this.state.portalIn.y === y) {
          cell.classList.add('pin');
          cell.textContent = 'A▶';
        } else if (this.state.portalOut && this.state.portalOut.x === x && this.state.portalOut.y === y) {
          cell.classList.add('pout');
          cell.textContent = '▶A';
        }
      }
    }

    open() {
      this.init();
      if (this.modal) this.modal.classList.remove('hidden');
    }
  }

  TFR.Editor = new MapEditor();
  TFR.EditorCodec = { encodeShareCode, decodeShareCode, buildGameMapDef, validateMapState };
})(typeof window !== 'undefined' ? window : globalThis);
