window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  /*
   * V12.2 HARDCORE TACTICAL STAGES (24x14 Orthogonal Grid)
   * Tight economy, lower core HP, escalating speed & boss threats!
   */
  const STAGES = [
    {
      id: 'STAGE_1',
      order: 1,
      name: '초록 평원 요새',
      difficulty: 'STANDARD',
      diffLabel: '표준',
      diffClass: 'diff-easy',
      totalWaves: 15,
      endless: false,
      startGold: 175,
      coreHp: 15,
      waveGems: 2,
      firstClearGems: 90,
      repeatClearGems: 12,
      clearCoins: 400,
      chestCards: 6,
      desc: '방심하면 5웨이브 타이탄에 뚫립니다! 냉기 둔화와 코너 배치, 타겟 우선순위 설정이 필수입니다.',
      theme: {
        grassA: '#1f513b',
        grassB: '#256046',
        pathA: '#b88a55',
        pathB: '#a67945',
        pathBorder: '#6b4723',
        accent: '#4ade80',
        propType: 'TREE'
      },
      waypoints: [
        [0, 3], [6, 3], [6, 10], [13, 10], [13, 3], [19, 3], [19, 9], [23, 9]
      ],
      props: [
        [2, 1], [4, 6], [9, 2], [10, 6], [16, 7], [21, 2], [2, 11], [15, 12]
      ]
    },
    {
      id: 'STAGE_2',
      order: 2,
      name: '픽셀 지하묘지',
      difficulty: 'HARD',
      diffLabel: '어려움',
      diffClass: 'diff-normal',
      totalWaves: 20,
      endless: false,
      startGold: 205,
      coreHp: 12,
      waveGems: 3,
      firstClearGems: 140,
      repeatClearGems: 18,
      clearCoins: 750,
      chestCards: 9,
      desc: '광역 힐을 뿌리는 네크로와 둔화 저항 골렘이 쏟아집니다. 카드 승급(Lv.2+)과 방어 관통·시너지 필수!',
      theme: {
        grassA: '#22283a',
        grassB: '#2a3147',
        pathA: '#555d73',
        pathB: '#485063',
        pathBorder: '#1b202e',
        accent: '#818cf8',
        propType: 'TOMB'
      },
      waypoints: [
        [0, 11], [4, 11], [4, 2], [11, 2], [11, 11], [17, 11], [17, 5], [23, 5]
      ],
      props: [
        [1, 3], [7, 6], [8, 9], [14, 3], [14, 7], [20, 2], [20, 10], [2, 7]
      ]
    },
    {
      id: 'STAGE_3',
      order: 3,
      name: '용암 협곡 관문',
      difficulty: 'NIGHTMARE',
      diffLabel: '악몽',
      diffClass: 'diff-hard',
      totalWaves: 25,
      endless: false,
      startGold: 245,
      coreHp: 10,
      waveGems: 4,
      firstClearGems: 220,
      repeatClearGems: 28,
      clearCoins: 1300,
      chestCards: 13,
      desc: '초당 체력을 재생하는 공허의 황제(더블 보스) 강림! 전설·신화 에이스 + 오라 버프 + 증강 빌드가 시험받습니다.',
      theme: {
        grassA: '#3a1a1a',
        grassB: '#47201e',
        pathA: '#7a3826',
        pathB: '#642c1d',
        pathBorder: '#f97316',
        accent: '#fb923c',
        propType: 'CRYSTAL'
      },
      waypoints: [
        [0, 2], [9, 2], [9, 6], [3, 6], [3, 11], [15, 11], [15, 4], [21, 4], [21, 10], [23, 10]
      ],
      props: [
        [12, 2], [6, 8], [11, 8], [18, 7], [18, 12], [1, 8], [13, 1]
      ]
    },
    {
      id: 'STAGE_4',
      order: 4,
      name: '무한 차원 균열',
      difficulty: 'ENDLESS',
      diffLabel: '지옥 무한',
      diffClass: 'diff-endless',
      totalWaves: 999,
      endless: true,
      startGold: 290,
      coreHp: 15,
      waveGems: 4,
      firstClearGems: 0,
      repeatClearGems: 0,
      clearCoins: 0,
      chestCards: 0,
      desc: '웨이브마다 이동속도와 체력이 끝없이 폭증하는 극한 생존전. 5웨이브 보스 격파마다 +18💎 & +280🪙!',
      theme: {
        grassA: '#170f2c',
        grassB: '#20143b',
        pathA: '#4c1d95',
        pathB: '#3b0764',
        pathBorder: '#e879f9',
        accent: '#ec4899',
        propType: 'VOID'
      },
      waypoints: [
        [0, 7], [5, 7], [5, 2], [12, 2], [12, 11], [6, 11], [6, 9], [18, 9], [18, 3], [23, 3]
      ],
      props: [
        [2, 2], [2, 11], [9, 5], [15, 5], [15, 12], [21, 8], [21, 12]
      ]
    }
  ];

  function buildStageGridMeta(stage) {
    const blocked = new Set();
    const pathTiles = [];
    const wps = stage.waypoints;
    for (let i = 0; i < wps.length - 1; i++) {
      let [x1, y1] = wps[i];
      const [x2, y2] = wps[i + 1];
      const dx = Math.sign(x2 - x1);
      const dy = Math.sign(y2 - y1);
      while (true) {
        const key = `${x1},${y1}`;
        if (!blocked.has(key)) {
          blocked.add(key);
          pathTiles.push([x1, y1]);
        }
        if (x1 === x2 && y1 === y2) break;
        x1 += dx;
        y1 += dy;
      }
    }
    const propSet = new Set();
    for (const [px, py] of (stage.props || [])) {
      const k = `${px},${py}`;
      if (!blocked.has(k)) {
        blocked.add(k);
        propSet.add(k);
      }
    }
    return { blocked, pathTiles, propSet };
  }

  function generateWaveSpawns(stage, waveNum) {
    const spawns = [];
    const diffMult = stage.difficulty === 'STANDARD' ? 1.00
      : stage.difficulty === 'HARD' ? 1.28
      : stage.difficulty === 'NIGHTMARE' ? 1.56
      : 1.38;

    // Steeper HP curve + progressive Speed scaling (up to +36%)
    const hpScale = diffMult * (1 + (waveNum - 1) * 0.22 + Math.pow(Math.max(0, waveNum - 8), 1.52) * 0.082);
    const speedScale = 1 + Math.min(0.36, (waveNum - 1) * 0.015);
    const baseCount = Math.min(56, Math.floor(8 + waveNum * 2.1));
    const baseInterval = Math.max(0.20, 0.82 - waveNum * 0.025);

    const pushGroup = (type, count, interval, delay = 0) => {
      for (let i = 0; i < count; i++) {
        spawns.push({ type, hpScale, speedScale, delay: i === 0 ? delay : interval });
      }
    };

    if (waveNum === 1) {
      pushGroup('GOBLIN', baseCount, baseInterval);
    } else if (waveNum === 2) {
      pushGroup('GOBLIN', Math.ceil(baseCount * 0.7), baseInterval);
      pushGroup('BAT', Math.floor(baseCount * 0.35), baseInterval * 0.65, 0.6);
    } else if (waveNum <= 4) {
      pushGroup('GOBLIN', Math.ceil(baseCount * 0.45), baseInterval * 0.85);
      pushGroup('ORC', Math.max(2, waveNum), baseInterval * 1.05, 0.5);
      pushGroup('BAT', Math.ceil(baseCount * 0.45), baseInterval * 0.58, 0.6);
    } else if (waveNum % 5 === 0) {
      // Intense Boss Waves!
      const isEmperor = (waveNum >= 15 && stage.order >= 2) || (waveNum >= 15 && waveNum % 10 === 0) || (stage.order === 1 && waveNum === 15);
      const bossCount = waveNum >= 25 ? Math.min(3, Math.floor(waveNum / 12)) : (waveNum >= 20 && stage.order >= 3 ? 2 : 1);

      pushGroup(waveNum >= 10 ? 'ORC' : 'GOBLIN', Math.floor(baseCount * 0.48), baseInterval * 0.8);
      if (waveNum >= 10) {
        pushGroup('NECRO', Math.max(2, Math.floor(waveNum / 5)), 0.9, 0.7);
      }
      pushGroup(isEmperor ? 'EMPEROR' : 'TITAN', bossCount, 3.0, 0.9);
      pushGroup(waveNum >= 12 ? 'MAGMA' : 'GOLEM', Math.max(3, Math.floor(waveNum / 3)), baseInterval * 1.0, 0.8);
      pushGroup('BAT', Math.floor(baseCount * 0.35), baseInterval * 0.52, 1.0);
    } else {
      const pool = ['GOBLIN', 'BAT', 'ORC'];
      if (waveNum >= 6) pool.push('GOLEM');
      if (waveNum >= 7) pool.push('NECRO');
      if (waveNum >= 11) pool.push('MAGMA');

      let remaining = baseCount;
      let chunkIdx = 0;
      while (remaining > 0) {
        const pick = pool[(waveNum * 3 + chunkIdx * 5) % pool.length];
        const chunk = Math.min(remaining, Math.max(3, Math.floor(baseCount / 3)));
        const iv = pick === 'BAT' ? baseInterval * 0.56 : (pick === 'GOLEM' ? baseInterval * 1.15 : baseInterval * 0.9);
        pushGroup(pick, chunk, iv, chunkIdx === 0 ? 0 : 0.35);
        remaining -= chunk;
        chunkIdx += 1;
      }
    }
    return spawns;
  }

  function rollVictoryChest(stage) {
    const totalCards = stage.chestCards || 0;
    if (totalCards <= 0) return [];
    const pool = ns.CONFIG.TOWER_LIST.filter((t) => t.rarity === 'COMMON' || t.rarity === 'RARE' || (stage.order >= 2 && t.rarity === 'EPIC'));
    const map = {};
    for (let i = 0; i < totalCards; i++) {
      const r = Math.random();
      let rar = 'COMMON';
      if (stage.order >= 2 && r < 0.14) rar = 'EPIC';
      else if (r < 0.44) rar = 'RARE';
      const cands = pool.filter((t) => t.rarity === rar);
      const pick = cands[Math.floor(Math.random() * cands.length)] || pool[0];
      map[pick.id] = (map[pick.id] || 0) + 1;
    }
    return Object.entries(map).map(([id, count]) => ({ id, count }));
  }

  function getStageById(id) {
    return STAGES.find((s) => s.id === id) || STAGES[0];
  }

  ns.STAGES = {
    LIST: STAGES,
    getStageById,
    buildStageGridMeta,
    generateWaveSpawns,
    rollVictoryChest
  };
})(window.AetherV12);
