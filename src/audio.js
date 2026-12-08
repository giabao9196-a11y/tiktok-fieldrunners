(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const NORMAL_BASS = [130.81, 0, 130.81, 155.56, 174.61, 0, 196.0, 155.56];
  const NORMAL_ARP = [261.63, 311.13, 392.0, 523.25, 392.0, 311.13, 349.23, 466.16];
  const BOSS_BASS = [130.81, 130.81, 146.83, 155.56, 174.61, 155.56, 196.0, 233.08];
  const BOSS_ARP = [523.25, 392.0, 466.16, 622.25, 523.25, 466.16, 587.33, 698.46];

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.sfxVolume = 0.75;
      this.bgmVolume = 0.4;
      this.lastPlayTime = {};

      this.bgmInterval = null;
      this.bgmShouldPlay = false;
      this.bgmStep = 0;
      this.bossIntensity = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.muted) {
        this._clearBgmTimer();
      } else if (this.bgmShouldPlay && this.bgmVolume > 0) {
        this._ensureBgmTimer();
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    setSfxVolume(vol) {
      this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      return this.sfxVolume;
    }

    setBgmVolume(vol) {
      this.bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.bgmVolume <= 0) {
        this._clearBgmTimer();
      } else if (this.bgmShouldPlay && !this.muted) {
        this._ensureBgmTimer();
      }
      return this.bgmVolume;
    }

    startBgm() {
      this.bgmShouldPlay = true;
      if (!this.muted && this.bgmVolume > 0) {
        this._ensureBgmTimer();
      }
    }

    stopBgm() {
      this.bgmShouldPlay = false;
      this._clearBgmTimer();
    }

    setBossIntensity(isBoss) {
      this.bossIntensity = !!isBoss;
    }

    _ensureBgmTimer() {
      if (this.bgmInterval) return;
      this.bgmInterval = setInterval(() => this._tickBgm(), 220);
    }

    _clearBgmTimer() {
      if (this.bgmInterval) {
        clearInterval(this.bgmInterval);
        this.bgmInterval = null;
      }
    }

    _tickBgm() {
      if (!this.bgmShouldPlay || this.muted || this.bgmVolume <= 0) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.bgmStep % 8;
      const bassTable = this.bossIntensity ? BOSS_BASS : NORMAL_BASS;
      const arpTable = this.bossIntensity ? BOSS_ARP : NORMAL_ARP;
      const bassFreq = bassTable[idx];
      const arpFreq = arpTable[(this.bgmStep + (this.bossIntensity ? 2 : 0)) % 8];

      const v = this.bgmVolume;
      if (bassFreq > 0) {
        this._rawTone(bassFreq, bassFreq * 0.98, 0.16, 'triangle', 0.065 * v, 0);
      }
      if (arpFreq > 0 && (this.bossIntensity || idx % 2 === 0)) {
        this._rawTone(arpFreq, arpFreq, 0.12, 'sine', 0.038 * v, 0.02);
      }

      this.bgmStep++;
    }

    canThrottle(key, minGapMs) {
      const now = performance.now ? performance.now() : Date.now();
      const prev = this.lastPlayTime[key] || 0;
      if (now - prev < minGapMs) return false;
      this.lastPlayTime[key] = now;
      return true;
    }

    _rawTone(freqStart, freqEnd, duration, type, volume, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || volume <= 0.0001) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(Math.max(0.0001, volume), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
      if (this.sfxVolume <= 0) return;
      this._rawTone(freqStart, freqEnd, duration, type, volume * this.sfxVolume, delay);
    }

    noise(duration, volume, filterFreq = 800) {
      if (this.sfxVolume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const scaledVol = volume * this.sfxVolume;
      if (scaledVol <= 0.0001) return;

      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(scaledVol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    playShoot(towerType) {
      if (!this.canThrottle('shoot_' + towerType, 55)) return;
      if (towerType === 'rose') {
        this.tone(720, 320, 0.055, 'triangle', 0.045);
      } else if (towerType === 'icecream') {
        this.tone(540, 260, 0.09, 'sine', 0.055);
      } else if (towerType === 'fireworks') {
        this.tone(240, 620, 0.12, 'sawtooth', 0.04);
      }
    }

    playZap() {
      if (!this.canThrottle('zap', 70)) return;
      this.tone(980, 280, 0.09, 'sawtooth', 0.05);
      this.tone(1320, 440, 0.07, 'square', 0.025, 0.01);
    }

    playSlow() {
      if (!this.canThrottle('slow', 90)) return;
      this.tone(880, 1180, 0.08, 'sine', 0.035);
    }

    playExplosion() {
      if (!this.canThrottle('explosion', 70)) return;
      this.noise(0.18, 0.08, 650);
      this.tone(140, 45, 0.16, 'triangle', 0.07);
    }

    playPlace() {
      this.tone(420, 640, 0.08, 'triangle', 0.08);
      this.tone(640, 880, 0.08, 'sine', 0.06, 0.05);
    }

    playUpgrade() {
      this.tone(523, 659, 0.09, 'triangle', 0.08);
      this.tone(659, 784, 0.09, 'triangle', 0.08, 0.07);
      this.tone(784, 1046, 0.14, 'sine', 0.08, 0.14);
    }

    playSell() {
      this.tone(760, 520, 0.08, 'sine', 0.07);
      this.tone(920, 1140, 0.09, 'triangle', 0.05, 0.06);
    }

    playError() {
      this.tone(210, 150, 0.12, 'sawtooth', 0.06);
      this.tone(170, 130, 0.12, 'sawtooth', 0.05, 0.09);
    }

    playLeak() {
      if (!this.canThrottle('leak', 120)) return;
      this.tone(300, 110, 0.22, 'sawtooth', 0.08);
    }

    playBoss() {
      this.tone(220, 293, 0.18, 'sawtooth', 0.07);
      this.tone(293, 392, 0.22, 'sawtooth', 0.07, 0.14);
      this.tone(392, 523, 0.3, 'triangle', 0.09, 0.28);
    }

    playVictory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        this.tone(n, n * 1.02, 0.18, 'triangle', 0.08, idx * 0.11);
      });
    }

    playTypeBlip(side) {
      if (!this.canThrottle('type_blip', 55)) return;
      if (side === 'boss') {
        this.tone(240, 210, 0.04, 'triangle', 0.024);
      } else if (side === 'enemy') {
        this.tone(360, 320, 0.035, 'triangle', 0.02);
      } else {
        this.tone(680, 740, 0.035, 'sine', 0.022);
      }
    }
  }

  TFR.audio = new SoundManager();
})(typeof window !== 'undefined' ? window : globalThis);
