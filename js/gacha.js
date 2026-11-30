window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  const COST_SINGLE = 160;
  const COST_TEN = 1600;
  const PITY_LEG = 80;
  const PITY_MYTHIC = 180;

  function rollRarity(forceMinEpic = false) {
    const save = ns.save.data;
    save.pity.leg += 1;
    save.pity.mythic += 1;
    save.pity.totalPulls += 1;

    // Hard Pity
    if (save.pity.mythic >= PITY_MYTHIC) {
      save.pity.mythic = 0;
      save.pity.leg = 0;
      return 'MYTHIC';
    }
    if (save.pity.leg >= PITY_LEG) {
      save.pity.leg = 0;
      const mythOdds = save.passes.LUCK_PASS ? 0.16 : 0.08;
      if (Math.random() < mythOdds) {
        save.pity.mythic = 0;
        return 'MYTHIC';
      }
      return 'LEGENDARY';
    }

    // Soft pity ramp after 65 pulls
    const softBonus = save.pity.leg >= 65 ? (save.pity.leg - 64) * 2.5 : 0;

    const useLuck = !!save.passes.LUCK_PASS;
    const rarities = ns.CONFIG.RARITIES;
    const keys = ['MYTHIC', 'LEGENDARY', 'EPIC', 'RARE', 'COMMON'];
    let weights = keys.map((k) => (useLuck ? rarities[k].luckRate : rarities[k].rate));
    if (softBonus > 0) {
      weights[1] += softBonus;
      weights[4] = Math.max(5, weights[4] - softBonus);
    }
    if (forceMinEpic) {
      // 10-pull guarantee: EPIC or higher
      weights[2] += weights[3] + weights[4];
      weights[3] = 0;
      weights[4] = 0;
    }

    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let picked = 'COMMON';
    for (let i = 0; i < keys.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        picked = keys[i];
        break;
      }
    }

    if (picked === 'MYTHIC') {
      save.pity.mythic = 0;
      save.pity.leg = 0;
    } else if (picked === 'LEGENDARY') {
      save.pity.leg = 0;
    }
    return picked;
  }

  function pickTower(rarity) {
    const pool = ns.CONFIG.TOWER_LIST.filter((t) => t.rarity === rarity);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pull(count) {
    const cost = count === 10 ? COST_TEN : COST_SINGLE * count;
    if (!ns.save.spendGems(cost)) {
      return { ok: false, msg: `💎 젬이 부족합니다! (필요: ${cost.toLocaleString()}💎) 상점에서 충전할 수 있습니다.` };
    }

    const results = [];
    let hasEpicPlus = false;
    for (let i = 0; i < count; i++) {
      const forceEpic = (count === 10 && i === 9 && !hasEpicPlus);
      const rarity = rollRarity(forceEpic);
      if (rarity === 'EPIC' || rarity === 'LEGENDARY' || rarity === 'MYTHIC') {
        hasEpicPlus = true;
      }
      const tower = pickTower(rarity);
      const rarInfo = ns.CONFIG.RARITIES[rarity];
      const grant = ns.save.addCardCopies(tower.id, rarInfo.dupCards);
      results.push({
        tower,
        rarity,
        status: grant.status,
        addedCards: grant.addedCards,
        overflowCoins: grant.overflowCoins,
        entryAfter: { ...grant.entry }
      });
    }

    ns.save.save();

    let bestRarity = 'COMMON';
    let bestRank = 0;
    for (const r of results) {
      const rank = ns.CONFIG.RARITIES[r.rarity].powerRank;
      if (rank > bestRank) {
        bestRank = rank;
        bestRarity = r.rarity;
      }
    }

    // Subculture Fake-out (승격) trigger: 35% chance on Legendary/Mythic!
    const fakeout = (bestRarity === 'LEGENDARY' || bestRarity === 'MYTHIC') && Math.random() < 0.35;

    return { ok: true, count, cost, results, bestRarity, fakeout };
  }

  ns.gacha = {
    COST_SINGLE,
    COST_TEN,
    PITY_LEG,
    PITY_MYTHIC,
    pull
  };
})(window.AetherV12);
