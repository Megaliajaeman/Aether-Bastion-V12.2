window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  /*
   * V12.2 INTENSE SUBCULTURE GACHA CUTSCENE ENGINE
   * - Portal Charge -> Celestial Meteor -> Fake-Out Rank-Up Shatter -> Impact Flash
   * - EPIC+: Pre-Reveal Cut-In Beat (Lightning Strike / Golden Pillar / Void Prism Tear)
   *   + Continuous Speedlines / God-Rays / Sunburst / Fireworks + Heavy Screen Shake!
   */
  class GachaCutscene {
    constructor(onFinish) {
      this.onFinish = onFinish;
      this.overlay = document.getElementById('gachaCutscene');
      this.canvas = document.getElementById('gachaCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.phaseBadge = document.getElementById('gachaPhaseBadge');
      this.revealStage = document.getElementById('gachaRevealStage');
      this.revealCard = document.getElementById('gachaRevealCard');
      this.summaryStage = document.getElementById('gachaSummaryStage');

      this.active = false;
      this.rafId = null;
      this.payload = null;
      this.phase = 'IDLE'; // CHARGE -> METEOR -> SHATTER -> FLASH -> PRE_REVEAL -> REVEAL -> SUMMARY
      this.timer = 0;
      this.revealIdx = 0;
      this.activeRevealRarity = 'COMMON';

      this.stars = [];
      this.particles = [];
      this.rings = [];
      this.bolts = [];
      this.shake = 0;
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
      this.pillarAlpha = 0;
      this.pillarColor = '#facc15';

      this.bindControls();
    }

    bindControls() {
      document.getElementById('btnGachaSkip').addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.active) return;
        ns.audio.playClick();
        this.jumpToSummary();
      });

      this.revealStage.addEventListener('click', () => {
        if (!this.active) return;
        if (this.phase === 'PRE_REVEAL') {
          // Clicking during anticipation immediately triggers the slam
          this.showRevealCard(this.revealIdx);
          return;
        }
        if (this.phase === 'REVEAL') {
          this.advanceReveal();
        }
      });
    }

    resizeCanvas() {
      const w = Math.max(520, Math.floor(window.innerWidth / 2));
      const h = Math.max(290, Math.floor(window.innerHeight / 2));
      this.canvas.width = w;
      this.canvas.height = h;
      this.ctx.imageSmoothingEnabled = false;
      this.initStars(w, h);
    }

    initStars(w, h) {
      this.stars = [];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          s: Math.random() < 0.22 ? 3 : 2,
          twinkle: Math.random() * Math.PI * 2,
          speed: 14 + Math.random() * 34
        });
      }
    }

    getRarityHex(rarity, tSec = 0) {
      if (rarity === 'MYTHIC') {
        const hue = (tSec * 240) % 360;
        return `hsl(${hue}, 95%, 62%)`;
      }
      return (ns.CONFIG.RARITIES[rarity] || ns.CONFIG.RARITIES.COMMON).color;
    }

    isHighRarity(rarity) {
      return rarity === 'EPIC' || rarity === 'LEGENDARY' || rarity === 'MYTHIC';
    }

    play(payload) {
      this.payload = payload;
      this.active = true;
      this.phase = 'CHARGE';
      this.timer = 0;
      this.revealIdx = 0;
      this.activeRevealRarity = 'COMMON';
      this.particles = [];
      this.rings = [];
      this.bolts = [];
      this.shake = 0;
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
      this.pillarAlpha = 0;

      this.resizeCanvas();
      this.overlay.classList.remove('hidden');
      this.revealStage.classList.add('hidden');
      this.summaryStage.classList.add('hidden');
      document.getElementById('btnGachaSkip').classList.remove('hidden');
      this.phaseBadge.textContent = 'SUMMON PORTAL OPENING...';

      ns.audio.setBgmDuck(true, 0.06);
      ns.audio.playGachaCharge();

      let last = performance.now();
      const loop = (now) => {
        if (!this.active) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.update(dt, now / 1000);
        this.render(now / 1000);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.active = false;
      ns.audio.setBgmDuck(false);
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.overlay.classList.add('hidden');
      if (this.onFinish) this.onFinish();
    }

    spawnBurst(x, y, count, color, speed = 180) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.25 + Math.random() * 0.95);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          gravity: 0,
          size: Math.random() < 0.35 ? 4 : 2,
          color: color === 'RAINBOW' ? `hsl(${Math.random() * 360}, 95%, 62%)` : color,
          life: 0.45 + Math.random() * 0.65,
          maxLife: 1.1
        });
      }
    }

    spawnRing(x, y, maxR, color, life = 0.55, lineWidth = 4) {
      this.rings.push({ x, y, maxR, color, life, maxLife: life, lineWidth });
    }

    spawnLightning(x1, y1, x2, y2, color, life = 0.25, width = 3) {
      const pts = [{ x: x1, y: y1 }];
      const segs = 7;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        pts.push({
          x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 34,
          y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18
        });
      }
      pts.push({ x: x2, y: y2 });
      this.bolts.push({ pts, color, life, maxLife: life, width });
    }

    update(dt, tSec) {
      const w = this.canvas.width;
      const h = this.canvas.height;
      this.timer += dt;

      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 24);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
      if (this.pillarAlpha > 0 && this.phase !== 'PRE_REVEAL') {
        this.pillarAlpha = Math.max(0, this.pillarAlpha - dt * 1.15);
      }

      for (const s of this.stars) {
        s.x -= s.speed * dt;
        if (s.x < 0) s.x = w;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.gravity) p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].life -= dt;
        if (this.rings[i].life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      if (this.phase === 'CHARGE') {
        if (Math.random() < 0.78) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 115 + Math.random() * 75;
          this.particles.push({
            x: w / 2 + Math.cos(ang) * rad,
            y: h / 2 + Math.sin(ang) * rad,
            vx: -Math.cos(ang) * 150,
            vy: -Math.sin(ang) * 150,
            gravity: 0,
            size: 3,
            color: '#67e8f9',
            life: 0.52,
            maxLife: 0.52
          });
        }
        if (this.timer >= 0.72) {
          this.phase = 'METEOR';
          this.timer = 0;
          this.phaseBadge.textContent = '★ CELESTIAL METEOR FALLING ★';
          ns.audio.playGachaMeteor();
        }
      } else if (this.phase === 'METEOR') {
        const shownRarity = this.payload.fakeout ? 'EPIC' : this.payload.bestRarity;
        const p = Math.min(1, this.timer / 0.85);
        const mx = w * 0.1 + (w * 0.4) * p;
        const my = h * 0.06 + (h * 0.44) * p;
        const col = shownRarity === 'MYTHIC' ? 'RAINBOW' : this.getRarityHex(shownRarity, tSec);
        this.spawnBurst(mx, my, 5, col, 72);

        if (this.timer >= 0.85) {
          if (this.payload.fakeout) {
            this.phase = 'SHATTER';
            this.timer = 0;
            this.shake = 14;
            this.phaseBadge.textContent = '⚡ RANK UP!! 상위 등급 승격!! ⚡';
            ns.audio.playGachaFakeoutCrack();
            this.spawnBurst(w / 2, h / 2, 65, '#c084fc', 210);
            this.spawnRing(w / 2, h / 2, 160, '#c084fc', 0.5, 5);
          } else {
            this.triggerImpact(w, h, tSec);
          }
        }
      } else if (this.phase === 'SHATTER') {
        if (Math.random() < 0.45) {
          const ang = Math.random() * Math.PI * 2;
          this.spawnLightning(w / 2, h / 2, w / 2 + Math.cos(ang) * 160, h / 2 + Math.sin(ang) * 160, this.getRarityHex(this.payload.bestRarity, tSec), 0.18, 3);
        }
        if (this.timer >= 0.68) {
          this.triggerImpact(w, h, tSec);
        }
      } else if (this.phase === 'FLASH') {
        if (this.timer >= 0.42) {
          this.beginRevealIndex(0);
        }
      } else if (this.phase === 'PRE_REVEAL') {
        // Dramatic 0.34s cut-in strike before EPIC / LEGENDARY / MYTHIC slams onto screen!
        const rar = this.activeRevealRarity;
        if (rar === 'EPIC' && Math.random() < 0.55) {
          this.spawnLightning(w / 2 + (Math.random() - 0.5) * 90, 0, w / 2 + (Math.random() - 0.5) * 28, h / 2, '#d8b4fe', 0.2, 4);
        } else if (rar === 'LEGENDARY' && Math.random() < 0.65) {
          this.spawnBurst(w / 2, h / 2, 6, '#facc15', 140);
        } else if (rar === 'MYTHIC' && Math.random() < 0.85) {
          const ang = Math.random() * Math.PI * 2;
          this.spawnLightning(w / 2, h / 2, w / 2 + Math.cos(ang) * 190, h / 2 + Math.sin(ang) * 150, `hsl(${Math.random() * 360}, 95%, 65%)`, 0.2, 4);
        }

        const waitDur = rar === 'MYTHIC' ? 0.44 : (rar === 'LEGENDARY' ? 0.38 : 0.30);
        if (this.timer >= waitDur) {
          this.showRevealCard(this.revealIdx);
        }
      } else if (this.phase === 'REVEAL') {
        // Ambient hype effects while viewing EPIC / LEGENDARY / MYTHIC card!
        const rar = this.activeRevealRarity;
        if (rar === 'EPIC' && Math.random() < 0.16) {
          const ang = Math.random() * Math.PI * 2;
          const x1 = w / 2 + Math.cos(ang) * 65;
          const y1 = h / 2 + Math.sin(ang) * 65;
          this.spawnLightning(x1, y1, x1 + Math.cos(ang) * 75, y1 + Math.sin(ang) * 75, '#c084fc', 0.16, 2);
        } else if (rar === 'LEGENDARY' && Math.random() < 0.45) {
          // Golden stardust rain
          this.particles.push({
            x: Math.random() * w,
            y: -4,
            vx: (Math.random() - 0.5) * 18,
            vy: 65 + Math.random() * 65,
            gravity: 0,
            size: Math.random() < 0.4 ? 4 : 2,
            color: Math.random() < 0.5 ? '#fde047' : '#fef9c3',
            life: 2.2,
            maxLife: 2.2
          });
        } else if (rar === 'MYTHIC' && Math.random() < 0.65) {
          // Continuous rainbow prism sparks & occasional mini-firework
          this.particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 55,
            vy: -25 - Math.random() * 45,
            gravity: 0,
            size: Math.random() < 0.45 ? 4 : 2,
            color: `hsl(${Math.random() * 360}, 95%, 64%)`,
            life: 1.0,
            maxLife: 1.0
          });
          if (Math.random() < 0.08) {
            this.spawnBurst(w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.7), 16, 'RAINBOW', 110);
          }
        }
      }
    }

    triggerImpact(w, h, tSec) {
      const rar = this.payload.bestRarity;
      this.phase = 'FLASH';
      this.timer = 0;
      this.flashAlpha = 1.0;
      this.flashColor = rar === 'EPIC' ? '#e9d5ff' : (rar === 'LEGENDARY' ? '#fef08a' : '#ffffff');
      this.shake = (rar === 'MYTHIC') ? 20 : (rar === 'LEGENDARY' ? 16 : (rar === 'EPIC' ? 12 : 7));
      ns.audio.playGachaImpact(rar);
      const col = rar === 'MYTHIC' ? 'RAINBOW' : this.getRarityHex(rar, tSec);
      this.spawnBurst(w / 2, h / 2, 105, col, 270);
      this.spawnRing(w / 2, h / 2, 220, col === 'RAINBOW' ? '#ff3b7f' : col, 0.55, 6);
    }

    beginRevealIndex(idx) {
      this.revealIdx = idx;
      const item = this.payload.results[idx];
      this.activeRevealRarity = item.rarity;

      if (this.isHighRarity(item.rarity)) {
        // Trigger intense pre-reveal cut-in!
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.phase = 'PRE_REVEAL';
        this.timer = 0;
        this.revealStage.classList.remove('hidden');
        this.revealCard.classList.add('hidden');

        this.pillarAlpha = 1.0;
        this.pillarColor = item.rarity === 'MYTHIC' ? 'RAINBOW' : ns.CONFIG.RARITIES[item.rarity].color;
        this.shake = item.rarity === 'MYTHIC' ? 18 : (item.rarity === 'LEGENDARY' ? 14 : 10);

        const bannerTxt = item.rarity === 'MYTHIC'
          ? '🌈 !!! MYTHIC SIGNAL DETECTED !!! 🌈'
          : (item.rarity === 'LEGENDARY' ? '⚡ !! LEGENDARY ARRIVAL !! ⚡' : '⚡ EPIC RESONANCE ⚡');
        this.phaseBadge.textContent = bannerTxt;

        if (item.rarity === 'EPIC') {
          this.spawnLightning(w / 2, 0, w / 2, h / 2, '#c084fc', 0.3, 5);
          this.spawnRing(w / 2, h / 2, 130, '#c084fc', 0.35, 4);
        } else if (item.rarity === 'LEGENDARY') {
          this.spawnRing(w / 2, h / 2, 190, '#facc15', 0.45, 6);
          this.spawnRing(w / 2, h / 2, 110, '#fef08a', 0.35, 4);
        } else {
          this.spawnRing(w / 2, h / 2, 240, '#ff3b7f', 0.5, 6);
          this.spawnRing(w / 2, h / 2, 150, '#22d3ee', 0.42, 5);
        }
        ns.audio.playPreRevealSwell(item.rarity);
      } else {
        this.showRevealCard(idx);
      }
    }

    showRevealCard(idx) {
      this.phase = 'REVEAL';
      this.timer = 0;
      const item = this.payload.results[idx];
      const t = item.tower;
      const rar = ns.CONFIG.RARITIES[item.rarity];
      const own = item.entryAfter;
      const req = ns.CONFIG.getCardUpgradeCost(own.level);

      this.activeRevealRarity = item.rarity;
      this.revealStage.classList.remove('hidden');
      this.revealCard.classList.remove('hidden');
      this.phaseBadge.textContent = `${rar.label} (${item.rarity}) · ${idx + 1} / ${this.payload.results.length}`;

      const w = this.canvas.width;
      const h = this.canvas.height;

      // Intense Rarity-Tiered Visual & Audio Slam!
      if (item.rarity === 'MYTHIC') {
        this.flashAlpha = 0.95;
        this.flashColor = '#ffffff';
        this.shake = 22;
        this.pillarAlpha = 1.0;
        this.pillarColor = 'RAINBOW';
        this.spawnBurst(w / 2, h / 2, 130, 'RAINBOW', 280);
        this.spawnRing(w / 2, h / 2, 260, '#ff3b7f', 0.65, 6);
        this.spawnRing(w / 2, h / 2, 190, '#facc15', 0.55, 5);
        this.spawnRing(w / 2, h / 2, 120, '#22d3ee', 0.45, 4);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          this.spawnLightning(w / 2, h / 2, w / 2 + Math.cos(ang) * 200, h / 2 + Math.sin(ang) * 160, `hsl(${k * 60}, 95%, 62%)`, 0.35, 4);
        }
        ns.audio.playCardFlip('MYTHIC');
        setTimeout(() => ns.audio.playTowerSfx(t.sfx), 240);
      } else if (item.rarity === 'LEGENDARY') {
        this.flashAlpha = 0.85;
        this.flashColor = '#fef08a';
        this.shake = 16;
        this.pillarAlpha = 1.0;
        this.pillarColor = '#facc15';
        this.spawnBurst(w / 2, h / 2, 95, '#facc15', 250);
        this.spawnBurst(w / 2, h / 2, 35, '#ffffff', 180);
        this.spawnRing(w / 2, h / 2, 230, '#facc15', 0.6, 6);
        this.spawnRing(w / 2, h / 2, 145, '#fef08a', 0.45, 4);
        ns.audio.playCardFlip('LEGENDARY');
        setTimeout(() => ns.audio.playTowerSfx(t.sfx), 200);
      } else if (item.rarity === 'EPIC') {
        this.flashAlpha = 0.65;
        this.flashColor = '#d8b4fe';
        this.shake = 12;
        this.pillarAlpha = 0.9;
        this.pillarColor = '#c084fc';
        this.spawnBurst(w / 2, h / 2, 70, '#c084fc', 220);
        this.spawnRing(w / 2, h / 2, 185, '#c084fc', 0.5, 5);
        this.spawnRing(w / 2, h / 2, 110, '#e9d5ff', 0.38, 3);
        this.spawnLightning(w / 2 - 40, 0, w / 2, h / 2, '#e9d5ff', 0.3, 4);
        this.spawnLightning(w / 2 + 40, 0, w / 2, h / 2, '#c084fc', 0.3, 4);
        ns.audio.playCardFlip('EPIC');
      } else {
        this.spawnBurst(w / 2, h / 2, 24, rar.color, 150);
        ns.audio.playCardFlip(item.rarity);
      }

      // Apply rarity-tiered CSS slam class
      this.revealCard.className = `gacha-splash-card rarity-${item.rarity} slam-${item.rarity}`;
      void this.revealCard.offsetWidth;

      const banner = document.getElementById('revealRarityBanner');
      banner.className = `reveal-rarity-banner badge-${item.rarity}`;
      banner.textContent = item.rarity === 'MYTHIC'
        ? `🌈 ★ MYTHIC · 신화 ★ 🌈`
        : (item.rarity === 'LEGENDARY' ? `👑 ★ LEGENDARY · 전설 ★ 👑`
          : (item.rarity === 'EPIC' ? `⚡ ★ EPIC · 영웅 ★ ⚡` : `★ ${rar.label} (${item.rarity}) ★`));

      document.getElementById('revealSprite').src = ns.sprites.getTowerUrl(t.id);
      document.getElementById('revealName').textContent = t.name;
      document.getElementById('revealQuote').textContent = t.quote || '';
      document.getElementById('revealRole').textContent = `${t.role} · 배치 ${t.cost}G`;
      document.getElementById('revealCounter').textContent = `${idx + 1} / ${this.payload.results.length}`;

      const shardBox = document.getElementById('revealShardBox');
      if (item.status === 'NEW') {
        shardBox.innerHTML = `<span style="color:#4ade80;">✨ NEW CARD UNLOCKED!</span> (Lv.1 획득${item.addedCards > 0 ? ` + 보너스 ${item.addedCards}장` : ''})`;
      } else if (item.status === 'MAX_OVERFLOW') {
        shardBox.innerHTML = `<span style="color:#fde047;">👑 MAX 레벨 초과 환급: +${item.overflowCoins.toLocaleString()} 🪙</span>`;
      } else {
        const reqTxt = req ? `${own.cards} / ${req.cards}장` : 'MAX';
        const readyTag = (req && own.cards >= req.cards) ? ' <span style="color:#4ade80;">[⬆ 승급 가능!]</span>' : '';
        shardBox.innerHTML = `카드 조각 <span style="color:#38bdf8;">+${item.addedCards}장</span> 획득 · 보유 ${reqTxt}${readyTag}`;
      }
    }

    advanceReveal() {
      const nextIdx = this.revealIdx + 1;
      if (nextIdx >= this.payload.results.length) {
        this.jumpToSummary();
      } else {
        this.beginRevealIndex(nextIdx);
      }
    }

    jumpToSummary() {
      this.phase = 'SUMMARY';
      ns.audio.setBgmDuck(false);
      this.revealStage.classList.add('hidden');
      document.getElementById('btnGachaSkip').classList.add('hidden');
      this.summaryStage.classList.remove('hidden');

      const bestLabel = ns.CONFIG.RARITIES[this.payload.bestRarity].label;
      this.phaseBadge.textContent = `SUMMON COMPLETE · BEST: ${bestLabel}`;
      document.getElementById('gachaSummaryTitle').textContent =
        this.payload.count === 10 ? '✨ 10연차 소환 최종 결과' : '🌠 1회 소환 결과';
      document.getElementById('gachaSummarySub').textContent =
        `최고 등급: ${bestLabel} · 보유 💎 ${ns.save.data.gems.toLocaleString()}`;
      document.getElementById('btnGachaAgain').textContent =
        this.payload.count === 10 ? '✨ 10연차 다시 소환 (💎 1,600)' : '🌠 1회 다시 소환 (💎 160)';

      const grid = document.getElementById('gachaResultsGrid');
      grid.innerHTML = '';
      for (const item of this.payload.results) {
        const t = item.tower;
        const rar = ns.CONFIG.RARITIES[item.rarity];
        const card = document.createElement('div');
        card.className = `gacha-mini-card rarity-${item.rarity} ${this.isHighRarity(item.rarity) ? 'summary-glow-' + item.rarity : ''}`;
        let tag = '';
        if (item.status === 'NEW') tag = `<span style="color:#4ade80;font-size:10px;font-weight:900;">NEW!</span>`;
        else if (item.status === 'MAX_OVERFLOW') tag = `<span style="color:#fde047;font-size:10px;font-weight:900;">+${item.overflowCoins}🪙</span>`;
        else tag = `<span style="color:#38bdf8;font-size:10px;font-weight:900;">+${item.addedCards}장</span>`;

        card.innerHTML = `
          <span class="rarity-badge badge-${item.rarity}">${rar.label}</span>
          <img src="${ns.sprites.getTowerUrl(t.id)}" alt="${t.name}" />
          <div style="font-size:11px;font-weight:900;">${t.name}</div>
          ${tag}
        `;
        grid.appendChild(card);
      }
    }

    drawSunburst(ctx, cx, cy, count, radius, color, alpha, rot) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      for (let i = 0; i < count; i++) {
        const a1 = (i / count) * Math.PI * 2;
        const a2 = a1 + (Math.PI / count) * 0.55;
        ctx.fillStyle = color === 'RAINBOW' ? `hsl(${(i * (360 / count) + rot * 90) % 360}, 95%, 60%)` : color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
        ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawSpeedlines(ctx, cx, cy, maxR, color, tSec) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + Math.sin(tSec * 5 + i) * 0.04;
        const rInner = 68 + ((i * 23 + Math.floor(tSec * 120)) % 45);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
        ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        ctx.stroke();
      }
      ctx.restore();
    }

    render(tSec) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.save();
      if (this.shake > 0) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      }

      // Background tinted by active reveal rarity!
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if ((this.phase === 'REVEAL' || this.phase === 'PRE_REVEAL') && this.activeRevealRarity === 'EPIC') {
        grad.addColorStop(0, '#0c051c');
        grad.addColorStop(0.5, '#1e0d3b');
        grad.addColorStop(1, '#090414');
      } else if ((this.phase === 'REVEAL' || this.phase === 'PRE_REVEAL') && this.activeRevealRarity === 'LEGENDARY') {
        grad.addColorStop(0, '#171003');
        grad.addColorStop(0.5, '#2b1d05');
        grad.addColorStop(1, '#0d0902');
      } else if ((this.phase === 'REVEAL' || this.phase === 'PRE_REVEAL') && this.activeRevealRarity === 'MYTHIC') {
        grad.addColorStop(0, '#16051c');
        grad.addColorStop(0.5, '#1a0c2e');
        grad.addColorStop(1, '#081226');
      } else {
        grad.addColorStop(0, '#040612');
        grad.addColorStop(0.5, '#0c1026');
        grad.addColorStop(1, '#1a0e29');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Pixel starfield
      for (const s of this.stars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 2 + s.twinkle));
        ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.s, s.s);
      }

      // High-Rarity Backdrop Sunburst & Speedlines during PRE_REVEAL / REVEAL
      if (this.phase === 'PRE_REVEAL' || this.phase === 'REVEAL') {
        const rar = this.activeRevealRarity;
        const maxR = Math.hypot(w, h) * 0.65;
        if (rar === 'EPIC') {
          this.drawSunburst(ctx, cx, cy, 10, maxR, '#c084fc', 0.16, tSec * 0.6);
          this.drawSpeedlines(ctx, cx, cy, maxR, '#d8b4fe', tSec);
        } else if (rar === 'LEGENDARY') {
          this.drawSunburst(ctx, cx, cy, 14, maxR, '#facc15', 0.24, tSec * 0.9);
          this.drawSpeedlines(ctx, cx, cy, maxR, '#fef08a', tSec);
        } else if (rar === 'MYTHIC') {
          this.drawSunburst(ctx, cx, cy, 16, maxR, 'RAINBOW', 0.28, tSec * 1.3);
          this.drawSpeedlines(ctx, cx, cy, maxR, this.getRarityHex('MYTHIC', tSec), tSec);
        }
      }

      // Vertical Sky-to-Ground Light Pillar (EPIC / LEGENDARY / MYTHIC)
      if (this.pillarAlpha > 0) {
        const pw = (this.activeRevealRarity === 'MYTHIC' ? 120 : (this.activeRevealRarity === 'LEGENDARY' ? 92 : 64)) * (0.4 + 0.6 * this.pillarAlpha);
        const col = this.pillarColor === 'RAINBOW' ? this.getRarityHex('MYTHIC', tSec) : this.pillarColor;
        ctx.save();
        ctx.globalAlpha = this.pillarAlpha * 0.42;
        ctx.fillStyle = col;
        ctx.fillRect(cx - pw / 2, 0, pw, h);
        ctx.globalAlpha = this.pillarAlpha * 0.72;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - pw * 0.18, 0, pw * 0.36, h);
        ctx.restore();
      }

      // Magic Summoning Circle in CHARGE / METEOR / SHATTER
      if (this.phase === 'CHARGE' || this.phase === 'METEOR' || this.phase === 'SHATTER') {
        const r = 56 + Math.sin(tSec * 8) * 4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tSec * 1.8);
        ctx.strokeStyle = this.phase === 'SHATTER' ? '#facc15' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = this.phase === 'SHATTER' ? '#ff3b7f' : '#818cf8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Falling Meteor
      if (this.phase === 'METEOR') {
        const shownRarity = this.payload.fakeout ? 'EPIC' : this.payload.bestRarity;
        const p = Math.min(1, this.timer / 0.85);
        const mx = w * 0.1 + (w * 0.4) * p;
        const my = h * 0.06 + (h * 0.44) * p;
        const col = this.getRarityHex(shownRarity, tSec);

        ctx.strokeStyle = col;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(mx - 70, my - 48);
        ctx.lineTo(mx, my);
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.fillRect(mx - 8, my - 8, 16, 16);
      }

      // Shockwave Rings
      for (const rg of this.rings) {
        const prog = 1 - rg.life / rg.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = rg.lineWidth;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.maxR * (0.15 + 0.85 * prog), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Lightning Bolts / Dimensional Tears
      for (const b of this.bolts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i].x, b.pts[i].y);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Full-screen Flash
      if (this.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  ns.GachaCutscene = GachaCutscene;
})(window.AetherV12);
