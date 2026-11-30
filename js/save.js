window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  const SAVE_KEY = 'aetherBastionV12_save_v1';

  function createDefaultSave() {
    return {
      version: 12,
      // Strict F2P start: 160 gems (exactly 1 single pull!) & 500 coins
      gems: 160,
      coins: 500,
      owned: {
        GUARD:     { level: 1, cards: 0, totalPulled: 1 },
        ARCHER:    { level: 1, cards: 0, totalPulled: 1 },
        CRYO_MAGE: { level: 1, cards: 0, totalPulled: 1 }
      },
      deck: ['GUARD', 'ARCHER', 'CRYO_MAGE'],
      pity: {
        leg: 0,     // 80 guaranteed Legendary+
        mythic: 0,  // 180 guaranteed Mythic
        totalPulls: 0
      },
      passes: {
        MONTHLY_PASS: false,
        SPEED_PASS: false,
        DECK_SLOT_PASS: false,
        LUCK_PASS: false
      },
      firstBuyUsed: {}, // { PACK_60: true, ... }
      stageClears: {},  // { STAGE_1: { cleared: true, bestWave: 15 } }
      redeemedCoupons: [],
      lastDailyDate: '',
      muted: false,
      bgmMuted: false
    };
  }

  class SaveManager {
    constructor() {
      this.data = this.load();
    }

    load() {
      const def = createDefaultSave();
      try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return def;
        const parsed = JSON.parse(raw);
        const merged = {
          ...def,
          ...parsed,
          owned: { ...def.owned, ...(parsed.owned || {}) },
          pity: { ...def.pity, ...(parsed.pity || {}) },
          passes: { ...def.passes, ...(parsed.passes || {}) },
          firstBuyUsed: parsed.firstBuyUsed || {},
          stageClears: parsed.stageClears || {},
          redeemedCoupons: Array.isArray(parsed.redeemedCoupons) ? parsed.redeemedCoupons : []
        };
        const maxSlots = merged.passes.DECK_SLOT_PASS ? 6 : 5;
        merged.deck = (Array.isArray(parsed.deck) ? parsed.deck : def.deck)
          .filter((id) => ns.CONFIG.TOWERS[id] && merged.owned[id])
          .slice(0, maxSlots);
        if (merged.deck.length === 0) {
          merged.deck = Object.keys(merged.owned).slice(0, maxSlots);
        }
        return merged;
      } catch (e) {
        return def;
      }
    }

    save() {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch (e) {}
    }

    reset() {
      this.data = createDefaultSave();
      this.save();
      return this.data;
    }

    getMaxDeckSlots() {
      return this.data.passes.DECK_SLOT_PASS ? 6 : 5;
    }

    addGems(amount) {
      this.data.gems = Math.max(0, Math.floor((this.data.gems || 0) + amount));
      this.save();
    }

    spendGems(amount) {
      if (this.data.gems < amount) return false;
      this.data.gems -= amount;
      this.save();
      return true;
    }

    addCoins(amount) {
      this.data.coins = Math.max(0, Math.floor((this.data.coins || 0) + amount));
      this.save();
    }

    // Grant card copies (from Gacha or Victory Chest)
    addCardCopies(towerId, count) {
      const def = ns.CONFIG.TOWERS[towerId];
      if (!def) return null;
      const existing = this.data.owned[towerId];
      if (!existing) {
        const extra = Math.max(0, count - 1);
        this.data.owned[towerId] = { level: 1, cards: extra, totalPulled: 1 };
        this.save();
        return { status: 'NEW', addedCards: extra, overflowCoins: 0, entry: this.data.owned[towerId] };
      }

      existing.totalPulled = (existing.totalPulled || 1) + 1;
      if (existing.level >= ns.CONFIG.GRID.MAX_CARD_LEVEL) {
        const coinBonus = ns.CONFIG.RARITIES[def.rarity].maxOverflowCoins;
        this.data.coins += coinBonus;
        this.save();
        return { status: 'MAX_OVERFLOW', addedCards: 0, overflowCoins: coinBonus, entry: existing };
      }

      existing.cards = (existing.cards || 0) + count;
      this.save();
      return { status: 'SHARDS', addedCards: count, overflowCoins: 0, entry: existing };
    }

    canUpgradeCard(towerId) {
      const own = this.data.owned[towerId];
      if (!own) return false;
      const req = ns.CONFIG.getCardUpgradeCost(own.level);
      if (!req) return false;
      return own.cards >= req.cards && this.data.coins >= req.coins;
    }

    canUpgradeAnyCard() {
      return Object.keys(this.data.owned).some((id) => this.canUpgradeCard(id));
    }

    upgradeCard(towerId) {
      const own = this.data.owned[towerId];
      if (!own) return { ok: false, msg: '보유하지 않은 카드입니다.' };
      const req = ns.CONFIG.getCardUpgradeCost(own.level);
      if (!req) return { ok: false, msg: '이미 최고 레벨(MAX)입니다!' };
      if (own.cards < req.cards) {
        return { ok: false, msg: `카드 조각이 부족합니다 (${own.cards}/${req.cards}장).` };
      }
      if (this.data.coins < req.coins) {
        return { ok: false, msg: `로비 코인이 부족합니다 (필요: 🪙 ${req.coins}).` };
      }
      own.cards -= req.cards;
      this.data.coins -= req.coins;
      own.level += 1;
      this.save();
      return { ok: true, newLevel: own.level };
    }

    isStageCleared(stageId) {
      return !!(this.data.stageClears[stageId] && this.data.stageClears[stageId].cleared);
    }

    recordStageProgress(stageId, waveReached, cleared) {
      const prev = this.data.stageClears[stageId] || { cleared: false, bestWave: 0 };
      this.data.stageClears[stageId] = {
        cleared: prev.cleared || !!cleared,
        bestWave: Math.max(prev.bestWave || 0, waveReached)
      };
      this.save();
    }

    canClaimDaily() {
      const today = new Date().toISOString().slice(0, 10);
      return this.data.lastDailyDate !== today;
    }

    getDailyGemAmount() {
      // Strict F2P: 30 gems/day; Monthly Pass adds +100 gems/day!
      return this.data.passes.MONTHLY_PASS ? 130 : 30;
    }

    claimDaily() {
      if (!this.canClaimDaily()) return 0;
      const today = new Date().toISOString().slice(0, 10);
      this.data.lastDailyDate = today;
      const reward = this.getDailyGemAmount();
      this.addGems(reward);
      return reward;
    }

    redeemCoupon(codeRaw) {
      const code = (codeRaw || '').trim().toUpperCase();
      const entry = ns.CONFIG.COUPONS[code];
      if (!entry) return { ok: false, msg: '유효하지 않은 쿠폰 코드입니다.' };
      if (this.data.redeemedCoupons.includes(code)) {
        return { ok: false, msg: '이미 사용한 쿠폰입니다.' };
      }
      this.data.redeemedCoupons.push(code);
      if (entry.gems) this.addGems(entry.gems);
      if (entry.coins) this.addCoins(entry.coins);
      return { ok: true, msg: entry.msg };
    }

    equipTower(towerId) {
      if (!this.data.owned[towerId]) return { ok: false, msg: '보유하지 않은 카드입니다.' };
      const idx = this.data.deck.indexOf(towerId);
      if (idx !== -1) {
        if (this.data.deck.length <= 1) return { ok: false, msg: '배틀 덱에는 최소 1장의 카드가 필요합니다.' };
        this.data.deck.splice(idx, 1);
        this.save();
        return { ok: true, equipped: false };
      }
      const maxSlots = this.getMaxDeckSlots();
      if (this.data.deck.length >= maxSlots) {
        return { ok: false, msg: `배틀 덱이 가득 찼습니다 (최대 ${maxSlots}칸). 기존 카드를 먼저 해제하세요.` };
      }
      this.data.deck.push(towerId);
      this.save();
      return { ok: true, equipped: true };
    }

    autoBuildBestDeck() {
      const maxSlots = this.getMaxDeckSlots();
      const ownedIds = Object.keys(this.data.owned).filter((id) => ns.CONFIG.TOWERS[id]);
      ownedIds.sort((a, b) => {
        const ta = ns.CONFIG.TOWERS[a];
        const tb = ns.CONFIG.TOWERS[b];
        const scoreA = ns.CONFIG.RARITIES[ta.rarity].powerRank * 10 + (this.data.owned[a].level || 1) * 3;
        const scoreB = ns.CONFIG.RARITIES[tb.rarity].powerRank * 10 + (this.data.owned[b].level || 1) * 3;
        return scoreB - scoreA;
      });
      const cheap = ownedIds.find((id) => ns.CONFIG.TOWERS[id].cost <= 105);
      const selected = ownedIds.slice(0, maxSlots);
      if (cheap && !selected.includes(cheap) && selected.length === maxSlots) {
        selected[maxSlots - 1] = cheap;
      }
      this.data.deck = selected;
      this.save();
      return selected;
    }

    getExportString() {
      return JSON.stringify(this.data, null, 2);
    }
  }

  ns.save = new SaveManager();
})(window.AetherV12);
