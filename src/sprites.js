(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const customSkins = {
    tower: {},
    enemy: {}
  };

  const defaultSprites = {
    tower: {},
    enemy: {}
  };

  const spriteUpdateListeners = [];

  function onSpritesUpdated(cb) {
    if (typeof cb === 'function') {
      spriteUpdateListeners.push(cb);
    }
  }

  function notifySpritesUpdated() {
    for (let i = 0; i < spriteUpdateListeners.length; i++) {
      try {
        spriteUpdateListeners[i]();
      } catch (_) {}
    }
  }

  function preloadDefaultSprites() {
    if (typeof Image === 'undefined') return;
    const towerIds = ['rose', 'icecream', 'fireworks', 'galaxy'];
    const enemyIds = ['piggy', 'corgi', 'panda', 'sportscar', 'ufo', 'whale', 'lion', 'universe'];

    towerIds.forEach((id) => {
      defaultSprites.tower[id] = {};
      [1, 2, 3].forEach((lvl) => {
        const img = new Image();
        img.onload = () => notifySpritesUpdated();
        img.src = lvl === 1 ? `assets/gifts/${id}.webp` : `assets/gifts/${id}_lv${lvl}.webp`;
        defaultSprites.tower[id][lvl] = img;
      });
    });

    enemyIds.forEach((id) => {
      const img = new Image();
      img.onload = () => notifySpritesUpdated();
      img.src = `assets/gifts/${id}.webp`;
      defaultSprites.enemy[id] = img;
    });
  }

  function loadSavedCustomSkins() {
    if (typeof Image === 'undefined' || !TFR.Storage) return;
    const saved = TFR.Storage.loadCustomSkins();
    ['tower', 'enemy'].forEach((category) => {
      const group = saved[category] || {};
      Object.keys(group).forEach((id) => {
        const dataUrl = group[id];
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          customSkins[category][id] = img;
          notifySpritesUpdated();
        };
        img.src = dataUrl;
      });
    });
  }

  function resizeImageToDataUrl(img, maxDim = 128) {
    try {
      const canvas = document.createElement('canvas');
      const iw = img.naturalWidth || img.width || maxDim;
      const ih = img.naturalHeight || img.height || maxDim;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const w = Math.max(1, Math.round(iw * scale));
      const h = Math.max(1, Math.round(ih * scale));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/png');
    } catch (_) {
      return null;
    }
  }

  preloadDefaultSprites();
  loadSavedCustomSkins();

  function isImageReady(img) {
    return !!(img && img.complete && img.naturalWidth > 0);
  }

  function setCustomSkin(category, id, imageObj) {
    if (!customSkins[category]) return;
    if (imageObj) {
      customSkins[category][id] = imageObj;
    } else {
      delete customSkins[category][id];
    }
  }

  function hasCustomSkin(category, id) {
    return !!(customSkins[category] && customSkins[category][id]);
  }

  function clearCustomSkins() {
    customSkins.tower = {};
    customSkins.enemy = {};
  }

  function drawCustomImage(ctx, img, radius, angle) {
    ctx.save();
    if (angle) ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const size = radius * 2;
    ctx.drawImage(img, -radius, -radius, size, size);
    ctx.restore();
  }

  function drawSpriteContained(ctx, img, maxSize) {
    const iw = img.naturalWidth || img.width || maxSize;
    const ih = img.naturalHeight || img.height || maxSize;
    const scale = Math.min(maxSize / iw, maxSize / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  }

  function drawOctagonPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawEvolvedBarrels(ctx, type, lvl, accent, rec, isIcon) {
    const drawSingleBarrel = (oy, len, thickness, tipColor, bodyColor) => {
      ctx.fillStyle = '#0b0d14';
      ctx.fillRect(7, oy - thickness / 2 - 1, len + 2, thickness + 2);
      ctx.fillStyle = bodyColor || '#8d9ab8';
      ctx.fillRect(8, oy - thickness / 2, len, thickness);
      ctx.fillStyle = tipColor;
      ctx.fillRect(8 + len - 4.5, oy - thickness / 2, 4.5, thickness);
      if (!isIcon && rec > 0.5) {
        ctx.fillStyle = 'rgba(255, 248, 190, 0.9)';
        ctx.beginPath();
        ctx.arc(8 + len + 2, oy, 3.8 * rec, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const bodyCol = lvl === 1 ? '#8c99b5' : lvl === 2 ? '#e2b144' : '#ffe082';
    const tipCol = accent;

    if (lvl === 1) {
      drawSingleBarrel(0, 14, 4.6, tipCol, bodyCol);
    } else if (lvl === 2) {
      const spread = type === 'fireworks' ? 5.5 : 4.5;
      drawSingleBarrel(-spread, 15, 4.2, tipCol, bodyCol);
      drawSingleBarrel(spread, 15, 4.2, tipCol, bodyCol);
    } else {
      drawSingleBarrel(-6.5, 15.5, 3.8, tipCol, bodyCol);
      drawSingleBarrel(0, 17, 4.4, '#ffffff', bodyCol);
      drawSingleBarrel(6.5, 15.5, 3.8, tipCol, bodyCol);
    }
  }

  function drawTower(ctx, type, x, y, level, angle, recoil, time, isIcon) {
    ctx.save();
    ctx.translate(x, y);

    const lvl = level || 1;
    const rec = recoil || 0;
    const t = time || 0;

    const padR = lvl === 1 ? 19 : lvl === 2 ? 21 : 22.5;
    const deckR = lvl === 1 ? 15 : lvl === 2 ? 16.5 : 17.8;

    // Grounded ambient occlusion shadow
    if (!isIcon) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.ellipse(2, 4.5, padR + 1.5, padR - 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const accent =
      type === 'rose'
        ? '#FE2C55'
        : type === 'icecream'
          ? '#25F4EE'
          : type === 'fireworks'
            ? '#FFB800'
            : '#B66DFF';

    // Level 3 radiant neon-gold halo + orbital energy effects
    if (lvl === 3 && !isIcon) {
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.45 + Math.sin(t * 4.5) * 0.22;
      ctx.lineWidth = 2.6;
      drawOctagonPath(ctx, 24.5);
      ctx.stroke();

      // Rotating orbital accents specific to tower identity
      if (type === 'galaxy') {
        ctx.rotate(t * 2.2);
        ctx.strokeStyle = '#25F4EE';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 9, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FE2C55';
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 9, -0.35 + Math.PI / 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const orbCount = type === 'icecream' ? 4 : 3;
        for (let i = 0; i < orbCount; i++) {
          const oa = t * 2.4 + (i * Math.PI * 2) / orbCount;
          ctx.fillStyle = type === 'icecream' ? '#a8fffa' : '#ffd166';
          ctx.beginPath();
          ctx.arc(Math.cos(oa) * 23, Math.sin(oa) * 23, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 3D beveled bunker pad: Lv1 circle -> Lv2 octagonal gold -> Lv3 octagonal fortress
    const bevelGrad = ctx.createLinearGradient(0, -padR, 0, padR);
    if (lvl === 1) {
      bevelGrad.addColorStop(0, '#8592b0');
      bevelGrad.addColorStop(0.5, '#3b445b');
      bevelGrad.addColorStop(1, '#181d2b');
    } else if (lvl === 2) {
      bevelGrad.addColorStop(0, '#ffe48f');
      bevelGrad.addColorStop(0.45, '#c48d24');
      bevelGrad.addColorStop(1, '#4f350c');
    } else {
      bevelGrad.addColorStop(0, '#fff2b2');
      bevelGrad.addColorStop(0.38, accent);
      bevelGrad.addColorStop(1, '#1b1033');
    }

    ctx.fillStyle = bevelGrad;
    if (lvl === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, padR, 0, Math.PI * 2);
    } else {
      drawOctagonPath(ctx, padR);
    }
    ctx.fill();

    // Inner recessed steel deck
    const deckGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, deckR);
    deckGrad.addColorStop(0, lvl === 3 ? '#3b335c' : '#2e3650');
    deckGrad.addColorStop(0.7, '#1d2234');
    deckGrad.addColorStop(1, '#101420');
    ctx.fillStyle = deckGrad;
    if (lvl === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, deckR, 0, Math.PI * 2);
    } else {
      drawOctagonPath(ctx, deckR);
    }
    ctx.fill();

    // Glowing Lv2+ inner accent border
    if (lvl >= 2) {
      ctx.strokeStyle = lvl === 3 ? '#ffd166' : accent;
      ctx.lineWidth = 1.4;
      drawOctagonPath(ctx, deckR);
      ctx.stroke();
    }

    // Corner rivets (4 for Lv1, 8 golden bolts for Lv2+)
    if (lvl === 1) {
      const rivets = [
        [-10.5, -10.5],
        [10.5, -10.5],
        [-10.5, 10.5],
        [10.5, 10.5]
      ];
      for (let r = 0; r < rivets.length; r++) {
        ctx.fillStyle = '#9aa8c9';
        ctx.beginPath();
        ctx.arc(rivets[r][0], rivets[r][1], 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const bx = Math.cos(a) * (padR - 2.3);
        const by = Math.sin(a) * (padR - 2.3);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rotating evolving barrels (1 -> 2 -> 3 barrels)
    ctx.save();
    ctx.rotate(angle || 0);
    if (rec > 0) ctx.translate(-rec * 3, 0);
    drawEvolvedBarrels(ctx, type, lvl, accent, rec, isIcon);
    ctx.restore();

    // Custom image override for tower
    const customImg = customSkins.tower[type];
    if (customImg) {
      drawCustomImage(ctx, customImg, 14.5, 0);
      if (!isIcon) drawLevelStars(ctx, lvl);
      ctx.restore();
      return;
    }

    // Official level-specific TikTok gift sprite
    const spriteGroup = defaultSprites.tower[type];
    const defaultImg =
      spriteGroup && (isImageReady(spriteGroup[lvl]) ? spriteGroup[lvl] : spriteGroup[1]);
    if (isImageReady(defaultImg)) {
      const rx = -Math.cos(angle || 0) * rec * 2.6;
      const ry = -Math.sin(angle || 0) * rec * 2.6;
      const maxSize = isIcon ? (lvl === 1 ? 28 : lvl === 2 ? 32 : 34) : lvl === 1 ? 27 : lvl === 2 ? 31 : 35;
      ctx.save();
      ctx.translate(rx, ry);
      if (!isIcon) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;
      }
      drawSpriteContained(ctx, defaultImg, maxSize);
      ctx.restore();

      if (!isIcon) {
        drawLevelStars(ctx, lvl);
      }
      ctx.restore();
      return;
    }

    // Rotating turret part (procedural fallback)
    ctx.save();
    ctx.rotate(angle || 0);
    if (rec > 0) {
      ctx.translate(-rec * 3.5, 0);
    }

    if (type === 'rose') {
      drawRoseTurret(ctx, lvl, t);
    } else if (type === 'icecream') {
      drawIceCreamTurret(ctx, lvl, t);
    } else if (type === 'fireworks') {
      drawFireworksTurret(ctx, lvl, t);
    } else if (type === 'galaxy') {
      ctx.rotate(-(angle || 0)); // Galaxy coils look symmetric and spin independently
      drawGalaxyTurret(ctx, lvl, t, angle || 0);
    }

    ctx.restore();

    if (!isIcon) {
      drawLevelStars(ctx, lvl);
    }

    ctx.restore();
  }

  function drawLevelStars(ctx, lvl) {
    if (lvl <= 1) return;
    const count = lvl;
    const spacing = 7;
    const startX = -((count - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
      const sx = startX + i * spacing;
      const sy = 18;
      ctx.fillStyle = '#0b0d14';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRoseTurret(ctx, lvl, t) {
    // Gun barrel(s)
    ctx.fillStyle = '#9aa6c4';
    if (lvl === 1) {
      ctx.fillRect(4, -2.5, 16, 5);
      ctx.fillStyle = '#d8e1f5';
      ctx.fillRect(16, -2, 5, 4);
    } else if (lvl === 2) {
      ctx.fillRect(4, -5, 17, 3.6);
      ctx.fillRect(4, 1.4, 17, 3.6);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(17, -5, 4, 3.6);
      ctx.fillRect(17, 1.4, 4, 3.6);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(5, -6.5, 18, 3.4);
      ctx.fillRect(6, -1.7, 20, 3.4);
      ctx.fillRect(5, 3.1, 18, 3.4);
    }

    // Green leaves behind rose
    ctx.fillStyle = '#2ec4b6';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
      ctx.beginPath();
      ctx.ellipse(9, 0, 5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Blooming rose petals
    const petals = lvl === 1 ? 5 : lvl === 2 ? 6 : 7;
    const petalRadius = lvl === 1 ? 8 : lvl === 2 ? 9.5 : 11;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + t * 0.25;
      ctx.fillStyle = i % 2 === 0 ? '#FE2C55' : '#ff4d73';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 4.2, Math.sin(a) * 4.2, petalRadius * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center rose bud
    ctx.fillStyle = '#ff9eb5';
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b50b34';
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawIceCreamTurret(ctx, lvl, t) {
    // Frost nozzle pointing forward
    ctx.fillStyle = '#7bf5ef';
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(19, -2.5);
    ctx.lineTo(19, 2.5);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();

    // Waffle cone
    ctx.fillStyle = '#e09f3e';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-2, -7);
    ctx.lineTo(-2, 7);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();

    // Scoop 1 (cyan mint)
    ctx.fillStyle = '#25F4EE';
    ctx.beginPath();
    ctx.arc(1, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Scoop 2 (pink berry for Lv2+)
    if (lvl >= 2) {
      ctx.fillStyle = '#ff85a1';
      ctx.beginPath();
      ctx.arc(4, -3.5, 5.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scoop 3 (vanilla swirl + cherry for Lv3)
    if (lvl >= 3) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, 3, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting frost crystal dots
      for (let i = 0; i < 3; i++) {
        const a = t * 2.5 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#a8fffa';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cherry / TikTok topping
    ctx.fillStyle = '#FE2C55';
    ctx.beginPath();
    ctx.arc(1, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFireworksTurret(ctx, lvl, t) {
    // Launcher chassis
    ctx.fillStyle = '#3c4257';
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#FFB800';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const drawRocketTube = (oy, len, w) => {
      ctx.fillStyle = '#FE2C55';
      ctx.beginPath();
      ctx.roundRect(-4, oy - w / 2, len, w, 2);
      ctx.fill();
      // White festive stripes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, oy - w / 2, 3, w);
      ctx.fillRect(7, oy - w / 2, 3, w);
      // Cone tip
      ctx.fillStyle = '#FFB800';
      ctx.beginPath();
      ctx.moveTo(len - 4, oy - w / 2 - 1);
      ctx.lineTo(len + 3, oy);
      ctx.lineTo(len - 4, oy + w / 2 + 1);
      ctx.closePath();
      ctx.fill();
    };

    if (lvl === 1) {
      drawRocketTube(0, 17, 7);
    } else if (lvl === 2) {
      drawRocketTube(-4.5, 18, 6);
      drawRocketTube(4.5, 18, 6);
    } else {
      drawRocketTube(-6.5, 19, 5);
      drawRocketTube(0, 21, 5.5);
      drawRocketTube(6.5, 19, 5);
    }

    // Sparkling fuse glow
    const flicker = 0.7 + Math.sin(t * 18) * 0.3;
    ctx.fillStyle = `rgba(255, 224, 102, ${flicker})`;
    ctx.beginPath();
    ctx.arc(-8, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGalaxyTurret(ctx, lvl, t, aimAngle) {
    // Swirling TikTok ring-light / galaxy rings
    ctx.save();
    ctx.rotate(t * 1.4);
    ctx.strokeStyle = '#25F4EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.5, 0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FE2C55';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.5, -0.35 + Math.PI / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pointer indicator toward aimAngle
    ctx.save();
    ctx.rotate(aimAngle);
    ctx.fillStyle = '#25F4EE';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(10, -3.5);
    ctx.lineTo(10, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Central glowing orb
    const coreRadius = lvl === 1 ? 6.5 : lvl === 2 ? 7.8 : 9;
    const grad = ctx.createRadialGradient(-2, -2, 1, 0, 0, coreRadius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#B66DFF');
    grad.addColorStop(1, '#5a189a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting mini stars for Lv2+
    const moons = lvl === 1 ? 1 : lvl === 2 ? 2 : 3;
    for (let i = 0; i < moons; i++) {
      const a = t * 3 + (i * Math.PI * 2) / moons;
      ctx.fillStyle = i % 2 === 0 ? '#25F4EE' : '#FE2C55';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEnemy(ctx, enemy, time, isIcon) {
    const def = typeof enemy === 'string' ? TFR.ENEMIES[enemy] : TFR.ENEMIES[enemy.type];
    const type = typeof enemy === 'string' ? enemy : enemy.type;
    const x = isIcon ? 0 : enemy.x;
    const y = isIcon ? 0 : enemy.y;
    const angle = isIcon ? 0 : enemy.angle || 0;
    const slowed = isIcon ? false : enemy.slowTimer > 0;
    const hitFlash = isIcon ? false : enemy.hitFlash > 0;
    const t = time || 0;
    const bob = isIcon ? 0 : Math.sin(t * (type === 'corgi' ? 14 : 9) + (enemy.id || 0)) * 2.2;

    ctx.save();
    ctx.translate(x, y);

    // Ground or air altitude shadow
    if (!isIcon) {
      const shadowX = def.flying ? 8 : 2;
      const shadowY = def.flying ? 25 : def.radius * 0.72;
      const shadowScale = def.flying ? 0.92 : 1;
      ctx.fillStyle = def.flying ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(shadowX, shadowY, def.radius * 0.9 * shadowScale, def.radius * 0.38 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hover/walk offset
    const hoverY = def.flying && !isIcon ? -6 + Math.sin(t * 4 + (enemy.id || 0)) * 3 : bob;
    ctx.translate(0, hoverY);

    // Custom uploaded sprite override
    const customImg = customSkins.enemy[type];
    if (customImg) {
      drawCustomImage(ctx, customImg, def.radius, type === 'sportscar' ? angle : 0);
      if (slowed) {
        ctx.strokeStyle = '#25F4EE';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius + 1, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Official TikTok gift sprite
    const defaultImg = defaultSprites.enemy[type];
    if (isImageReady(defaultImg)) {
      if (type === 'lion' && !isIcon) {
        ctx.save();
        ctx.strokeStyle = '#FFD166';
        ctx.globalAlpha = 0.4 + Math.sin(t * 5) * 0.2;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (type === 'universe' && !isIcon) {
        ctx.save();
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, def.radius + 7);
        glow.addColorStop(0, 'rgba(182, 109, 255, 0.55)');
        glow.addColorStop(0.65, 'rgba(37, 244, 238, 0.22)');
        glow.addColorStop(1, 'rgba(254, 44, 85, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const spriteSize = isIcon
        ? 40
        : def.isBoss
          ? def.radius * 2.4
          : def.radius * 2.25;

      ctx.save();
      if (!isIcon && Math.cos(angle) < -0.25) {
        ctx.scale(-1, 1);
      }
      drawSpriteContained(ctx, defaultImg, spriteSize);
      ctx.restore();

      if (slowed) {
        ctx.strokeStyle = 'rgba(37, 244, 238, 0.85)';
        ctx.fillStyle = 'rgba(37, 244, 238, 0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (hitFlash) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    if (type === 'piggy') {
      drawPiggy(ctx, t);
    } else if (type === 'corgi') {
      drawCorgi(ctx, t);
    } else if (type === 'panda') {
      drawPanda(ctx, t);
    } else if (type === 'sportscar') {
      drawSportsCar(ctx, angle);
    } else if (type === 'ufo') {
      drawUFO(ctx, t);
    } else if (type === 'whale') {
      drawWhale(ctx, t, angle);
    } else if (type === 'lion') {
      drawLion(ctx, t);
    } else if (type === 'universe') {
      drawUniverse(ctx, t);
    }

    // Slow frost ring overlay
    if (slowed) {
      ctx.strokeStyle = 'rgba(37, 244, 238, 0.85)';
      ctx.fillStyle = 'rgba(37, 244, 238, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, def.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hit flash highlight
    if (hitFlash) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPiggy(ctx, t) {
    // Ears
    ctx.fillStyle = '#ff85b3';
    ctx.beginPath();
    ctx.ellipse(-9, -11, 4.5, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(9, -11, 4.5, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#ffa6c9';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#d6457d';
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(254, 44, 85, 0.35)';
    ctx.beginPath();
    ctx.arc(-8.5, 3, 2.8, 0, Math.PI * 2);
    ctx.arc(8.5, 3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#1b1d29';
    ctx.beginPath();
    ctx.arc(-5.2, -3.5, 2.1, 0, Math.PI * 2);
    ctx.arc(5.2, -3.5, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.8, -4.2, 0.8, 0, Math.PI * 2);
    ctx.arc(4.6, -4.2, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#ff6b9e';
    ctx.beginPath();
    ctx.ellipse(0, 2.8, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8f1d47';
    ctx.beginPath();
    ctx.arc(-2, 2.8, 1.1, 0, Math.PI * 2);
    ctx.arc(2, 2.8, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Tiny wiggle tail on top/back
    ctx.strokeStyle = '#ff6b9e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-13, 3 + Math.sin(t * 10) * 1.5, 3, 0.4, Math.PI * 1.6);
    ctx.stroke();
  }

  function drawCorgi(ctx, t) {
    // Pointy ears
    ctx.fillStyle = '#e07a22';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(-10, -16);
    ctx.lineTo(-3, -10);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(11, -3);
    ctx.lineTo(10, -16);
    ctx.lineTo(3, -10);
    ctx.closePath();
    ctx.fill();

    // Inner pink ears
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-9, -13);
    ctx.lineTo(-4.5, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.lineTo(9, -13);
    ctx.lineTo(4.5, -9);
    ctx.closePath();
    ctx.fill();

    // Orange head
    ctx.fillStyle = '#ffa94d';
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b35400';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // White corgi blaze & muzzle
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.ellipse(0, 4, 9.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -4, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#1d1e2c';
    ctx.beginPath();
    ctx.arc(-5, -2.5, 2, 0, Math.PI * 2);
    ctx.arc(5, -2.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Cute nose & happy tongue
    ctx.fillStyle = '#1d1e2c';
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 2.6, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FE2C55';
    ctx.beginPath();
    ctx.ellipse(0, 6.8 + Math.sin(t * 14) * 0.6, 2.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPanda(ctx, t) {
    // Round black ears
    ctx.fillStyle = '#1a1d29';
    ctx.beginPath();
    ctx.arc(-10.5, -10.5, 5.2, 0, Math.PI * 2);
    ctx.arc(10.5, -10.5, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // White round body/head
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2d42';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Black eye patches
    ctx.fillStyle = '#1a1d29';
    ctx.beginPath();
    ctx.ellipse(-5.8, -2, 4.3, 5.2, -0.25, 0, Math.PI * 2);
    ctx.ellipse(5.8, -2, 4.3, 5.2, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Bright eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.3, -2.4, 1.6, 0, Math.PI * 2);
    ctx.arc(5.3, -2.4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Nose & mouth
    ctx.fillStyle = '#1a1d29';
    ctx.beginPath();
    ctx.ellipse(0, 3.2, 2.8, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little green bamboo twig
    ctx.save();
    ctx.rotate(Math.sin(t * 5) * 0.08);
    ctx.strokeStyle = '#38b000';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(2, 6.5);
    ctx.lineTo(13, 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSportsCar(ctx, angle) {
    ctx.save();
    ctx.rotate(angle || 0);

    // Wheels
    ctx.fillStyle = '#11131a';
    ctx.fillRect(-13, -13, 7, 3.5);
    ctx.fillRect(6, -13, 7, 3.5);
    ctx.fillRect(-13, 9.5, 7, 3.5);
    ctx.fillRect(6, 9.5, 7, 3.5);

    // Sleek chassis
    const carGrad = ctx.createLinearGradient(-18, 0, 18, 0);
    carGrad.addColorStop(0, '#c9184a');
    carGrad.addColorStop(0.6, '#FE2C55');
    carGrad.addColorStop(1, '#ff758f');
    ctx.fillStyle = carGrad;
    ctx.beginPath();
    ctx.roundRect(-18, -10.5, 36, 21, 7);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // TikTok neon cyan racing stripe
    ctx.fillStyle = '#25F4EE';
    ctx.fillRect(-16, -2.2, 33, 4.4);

    // Tinted windshield
    ctx.fillStyle = '#141824';
    ctx.beginPath();
    ctx.roundRect(-4, -7.5, 13, 15, 3.5);
    ctx.fill();

    // Spoiler at rear
    ctx.fillStyle = '#141824';
    ctx.fillRect(-19, -9.5, 3.5, 19);

    // Headlight glow
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(16.5, -6, 2, 0, Math.PI * 2);
    ctx.arc(16.5, 6, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawUFO(ctx, t) {
    // Saucer disc
    const grad = ctx.createLinearGradient(-17, -6, 17, 6);
    grad.addColorStop(0, '#495057');
    grad.addColorStop(0.5, '#adb5bd');
    grad.addColorStop(1, '#495057');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#25F4EE';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Translucent cyan dome
    ctx.fillStyle = 'rgba(37, 244, 238, 0.78)';
    ctx.beginPath();
    ctx.arc(0, -1.5, 9.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Cute alien eyes inside dome
    ctx.fillStyle = '#0b0d14';
    ctx.beginPath();
    ctx.arc(-2.8, -5.2, 1.5, 0, Math.PI * 2);
    ctx.arc(2.8, -5.2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Rotating rim lights
    const numLights = 6;
    for (let i = 0; i < numLights; i++) {
      const a = t * 5 + (i * Math.PI * 2) / numLights;
      const lx = Math.cos(a) * 13;
      const ly = 2 + Math.sin(a) * 4.5;
      ctx.fillStyle = i % 2 === 0 ? '#FE2C55' : '#25F4EE';
      ctx.beginPath();
      ctx.arc(lx, ly, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWhale(ctx, t, angle) {
    ctx.save();
    ctx.rotate(angle || 0);

    // Tail fin waving
    const wave = Math.sin(t * 7) * 3;
    ctx.fillStyle = '#3a86ff';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-22, -7 + wave);
    ctx.lineTo(-19, 0);
    ctx.lineTo(-22, 7 + wave);
    ctx.closePath();
    ctx.fill();

    // Whale body
    const whaleGrad = ctx.createRadialGradient(4, -3, 2, 0, 0, 19);
    whaleGrad.addColorStop(0, '#72efdd');
    whaleGrad.addColorStop(0.55, '#4cc9f0');
    whaleGrad.addColorStop(1, '#277da1');
    ctx.fillStyle = whaleGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#caf0f8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Side pectoral fins
    ctx.fillStyle = '#48bfe3';
    ctx.beginPath();
    ctx.ellipse(2, -12, 4.5, 2.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(2, 12, 4.5, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Cute eye & water spray
    ctx.fillStyle = '#0b0d14';
    ctx.beginPath();
    ctx.arc(10, -4.5, 2, 0, Math.PI * 2);
    ctx.arc(10, 4.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Water spout sparkles
    const pulse = (t * 2) % 1;
    ctx.fillStyle = `rgba(202, 240, 248, ${1 - pulse})`;
    ctx.beginPath();
    ctx.arc(5, -5 - pulse * 7, 2.2, 0, Math.PI * 2);
    ctx.arc(5, 5 + pulse * 7, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLion(ctx, t) {
    // Golden pulsing boss aura
    ctx.save();
    ctx.strokeStyle = '#FFD166';
    ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Spiked majestic mane
    const spikes = 12;
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes + t * 0.3;
      const r = i % 2 === 0 ? 22 : 16;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Golden face
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(0, 1, 14, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#fb8500';
    ctx.beginPath();
    ctx.arc(-10, -9, 3.8, 0, Math.PI * 2);
    ctx.arc(10, -9, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Royal crown
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.lineTo(-9, -19);
    ctx.lineTo(-3.5, -14.5);
    ctx.lineTo(0, -21);
    ctx.lineTo(3.5, -14.5);
    ctx.lineTo(9, -19);
    ctx.lineTo(8, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce eyes
    ctx.fillStyle = '#1b1d29';
    ctx.beginPath();
    ctx.arc(-5, -1.5, 2.3, 0, Math.PI * 2);
    ctx.arc(5, -1.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Muzzle & nose
    ctx.fillStyle = '#ffe5b4';
    ctx.beginPath();
    ctx.ellipse(0, 5.5, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-3.2, 3);
    ctx.lineTo(3.2, 3);
    ctx.lineTo(0, 6.5);
    ctx.closePath();
    ctx.fill();
  }

  function drawUniverse(ctx, t) {
    // Cosmic neon glow
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 28);
    glow.addColorStop(0, 'rgba(182, 109, 255, 0.85)');
    glow.addColorStop(0.55, 'rgba(37, 244, 238, 0.35)');
    glow.addColorStop(1, 'rgba(254, 44, 85, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Swirling TikTok Universe rings
    ctx.save();
    ctx.rotate(t * 1.8);
    ctx.strokeStyle = '#25F4EE';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 8.5, 0.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FE2C55';
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 8.5, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Core TikTok planet
    const planetGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
    planetGrad.addColorStop(0, '#ffffff');
    planetGrad.addColorStop(0.35, '#9d4edd');
    planetGrad.addColorStop(1, '#240046');
    ctx.fillStyle = planetGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Stylized TikTok music note motif on planet
    ctx.strokeStyle = '#25F4EE';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-1.5, 3, 3.6, 0.5, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(2, -6);
    ctx.quadraticCurveTo(5.5, -5.5, 7, -3);
    ctx.stroke();

    // Orbiting sparkles
    for (let i = 0; i < 4; i++) {
      const a = t * 2.6 + (i * Math.PI) / 2;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#FFD166';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEntityIcon(canvas, category, id, level) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const baseScale = Math.min(w, h) / 48;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(baseScale, baseScale);
    if (category === 'tower') {
      drawTower(ctx, id, 0, 0, level || 1, -Math.PI / 5, 0, 0.8, true);
    } else if (category === 'enemy') {
      const def = TFR.ENEMIES[id];
      const defaultImg = defaultSprites.enemy[id];
      const customImg = customSkins.enemy[id];
      if (!customImg && isImageReady(defaultImg)) {
        drawEnemy(ctx, id, 0.8, true);
      } else {
        const fitScale = def && def.radius > 19 ? 18 / def.radius : 1;
        ctx.scale(fitScale, fitScale);
        drawEnemy(ctx, id, 0.8, true);
      }
    }
    ctx.restore();
  }

  TFR.Sprites = {
    onSpritesUpdated,
    resizeImageToDataUrl,
    setCustomSkin,
    hasCustomSkin,
    clearCustomSkins,
    drawTower,
    drawEnemy,
    drawEntityIcon
  };
})(typeof window !== 'undefined' ? window : globalThis);
