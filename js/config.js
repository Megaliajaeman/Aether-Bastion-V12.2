window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  const GRID = {
    COLS: 24,
    ROWS: 14,
    TILE: 40,
    WIDTH: 960,
    HEIGHT: 560,
    AUGMENT_INTERVAL: 3,
    MAX_BATTLE_LEVEL: 4,
    MAX_CARD_LEVEL: 8
  };

  // Clash Royale-style Card Leveling Curve:
  // Lv1->2: 10장, Lv2->3: 20장, Lv3->4: 40장, Lv4->5: 70장, Lv5->6: 100장, Lv6->7: 150장, Lv7->8(MAX): 200장
  const CARD_UPGRADE_REQ = {
    1: { cards: 10,  coins: 200 },
    2: { cards: 20,  coins: 500 },
    3: { cards: 40,  coins: 1000 },
    4: { cards: 70,  coins: 2000 },
    5: { cards: 100, coins: 3500 },
    6: { cards: 150, coins: 5500 },
    7: { cards: 200, coins: 8500 }
  };

  const RARITY_ORDER = ['MYTHIC', 'LEGENDARY', 'EPIC', 'RARE', 'COMMON'];

  // Strict subculture gacha rates + duplicate card shards
  const RARITIES = {
    COMMON:    { id: 'COMMON',    label: '일반', color: '#94a3b8', rate: 58.0, luckRate: 48.0, dupCards: 3, maxOverflowCoins: 150,  powerRank: 1 },
    RARE:      { id: 'RARE',      label: '희귀', color: '#38bdf8', rate: 28.0, luckRate: 30.0, dupCards: 2, maxOverflowCoins: 300,  powerRank: 2 },
    EPIC:      { id: 'EPIC',      label: '영웅', color: '#c084fc', rate: 11.0, luckRate: 16.0, dupCards: 2, maxOverflowCoins: 600,  powerRank: 3 },
    LEGENDARY: { id: 'LEGENDARY', label: '전설', color: '#facc15', rate: 2.5,  luckRate: 5.0,  dupCards: 1, maxOverflowCoins: 1500, powerRank: 4 },
    MYTHIC:    { id: 'MYTHIC',    label: '신화', color: '#ff3b7f', rate: 0.5,  luckRate: 1.0,  dupCards: 1, maxOverflowCoins: 4000, powerRank: 5 }
  };

  const TARGET_MODES = [
    { id: 'FIRST',  label: '선두 우선' },
    { id: 'STRONG', label: '최대 체력' },
    { id: 'LAST',   label: '최후미 우선' },
    { id: 'CLOSE',  label: '근접 우선' }
  ];

  /*
   * V12.2 HARDCORE TACTICAL REBALANCE (15 Towers)
   * - Tighter gold economy & steeper upgrade costs
   * - Common/Rare/Epic are mandatory for early survival, slow, armor-pierce, and debuffs
   * - Legendary/Mythic cost 275~430G: true mid/late-game carries rather than Wave 1 auto-wins
   */
  const TOWERS = {
    // ===== COMMON (3) =====
    GUARD: {
      id: 'GUARD',
      name: '보병 경비대',
      rarity: 'COMMON',
      role: '초반 가성비 소총수',
      quote: '"전선을 사수하라!"',
      cost: 60,
      upgradeCosts: [85, 160, 280],
      damage: 19,
      range: 138,
      fireRate: 1.65,
      projectileSpeed: 560,
      projectileColor: '#e2e8f0',
      attackType: 'SINGLE',
      sfx: 'shoot',
      desc: '가장 저렴하게 초반 웨이브를 버텨내는 요새 보병. 장갑 적에게는 약하므로 중반엔 지원 화력이 필요합니다.'
    },
    ARCHER: {
      id: 'ARCHER',
      name: '궁수 파수꾼',
      rarity: 'COMMON',
      role: '장거리 고속 치명타',
      quote: '"바람을 읽고 쏜다."',
      cost: 75,
      upgradeCosts: [105, 190, 320],
      damage: 16,
      range: 192,
      fireRate: 2.2,
      projectileSpeed: 680,
      projectileColor: '#fde047',
      attackType: 'SINGLE',
      critChance: 0.16,
      critMult: 1.85,
      sfx: 'shoot',
      desc: '넓은 사거리와 빠른 화살로 고속 박쥐 러시를 요격합니다 (치명타 16%).'
    },
    ENGINEER: {
      id: 'ENGINEER',
      name: '공병 포탑',
      rarity: 'COMMON',
      role: '초고속 탄막 기관포',
      quote: '"자동 포탑 전개 완료."',
      cost: 90,
      upgradeCosts: [120, 210, 350],
      damage: 12,
      range: 148,
      fireRate: 3.35,
      projectileSpeed: 640,
      projectileColor: '#fb923c',
      attackType: 'SINGLE',
      sfx: 'shoot',
      desc: '초당 3.35발 고속 탄막으로 경장갑 물량 웨이브를 갉아먹습니다.'
    },

    // ===== RARE (3) =====
    CRYO_MAGE: {
      id: 'CRYO_MAGE',
      name: '냉기 마도사',
      rarity: 'RARE',
      role: '광역 빙결 둔화 · 필수 CC',
      quote: '"얼어붙어라."',
      cost: 110,
      upgradeCosts: [140, 240, 390],
      damage: 18,
      range: 155,
      fireRate: 1.15,
      projectileSpeed: 480,
      projectileColor: '#38bdf8',
      attackType: 'SPLASH',
      splashRadius: 62,
      slowPct: 0.38,
      slowDur: 2.5,
      sfx: 'freeze',
      desc: '고난도 필수 CC! 적 무리를 38% 둔화시키며 테슬라 코일과 빙결 과부하(+50% 피해) 시너지 발동.'
    },
    MORTAR_SQUAD: {
      id: 'MORTAR_SQUAD',
      name: '박격포 분대',
      rarity: 'RARE',
      role: '초장거리 광역 포격',
      quote: '"좌표 확인, 포격 개시!"',
      cost: 140,
      upgradeCosts: [175, 290, 460],
      damage: 46,
      range: 250,
      fireRate: 0.62,
      projectileSpeed: 360,
      projectileColor: '#f97316',
      attackType: 'SPLASH',
      splashRadius: 80,
      sfx: 'mortar',
      desc: '넓은 폭발 반경으로 뭉친 적 부대와 네크로 호위대를 동시에 타격하는 중화기 포대.'
    },
    QUARTERMASTER: {
      id: 'QUARTERMASTER',
      name: '전술 보급관',
      rarity: 'RARE',
      role: '골드 수급 · 공속 오라',
      quote: '"보급이 곧 승리다."',
      cost: 135,
      upgradeCosts: [165, 275, 430],
      damage: 14,
      range: 148,
      fireRate: 1.1,
      projectileSpeed: 520,
      projectileColor: '#34d399',
      attackType: 'SUPPORT',
      waveGold: 36,
      auraFireRate: 0.16,
      sfx: 'shoot',
      desc: '타이트한 자금난의 해답! 웨이브마다 +36G(레벨 비례) 보급 및 주변 아군 공속 +16%.'
    },

    // ===== EPIC (3) =====
    TESLA_COIL: {
      id: 'TESLA_COIL',
      name: '테슬라 코일',
      rarity: 'EPIC',
      role: '연쇄 번개 · 빙결 과부하',
      quote: '"고전압 방전!"',
      cost: 175,
      upgradeCosts: [215, 345, 530],
      damage: 36,
      range: 170,
      fireRate: 1.38,
      projectileSpeed: 999,
      projectileColor: '#67e8f9',
      attackType: 'CHAIN',
      chainCount: 4,
      chainRange: 118,
      sfx: 'tesla',
      desc: '최대 4체 연쇄 번개. 빙결된 적에게 +50% 과부하 추가 피해! 물량 방어의 핵심.'
    },
    RAIL_SNIPER: {
      id: 'RAIL_SNIPER',
      name: '레일건 저격수',
      rarity: 'EPIC',
      role: '방어무시 보스·네크로 저격',
      quote: '"방어막? 의미 없다."',
      cost: 200,
      upgradeCosts: [240, 385, 590],
      damage: 108,
      range: 330,
      fireRate: 0.80,
      projectileSpeed: 1120,
      projectileColor: '#c084fc',
      attackType: 'SNIPER',
      critChance: 0.30,
      critMult: 2.25,
      armorPierce: true,
      sfx: 'sniper',
      desc: '중장갑 골렘·네크로·보스 카운터! 방어력 100% 무시 + 30% 치명타(2.25배). [최대 체력] 조준 추천.'
    },
    AETHER_ALCHEMIST: {
      id: 'AETHER_ALCHEMIST',
      name: '에테르 연금술사',
      rarity: 'EPIC',
      role: '광역 부식(+30%) · 맹독',
      quote: '"녹아내려라."',
      cost: 170,
      upgradeCosts: [205, 330, 510],
      damage: 24,
      range: 170,
      fireRate: 1.12,
      projectileSpeed: 450,
      projectileColor: '#4ade80',
      attackType: 'SPLASH',
      splashRadius: 72,
      vulnPct: 0.32,
      vulnDur: 4.5,
      dotDps: 24,
      dotDur: 4.0,
      sfx: 'freeze',
      desc: '보스전 필수 디버퍼! 적중 범위에 부식(받는 피해 +32%)과 4초간 방어무시 맹독 부여.'
    },

    // ===== LEGENDARY (4 — MEME / CELEB) =====
    RONALDO: {
      id: 'RONALDO',
      name: '호날두 (CR7)',
      rarity: 'LEGENDARY',
      role: '너클볼 슛 · SIUUU 충격파',
      quote: '"SIUUUUUUU!!"',
      cost: 285,
      upgradeCosts: [330, 520, 790],
      damage: 94,
      range: 228,
      fireRate: 1.55,
      projectileSpeed: 780,
      projectileColor: '#fef08a',
      attackType: 'RONALDO',
      critChance: 0.28,
      critMult: 2.0,
      siuuuEvery: 4,
      siuuuRadius: 160,
      siuuuMult: 2.4,
      sfx: 'siuuu',
      callout: 'SIUUU!!',
      desc: '황금 축구공 강슛! 4타마다 "SIUUU!!" 방어무시 황금 충격파(240% 광역 극딜) 폭발!'
    },
    ISHOWSPEED: {
      id: 'ISHOWSPEED',
      name: '스피드 (Speed)',
      rarity: 'LEGENDARY',
      role: '초광속 짖기 · 광폭화',
      quote: '"ARF! ARF! SEWEY!!"',
      cost: 275,
      upgradeCosts: [320, 500, 760],
      damage: 36,
      range: 178,
      fireRate: 3.5,
      projectileSpeed: 740,
      projectileColor: '#f87171',
      attackType: 'SPEED',
      rageChance: 0.22,
      rageDur: 3.0,
      sfx: 'bark',
      callout: 'BARK! BARK!',
      desc: '초당 3.5회 초광속 음파 짖기! 22% 확률 광폭화(공속 2배 + 추가 타겟 연쇄).'
    },
    GIGACHAD: {
      id: 'GIGACHAD',
      name: '기가차드',
      rarity: 'LEGENDARY',
      role: '최강 공격 오라 · 광역 기절',
      quote: '"YES."',
      cost: 295,
      upgradeCosts: [340, 535, 810],
      damage: 78,
      range: 185,
      fireRate: 1.18,
      projectileSpeed: 620,
      projectileColor: '#e5e7eb',
      attackType: 'GIGACHAD',
      splashRadius: 78,
      stunDur: 0.7,
      auraDamage: 0.30,
      auraRange: 0.15,
      sfx: 'giga',
      callout: 'YES.',
      desc: '악몽 난이도 필수 버퍼! 주변 아군 공격력 +30% · 사거리 +15% 시그마 오라 + 광역 기절.'
    },
    CASEOH: {
      id: 'CASEOH',
      name: '케이소 (CaseOh)',
      rarity: 'LEGENDARY',
      role: '초광역 대지진 · 48% 둔화',
      quote: '"YOU ARE BANNED!!"',
      cost: 305,
      upgradeCosts: [355, 555, 840],
      damage: 122,
      range: 208,
      fireRate: 0.70,
      projectileSpeed: 999,
      projectileColor: '#fb923c',
      attackType: 'CASEOH',
      quakeRadius: 200,
      slowPct: 0.48,
      slowDur: 2.5,
      stunDur: 0.48,
      sfx: 'quake',
      callout: 'YOU ARE BANNED!',
      desc: '제자리 점프 1회로 반경 200 대지진! 광역 강타 + 48% 둔화 + 경직으로 웨이브 붕괴 방지.'
    },

    // ===== MYTHIC (2 — APEX MEME ACES) =====
    RICK_ASTLEY: {
      id: 'RICK_ASTLEY',
      name: '릭 애슬리',
      rarity: 'MYTHIC',
      role: '매혹 역주행 · 공속/치명 오라',
      quote: '"Never gonna give you up♪"',
      cost: 410,
      upgradeCosts: [460, 720, 1080],
      damage: 110,
      range: 245,
      fireRate: 1.85,
      projectileSpeed: 700,
      projectileColor: '#ff3b7f',
      attackType: 'RICK',
      splashRadius: 86,
      charmChance: 0.28,
      charmDur: 1.45,
      auraFireRate: 0.28,
      auraCrit: 0.16,
      sfx: 'rick',
      callout: 'NEVER GONNA GIVE U UP♪',
      desc: '8비트 신스 리프 광역 폭격! 28% 매혹(역주행) + 주변 아군 공속 +28% · 치명타 +16%.'
    },
    DOGE_MASTER: {
      id: 'DOGE_MASTER',
      name: '도지 코인 마스터',
      rarity: 'MYTHIC',
      role: '로켓 3연발 · 코인/골드 채굴',
      quote: '"MUCH WOW. TO THE MOON!!"',
      cost: 430,
      upgradeCosts: [480, 750, 1120],
      damage: 88,
      range: 268,
      fireRate: 1.52,
      projectileSpeed: 660,
      projectileColor: '#facc15',
      attackType: 'DOGE',
      burstCount: 3,
      splashRadius: 72,
      waveGold: 95,
      waveGems: 3,
      sfx: 'doge',
      callout: 'TO THE MOON!!',
      desc: '도지 로켓 3연발 광역 폭격! 매 웨이브 종료마다 +95G(레벨 비례) 및 💎+3 채굴!'
    }
  };

  const TOWER_LIST = Object.values(TOWERS);

  // 8 Hardcore Tactical Enemy Archetypes (distinct resistances & threats!)
  const ENEMIES = {
    GOBLIN:  { id: 'GOBLIN',  name: '고블린 척후병', hp: 72,   speed: 68,  gold: 8,  dmg: 1,  armor: 0.05, radius: 13 },
    BAT:     { id: 'BAT',     name: '스피드 박쥐',   hp: 52,   speed: 118, gold: 9,  dmg: 1,  armor: 0.00, radius: 11 },
    ORC:     { id: 'ORC',     name: '철갑 오크',     hp: 215,  speed: 52,  gold: 13, dmg: 2,  armor: 0.28, radius: 15 },
    GOLEM:   { id: 'GOLEM',   name: '방패 골렘',     hp: 490,  speed: 39,  gold: 20, dmg: 3,  armor: 0.42, radius: 17, slowResist: 0.50, stunImmune: true },
    NECRO:   { id: 'NECRO',   name: '네크로 소환사', hp: 310,  speed: 55,  gold: 22, dmg: 2,  armor: 0.18, radius: 15, regen: 14, auraHealPct: 0.06, auraHealRadius: 115 },
    MAGMA:   { id: 'MAGMA',   name: '용암 괴수',     hp: 640,  speed: 60,  gold: 26, dmg: 3,  armor: 0.34, radius: 17, slowResist: 0.35 },
    TITAN:   { id: 'TITAN',   name: '사이버 타이탄', hp: 2700, speed: 37,  gold: 95, dmg: 8,  armor: 0.36, radius: 22, boss: true, slowResist: 0.50, stunImmune: true },
    EMPEROR: { id: 'EMPEROR', name: '공허의 황제',   hp: 6500, speed: 40,  gold: 180,dmg: 15, armor: 0.44, radius: 24, boss: true, slowResist: 0.65, stunImmune: true, charmImmune: true, regenPct: 0.012 }
  };

  // 12 Crisp, High-Stakes Tactical Augments (including Risk/Reward choices!)
  const AUGMENTS = [
    { id: 'DMG_22',      icon: '⚔️', title: '전술 화력 강화',   statTag: '공격력 +22%',            desc: '모든 타워의 공격력이 22% 증가합니다.', effect: { dmgMult: 0.22 } },
    { id: 'RATE_18',     icon: '⚡', title: '속사 노리쇠',      statTag: '공격속도 +18%',          desc: '모든 타워의 공격속도가 18% 빨라집니다.', effect: { rateMult: 0.18 } },
    { id: 'RANGE_18',    icon: '🎯', title: '정밀 조준경',      statTag: '사거리 +18%',            desc: '모든 타워의 사거리가 18% 넓어집니다.', effect: { rangeMult: 0.18 } },
    { id: 'CRIT_18',     icon: '💥', title: '약점 포착',        statTag: '치명타 +18% (피해+25%)', desc: '모든 타워 치명타 확률 +18%, 치명타 배율 +25%.', effect: { critChance: 0.18, critMult: 0.25 } },
    { id: 'GOLD_SUPPLY', icon: '💰', title: '긴급 군자금',      statTag: '+170G & 처치골드 +15%',  desc: '즉시 170골드 획득, 적 처치 골드 +15% 증가.', effect: { instantGold: 170, killGoldMult: 0.15 } },
    { id: 'DISCOUNT',    icon: '🛠️', title: '보급선 최적화',    statTag: '설치·강화 -15%',         desc: '모든 타워 배치 및 강화 비용이 15% 할인됩니다.', effect: { costDiscount: 0.15 } },
    { id: 'GLOBAL_SLOW', icon: '❄️', title: '극저온 탄두',      statTag: '모든 공격 15% 둔화',     desc: '모든 타워의 공격이 적을 1.8초간 15% 둔화시킵니다.', effect: { globalSlow: 0.15 } },
    { id: 'BLAST_PLUS',  icon: '💣', title: '고폭탄 장약',      statTag: '광역 +28% · 연쇄 +1',    desc: '스플래시/충격파 반경 +28%, 연쇄 번개 타겟 +1.', effect: { splashMult: 0.28, extraChain: 1 } },
    { id: 'ARMOR_BREAK', icon: '☠️', title: '철갑 관통탄',      statTag: '보스 딜+30% · 방관+20%', desc: '보스/중장갑 피해 +30%, 모든 공격 방어 관통 +20%!', effect: { bossBonus: 0.30, armorPen: 0.20 } },
    { id: 'GLASS_CANNON',icon: '🔥', title: '[하이리스크] 유리대포', statTag: '공격력 +40% / 최대HP -4', desc: '압도적인 화력(+40%)을 얻는 대신 코어 최대 체력이 4 감소합니다.', effect: { dmgMult: 0.40, maxCoreDelta: -4 } },
    { id: 'OVERCLOCK',   icon: '⚙️', title: '[하이리스크] 과부하',   statTag: '공속 +32% / 비용 +15%',  desc: '모든 타워 공속이 32% 폭증하지만 설치·강화 비용이 15% 비싸집니다.', effect: { rateMult: 0.32, costDiscount: -0.15 } },
    { id: 'CORE_REPAIR', icon: '🛡️', title: '긴급 방벽 보수',   statTag: '코어 체력 +5 회복',      desc: '위기 탈출용 긴급 수리! 코어 체력을 5 회복합니다.', effect: { healCore: 5 } }
  ];

  // Premium Monetization Shop (Strict F2P -> Strong Pay-to-Pull Motivation)
  const GAMEPASSES = [
    {
      id: 'MONTHLY_PASS',
      name: '🌙 월정액 에테르 축복 (30일)',
      desc: '즉시 💎 300 지급 + 매일 일일 보상 수령 시 추가 💎 +100! (최고 가성비)',
      mockPrice: '₩5,900',
      instantGems: 300
    },
    {
      id: 'SPEED_PASS',
      name: '⏩ 2배속 · 3배속 터보 패스',
      desc: '인게임 전투 속도를 최대 3배속까지 영구 해금하여 파밍 속도를 극대화합니다.',
      mockPrice: '₩4,900'
    },
    {
      id: 'DECK_SLOT_PASS',
      name: '🎒 배틀 덱 6번 슬롯 확장권',
      desc: '출격 가능한 배틀 덱 슬롯을 5칸에서 6칸으로 영구 확장합니다.',
      mockPrice: '₩6,900'
    },
    {
      id: 'LUCK_PASS',
      name: '🍀 VIP 행운 2배 패스',
      desc: '소환 시 전설(5.0%) · 신화(1.0%) 확률이 영구적으로 2배가 됩니다.',
      mockPrice: '₩11,900'
    }
  ];

  const GEM_PACKS = [
    { id: 'PACK_60',   name: '소형 에테르 주머니', baseGems: 160,  normalBonus: 20,   price: '₩2,500' },
    { id: 'PACK_300',  name: '초심자 소환 꾸러미', baseGems: 640,  normalBonus: 80,   price: '₩7,900' },
    { id: 'PACK_980',  name: '10연차 소환 패키지', baseGems: 1600, normalBonus: 240,  price: '₩19,000' },
    { id: 'PACK_1980', name: '전설 소환사 상자',   baseGems: 3280, normalBonus: 600,  price: '₩37,000' },
    { id: 'PACK_6480', name: '신화 지배자 금고',   baseGems: 6480, normalBonus: 1600, price: '₩79,000' }
  ];

  const COUPONS = {
    DEVTEST: { gems: 1600, coins: 1500, msg: '🛠️ 개발자 테스트 지원: 💎 1,600 + 🪙 1,500 지급!' }
  };

  function getCardUpgradeCost(level) {
    return CARD_UPGRADE_REQ[level] || null;
  }

  ns.CONFIG = {
    GRID,
    CARD_UPGRADE_REQ,
    getCardUpgradeCost,
    RARITY_ORDER,
    RARITIES,
    TARGET_MODES,
    TOWERS,
    TOWER_LIST,
    ENEMIES,
    AUGMENTS,
    GAMEPASSES,
    GEM_PACKS,
    COUPONS
  };
})(window.AetherV12);
