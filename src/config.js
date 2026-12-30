(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const GRID = {
    COLS: 18,
    ROWS: 11,
    TILE: 48,
    WIDTH: 18 * 48, // 864
    HEIGHT: 11 * 48 // 528
  };

  const ECONOMY = {
    START_COINS: 100,
    START_LIVES: 20,
    SELL_REFUND_RATE: 0.7,
    MAX_WAVE: 30,
    BOSS_RUSH_MAX_WAVE: 10,
    BOSS_RUSH_START_COINS: 320,
    BOSS_RUSH_START_LIVES: 15
  };

  const THEMES = {
    default: {
      id: 'default',
      name: 'Mặc định (Live Neon)',
      desc: 'Synth Live cổ điển'
    },
    cyberpunk: {
      id: 'cyberpunk',
      name: 'Cyberpunk Neon',
      desc: 'EDM Electro sôi động',
      dlc: 'supporter_bundle'
    },
    imperial: {
      id: 'imperial',
      name: 'Hoàng Kim Đế Vương',
      desc: 'Synthwave trầm hùng',
      dlc: 'supporter_bundle'
    },
    retro8bit: {
      id: 'retro8bit',
      name: 'Retro 8-Bit Pixel',
      desc: 'Chiptune hoài cổ',
      dlc: 'supporter_bundle'
    }
  };

  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      name: 'Dễ',
      coins: 130,
      lives: 25,
      hpMult: 0.82,
      speedMult: 0.92,
      scoreMult: 0.8,
      desc: '130 Xu • 25 Tim • Quái nhẹ'
    },
    normal: {
      id: 'normal',
      name: 'Thường',
      coins: 100,
      lives: 20,
      hpMult: 1.0,
      speedMult: 1.0,
      scoreMult: 1.0,
      desc: '100 Xu • 20 Tim • Cân bằng chuẩn'
    },
    hard: {
      id: 'hard',
      name: 'Khó',
      coins: 85,
      lives: 12,
      hpMult: 1.25,
      speedMult: 1.1,
      scoreMult: 1.5,
      desc: '85 Xu • 12 Tim • Thử thách cao thủ'
    }
  };

  const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

  const MAPS = {
    grasslands: {
      id: 'grasslands',
      name: 'Sân Cỏ Cổ Điển',
      subtitle: '1 đường chính • Dễ xếp mê cung dài',
      theme: {
        grassA: '#1c2b26',
        grassB: '#182621',
        gridLine: 'rgba(37, 244, 238, 0.08)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FE2C55'
      },
      obstacles: [],
      routes: [
        {
          id: 'main',
          label: 'Làn Chính',
          color: '#25F4EE',
          spawns: [
            { x: 0, y: 4 },
            { x: 0, y: 5 },
            { x: 0, y: 6 }
          ],
          exits: [
            { x: 17, y: 4 },
            { x: 17, y: 5 },
            { x: 17, y: 6 }
          ],
          previewStart: { x: 0, y: 5 }
        }
      ]
    },
    crossroads: {
      id: 'crossroads',
      name: 'Ngã Tư Live',
      subtitle: '2 hướng giao nhau • Thử thách chiến thuật',
      theme: {
        grassA: '#1d2433',
        grassB: '#181f2c',
        gridLine: 'rgba(254, 44, 85, 0.08)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FE2C55'
      },
      obstacles: [],
      routes: [
        {
          id: 'horizontal',
          label: 'Làn Ngang',
          color: '#25F4EE',
          spawns: [{ x: 0, y: 5 }],
          exits: [{ x: 17, y: 5 }],
          previewStart: { x: 0, y: 5 }
        },
        {
          id: 'vertical',
          label: 'Làn Dọc',
          color: '#FE2C55',
          spawns: [
            { x: 8, y: 0 },
            { x: 9, y: 0 }
          ],
          exits: [
            { x: 8, y: 10 },
            { x: 9, y: 10 }
          ],
          previewStart: { x: 8, y: 0 }
        }
      ]
    },
    studio: {
      id: 'studio',
      name: 'Sân Khấu PK',
      subtitle: '2 làn song song • Tường sân khấu cố định',
      theme: {
        grassA: '#211c30',
        grassB: '#1a1627',
        gridLine: 'rgba(182, 109, 255, 0.09)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FE2C55'
      },
      obstacles: [
        { x: 5, y: 4 },
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 12, y: 4 },
        { x: 12, y: 5 },
        { x: 12, y: 6 }
      ],
      routes: [
        {
          id: 'top',
          label: 'Làn Trên',
          color: '#25F4EE',
          spawns: [{ x: 0, y: 2 }],
          exits: [{ x: 17, y: 2 }],
          previewStart: { x: 0, y: 2 }
        },
        {
          id: 'bottom',
          label: 'Làn Dưới',
          color: '#FE2C55',
          spawns: [{ x: 0, y: 8 }],
          exits: [{ x: 17, y: 8 }],
          previewStart: { x: 0, y: 8 }
        }
      ]
    },
    portal: {
      id: 'portal',
      name: 'Cổng Dịch Chuyển',
      subtitle: '2 cặp cổng A/B nối mê cung liên hoàn',
      dlc: 'cyber_expansion',
      theme: {
        grassA: '#162442',
        grassB: '#121d36',
        gridLine: 'rgba(37, 244, 238, 0.1)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FE2C55'
      },
      obstacles: [
        { x: 8, y: 3 },
        { x: 8, y: 5 },
        { x: 8, y: 7 },
        { x: 9, y: 5 }
      ],
      portals: [
        { id: 'A', from: { x: 4, y: 5 }, to: { x: 11, y: 2 }, color: '#25F4EE' },
        { id: 'B', from: { x: 5, y: 8 }, to: { x: 12, y: 8 }, color: '#B66DFF' }
      ],
      routes: [
        {
          id: 'main',
          label: 'Làn Dịch Chuyển',
          color: '#25F4EE',
          spawns: [{ x: 0, y: 5 }],
          exits: [{ x: 17, y: 5 }],
          previewStart: { x: 0, y: 5 }
        }
      ]
    },
    lava: {
      id: 'lava',
      name: 'Vực Nham Thạch',
      subtitle: '6 Ô Tăng Lực (+30% DMG / +15% tầm)',
      dlc: 'cyber_expansion',
      theme: {
        grassA: '#33221f',
        grassB: '#2b1c19',
        gridLine: 'rgba(255, 140, 60, 0.1)',
        spawnGlow: '#FFD166',
        exitGlow: '#FE2C55'
      },
      obstacles: [
        { x: 4, y: 3 },
        { x: 4, y: 7 },
        { x: 7, y: 2 },
        { x: 7, y: 8 },
        { x: 10, y: 2 },
        { x: 10, y: 8 },
        { x: 13, y: 3 },
        { x: 13, y: 7 }
      ],
      buffTiles: [
        { x: 5, y: 5, dmgMult: 1.3, rangeMult: 1.15 },
        { x: 8, y: 3, dmgMult: 1.3, rangeMult: 1.15 },
        { x: 8, y: 7, dmgMult: 1.3, rangeMult: 1.15 },
        { x: 9, y: 3, dmgMult: 1.3, rangeMult: 1.15 },
        { x: 9, y: 7, dmgMult: 1.3, rangeMult: 1.15 },
        { x: 12, y: 5, dmgMult: 1.3, rangeMult: 1.15 }
      ],
      routes: [
        {
          id: 'horizontal',
          label: 'Làn Ngang',
          color: '#FFD166',
          spawns: [{ x: 0, y: 5 }],
          exits: [{ x: 17, y: 5 }],
          previewStart: { x: 0, y: 5 }
        },
        {
          id: 'vertical',
          label: 'Làn Dọc',
          color: '#FE2C55',
          spawns: [{ x: 8, y: 0 }, { x: 9, y: 0 }],
          exits: [{ x: 8, y: 10 }, { x: 9, y: 10 }],
          previewStart: { x: 8, y: 0 }
        }
      ]
    },
    citadel: {
      id: 'citadel',
      name: 'Tứ Trụ Vây Hãm',
      subtitle: '4 cổng vây tâm • 4 Ô Tăng Lực +20%',
      dlc: 'mythic_arsenal',
      theme: {
        grassA: '#17223a',
        grassB: '#121b2f',
        gridLine: 'rgba(255, 209, 102, 0.1)',
        spawnGlow: '#25F4EE',
        exitGlow: '#FFD166'
      },
      obstacles: [
        { x: 5, y: 3 },
        { x: 12, y: 3 },
        { x: 5, y: 7 },
        { x: 12, y: 7 }
      ],
      buffTiles: [
        { x: 6, y: 5, dmgMult: 1.2, rangeMult: 1.15 },
        { x: 11, y: 5, dmgMult: 1.2, rangeMult: 1.15 },
        { x: 8, y: 3, dmgMult: 1.2, rangeMult: 1.15 },
        { x: 9, y: 7, dmgMult: 1.2, rangeMult: 1.15 }
      ],
      routes: [
        {
          id: 'west',
          label: 'Hướng Tây',
          color: '#25F4EE',
          spawns: [{ x: 0, y: 5 }],
          exits: [{ x: 8, y: 5 }, { x: 9, y: 5 }],
          previewStart: { x: 0, y: 5 }
        },
        {
          id: 'east',
          label: 'Hướng Đông',
          color: '#FE2C55',
          spawns: [{ x: 17, y: 5 }],
          exits: [{ x: 8, y: 5 }, { x: 9, y: 5 }],
          previewStart: { x: 17, y: 5 }
        },
        {
          id: 'north',
          label: 'Hướng Bắc',
          color: '#FFD166',
          spawns: [{ x: 8, y: 0 }, { x: 9, y: 0 }],
          exits: [{ x: 8, y: 5 }, { x: 9, y: 5 }],
          previewStart: { x: 8, y: 0 }
        },
        {
          id: 'south',
          label: 'Hướng Nam',
          color: '#B66DFF',
          spawns: [{ x: 8, y: 10 }, { x: 9, y: 10 }],
          exits: [{ x: 8, y: 5 }, { x: 9, y: 5 }],
          previewStart: { x: 9, y: 10 }
        }
      ]
    },
    colosseum: {
      id: 'colosseum',
      name: 'Đấu Trường Huyền Thoại',
      subtitle: '2 làn hội tụ • 3 Bệ Vô Địch +25%',
      dlc: 'boss_rush',
      startCoins: 120,
      theme: {
        grassA: '#2a1824',
        grassB: '#21131d',
        gridLine: 'rgba(255, 85, 0, 0.1)',
        spawnGlow: '#FF5500',
        exitGlow: '#5CE1E6'
      },
      obstacles: [
        { x: 5, y: 4 },
        { x: 5, y: 6 },
        { x: 10, y: 2 },
        { x: 10, y: 8 },
        { x: 13, y: 5 }
      ],
      buffTiles: [
        { x: 7, y: 5, dmgMult: 1.25, rangeMult: 1.15 },
        { x: 11, y: 4, dmgMult: 1.25, rangeMult: 1.15 },
        { x: 11, y: 6, dmgMult: 1.25, rangeMult: 1.15 }
      ],
      routes: [
        {
          id: 'upper',
          label: 'Cánh Trên',
          color: '#FF5500',
          spawns: [{ x: 0, y: 1 }, { x: 0, y: 2 }],
          exits: [{ x: 17, y: 5 }],
          previewStart: { x: 0, y: 1 }
        },
        {
          id: 'lower',
          label: 'Cánh Dưới',
          color: '#5CE1E6',
          spawns: [{ x: 0, y: 8 }, { x: 0, y: 9 }],
          exits: [{ x: 17, y: 5 }],
          previewStart: { x: 0, y: 9 }
        }
      ]
    }
  };

  const MAP_ORDER = ['grasslands', 'crossroads', 'studio', 'portal', 'lava', 'citadel', 'colosseum'];

  const TOWERS = {
    rose: {
      id: 'rose',
      name: 'Hoa Hồng',
      giftLabel: '1 Xu',
      role: 'Liên thanh • Chỉ bộ',
      hotkey: '1',
      accent: '#FE2C55',
      canTargetGround: true,
      canTargetAir: false,
      projectileType: 'petal',
      levels: [
        {
          tierName: 'Hoa Hồng',
          cost: 10,
          damage: 13,
          fireRate: 2.8,
          range: 2.45,
          projectileSpeed: 540,
          splash: 0
        },
        {
          tierName: 'Bó Hoa Hồng',
          cost: 15,
          damage: 24,
          fireRate: 3.3,
          range: 2.75,
          projectileSpeed: 580,
          splash: 0
        },
        {
          tierName: 'Gấu Hoa Hồng',
          cost: 25,
          damage: 42,
          fireRate: 4.0,
          range: 3.05,
          projectileSpeed: 640,
          splash: 0
        },
        {
          tierName: 'Nữ Hoàng Hoa Hồng',
          cost: 90,
          damage: 78,
          fireRate: 4.8,
          range: 3.45,
          projectileSpeed: 720,
          splash: 0.65,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    icecream: {
      id: 'icecream',
      name: 'Kem Ốc Quế',
      giftLabel: '1 Xu',
      role: 'Làm chậm • Chỉ bộ',
      hotkey: '2',
      accent: '#25F4EE',
      canTargetGround: true,
      canTargetAir: false,
      projectileType: 'frost',
      levels: [
        {
          tierName: 'Kem Ốc Quế',
          cost: 20,
          damage: 8,
          fireRate: 1.2,
          range: 2.35,
          projectileSpeed: 400,
          slowFactor: 0.62,
          slowDuration: 2.2,
          splash: 0
        },
        {
          tierName: 'Kem Tuyết',
          cost: 25,
          damage: 15,
          fireRate: 1.4,
          range: 2.65,
          projectileSpeed: 430,
          slowFactor: 0.52,
          slowDuration: 2.5,
          splash: 0
        },
        {
          tierName: 'Bông Tuyết Băng',
          cost: 40,
          damage: 26,
          fireRate: 1.65,
          range: 2.95,
          projectileSpeed: 470,
          slowFactor: 0.42,
          slowDuration: 2.8,
          splash: 0.9
        },
        {
          tierName: 'Băng Hoàng Cực Quang',
          cost: 95,
          damage: 48,
          fireRate: 1.9,
          range: 3.35,
          projectileSpeed: 520,
          slowFactor: 0.30,
          slowDuration: 3.4,
          splash: 1.25,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    fireworks: {
      id: 'fireworks',
      name: 'Pháo Hoa',
      giftLabel: '1,099 Xu',
      role: 'Nổ lan • Bộ + Bay',
      hotkey: '3',
      accent: '#FFB800',
      canTargetGround: true,
      canTargetAir: true,
      projectileType: 'rocket',
      levels: [
        {
          tierName: 'Pháo Hoa',
          cost: 35,
          damage: 45,
          fireRate: 0.78,
          range: 3.2,
          projectileSpeed: 370,
          splash: 1.15
        },
        {
          tierName: 'Tên Lửa Pháo Hoa',
          cost: 45,
          damage: 84,
          fireRate: 0.88,
          range: 3.6,
          projectileSpeed: 410,
          splash: 1.35
        },
        {
          tierName: 'Pháo Hoa Dubai',
          cost: 65,
          damage: 145,
          fireRate: 1.02,
          range: 4.1,
          projectileSpeed: 450,
          splash: 1.6
        },
        {
          tierName: 'Siêu Pháo Hoàng Gia',
          cost: 135,
          damage: 255,
          fireRate: 1.18,
          range: 4.6,
          projectileSpeed: 500,
          splash: 2.05,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    galaxy: {
      id: 'galaxy',
      name: 'Ngân Hà',
      giftLabel: '1,000 Xu',
      role: 'Sét cao • Bộ + Bay',
      hotkey: '4',
      accent: '#B66DFF',
      canTargetGround: true,
      canTargetAir: true,
      projectileType: 'lightning',
      levels: [
        {
          tierName: 'Ngân Hà',
          cost: 70,
          damage: 70,
          fireRate: 1.15,
          range: 2.85,
          chainCount: 0,
          chainRange: 0
        },
        {
          tierName: 'Liên Sao Interstellar',
          cost: 80,
          damage: 135,
          fireRate: 1.3,
          range: 3.25,
          chainCount: 0,
          chainRange: 0
        },
        {
          tierName: 'Siêu Vũ Trụ+',
          cost: 120,
          damage: 235,
          fireRate: 1.5,
          range: 3.65,
          chainCount: 1,
          chainRange: 2.2
        },
        {
          tierName: 'Thiên Hà Vô Cực',
          cost: 190,
          damage: 410,
          fireRate: 1.72,
          range: 4.1,
          chainCount: 3,
          chainRange: 2.8,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    laser: {
      id: 'laser',
      name: 'Laser Xuyên',
      giftLabel: 'DLC',
      role: 'Tia xuyên hàng • Bộ + Bay',
      hotkey: '5',
      dlc: 'cyber_expansion',
      accent: '#00F5D4',
      canTargetGround: true,
      canTargetAir: true,
      projectileType: 'laser',
      levels: [
        {
          tierName: 'Tia Laser',
          cost: 55,
          damage: 42,
          fireRate: 1.05,
          range: 3.3,
          beamWidth: 20
        },
        {
          tierName: 'Pháo Quang Tử',
          cost: 70,
          damage: 78,
          fireRate: 1.2,
          range: 3.7,
          beamWidth: 24
        },
        {
          tierName: 'Siêu Tia Hủy Diệt',
          cost: 110,
          damage: 138,
          fireRate: 1.38,
          range: 4.15,
          beamWidth: 28
        },
        {
          tierName: 'Thần Quang Không Gian',
          cost: 175,
          damage: 240,
          fireRate: 1.55,
          range: 4.6,
          beamWidth: 34,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    blackhole: {
      id: 'blackhole',
      name: 'Hố Đen',
      giftLabel: 'DLC',
      role: 'Hút gom & chậm • Bộ + Bay',
      hotkey: '6',
      dlc: 'cyber_expansion',
      accent: '#FF4DFF',
      canTargetGround: true,
      canTargetAir: true,
      projectileType: 'blackhole',
      levels: [
        {
          tierName: 'Hố Đen Mini',
          cost: 65,
          damage: 24,
          fireRate: 0.65,
          range: 2.9,
          projectileSpeed: 320,
          splash: 1.45,
          pullStrength: 34,
          slowFactor: 0.55,
          slowDuration: 2.2
        },
        {
          tierName: 'Lỗ Đen Hấp Dẫn',
          cost: 85,
          damage: 44,
          fireRate: 0.72,
          range: 3.25,
          projectileSpeed: 350,
          splash: 1.75,
          pullStrength: 46,
          slowFactor: 0.45,
          slowDuration: 2.6
        },
        {
          tierName: 'Kỳ Dị Vũ Trụ',
          cost: 125,
          damage: 78,
          fireRate: 0.82,
          range: 3.65,
          projectileSpeed: 380,
          splash: 2.05,
          pullStrength: 58,
          slowFactor: 0.36,
          slowDuration: 3.0
        },
        {
          tierName: 'Hố Đen Đế Vương',
          cost: 195,
          damage: 135,
          fireRate: 0.94,
          range: 4.05,
          projectileSpeed: 420,
          splash: 2.4,
          pullStrength: 74,
          slowFactor: 0.28,
          slowDuration: 3.5,
          dlc: 'mythic_arsenal'
        }
      ]
    },
    sonic: {
      id: 'sonic',
      name: 'Sóng Âm',
      giftLabel: 'DLC',
      role: 'Buff tốc/tầm trụ',
      hotkey: '7',
      dlc: 'mythic_arsenal',
      accent: '#FFD166',
      canTargetGround: false,
      canTargetAir: false,
      projectileType: 'aura',
      levels: [
        {
          tierName: 'Loa Sóng Âm',
          cost: 45,
          damage: 0,
          fireRate: 0,
          range: 2.2,
          auraFireRateMult: 1.2,
          auraRangeMult: 1.1,
          auraDmgMult: 1.0
        },
        {
          tierName: 'Tháp Khuếch Đại',
          cost: 60,
          damage: 0,
          fireRate: 0,
          range: 2.6,
          auraFireRateMult: 1.3,
          auraRangeMult: 1.15,
          auraDmgMult: 1.0
        },
        {
          tierName: 'Đài Siêu Âm',
          cost: 95,
          damage: 0,
          fireRate: 0,
          range: 3.0,
          auraFireRateMult: 1.42,
          auraRangeMult: 1.2,
          auraDmgMult: 1.12
        },
        {
          tierName: 'Cộng Hưởng Thần Thoại',
          cost: 160,
          damage: 0,
          fireRate: 0,
          range: 3.4,
          auraFireRateMult: 1.55,
          auraRangeMult: 1.25,
          auraDmgMult: 1.22,
          dlc: 'mythic_arsenal'
        }
      ]
    }
  };

  const TOWER_ORDER = ['rose', 'icecream', 'fireworks', 'galaxy', 'laser', 'blackhole', 'sonic'];

  const ENEMIES = {
    piggy: {
      id: 'piggy',
      name: 'Heo Hồng',
      giftCost: '10 Xu',
      role: 'Bộ binh cơ bản',
      flying: false,
      isBoss: false,
      hp: 58,
      speed: 78, // px per sec
      reward: 2,
      score: 10,
      livesCost: 1,
      radius: 15,
      color: '#FF7EB6'
    },
    corgi: {
      id: 'corgi',
      name: 'Chó Corgi',
      giftCost: '299 Xu',
      role: 'Chạy siêu nhanh',
      flying: false,
      isBoss: false,
      hp: 46,
      speed: 132,
      reward: 3,
      score: 15,
      livesCost: 1,
      radius: 15,
      color: '#FFA94D'
    },
    panda: {
      id: 'panda',
      name: 'Gấu Trúc',
      giftCost: '500 Xu',
      role: 'Giáp dày',
      flying: false,
      isBoss: false,
      hp: 155,
      speed: 62,
      reward: 5,
      score: 25,
      livesCost: 1,
      radius: 17,
      color: '#E6EDF3'
    },
    sportscar: {
      id: 'sportscar',
      name: 'Siêu Xe',
      giftCost: '7,000 Xu',
      role: 'Xe bọc thép nặng',
      flying: false,
      isBoss: false,
      hp: 360,
      speed: 70,
      reward: 10,
      score: 50,
      livesCost: 2,
      radius: 19,
      color: '#FE2C55'
    },
    ufo: {
      id: 'ufo',
      name: 'Đĩa Bay UFO',
      giftCost: '1,999 Xu',
      role: 'Bay thẳng xuyên mê cung',
      flying: true,
      isBoss: false,
      hp: 115,
      speed: 96,
      reward: 8,
      score: 40,
      livesCost: 1,
      radius: 17,
      color: '#25F4EE'
    },
    whale: {
      id: 'whale',
      name: 'Cá Voi Bay',
      giftCost: '2,150 Xu',
      role: 'Bay hạng nặng',
      flying: true,
      isBoss: false,
      hp: 320,
      speed: 64,
      reward: 14,
      score: 70,
      livesCost: 2,
      radius: 20,
      color: '#4CC9F0'
    },
    lion: {
      id: 'lion',
      name: 'Sư Tử',
      giftCost: '29,999 Xu',
      role: 'Boss Bộ Binh',
      flying: false,
      isBoss: true,
      bannerTitle: 'SƯ TỬ ĐÃ XUẤT HIỆN!',
      bannerSub: 'Quà khủng 29,999 Xu • Boss Wave',
      hp: 1550,
      speed: 52,
      reward: 65,
      score: 300,
      livesCost: 5,
      radius: 22,
      color: '#FFB703'
    },
    universe: {
      id: 'universe',
      name: 'Vũ Trụ Neon',
      giftCost: '44,999 Xu',
      role: 'Mega Boss Bay',
      flying: true,
      isBoss: true,
      bannerTitle: 'VŨ TRỤ NEON ĐỔ BỘ!',
      bannerSub: 'Siêu phẩm 44,999 Xu • Mega Boss Bay',
      hp: 3200,
      speed: 48,
      reward: 130,
      score: 800,
      livesCost: 10,
      radius: 24,
      color: '#B66DFF'
    },
    firedragon: {
      id: 'firedragon',
      name: 'Rồng Lửa Neon',
      giftCost: '59,999 Xu',
      role: 'Boss Bộ • Choáng trụ',
      flying: false,
      isBoss: true,
      skill: 'flame_stun',
      bannerTitle: 'RỒNG LỬA NEON XUẤT TRẬN!',
      bannerSub: 'Kỹ năng Bão Lửa làm choáng trụ gần!',
      hp: 2400,
      speed: 56,
      reward: 110,
      score: 500,
      livesCost: 6,
      radius: 23,
      color: '#FF5500'
    },
    icephoenix: {
      id: 'icephoenix',
      name: 'Phượng Hoàng Băng',
      giftCost: '79,999 Xu',
      role: 'Boss Bay • Giáp Băng',
      flying: true,
      isBoss: true,
      skill: 'frost_shield',
      bannerTitle: 'PHƯỢNG HOÀNG BĂNG GIÁNG LÂM!',
      bannerSub: 'Tạo Giáp Băng & triệu hồi phi đội UFO!',
      hp: 3800,
      speed: 52,
      reward: 160,
      score: 1000,
      livesCost: 10,
      radius: 24,
      color: '#5CE1E6'
    }
  };

  const ENEMY_ORDER = [
    'piggy',
    'corgi',
    'panda',
    'sportscar',
    'ufo',
    'whale',
    'lion',
    'universe',
    'firedragon',
    'icephoenix'
  ];

  // 30 handcrafted waves introducing each gift unit progressively
  const WAVES = [
    // 1 - 5: Ground basics
    { groups: [{ type: 'piggy', count: 8, interval: 0.9 }] },
    { groups: [{ type: 'piggy', count: 12, interval: 0.78 }] },
    { groups: [{ type: 'corgi', count: 8, interval: 0.65 }, { type: 'piggy', count: 6, interval: 0.75 }] },
    { groups: [{ type: 'piggy', count: 10, interval: 0.7 }, { type: 'corgi', count: 10, interval: 0.55 }] },
    { groups: [{ type: 'panda', count: 6, interval: 1.05 }, { type: 'piggy', count: 10, interval: 0.65 }] },

    // 6 - 10: Air intro, Sports Car, First Boss Lion
    { groups: [{ type: 'corgi', count: 14, interval: 0.5 }, { type: 'panda', count: 6, interval: 0.95 }] },
    { groups: [{ type: 'ufo', count: 6, interval: 1.1 }, { type: 'piggy', count: 10, interval: 0.65 }] },
    { groups: [{ type: 'panda', count: 10, interval: 0.85 }, { type: 'corgi', count: 10, interval: 0.52 }] },
    { groups: [{ type: 'sportscar', count: 5, interval: 1.25 }, { type: 'ufo', count: 6, interval: 0.95 }] },
    {
      bossBanner: 'lion',
      groups: [
        { type: 'piggy', count: 8, interval: 0.65 },
        { type: 'lion', count: 1, interval: 1.5 },
        { type: 'corgi', count: 8, interval: 0.55 }
      ]
    },

    // 11 - 15: Whale air heavy + mixed pressure
    { groups: [{ type: 'corgi', count: 18, interval: 0.42 }, { type: 'panda', count: 8, interval: 0.85 }] },
    { groups: [{ type: 'ufo', count: 10, interval: 0.85 }, { type: 'sportscar', count: 6, interval: 1.15 }] },
    { groups: [{ type: 'whale', count: 4, interval: 1.5 }, { type: 'piggy', count: 14, interval: 0.55 }] },
    { groups: [{ type: 'panda', count: 12, interval: 0.75 }, { type: 'sportscar', count: 7, interval: 1.1 }] },
    { groups: [{ type: 'ufo', count: 10, interval: 0.75 }, { type: 'whale', count: 5, interval: 1.35 }, { type: 'corgi', count: 12, interval: 0.45 }] },

    // 16 - 20: Heavy armor & Boss Lion wave 20
    { groups: [{ type: 'sportscar', count: 10, interval: 1.0 }, { type: 'panda', count: 12, interval: 0.7 }] },
    { groups: [{ type: 'corgi', count: 24, interval: 0.36 }, { type: 'ufo', count: 10, interval: 0.75 }] },
    { groups: [{ type: 'whale', count: 7, interval: 1.25 }, { type: 'sportscar', count: 8, interval: 1.0 }] },
    { groups: [{ type: 'panda', count: 16, interval: 0.65 }, { type: 'ufo', count: 12, interval: 0.7 }, { type: 'sportscar', count: 8, interval: 0.95 }] },
    {
      bossBanner: 'lion',
      groups: [
        { type: 'panda', count: 10, interval: 0.7 },
        { type: 'lion', count: 2, interval: 2.2 },
        { type: 'whale', count: 4, interval: 1.3 }
      ]
    },

    // 21 - 29: High-intensity mixed waves
    { groups: [{ type: 'corgi', count: 28, interval: 0.32 }, { type: 'sportscar', count: 10, interval: 0.9 }] },
    { groups: [{ type: 'ufo', count: 16, interval: 0.6 }, { type: 'whale', count: 8, interval: 1.15 }] },
    { groups: [{ type: 'sportscar', count: 14, interval: 0.85 }, { type: 'panda', count: 16, interval: 0.6 }] },
    { groups: [{ type: 'whale', count: 10, interval: 1.05 }, { type: 'corgi', count: 24, interval: 0.34 }] },
    {
      bossBanner: 'lion',
      groups: [
        { type: 'lion', count: 2, interval: 2.0 },
        { type: 'ufo', count: 14, interval: 0.62 },
        { type: 'sportscar', count: 10, interval: 0.9 }
      ]
    },
    { groups: [{ type: 'panda', count: 22, interval: 0.52 }, { type: 'whale', count: 10, interval: 1.0 }] },
    { groups: [{ type: 'sportscar', count: 16, interval: 0.8 }, { type: 'ufo', count: 16, interval: 0.58 }] },
    { groups: [{ type: 'corgi', count: 32, interval: 0.28 }, { type: 'whale', count: 12, interval: 0.95 }] },
    { groups: [{ type: 'sportscar', count: 16, interval: 0.75 }, { type: 'lion', count: 2, interval: 2.2 }, { type: 'ufo', count: 14, interval: 0.55 }] },

    // 30: Grand Finale - Neon Universe Mega Boss
    {
      bossBanner: 'universe',
      groups: [
        { type: 'sportscar', count: 12, interval: 0.78 },
        { type: 'whale', count: 8, interval: 1.0 },
        { type: 'universe', count: 1, interval: 2.0 },
        { type: 'ufo', count: 12, interval: 0.55 }
      ]
    }
  ];

  const BOSS_RUSH_WAVES = [
    {
      bossBanner: 'lion',
      groups: [{ type: 'lion', count: 1, interval: 2.0 }, { type: 'corgi', count: 8, interval: 0.55 }]
    },
    {
      bossBanner: 'lion',
      groups: [{ type: 'lion', count: 2, interval: 2.4 }, { type: 'panda', count: 6, interval: 0.8 }]
    },
    {
      bossBanner: 'firedragon',
      groups: [{ type: 'firedragon', count: 1, interval: 2.2 }, { type: 'sportscar', count: 6, interval: 0.9 }]
    },
    {
      bossBanner: 'universe',
      groups: [{ type: 'universe', count: 1, interval: 2.2 }, { type: 'ufo', count: 8, interval: 0.65 }]
    },
    {
      bossBanner: 'icephoenix',
      groups: [{ type: 'icephoenix', count: 1, interval: 2.4 }, { type: 'whale', count: 5, interval: 1.1 }]
    },
    {
      bossBanner: 'firedragon',
      groups: [{ type: 'lion', count: 2, interval: 1.9 }, { type: 'firedragon', count: 1, interval: 2.2 }]
    },
    {
      bossBanner: 'universe',
      groups: [{ type: 'firedragon', count: 1, interval: 2.0 }, { type: 'universe', count: 1, interval: 2.4 }, { type: 'ufo', count: 10, interval: 0.5 }]
    },
    {
      bossBanner: 'icephoenix',
      groups: [{ type: 'lion', count: 2, interval: 1.8 }, { type: 'icephoenix', count: 1, interval: 2.4 }, { type: 'sportscar', count: 8, interval: 0.75 }]
    },
    {
      bossBanner: 'icephoenix',
      groups: [{ type: 'firedragon', count: 2, interval: 2.2 }, { type: 'universe', count: 1, interval: 2.2 }, { type: 'icephoenix', count: 1, interval: 2.5 }]
    },
    {
      bossBanner: 'icephoenix',
      groups: [
        { type: 'lion', count: 2, interval: 1.8 },
        { type: 'firedragon', count: 2, interval: 2.1 },
        { type: 'universe', count: 1, interval: 2.2 },
        { type: 'icephoenix', count: 2, interval: 2.6 }
      ]
    }
  ];

  function getHpMultiplier(waveNumber, mode) {
    if (mode === 'bossrush') {
      return 1 + Math.max(0, waveNumber - 1) * 0.24;
    }
    if (waveNumber <= 1) return 1;
    if (waveNumber <= 30) {
      return 1 + (waveNumber - 1) * 0.17 + Math.pow(Math.max(0, waveNumber - 8), 1.45) * 0.045;
    }
    const base30 = 1 + 29 * 0.17 + Math.pow(22, 1.45) * 0.045;
    return base30 * Math.pow(1.13, waveNumber - 30);
  }

  function getWaveDefinition(waveNumber, mode) {
    if (mode === 'bossrush') {
      if (waveNumber <= BOSS_RUSH_WAVES.length) {
        return BOSS_RUSH_WAVES[waveNumber - 1];
      }
      const extra = waveNumber - BOSS_RUSH_WAVES.length;
      return {
        bossBanner: extra % 2 === 0 ? 'icephoenix' : 'firedragon',
        groups: [
          { type: 'lion', count: 2 + Math.floor(extra / 2), interval: 1.7 },
          { type: 'firedragon', count: 1 + Math.floor(extra / 2), interval: 2.0 },
          { type: 'universe', count: 1 + Math.floor(extra / 3), interval: 2.2 },
          { type: 'icephoenix', count: 1 + Math.floor(extra / 3), interval: 2.4 }
        ]
      };
    }
    if (waveNumber <= WAVES.length) {
      return WAVES[waveNumber - 1];
    }
    // Endless procedural scaling past wave 30
    const extra = waveNumber - 30;
    const isIcePhoenixWave = waveNumber % 20 === 0;
    const isUniverseWave = !isIcePhoenixWave && waveNumber % 10 === 0;
    const isFireDragonWave = !isIcePhoenixWave && !isUniverseWave && waveNumber % 5 === 0 && (waveNumber / 5) % 2 === 1;
    const groups = [
      { type: 'corgi', count: Math.min(40, 18 + extra * 2), interval: Math.max(0.24, 0.35 - extra * 0.005) },
      { type: 'sportscar', count: Math.min(28, 12 + extra), interval: Math.max(0.55, 0.78 - extra * 0.01) },
      { type: 'ufo', count: Math.min(26, 12 + extra), interval: Math.max(0.42, 0.58 - extra * 0.008) },
      { type: 'whale', count: Math.min(20, 8 + Math.floor(extra * 0.7)), interval: Math.max(0.75, 1.0 - extra * 0.01) }
    ];
    if (isIcePhoenixWave) {
      groups.push({ type: 'icephoenix', count: 1 + Math.floor(extra / 20), interval: 2.5 });
      return { bossBanner: 'icephoenix', groups };
    }
    if (isFireDragonWave) {
      groups.push({ type: 'firedragon', count: 1 + Math.floor(extra / 15), interval: 2.2 });
      return { bossBanner: 'firedragon', groups };
    }
    if (isUniverseWave) {
      groups.push({ type: 'universe', count: 1 + Math.floor(extra / 20), interval: 2.4 });
      return { bossBanner: 'universe', groups };
    }
    return { groups };
  }

  TFR.GRID = GRID;
  TFR.ECONOMY = ECONOMY;
  TFR.THEMES = THEMES;
  TFR.DIFFICULTIES = DIFFICULTIES;
  TFR.DIFFICULTY_ORDER = DIFFICULTY_ORDER;
  TFR.MAPS = MAPS;
  TFR.MAP_ORDER = MAP_ORDER;
  TFR.TOWERS = TOWERS;
  TFR.TOWER_ORDER = TOWER_ORDER;
  TFR.ENEMIES = ENEMIES;
  TFR.ENEMY_ORDER = ENEMY_ORDER;
  TFR.WAVES = WAVES;
  TFR.BOSS_RUSH_WAVES = BOSS_RUSH_WAVES;
  TFR.getHpMultiplier = getHpMultiplier;
  TFR.getWaveDefinition = getWaveDefinition;
})(typeof window !== 'undefined' ? window : globalThis);
