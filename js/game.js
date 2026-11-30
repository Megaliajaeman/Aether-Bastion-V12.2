window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  class TowerDefenseGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.cb = callbacks || {};
      this.renderer = new ns.RetroRenderer(canvas);

      this.stage = null;
      this.gridMeta = null;
      this.waypointsPx = [];

      this.running = false;
      this.paused = false;
      this.ended = false;
      this.rafId = null;
      this.lastTime = 0;

      this.speed = 1;
      this.wave = 0;
      this.gold = 260;
      this.hp = 20;
      this.maxHp = 20;
      this.gemsEarned = 0;
      this.coinsEarned = 0;
      this.kills = 0;

      this.towers = [];
      this.enemies = [];
      this.projectiles = [];
      this.effects = [];
      this.floatingTexts = [];
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.waveActive = false;

      this.deployTowerId = null;
      this.hoverTile = null;
      this.selectedTower = null;

      this.shakeTime = 0;
      this.shakeIntensity = 0;

      this.activeAugments = [];
      this.mods = this.createBaseMods();
      this.waitingForAugment = false;
      this.augmentRerolled = false;
    }

    createBaseMods() {
      return {
        dmgMult: 1,
        rateMult: 1,
        rangeMult: 1,
        critChance: 0,
        critMult: 0,
        killGoldMult: 1,
        costDiscount: 0,
        globalSlow: 0,
        splashMult: 1,
        extraChain: 0,
        highRarityDmg: 0,
        highRarityRate: 0,
        lowRarityDmg: 0,
        executePct: 0,
        bossBonus: 0,
        armorPen: 0
      };
    }

    startStage(stageId) {
      this.stop();
      const stage = ns.STAGES.getStageById(stageId);
      const { TILE } = ns.CONFIG.GRID;

      this.stage = stage;
      this.gridMeta = ns.STAGES.buildStageGridMeta(stage);
      this.waypointsPx = stage.waypoints.map(([c, r]) => ({
        x: c * TILE + TILE / 2,
        y: r * TILE + TILE / 2
      }));

      this.running = true;
      this.paused = false;
      this.ended = false;
      this.speed = 1;
      this.wave = 0;
      this.gold = stage.startGold;
      this.hp = stage.coreHp;
      this.maxHp = stage.coreHp;
      this.gemsEarned = 0;
      this.coinsEarned = 0;
      this.kills = 0;

      this.towers = [];
      this.enemies = [];
      this.projectiles = [];
      this.effects = [];
      this.floatingTexts = [];
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.waveActive = false;

      this.deployTowerId = null;
      this.hoverTile = null;
      this.selectedTower = null;

      this.shakeTime = 0;
      this.shakeIntensity = 0;

      this.activeAugments = [];
      this.mods = this.createBaseMods();
      this.waitingForAugment = false;
      this.augmentRerolled = false;

      this.renderer.buildStageBackground(stage, this.gridMeta);
      ns.audio.setBgmDuck(false);
      ns.audio.playBgm('BATTLE');
      this.notifyHud();
      this.notifyAugments();

      this.lastTime = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;

        if (!this.paused && !this.ended && !this.waitingForAugment) {
          const steps = this.speed;
          for (let s = 0; s < steps; s++) {
            this.update(rawDt);
            if (this.ended || this.waitingForAugment) break;
          }
        }
        this.renderer.render(this);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      ns.audio.setBgmDuck(false);
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    togglePause() {
      if (this.ended || this.waitingForAugment) return;
      this.paused = !this.paused;
      ns.audio.setBgmDuck(this.paused, 0.28);
      this.notifyHud();
    }

    cycleSpeed() {
      if (!ns.save.data.passes.SPEED_PASS) {
        if (this.cb.onToast) this.cb.onToast('⏩ 2배속·3배속은 [상점]의 터보 패스로 해금할 수 있습니다!');
        return this.speed;
      }
      this.speed = this.speed === 1 ? 2 : (this.speed === 2 ? 3 : 1);
      ns.audio.playClick();
      this.notifyHud();
      return this.speed;
    }

    getDiscountedCost(baseCost) {
      return Math.max(10, Math.round(baseCost * (1 - this.mods.costDiscount)));
    }

    getCardLevel(towerId) {
      const own = ns.save.data.owned[towerId];
      return own ? (own.level || 1) : 1;
    }

    computePreviewRange(def) {
      const clv = this.getCardLevel(def.id);
      return Math.round(def.range * (1 + (clv - 1) * 0.04) * this.mods.rangeMult);
    }

    canPlaceAt(col, row) {
      const { COLS, ROWS } = ns.CONFIG.GRID;
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
      if (this.gridMeta.blocked.has(`${col},${row}`)) return false;
      return !this.towers.some((t) => t.col === col && t.row === row);
    }

    placeTower(col, row) {
      if (!this.deployTowerId) return false;
      if (!this.canPlaceAt(col, row)) {
        if (this.cb.onToast) this.cb.onToast('이 타일에는 배치할 수 없습니다.');
        return false;
      }
      const def = ns.CONFIG.TOWERS[this.deployTowerId];
      const cost = this.getDiscountedCost(def.cost);
      if (this.gold < cost) {
        if (this.cb.onToast) this.cb.onToast(`전투 골드 부족! (필요: 🪙 ${cost})`);
        return false;
      }

      const { TILE } = ns.CONFIG.GRID;
      this.gold -= cost;
      const tower = {
        uid: Math.random().toString(36).slice(2, 9),
        def,
        col,
        row,
        x: col * TILE + TILE / 2,
        y: row * TILE + TILE / 2,
        battleLevel: 1,
        cardLevel: this.getCardLevel(def.id),
        totalSpent: cost,
        cooldown: 0,
        targetMode: 'FIRST',
        shotCount: 0,
        recoil: 0,
        facingLeft: false,
        rageTimer: 0,
        totalDamage: 0
      };
      this.towers.push(tower);
      this.selectedTower = tower;
      this.deployTowerId = null;

      const rarCol = ns.CONFIG.RARITIES[def.rarity].color;
      if (def.rarity === 'MYTHIC') {
        ns.audio.playRareDeploy('MYTHIC');
        this.triggerShake(0.28, 7);
        this.addPillar(tower.x, tower.y, 64, 'RAINBOW', 0.52);
        this.addRing(tower.x, tower.y, 115, '#ff3b7f', 0.45, 5);
        this.addRing(tower.x, tower.y, 75, '#22d3ee', 0.36, 4);
        this.spawnSparks(tower.x, tower.y, 26, '#facc15');
        this.addFloatingText(tower.x, tower.y - 26, `🌈 ${def.callout || def.name}`, '#ff3b7f', 15);
      } else if (def.rarity === 'LEGENDARY') {
        ns.audio.playRareDeploy('LEGENDARY');
        this.triggerShake(0.22, 5);
        this.addPillar(tower.x, tower.y, 52, '#facc15', 0.46);
        this.addRing(tower.x, tower.y, 92, '#facc15', 0.4, 5);
        this.spawnSparks(tower.x, tower.y, 20, '#fde047');
        this.addFloatingText(tower.x, tower.y - 24, `👑 ${def.callout || def.name}`, '#facc15', 14);
      } else if (def.rarity === 'EPIC') {
        ns.audio.playRareDeploy('EPIC');
        this.triggerShake(0.15, 3.5);
        this.addPillar(tower.x, tower.y, 40, '#c084fc', 0.38);
        this.addRing(tower.x, tower.y, 72, '#c084fc', 0.34, 4);
        this.spawnSparks(tower.x, tower.y, 15, '#d8b4fe');
        this.addFloatingText(tower.x, tower.y - 22, `⚡ ${def.name}`, '#c084fc', 13);
      } else {
        ns.audio.playDeploy();
        this.spawnSparks(tower.x, tower.y, 10, rarCol);
        this.addFloatingText(tower.x, tower.y - 18, def.name, rarCol, 11);
      }
      this.notifyHud();
      if (this.cb.onSelectTower) this.cb.onSelectTower(tower);
      return true;
    }

    getUpgradeCost(tower) {
      if (tower.battleLevel >= ns.CONFIG.GRID.MAX_BATTLE_LEVEL) return null;
      return this.getDiscountedCost(tower.def.upgradeCosts[tower.battleLevel - 1]);
    }

    upgradeSelectedTower() {
      const t = this.selectedTower;
      if (!t) return false;
      const cost = this.getUpgradeCost(t);
      if (cost === null) return false;
      if (this.gold < cost) {
        if (this.cb.onToast) this.cb.onToast(`강화 골드 부족! (필요: 🪙 ${cost})`);
        return false;
      }
      this.gold -= cost;
      t.totalSpent += cost;
      t.battleLevel += 1;
      ns.audio.playUpgrade();
      this.addRing(t.x, t.y, 46, '#facc15', 0.35, 3);
      this.spawnSparks(t.x, t.y, 14, '#fde047');
      this.addFloatingText(t.x, t.y - 22, `LV.${t.battleLevel} UP!`, '#facc15', 13);
      this.notifyHud();
      if (this.cb.onSelectTower) this.cb.onSelectTower(t);
      return true;
    }

    sellSelectedTower() {
      const t = this.selectedTower;
      if (!t) return false;
      const refund = Math.floor(t.totalSpent * 0.75);
      this.gold += refund;
      this.towers = this.towers.filter((x) => x.uid !== t.uid);
      this.selectedTower = null;
      ns.audio.playSell();
      this.addFloatingText(t.x, t.y - 10, `+${refund}G`, '#fbbf24', 13);
      this.notifyHud();
      if (this.cb.onSelectTower) this.cb.onSelectTower(null);
      return true;
    }

    cycleSelectedTargetMode() {
      const t = this.selectedTower;
      if (!t) return;
      const modes = ns.CONFIG.TARGET_MODES;
      const idx = modes.findIndex((m) => m.id === t.targetMode);
      t.targetMode = modes[(idx + 1) % modes.length].id;
      ns.audio.playClick();
      if (this.cb.onSelectTower) this.cb.onSelectTower(t);
    }

    // Live tower stats combining Battle Level (1~4), Card Level (1~8), Augments, and Nearby Aura Buffers
    getTowerStats(tower) {
      const d = tower.def;
      const bDmg = 1 + (tower.battleLevel - 1) * 0.42;
      const bRate = 1 + (tower.battleLevel - 1) * 0.12;
      const bRange = 1 + (tower.battleLevel - 1) * 0.08;

      const cDmg = 1 + (tower.cardLevel - 1) * 0.18;
      const cRange = 1 + (tower.cardLevel - 1) * 0.04;

      const isHigh = d.rarity === 'LEGENDARY' || d.rarity === 'MYTHIC';
      let auraDmg = 0;
      let auraRate = 0;
      let auraRange = 0;
      let auraCrit = 0;

      for (const other of this.towers) {
        if (other.uid === tower.uid) continue;
        const od = other.def;
        if (!od.auraDamage && !od.auraFireRate && !od.auraRange && !od.auraCrit) continue;
        const dist = Math.hypot(other.x - tower.x, other.y - tower.y);
        const auraDist = od.range * (1 + (other.battleLevel - 1) * 0.08);
        if (dist <= auraDist) {
          const boost = 1 + (other.battleLevel - 1) * 0.12;
          if (od.auraDamage) auraDmg = Math.max(auraDmg, od.auraDamage * boost);
          if (od.auraFireRate) auraRate = Math.max(auraRate, od.auraFireRate * boost);
          if (od.auraRange) auraRange = Math.max(auraRange, od.auraRange);
          if (od.auraCrit) auraCrit = Math.max(auraCrit, od.auraCrit);
        }
      }

      const augDmg = this.mods.dmgMult + (isHigh ? this.mods.highRarityDmg : this.mods.lowRarityDmg);
      const augRate = this.mods.rateMult + (isHigh ? this.mods.highRarityRate : 0);
      const rageMult = tower.rageTimer > 0 ? 2.0 : 1.0;

      const damage = Math.round(d.damage * bDmg * cDmg * (augDmg + auraDmg));
      const fireRate = +(d.fireRate * bRate * (augRate + auraRate) * rageMult).toFixed(2);
      const range = Math.round(d.range * bRange * cRange * (this.mods.rangeMult + auraRange));
      const critChance = Math.min(0.85, (d.critChance || 0) + this.mods.critChance + auraCrit);
      const critMult = (d.critMult || 1.7) + this.mods.critMult;

      return { damage, fireRate, range, critChance, critMult, buffed: (auraDmg + auraRate + auraRange + auraCrit) > 0 };
    }

    callNextWave() {
      if (this.ended || this.waitingForAugment) return;
      if (!this.stage.endless && this.wave >= this.stage.totalWaves) return;

      if (this.waveActive && (this.enemies.length > 0 || this.spawnQueue.length > 0)) {
        const bonusGold = 30 + this.wave * 5;
        this.gold += bonusGold;
        this.addFloatingText(480, 72, `⚡ 조기 호출 +${bonusGold}G!`, '#4ade80', 15);
      }

      this.wave += 1;
      const newSpawns = ns.STAGES.generateWaveSpawns(this.stage, this.wave);
      this.spawnQueue.push(...newSpawns);
      this.waveActive = true;
      this.spawnTimer = 0.1;

      const isBoss = this.wave % 5 === 0;
      ns.audio.playWaveStart();
      ns.audio.playBgm(isBoss ? 'BOSS' : 'BATTLE');
      if (this.cb.onWaveBanner) {
        this.cb.onWaveBanner(isBoss ? `⚠️ BOSS WAVE ${this.wave}` : `WAVE ${this.wave}`);
      }
      this.notifyHud();
    }

    update(dt) {
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

      if (this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const item = this.spawnQueue.shift();
          this.spawnEnemy(item.type, item.hpScale, item.speedScale || 1);
          this.spawnTimer = this.spawnQueue.length > 0 ? this.spawnQueue[0].delay : 0;
        }
      }

      // Enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.vulnTimer > 0) e.vulnTimer = Math.max(0, e.vulnTimer - dt);
        if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.charmed > 0) e.charmed = Math.max(0, e.charmed - dt);

        if (e.dotTimer > 0) {
          e.dotTimer = Math.max(0, e.dotTimer - dt);
          e.hp -= e.dotDps * dt;
          if (e.hp <= 0) {
            this.killEnemy(e);
            this.enemies.splice(i, 1);
            continue;
          }
        }
        if (e.regen && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.regen * dt);
        }
        if (e.regenPct && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regenPct * dt);
        }
        if (e.auraHealPct) {
          e.healTimer -= dt;
          if (e.healTimer <= 0) {
            e.healTimer = 2.4;
            this.addRing(e.x, e.y, e.auraHealRadius, '#4ade80', 0.35, 3);
            for (const ally of this.enemies) {
              if (ally.dead) continue;
              if (Math.hypot(ally.x - e.x, ally.y - e.y) <= e.auraHealRadius) {
                const healAmt = Math.round(ally.maxHp * e.auraHealPct);
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              }
            }
            this.addFloatingText(e.x, e.y - 18, '+치유 파동!', '#4ade80', 11);
          }
        }
        if (e.stunTimer > 0) continue;

        const slowMult = e.slowTimer > 0 ? (1 - e.slowPct) : 1;
        const speed = e.speed * slowMult;

        if (e.charmed > 0) {
          const prevIdx = Math.max(0, e.wpIdx - 1);
          const target = this.waypointsPx[prevIdx];
          const dx = target.x - e.x;
          const dy = target.y - e.y;
          const dist = Math.hypot(dx, dy);
          const step = speed * 0.65 * dt;
          if (dist <= step) {
            e.x = target.x;
            e.y = target.y;
            if (e.wpIdx > 1) e.wpIdx -= 1;
          } else if (dist > 0) {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
          }
          e.progress = Math.max(0, e.progress - step);
        } else {
          const target = this.waypointsPx[e.wpIdx];
          const dx = target.x - e.x;
          const dy = target.y - e.y;
          const dist = Math.hypot(dx, dy);
          const step = speed * dt;
          if (dist <= step) {
            e.x = target.x;
            e.y = target.y;
            e.progress += dist;
            e.wpIdx += 1;
            if (e.wpIdx >= this.waypointsPx.length) {
              this.hp = Math.max(0, this.hp - e.dmg);
              ns.audio.playCoreHit();
              this.triggerShake(0.22, 6);
              this.addFloatingText(e.x - 16, e.y - 12, `-${e.dmg} HP`, '#f87171', 14);
              this.enemies.splice(i, 1);
              this.notifyHud();
              if (this.hp <= 0) {
                this.finishGame(false);
                return;
              }
              continue;
            }
          } else if (dist > 0) {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
            e.progress += step;
          }
        }
      }

      // Towers
      for (const t of this.towers) {
        if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt);
        if (t.rageTimer > 0) t.rageTimer = Math.max(0, t.rageTimer - dt);
        if (t.cooldown > 0) t.cooldown -= dt;
        if (t.cooldown <= 0) {
          const stats = this.getTowerStats(t);
          const target = this.acquireTarget(t, stats.range);
          if (target) {
            t.facingLeft = target.x < t.x;
            this.fireTower(t, target, stats);
            t.cooldown = 1 / Math.max(0.2, stats.fireRate);
            t.recoil = 0.14;
          }
        }
      }

      // Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        const tx = (p.target && !p.target.dead) ? p.target.x : p.lastX;
        const ty = (p.target && !p.target.dead) ? p.target.y : p.lastY;
        p.lastX = tx;
        p.lastY = ty;

        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (dist <= step + 8) {
          this.resolveProjectileHit(p, tx, ty);
          this.projectiles.splice(i, 1);
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
        }
      }

      // Effects & Floating Texts
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.life -= dt;
        if (fx.kind === 'SPARK') {
          fx.x += fx.vx * dt;
          fx.y += fx.vy * dt;
        }
        if (fx.life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 26 * dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
        this.onWaveCleared();
      }
    }

    spawnEnemy(type, hpScale, speedScale = 1) {
      const def = ns.CONFIG.ENEMIES[type] || ns.CONFIG.ENEMIES.GOBLIN;
      const start = this.waypointsPx[0];
      const maxHp = Math.round(def.hp * hpScale);
      this.enemies.push({
        uid: Math.random().toString(36).slice(2, 9),
        type: def.id,
        x: start.x,
        y: start.y,
        wpIdx: 1,
        progress: 0,
        hp: maxHp,
        maxHp,
        speed: def.speed * speedScale,
        gold: def.gold,
        dmg: def.dmg,
        armor: def.armor,
        radius: def.radius,
        boss: !!def.boss,
        regen: def.regen || 0,
        regenPct: def.regenPct || 0,
        auraHealPct: def.auraHealPct || 0,
        auraHealRadius: def.auraHealRadius || 110,
        healTimer: 1.8,
        slowResist: def.slowResist || 0,
        stunImmune: !!def.stunImmune,
        charmImmune: !!def.charmImmune,
        slowTimer: 0,
        slowPct: 0,
        vulnTimer: 0,
        vulnPct: 0,
        dotTimer: 0,
        dotDps: 0,
        stunTimer: 0,
        charmed: 0,
        dead: false,
        seed: Math.random() * 10
      });
    }

    acquireTarget(tower, range) {
      const inRange = [];
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d <= range + e.radius) inRange.push({ e, d });
      }
      if (inRange.length === 0) return null;

      if (tower.targetMode === 'STRONG') inRange.sort((a, b) => b.e.hp - a.e.hp);
      else if (tower.targetMode === 'LAST') inRange.sort((a, b) => a.e.progress - b.e.progress);
      else if (tower.targetMode === 'CLOSE') inRange.sort((a, b) => a.d - b.d);
      else inRange.sort((a, b) => b.e.progress - a.e.progress);
      return inRange[0].e;
    }

    fireTower(tower, target, stats) {
      const d = tower.def;
      tower.shotCount += 1;
      ns.audio.playTowerSfx(d.sfx);

      if (d.attackType === 'CHAIN') {
        this.fireChainLightning(tower, target, stats);
        return;
      }
      if (d.attackType === 'CASEOH') {
        const rad = Math.round(d.quakeRadius * this.mods.splashMult);
        this.triggerShake(0.24, 7);
        this.addRing(tower.x, tower.y, rad, '#fb923c', 0.45, 5);
        this.addRing(tower.x, tower.y, rad * 0.65, '#facc15', 0.35, 3);
        this.spawnSparks(tower.x, tower.y, 14, '#fb923c');
        if (tower.shotCount % 2 === 1) {
          this.addFloatingText(tower.x, tower.y - 24, d.callout, '#fb923c', 12);
        }
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          if (Math.hypot(e.x - tower.x, e.y - tower.y) <= rad) {
            this.applyDamage(tower, e, stats, {});
            const effSlow = d.slowPct * (1 - (e.slowResist || 0));
            e.slowPct = Math.max(e.slowPct, effSlow);
            e.slowTimer = Math.max(e.slowTimer, d.slowDur);
            if (!e.boss && !e.stunImmune) e.stunTimer = Math.max(e.stunTimer, d.stunDur);
          }
        }
        return;
      }
      if (d.attackType === 'SNIPER') {
        this.addBeam(tower.x, tower.y, target.x, target.y, '#c084fc', 0.16, 3, 0);
        this.spawnSparks(target.x, target.y, 8, '#c084fc');
        this.applyDamage(tower, target, stats, { armorPierce: true });
        return;
      }
      if (d.attackType === 'RONALDO' && tower.shotCount % d.siuuuEvery === 0) {
        const rad = Math.round(d.siuuuRadius * this.mods.splashMult);
        this.triggerShake(0.24, 7);
        this.addRing(target.x, target.y, rad, '#facc15', 0.45, 5);
        this.addBeam(tower.x, tower.y, target.x, target.y, '#fef08a', 0.22, 4, 4);
        this.spawnSparks(target.x, target.y, 18, '#facc15');
        this.addFloatingText(tower.x, tower.y - 26, 'SIUUU!!', '#facc15', 16);
        const siuuuStats = { ...stats, damage: Math.round(stats.damage * d.siuuuMult) };
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          if (Math.hypot(e.x - target.x, e.y - target.y) <= rad) {
            this.applyDamage(tower, e, siuuuStats, { armorPierce: true });
          }
        }
        return;
      }
      if (d.attackType === 'SPEED' && tower.rageTimer <= 0 && Math.random() < d.rageChance) {
        tower.rageTimer = d.rageDur;
        this.addFloatingText(tower.x, tower.y - 24, d.callout, '#f87171', 14);
        this.addRing(tower.x, tower.y, 55, '#ef4444', 0.3, 3);
      }
      if (d.attackType === 'DOGE') {
        if (tower.shotCount % 4 === 1) {
          this.addFloatingText(tower.x, tower.y - 24, d.callout, '#facc15', 13);
        }
        const inRange = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range + 30);
        for (let b = 0; b < (d.burstCount || 3); b++) {
          const tgt = inRange[b % Math.max(1, inRange.length)] || target;
          this.projectiles.push({
            tower, target: tgt,
            x: tower.x + (b - 1) * 10, y: tower.y - 8,
            lastX: tgt.x, lastY: tgt.y,
            speed: d.projectileSpeed, color: d.projectileColor,
            size: 8, label: b === 0 ? '🚀' : null, stats
          });
        }
        return;
      }
      if (d.attackType === 'RICK' && tower.shotCount % 5 === 1) {
        this.addFloatingText(tower.x, tower.y - 24, '♪ NEVER GONNA GIVE U UP ♪', '#ff3b7f', 11);
      }

      this.projectiles.push({
        tower, target,
        x: tower.x, y: tower.y,
        lastX: target.x, lastY: target.y,
        speed: d.projectileSpeed, color: d.projectileColor,
        size: (d.attackType === 'SPLASH' || d.attackType === 'GIGACHAD') ? 9 : 6,
        label: d.attackType === 'RICK' ? '♪' : (d.attackType === 'RONALDO' ? '⚽' : null),
        stats
      });

      if (d.attackType === 'SPEED' && tower.rageTimer > 0) {
        const alt = this.enemies.find((e) => !e.dead && e.uid !== target.uid && Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range);
        if (alt) {
          this.addBeam(tower.x, tower.y, alt.x, alt.y, '#f87171', 0.1, 2, 8);
          this.applyDamage(tower, alt, stats, {});
        }
      }
    }

    fireChainLightning(tower, firstTarget, stats) {
      const d = tower.def;
      const maxTargets = (d.chainCount || 4) + this.mods.extraChain;
      const hitSet = new Set();
      let curr = firstTarget;
      let fromX = tower.x;
      let fromY = tower.y;

      for (let i = 0; i < maxTargets && curr; i++) {
        hitSet.add(curr.uid);
        this.addBeam(fromX, fromY, curr.x, curr.y, '#67e8f9', 0.16, 3, 14);
        const isFrozen = curr.slowTimer > 0;
        const hitStats = isFrozen ? { ...stats, damage: Math.round(stats.damage * 1.5) } : stats;
        this.applyDamage(tower, curr, hitStats, {});
        if (isFrozen) this.addFloatingText(curr.x, curr.y - 16, '⚡과부하!', '#67e8f9', 11);

        fromX = curr.x;
        fromY = curr.y;
        let next = null;
        let bestDist = d.chainRange || 115;
        for (const cand of this.enemies) {
          if (cand.dead || hitSet.has(cand.uid)) continue;
          const dist = Math.hypot(cand.x - fromX, cand.y - fromY);
          if (dist < bestDist) {
            bestDist = dist;
            next = cand;
          }
        }
        curr = next;
      }
    }

    resolveProjectileHit(p, x, y) {
      const t = p.tower;
      const d = t.def;
      const splashRad = d.splashRadius ? Math.round(d.splashRadius * this.mods.splashMult) : 0;

      this.spawnSparks(x, y, splashRad > 0 ? 10 : 5, d.projectileColor);
      if (splashRad > 0) {
        this.addRing(x, y, splashRad, d.projectileColor, 0.26, 3);
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          if (Math.hypot(e.x - x, e.y - y) <= splashRad + e.radius) {
            this.applyDamage(t, e, p.stats, {});
            this.applyStatusEffects(d, e);
          }
        }
      } else if (p.target && !p.target.dead) {
        this.applyDamage(t, p.target, p.stats, {});
        this.applyStatusEffects(d, p.target);
      }
    }

    applyStatusEffects(def, enemy) {
      if (enemy.dead) return;
      const sRes = enemy.slowResist || 0;
      if (def.slowPct) {
        enemy.slowPct = Math.max(enemy.slowPct, def.slowPct * (1 - sRes));
        enemy.slowTimer = Math.max(enemy.slowTimer, def.slowDur || 2.4);
      } else if (this.mods.globalSlow > 0) {
        enemy.slowPct = Math.max(enemy.slowPct, this.mods.globalSlow * (1 - sRes));
        enemy.slowTimer = Math.max(enemy.slowTimer, 1.8);
      }
      if (def.vulnPct) {
        enemy.vulnPct = Math.max(enemy.vulnPct, def.vulnPct);
        enemy.vulnTimer = Math.max(enemy.vulnTimer, def.vulnDur || 4);
      }
      if (def.dotDps) {
        enemy.dotDps = Math.max(enemy.dotDps, def.dotDps);
        enemy.dotTimer = Math.max(enemy.dotTimer, def.dotDur || 4);
      }
      if (def.stunDur && !enemy.boss && !enemy.stunImmune) {
        enemy.stunTimer = Math.max(enemy.stunTimer, def.stunDur);
      }
      if (def.charmChance && !enemy.charmImmune && Math.random() < def.charmChance) {
        const dur = enemy.boss ? def.charmDur * 0.30 : def.charmDur;
        enemy.charmed = Math.max(enemy.charmed, dur);
        this.addFloatingText(enemy.x, enemy.y - 14, '♥ 매혹!', '#ff3b7f', 11);
      }
    }

    applyDamage(tower, enemy, stats, opts) {
      if (enemy.dead) return;
      let dmg = stats.damage;

      const isCrit = Math.random() < stats.critChance;
      if (isCrit) dmg *= stats.critMult;
      if ((enemy.boss || enemy.armor >= 0.22) && this.mods.bossBonus > 0) dmg *= (1 + this.mods.bossBonus);
      if (enemy.vulnTimer > 0) dmg *= (1 + enemy.vulnPct);

      const effArmor = (opts && opts.armorPierce) ? 0 : Math.max(0, enemy.armor - this.mods.armorPen);
      dmg = Math.max(1, Math.round(dmg * (1 - effArmor)));

      enemy.hp -= dmg;
      tower.totalDamage += dmg;

      // Global slow augment on instant-hit towers too
      if (this.mods.globalSlow > 0) {
        enemy.slowPct = Math.max(enemy.slowPct, this.mods.globalSlow * (1 - (enemy.slowResist || 0)));
        enemy.slowTimer = Math.max(enemy.slowTimer, 1.8);
      }

      if (isCrit) {
        this.addFloatingText(enemy.x, enemy.y - 12, `${dmg}!`, '#fde047', 12);
      }

      // Boss Slayer Augment: instant execute normal enemies under 20% HP
      if (enemy.hp > 0 && !enemy.boss && this.mods.executePct > 0 && (enemy.hp / enemy.maxHp) <= this.mods.executePct) {
        enemy.hp = 0;
        this.addFloatingText(enemy.x, enemy.y - 18, '☠️ 처형!', '#f87171', 12);
      }

      if (enemy.hp <= 0) {
        this.killEnemy(enemy);
      }
    }

    killEnemy(enemy) {
      if (enemy.dead) return;
      enemy.dead = true;
      this.kills += 1;
      const goldGain = Math.round(enemy.gold * this.mods.killGoldMult);
      this.gold += goldGain;
      this.spawnSparks(enemy.x, enemy.y, enemy.boss ? 22 : 7, enemy.boss ? '#ff3b7f' : '#fde047');
      this.notifyHud();
    }

    onWaveCleared() {
      this.waveActive = false;
      if (this.wave % 5 === 0) ns.audio.playBgm('BATTLE');

      let bonusGold = 32 + this.wave * 6;
      let bonusGems = this.stage.waveGems;
      let lobbyCoins = 30 + this.wave * 6;

      for (const t of this.towers) {
        if (t.def.waveGold) {
          const g = Math.round(t.def.waveGold * (1 + (t.battleLevel - 1) * 0.45));
          bonusGold += g;
          this.addFloatingText(t.x, t.y - 18, `+${g}G`, '#34d399', 12);
        }
        if (t.def.waveGems) {
          const gm = t.def.waveGems;
          bonusGems += gm;
          this.addFloatingText(t.x, t.y - 32, `+${gm}💎`, '#22d3ee', 12);
        }
      }

      if (this.stage.endless && this.wave % 5 === 0) {
        bonusGems += 18;
        lobbyCoins += 280;
        this.addFloatingText(480, 120, '🎉 무한 보스 격파 +18💎 / +280🪙!', '#ff3b7f', 15);
      }

      this.gold += bonusGold;
      this.gemsEarned += bonusGems;
      this.coinsEarned += lobbyCoins;
      ns.save.addGems(bonusGems);
      ns.save.addCoins(lobbyCoins);
      ns.save.recordStageProgress(this.stage.id, this.wave, false);

      this.addFloatingText(480, 95, `WAVE ${this.wave} CLEAR! +${bonusGold}G / +${bonusGems}💎`, '#facc15', 15);
      this.notifyHud();

      if (!this.stage.endless && this.wave >= this.stage.totalWaves) {
        this.finishGame(true);
        return;
      }

      if (this.wave % ns.CONFIG.GRID.AUGMENT_INTERVAL === 0) {
        this.waitingForAugment = true;
        this.augmentRerolled = false;
        const choices = this.rollAugmentChoices();
        if (this.cb.onAugmentOffer) this.cb.onAugmentOffer(choices, false);
      }
    }

    rollAugmentChoices() {
      const pool = [...ns.CONFIG.AUGMENTS];
      const picks = [];
      for (let i = 0; i < 3 && pool.length > 0; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        picks.push(pool.splice(idx, 1)[0]);
      }
      return picks;
    }

    rerollAugments() {
      if (!this.waitingForAugment || this.augmentRerolled) return null;
      this.augmentRerolled = true;
      ns.audio.playClick();
      return this.rollAugmentChoices();
    }

    applyAugment(augId) {
      const aug = ns.CONFIG.AUGMENTS.find((a) => a.id === augId);
      if (!aug) return;
      this.activeAugments.push(aug);
      const ef = aug.effect;

      if (ef.dmgMult) this.mods.dmgMult += ef.dmgMult;
      if (ef.rateMult) this.mods.rateMult += ef.rateMult;
      if (ef.rangeMult) this.mods.rangeMult += ef.rangeMult;
      if (ef.critChance) this.mods.critChance += ef.critChance;
      if (ef.critMult) this.mods.critMult += ef.critMult;
      if (ef.killGoldMult) this.mods.killGoldMult += ef.killGoldMult;
      if (ef.costDiscount) this.mods.costDiscount = Math.max(-0.35, Math.min(0.45, this.mods.costDiscount + ef.costDiscount));
      if (ef.globalSlow) this.mods.globalSlow = Math.max(this.mods.globalSlow, ef.globalSlow);
      if (ef.splashMult) this.mods.splashMult += ef.splashMult;
      if (ef.extraChain) this.mods.extraChain += ef.extraChain;
      if (ef.highRarityDmg) this.mods.highRarityDmg += ef.highRarityDmg;
      if (ef.highRarityRate) this.mods.highRarityRate += ef.highRarityRate;
      if (ef.lowRarityDmg) this.mods.lowRarityDmg += ef.lowRarityDmg;
      if (ef.bossBonus) this.mods.bossBonus += ef.bossBonus;
      if (ef.armorPen) this.mods.armorPen = Math.min(0.85, this.mods.armorPen + ef.armorPen);
      if (ef.executePct) this.mods.executePct = Math.max(this.mods.executePct, ef.executePct);

      if (ef.instantGold) this.gold += ef.instantGold;
      if (ef.maxCore) this.maxHp += ef.maxCore;
      if (ef.maxCoreDelta) {
        this.maxHp = Math.max(1, this.maxHp + ef.maxCoreDelta);
        this.hp = Math.min(this.hp, this.maxHp);
      }
      if (ef.healCore) this.hp = Math.min(this.maxHp, this.hp + ef.healCore);

      this.waitingForAugment = false;
      ns.audio.playAugment();
      this.notifyAugments();
      this.notifyHud();
      if (this.selectedTower && this.cb.onSelectTower) this.cb.onSelectTower(this.selectedTower);
    }

    finishGame(victory) {
      if (this.ended) return;
      this.ended = true;

      let clearGemBonus = 0;
      let clearCoinBonus = 0;
      let isFirstClear = false;
      let chestDrops = [];

      if (victory) {
        isFirstClear = !ns.save.isStageCleared(this.stage.id);
        clearGemBonus = isFirstClear ? this.stage.firstClearGems : this.stage.repeatClearGems;
        clearCoinBonus = this.stage.clearCoins || 0;

        if (clearGemBonus > 0) {
          this.gemsEarned += clearGemBonus;
          ns.save.addGems(clearGemBonus);
        }
        if (clearCoinBonus > 0) {
          this.coinsEarned += clearCoinBonus;
          ns.save.addCoins(clearCoinBonus);
        }

        // Roll Clash Royale Victory Chest shards!
        chestDrops = ns.STAGES.rollVictoryChest(this.stage);
        for (const drop of chestDrops) {
          ns.save.addCardCopies(drop.id, drop.count);
        }

        ns.save.recordStageProgress(this.stage.id, this.wave, true);
        ns.audio.playVictory();
      } else {
        ns.save.recordStageProgress(this.stage.id, Math.max(0, this.wave - 1), false);
        ns.audio.playDefeat();
      }

      if (this.cb.onGameEnd) {
        this.cb.onGameEnd({
          victory,
          isFirstClear,
          stage: this.stage,
          wave: this.wave,
          kills: this.kills,
          gemsEarned: this.gemsEarned,
          coinsEarned: this.coinsEarned,
          clearGemBonus,
          chestDrops
        });
      }
    }

    triggerShake(dur, intensity) {
      this.shakeTime = Math.max(this.shakeTime, dur);
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    addRing(x, y, radius, color, life = 0.3, lineWidth = 4) {
      this.effects.push({ kind: 'RING', x, y, radius, color, life, maxLife: life, lineWidth });
    }

    addPillar(x, y, width, color, life = 0.45) {
      this.effects.push({ kind: 'PILLAR', x, y, width, color, life, maxLife: life });
    }

    addBeam(x1, y1, x2, y2, color, life = 0.15, lineWidth = 3, jitter = 10) {
      this.effects.push({ kind: 'BEAM', x1, y1, x2, y2, color, life, maxLife: life, lineWidth, jitter });
    }

    spawnSparks(x, y, count, color) {
      if (this.effects.length > 180) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 110;
        this.effects.push({
          kind: 'SPARK',
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: Math.random() < 0.4 ? 4 : 3,
          color,
          life: 0.22 + Math.random() * 0.2,
          maxLife: 0.42
        });
      }
    }

    addFloatingText(x, y, text, color = '#fff', size = 12) {
      if (this.floatingTexts.length > 42) this.floatingTexts.shift();
      this.floatingTexts.push({ x, y, text, color, size, life: 1.0 });
    }

    notifyHud() {
      if (this.cb.onHudUpdate) this.cb.onHudUpdate(this);
    }

    notifyAugments() {
      if (this.cb.onAugmentsUpdate) this.cb.onAugmentsUpdate(this.activeAugments);
    }
  }

  ns.TowerDefenseGame = TowerDefenseGame;
})(window.AetherV12);
