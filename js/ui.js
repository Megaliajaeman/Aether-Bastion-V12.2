window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  const $ = (id) => document.getElementById(id);

  class AppUI {
    constructor() {
      this.currentFilter = 'ALL';
      this.currentSort = 'RARITY';
      this.modalCardId = null;
      this.lastPullCount = 10;
      this.pendingMockPurchase = null;
      this.currentStageId = 'STAGE_1';

      ns.sprites.init();
      ns.audio.setSfxMuted(!!ns.save.data.muted);
      ns.audio.setBgmMuted(!!ns.save.data.bgmMuted);
      ns.audio.playBgm('LOBBY');
      this.activeTab = 'stages';

      this.gachaFx = new ns.GachaCutscene(() => {
        this.refreshLobbyAll();
      });

      this.game = new ns.TowerDefenseGame($('gameCanvas'), {
        onHudUpdate: (g) => this.updateBattleHud(g),
        onSelectTower: (t) => this.renderBattleInspector(t),
        onAugmentOffer: (cards, rerolled) => this.openAugmentModal(cards, rerolled),
        onAugmentsUpdate: (augs) => this.renderActiveAugments(augs),
        onWaveBanner: (text) => this.showWaveBanner(text),
        onGameEnd: (summary) => this.openResultModal(summary),
        onToast: (msg) => this.toast(msg)
      });

      this.bindEvents();
      this.refreshLobbyAll();
    }

    toast(msg) {
      const container = $('toastContainer');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => el.remove(), 2700);
    }

    switchTab(tabName) {
      this.activeTab = tabName;
      document.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
      ns.audio.playBgm(tabName === 'summon' ? 'SUMMON' : 'LOBBY');
      this.refreshLobbyAll();
    }

    bindEvents() {
      // Bottom Dock Navigation
      document.querySelectorAll('.dock-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          ns.audio.playClick();
          this.switchTab(btn.dataset.tab);
        });
      });

      $('btnQuickShop').addEventListener('click', () => { ns.audio.playClick(); this.switchTab('shop'); });
      $('btnGoDeckFromStage').addEventListener('click', () => { ns.audio.playClick(); this.switchTab('deck'); });
      $('btnSummonGoShop').addEventListener('click', () => { ns.audio.playClick(); this.switchTab('shop'); });

      // Auto-unlock Web Audio BGM on first user gesture
      const unlockAudioOnce = () => {
        ns.audio.unlockAndStartBgm();
        window.removeEventListener('pointerdown', unlockAudioOnce);
        window.removeEventListener('keydown', unlockAudioOnce);
      };
      window.addEventListener('pointerdown', unlockAudioOnce);
      window.addEventListener('keydown', unlockAudioOnce);

      // SFX Toggle
      const toggleSound = () => {
        ns.save.data.muted = !ns.save.data.muted;
        ns.save.save();
        ns.audio.setSfxMuted(ns.save.data.muted);
        this.updateSoundButtons();
        if (!ns.save.data.muted) ns.audio.playClick();
      };
      $('btnSoundToggle').addEventListener('click', toggleSound);
      $('btnBattleSound').addEventListener('click', toggleSound);

      // BGM Toggle
      const toggleBgm = () => {
        ns.save.data.bgmMuted = !ns.save.data.bgmMuted;
        ns.save.save();
        ns.audio.setBgmMuted(ns.save.data.bgmMuted);
        this.updateSoundButtons();
        ns.audio.playClick();
        this.toast(ns.save.data.bgmMuted ? '🔇 배경음(BGM) 꺼짐' : '🎵 8비트 배경음(BGM) 켜짐');
      };
      $('btnBgmToggle').addEventListener('click', toggleBgm);
      $('btnBattleBgm').addEventListener('click', toggleBgm);

      // Daily Claim (30 gems F2P, 130 with Monthly Pass)
      $('btnDailyClaim').addEventListener('click', () => {
        const reward = ns.save.claimDaily();
        if (reward > 0) {
          ns.audio.playUpgrade();
          this.toast(`🎁 일일 접속 보상 💎 +${reward} 지급!`);
          this.refreshLobbyAll();
        } else {
          this.toast('오늘 일일 보상은 이미 수령했습니다!');
        }
      });

      // Subculture Gacha Buttons
      $('btnSummon1').addEventListener('click', () => this.handleGachaPull(1));
      $('btnSummon10').addEventListener('click', () => this.handleGachaPull(10));
      $('btnGachaAgain').addEventListener('click', () => this.handleGachaPull(this.lastPullCount));
      $('btnCloseGacha').addEventListener('click', () => {
        ns.audio.playClick();
        this.gachaFx.stop();
      });

      // Deck & Collection Controls
      $('btnAutoDeck').addEventListener('click', () => {
        ns.audio.playDeploy();
        ns.save.autoBuildBestDeck();
        this.toast('⚡ 최강 배틀 덱으로 자동 편성되었습니다!');
        this.refreshLobbyAll();
      });
      $('btnClearDeck').addEventListener('click', () => {
        ns.audio.playClick();
        const first = Object.keys(ns.save.data.owned)[0] || 'GUARD';
        ns.save.data.deck = [first];
        ns.save.save();
        this.refreshLobbyAll();
      });

      $('rarityFilters').addEventListener('click', (ev) => {
        const btn = ev.target.closest('.f-tab');
        if (!btn) return;
        ns.audio.playClick();
        this.currentFilter = btn.dataset.rarity;
        document.querySelectorAll('.f-tab').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderInventory();
      });

      $('sortSelect').addEventListener('change', (ev) => {
        ns.audio.playClick();
        this.currentSort = ev.target.value;
        this.renderInventory();
      });

      // Card Detail & Upgrade Modal
      $('btnCloseCardModal').addEventListener('click', () => {
        ns.audio.playClick();
        $('cardDetailModal').classList.add('hidden');
      });
      $('cardDetailModal').addEventListener('click', (ev) => {
        if (ev.target === $('cardDetailModal')) $('cardDetailModal').classList.add('hidden');
      });
      $('btnCardUpgrade').addEventListener('click', () => {
        if (!this.modalCardId) return;
        const res = ns.save.upgradeCard(this.modalCardId);
        if (res.ok) {
          ns.audio.playCardLevelUp();
          this.toast(`⬆️ ${ns.CONFIG.TOWERS[this.modalCardId].name} 카드 Lv.${res.newLevel} 승급 완료!`);
          this.openCardDetailModal(this.modalCardId);
          this.refreshLobbyAll();
        } else {
          ns.audio.playClick();
          this.toast(res.msg);
        }
      });
      $('btnCardEquip').addEventListener('click', () => {
        if (!this.modalCardId) return;
        const res = ns.save.equipTower(this.modalCardId);
        if (res.ok) {
          ns.audio.playDeploy();
          this.toast(res.equipped ? '배틀 덱에 장착했습니다!' : '배틀 덱에서 해제했습니다.');
          this.openCardDetailModal(this.modalCardId);
          this.refreshLobbyAll();
        } else {
          ns.audio.playClick();
          this.toast(res.msg);
        }
      });

      // Coupons & Save Management
      $('btnRedeemCoupon').addEventListener('click', () => {
        const res = ns.save.redeemCoupon($('couponInput').value);
        if (res.ok) {
          ns.audio.playCardLevelUp();
          $('couponInput').value = '';
          this.refreshLobbyAll();
        } else {
          ns.audio.playClick();
        }
        this.toast(res.msg);
      });
      $('couponInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') $('btnRedeemCoupon').click();
      });

      $('btnExportSave').addEventListener('click', () => {
        const json = ns.save.getExportString();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(json).then(
            () => this.toast('📋 세이브 JSON이 클립보드에 복사되었습니다.'),
            () => this.toast('클립보드 복사 권한을 확인해주세요.')
          );
        } else {
          this.toast('클립보드 API를 지원하지 않는 환경입니다.');
        }
      });

      $('btnResetSave').addEventListener('click', () => {
        if (window.confirm('정말 모든 카드, 레벨, 젬, 스테이지 기록을 초기화할까요?')) {
          ns.save.reset();
          ns.audio.playClick();
          this.toast('세이브 데이터를 초기화했습니다 (초기 160💎 / 500🪙).');
          this.refreshLobbyAll();
        }
      });

      // Mock Shop Modal
      $('btnCancelMockBuy').addEventListener('click', () => {
        ns.audio.playClick();
        this.pendingMockPurchase = null;
        $('shopModal').classList.add('hidden');
      });
      $('btnConfirmMockBuy').addEventListener('click', () => {
        if (!this.pendingMockPurchase) return;
        const p = this.pendingMockPurchase;
        if (p.type === 'PASS') {
          ns.save.data.passes[p.id] = true;
          if (p.instantGems) ns.save.addGems(p.instantGems);
          ns.save.save();
          ns.audio.playGachaImpact('LEGENDARY');
          this.toast(`👑 [결제 완료] ${p.name} 활성화!`);
        } else if (p.type === 'GEMS') {
          ns.save.data.firstBuyUsed[p.id] = true;
          ns.save.addGems(p.total);
          ns.audio.playGachaImpact('EPIC');
          this.toast(`💎 [충전 완료] ${p.total.toLocaleString()} 젬 지급!`);
        }
        this.pendingMockPurchase = null;
        $('shopModal').classList.add('hidden');
        this.refreshLobbyAll();
      });

      // ==================== BATTLE CONTROLS ====================
      $('btnNextWave').addEventListener('click', () => this.game.callNextWave());
      $('btnSpeed').addEventListener('click', () => this.game.cycleSpeed());
      $('btnPause').addEventListener('click', () => this.game.togglePause());
      $('btnRetreat').addEventListener('click', () => {
        if (this.game.ended || window.confirm('전투를 종료하고 로비로 돌아갈까요? (이미 획득한 젬·코인은 유지됩니다)')) {
          this.returnToLobby();
        }
      });

      $('btnCloseInspector').addEventListener('click', () => {
        this.game.selectedTower = null;
        this.renderBattleInspector(null);
      });
      $('btnCycleTarget').addEventListener('click', () => this.game.cycleSelectedTargetMode());
      $('btnUpgradeTower').addEventListener('click', () => this.game.upgradeSelectedTower());
      $('btnSellTower').addEventListener('click', () => this.game.sellSelectedTower());

      $('btnRerollAugment').addEventListener('click', () => {
        const cards = this.game.rerollAugments();
        if (cards) this.openAugmentModal(cards, true);
      });

      $('btnResultRetry').addEventListener('click', () => {
        $('resultModal').classList.add('hidden');
        this.launchStage(this.currentStageId);
      });
      $('btnResultLobby').addEventListener('click', () => {
        $('resultModal').classList.add('hidden');
        this.returnToLobby();
      });

      // Canvas Pointer Mapping
      const canvas = $('gameCanvas');
      const getTileFromEvent = (ev) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
        const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
        const scaleX = ns.CONFIG.GRID.WIDTH / rect.width;
        const scaleY = ns.CONFIG.GRID.HEIGHT / rect.height;
        const col = Math.floor(((clientX - rect.left) * scaleX) / ns.CONFIG.GRID.TILE);
        const row = Math.floor(((clientY - rect.top) * scaleY) / ns.CONFIG.GRID.TILE);
        return { col, row };
      };

      canvas.addEventListener('mousemove', (ev) => {
        if (!this.game.running) return;
        this.game.hoverTile = getTileFromEvent(ev);
      });
      canvas.addEventListener('mouseleave', () => { this.game.hoverTile = null; });
      canvas.addEventListener('click', (ev) => {
        if (!this.game.running || this.game.ended || this.game.waitingForAugment) return;
        const { col, row } = getTileFromEvent(ev);
        if (this.game.deployTowerId) {
          this.game.placeTower(col, row);
          this.renderDeployBar();
          return;
        }
        const existing = this.game.towers.find((t) => t.col === col && t.row === row);
        this.game.selectedTower = existing || null;
        if (existing) ns.audio.playClick();
        this.renderBattleInspector(this.game.selectedTower);
      });

      window.addEventListener('keydown', (ev) => {
        if (!$('battleView').classList.contains('active')) return;
        if (ev.key === 'Escape') {
          this.game.deployTowerId = null;
          this.game.selectedTower = null;
          this.renderBattleInspector(null);
          this.renderDeployBar();
        } else if (ev.key === ' ') {
          ev.preventDefault();
          this.game.togglePause();
        } else if (/^[1-6]$/.test(ev.key)) {
          const idx = Number(ev.key) - 1;
          if (ns.save.data.deck[idx]) this.selectDeployTower(ns.save.data.deck[idx]);
        }
      });
    }

    // ==================== LOBBY RENDERING ====================
    refreshLobbyAll() {
      const s = ns.save.data;
      $('lobbyGems').textContent = s.gems.toLocaleString();
      $('lobbyCoins').textContent = s.coins.toLocaleString();

      const dailyBtn = $('btnDailyClaim');
      const canDaily = ns.save.canClaimDaily();
      const dailyAmt = ns.save.getDailyGemAmount();
      dailyBtn.disabled = !canDaily;
      dailyBtn.textContent = canDaily ? `🎁 일일 ${dailyAmt}💎` : '✅ 수령완료';

      $('dockUpgradeDot').classList.toggle('hidden', !ns.save.canUpgradeAnyCard());
      this.updateSoundButtons();
      this.renderStages();
      this.renderGachaPanel();
      this.renderDeckAndInventory();
      this.renderShop();
    }

    updateSoundButtons() {
      const sfxMuted = !!ns.save.data.muted;
      const bgmMuted = !!ns.save.data.bgmMuted;
      $('btnSoundToggle').textContent = sfxMuted ? '🔇 SFX' : '🔊 SFX';
      $('btnBattleSound').textContent = sfxMuted ? '🔇' : '🔊';
      $('btnBgmToggle').textContent = bgmMuted ? '🔇 BGM' : '🎵 BGM';
      $('btnBattleBgm').textContent = bgmMuted ? '🔇' : '🎵';
    }

    renderStages() {
      const mini = $('stageDeckPreview');
      mini.innerHTML = '';
      for (const tid of ns.save.data.deck) {
        const def = ns.CONFIG.TOWERS[tid];
        const own = ns.save.data.owned[tid];
        if (!def || !own) continue;
        const el = document.createElement('div');
        el.className = `strip-mini-card rarity-${def.rarity}`;
        el.title = `${def.name} (Lv.${own.level})`;
        el.innerHTML = `<img src="${ns.sprites.getTowerUrl(tid)}" alt="${def.name}" /><span class="strip-mini-lv">L${own.level}</span>`;
        mini.appendChild(el);
      }

      const grid = $('stageGrid');
      grid.innerHTML = '';
      for (const st of ns.STAGES.LIST) {
        const prog = ns.save.data.stageClears[st.id] || { cleared: false, bestWave: 0 };
        const clearRewardText = st.endless
          ? `웨이브당 +${st.waveGems}💎 · 5W 보스마다 +18💎 & +280🪙`
          : (prog.cleared
              ? `반복 클리어: +${st.repeatClearGems}💎 · +${st.clearCoins}🪙 · 🎁 상자(${st.chestCards}장)`
              : `최초 클리어: +${st.firstClearGems}💎 · +${st.clearCoins}🪙 · 🎁 상자(${st.chestCards}장)`);

        const card = document.createElement('div');
        card.className = 'stage-card pixel-panel';
        card.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="stage-card-top">
              <h3>${st.order}. ${st.name}</h3>
              <span class="stage-diff ${st.diffClass}">${st.diffLabel}</span>
            </div>
            <div class="stage-swatch" style="background:linear-gradient(90deg, ${st.theme.grassA}, ${st.theme.pathA}, ${st.theme.accent});"></div>
            <p class="sub-txt">${st.desc}</p>
            <ul class="stage-stats">
              <li>🌊 웨이브: ${st.endless ? '무한 (∞)' : st.totalWaves + ' 웨이브'} · ❤️ 코어 ${st.coreHp}</li>
              <li>🪙 시작 골드: ${st.startGold}G · 최고 기록: ${prog.cleared ? '🏆 CLEAR' : (prog.bestWave > 0 ? 'WAVE ' + prog.bestWave : '미도전')}</li>
            </ul>
            <div class="stage-reward-tag">${clearRewardText}</div>
          </div>
          <button class="px-btn btn-emerald" style="width:100%;">⚔️ 출격하기</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          ns.audio.playWaveStart();
          this.launchStage(st.id);
        });
        grid.appendChild(card);
      }
    }

    renderGachaPanel() {
      const s = ns.save.data;
      const useLuck = !!s.passes.LUCK_PASS;
      $('luckBadge').classList.toggle('hidden', !useLuck);

      const showcase = $('bannerShowcase');
      showcase.innerHTML = '';
      ['RICK_ASTLEY', 'DOGE_MASTER', 'RONALDO', 'ISHOWSPEED', 'GIGACHAD', 'CASEOH'].forEach((id) => {
        const t = ns.CONFIG.TOWERS[id];
        const card = document.createElement('div');
        card.className = `spot-card rarity-${t.rarity}`;
        card.innerHTML = `
          <span class="rarity-badge badge-${t.rarity}">${ns.CONFIG.RARITIES[t.rarity].label}</span>
          <img src="${ns.sprites.getTowerUrl(id)}" alt="${t.name}" />
          <strong>${t.name}</strong>
        `;
        showcase.appendChild(card);
      });

      const legPct = Math.min(100, (s.pity.leg / ns.gacha.PITY_LEG) * 100);
      const mythPct = Math.min(100, (s.pity.mythic / ns.gacha.PITY_MYTHIC) * 100);
      $('gachaLegText').textContent = `${s.pity.leg} / ${ns.gacha.PITY_LEG}`;
      $('gachaLegFill').style.width = `${legPct}%`;
      $('gachaMythicText').textContent = `${s.pity.mythic} / ${ns.gacha.PITY_MYTHIC}`;
      $('gachaMythicFill').style.width = `${mythPct}%`;

      const list = $('rateTableList');
      list.innerHTML = '';
      for (const key of ns.CONFIG.RARITY_ORDER) {
        const r = ns.CONFIG.RARITIES[key];
        const rate = useLuck ? r.luckRate : r.rate;
        const li = document.createElement('li');
        li.className = 'rate-row';
        li.style.borderLeftColor = r.color;
        li.innerHTML = `<span style="color:${r.color}">${r.label} (${key})</span><span>${rate.toFixed(1)}% · 중복 +${r.dupCards}장</span>`;
        list.appendChild(li);
      }
    }

    handleGachaPull(count) {
      this.lastPullCount = count;
      const res = ns.gacha.pull(count);
      if (!res.ok) {
        ns.audio.playClick();
        this.toast(res.msg);
        return;
      }
      this.refreshLobbyAll();
      this.gachaFx.play(res);
    }

    // ==================== CLASH ROYALE / PVZ DECK & COLLECTION ====================
    buildClashCardEl(tower, opts = {}) {
      const s = ns.save.data;
      const own = s.owned[tower.id];
      const equipped = s.deck.includes(tower.id);
      const card = document.createElement('div');
      card.className = `cr-card rarity-${tower.rarity} ${own ? '' : 'unowned'}`;

      let barHtml = '';
      let upArrow = '';
      if (own) {
        const req = ns.CONFIG.getCardUpgradeCost(own.level);
        if (!req) {
          barHtml = `<div class="cr-bar-wrap"><div class="cr-bar ready"><div class="cr-bar-fill" style="width:100%"></div><span class="cr-bar-txt">MAX LV</span></div></div>`;
        } else {
          const pct = Math.min(100, Math.round((own.cards / req.cards) * 100));
          const ready = own.cards >= req.cards;
          barHtml = `<div class="cr-bar-wrap"><div class="cr-bar ${ready ? 'ready' : ''}"><div class="cr-bar-fill" style="width:${pct}%"></div><span class="cr-bar-txt">${own.cards}/${req.cards}</span></div></div>`;
          if (ready && s.coins >= req.coins) upArrow = `<span class="cr-up-arrow">⬆</span>`;
        }
      } else {
        barHtml = `<div class="cr-bar-wrap"><div class="cr-bar"><span class="cr-bar-txt">미발견</span></div></div>`;
      }

      card.innerHTML = `
        <span class="cr-cost-drop">${tower.cost}G</span>
        ${equipped && !opts.inDeckBar ? '<span class="cr-equipped-pill">장착</span>' : ''}
        <div class="cr-sprite-box"><img src="${ns.sprites.getTowerUrl(tower.id)}" alt="${tower.name}" /></div>
        <div class="cr-name">${tower.name}</div>
        <div class="cr-lv-tag">${own ? `Lv.${own.level}` : ns.CONFIG.RARITIES[tower.rarity].label}</div>
        ${barHtml}
        ${upArrow}
      `;

      card.addEventListener('click', () => {
        ns.audio.playClick();
        this.openCardDetailModal(tower.id);
      });
      return card;
    }

    renderDeckAndInventory() {
      const s = ns.save.data;
      const maxSlots = ns.save.getMaxDeckSlots();
      $('deckCountText').textContent = `${s.deck.length}/${maxSlots}`;

      const avg = s.deck.length > 0
        ? Math.round(s.deck.reduce((sum, id) => sum + (ns.CONFIG.TOWERS[id] ? ns.CONFIG.TOWERS[id].cost : 0), 0) / s.deck.length)
        : 0;
      $('deckAvgCost').textContent = `${avg}G`;

      const slotsWrap = $('equippedSlots');
      slotsWrap.innerHTML = '';
      for (let i = 0; i < 6; i++) {
        if (i >= maxSlots) {
          const lock = document.createElement('div');
          lock.className = 'cr-card locked-slot';
          lock.innerHTML = `<div style="font-size:20px;">🔒</div><div>6번 슬롯<br/>상점 확장권</div>`;
          slotsWrap.appendChild(lock);
        } else if (s.deck[i] && ns.CONFIG.TOWERS[s.deck[i]]) {
          slotsWrap.appendChild(this.buildClashCardEl(ns.CONFIG.TOWERS[s.deck[i]], { inDeckBar: true }));
        } else {
          const empty = document.createElement('div');
          empty.className = 'cr-card empty-slot';
          empty.innerHTML = `<div>빈 슬롯 #${i + 1}</div><div style="font-size:10px;">아래 카드 클릭</div>`;
          slotsWrap.appendChild(empty);
        }
      }

      this.renderInventory();
    }

    renderInventory() {
      const s = ns.save.data;
      const grid = $('inventoryGrid');
      grid.innerHTML = '';
      $('collectionCount').textContent = `발견: ${Object.keys(s.owned).length} / ${ns.CONFIG.TOWER_LIST.length}`;

      const list = [...ns.CONFIG.TOWER_LIST].filter((t) => this.currentFilter === 'ALL' || t.rarity === this.currentFilter);
      list.sort((a, b) => {
        const oa = s.owned[a.id];
        const ob = s.owned[b.id];
        if (!!ob !== !!oa) return (ob ? 1 : 0) - (oa ? 1 : 0);

        if (this.currentSort === 'UPGRADE') {
          const ua = ns.save.canUpgradeCard(a.id) ? 1 : 0;
          const ub = ns.save.canUpgradeCard(b.id) ? 1 : 0;
          if (ub !== ua) return ub - ua;
        } else if (this.currentSort === 'LEVEL') {
          const la = oa ? oa.level : 0;
          const lb = ob ? ob.level : 0;
          if (lb !== la) return lb - la;
        } else if (this.currentSort === 'COST') {
          if (a.cost !== b.cost) return a.cost - b.cost;
        }
        return ns.CONFIG.RARITIES[b.rarity].powerRank - ns.CONFIG.RARITIES[a.rarity].powerRank;
      });

      for (const t of list) {
        grid.appendChild(this.buildClashCardEl(t));
      }
    }

    openCardDetailModal(towerId) {
      this.modalCardId = towerId;
      const t = ns.CONFIG.TOWERS[towerId];
      const own = ns.save.data.owned[towerId];
      const rar = ns.CONFIG.RARITIES[t.rarity];
      const lv = own ? own.level : 1;
      const req = own ? ns.CONFIG.getCardUpgradeCost(lv) : null;
      const equipped = ns.save.data.deck.includes(towerId);

      $('cdArtWrap').className = `cd-art-wrap rarity-${t.rarity}`;
      $('cdSprite').src = ns.sprites.getTowerUrl(t.id);
      $('cdLevelBadge').textContent = own ? `Lv.${lv}` : '미보유';

      const rb = $('cdRarityBadge');
      rb.className = `rarity-badge badge-${t.rarity}`;
      rb.textContent = `${rar.label} (${t.rarity})`;

      $('cdName').textContent = t.name;
      $('cdRole').textContent = `${t.role} · ${t.quote || ''}`;

      if (!own) {
        $('cdProgFill').style.width = '0%';
        $('cdProgText').textContent = '소환 또는 상자에서 획득';
      } else if (!req) {
        $('cdProgFill').style.width = '100%';
        $('cdProgText').textContent = 'MAX LEVEL';
      } else {
        const pct = Math.min(100, Math.round((own.cards / req.cards) * 100));
        $('cdProgFill').style.width = `${pct}%`;
        $('cdProgFill').className = `px-progress-fill ${own.cards >= req.cards ? 'fill-green' : 'fill-blue'}`;
        $('cdProgText').textContent = `${own.cards} / ${req.cards}장`;
      }

      const curDmg = Math.round(t.damage * (1 + (lv - 1) * 0.18));
      const nextDmg = Math.round(t.damage * (1 + lv * 0.18));
      const curRng = Math.round(t.range * (1 + (lv - 1) * 0.04));
      const nextRng = Math.round(t.range * (1 + lv * 0.04));
      const showNext = own && req;

      $('cdStatsGrid').innerHTML = `
        <div class="cd-stat-cell">⚔️ 공격력: <b>${curDmg}</b>${showNext ? `<span class="cd-stat-delta">+${nextDmg - curDmg}</span>` : ''}</div>
        <div class="cd-stat-cell">⚡ 공격속도: <b>${t.fireRate}/s</b></div>
        <div class="cd-stat-cell">🎯 사거리: <b>${curRng}</b>${showNext ? `<span class="cd-stat-delta">+${nextRng - curRng}</span>` : ''}</div>
        <div class="cd-stat-cell">🪙 배치 비용: <b>${t.cost}G</b></div>
      `;
      $('cdDescBox').textContent = t.desc;

      const upBtn = $('btnCardUpgrade');
      const eqBtn = $('btnCardEquip');
      if (!own) {
        upBtn.disabled = true;
        upBtn.textContent = '미보유 카드';
        eqBtn.disabled = true;
        eqBtn.textContent = '장착 불가';
      } else {
        eqBtn.disabled = false;
        eqBtn.className = `px-btn ${equipped ? 'btn-danger' : 'btn-blue'}`;
        eqBtn.textContent = equipped ? '배틀 덱에서 해제' : '배틀 덱에 장착';

        if (!req) {
          upBtn.disabled = true;
          upBtn.textContent = '👑 MAX LEVEL';
        } else {
          const canUp = own.cards >= req.cards && ns.save.data.coins >= req.coins;
          upBtn.disabled = !canUp;
          upBtn.textContent = `⬆ Lv.${lv + 1} 승급 (${own.cards}/${req.cards}장 · 🪙${req.coins})`;
        }
      }

      $('cardDetailModal').classList.remove('hidden');
    }

    // ==================== PREMIUM SHOP ====================
    renderShop() {
      const s = ns.save.data;
      const passGrid = $('gamepassGrid');
      passGrid.innerHTML = '';
      for (const p of ns.CONFIG.GAMEPASSES) {
        const owned = !!s.passes[p.id];
        const card = document.createElement('div');
        card.className = 'shop-card pixel-panel';
        card.innerHTML = `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong>${p.name}</strong>
              <span class="gold-txt" style="font-weight:900;">${owned ? '활성화됨' : p.mockPrice}</span>
            </div>
            <p class="sub-txt" style="margin-top:6px;">${p.desc}</p>
          </div>
          <button class="px-btn ${owned ? 'btn-dark' : 'btn-gold'}" style="width:100%;" ${owned ? 'disabled' : ''}>
            ${owned ? '✅ 적용중' : `💳 구매하기 (${p.mockPrice})`}
          </button>
        `;
        if (!owned) {
          card.querySelector('button').addEventListener('click', () => {
            this.openMockShopModal({ type: 'PASS', id: p.id, name: p.name, price: p.mockPrice, instantGems: p.instantGems || 0 });
          });
        }
        passGrid.appendChild(card);
      }

      const gemGrid = $('gemPackGrid');
      gemGrid.innerHTML = '';
      for (const pack of ns.CONFIG.GEM_PACKS) {
        const isFirst = !s.firstBuyUsed[pack.id];
        const bonus = isFirst ? pack.baseGems : pack.normalBonus;
        const total = pack.baseGems + bonus;
        const card = document.createElement('div');
        card.className = 'shop-card pixel-panel';
        card.innerHTML = `
          ${isFirst ? '<span class="first-buy-ribbon">초회 2배 x2!</span>' : ''}
          <div>
            <strong>💎 ${pack.name}</strong>
            <div style="font-size:18px;font-weight:900;color:#67e8f9;margin:6px 0;">
              ${total.toLocaleString()} 💎
            </div>
            <p class="sub-txt">기본 ${pack.baseGems.toLocaleString()} + ${isFirst ? '<b style="color:#fde047;">초회 2배 +' + bonus.toLocaleString() + '</b>' : '보너스 +' + bonus.toLocaleString()}</p>
          </div>
          <button class="px-btn btn-emerald" style="width:100%;">💳 ${pack.price}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          this.openMockShopModal({ type: 'GEMS', id: pack.id, name: pack.name, total, price: pack.price });
        });
        gemGrid.appendChild(card);
      }
    }

    openMockShopModal(payload) {
      ns.audio.playClick();
      this.pendingMockPurchase = payload;
      $('shopModalTitle').textContent = `💳 ${payload.name}`;
      $('shopModalDesc').textContent = payload.type === 'GEMS'
        ? `결제 금액 ${payload.price}으로 💎 ${payload.total.toLocaleString()} 젬을 즉시 충전합니다.`
        : `결제 금액 ${payload.price}으로 [${payload.name}] 혜택을 활성화합니다.`;
      $('shopModal').classList.remove('hidden');
    }

    // ==================== BATTLE VIEW ====================
    launchStage(stageId) {
      this.currentStageId = stageId;
      $('lobbyView').classList.remove('active');
      $('battleView').classList.add('active');
      $('battleInspector').classList.add('hidden');
      this.game.startStage(stageId);
      this.renderDeployBar();
    }

    returnToLobby() {
      this.game.stop();
      $('battleView').classList.remove('active');
      $('lobbyView').classList.add('active');
      $('augmentModal').classList.add('hidden');
      $('resultModal').classList.add('hidden');
      ns.audio.playBgm(this.activeTab === 'summon' ? 'SUMMON' : 'LOBBY');
      this.refreshLobbyAll();
    }

    updateBattleHud(g) {
      $('hudStageName').textContent = g.stage.name;
      $('hudWave').textContent = g.stage.endless ? `${g.wave} / ∞` : `${g.wave} / ${g.stage.totalWaves}`;
      $('hudHp').textContent = `${g.hp}/${g.maxHp}`;
      $('hudGold').textContent = Math.floor(g.gold);
      $('hudGemsEarned').textContent = g.gemsEarned;
      $('btnSpeed').textContent = `⏩ ${g.speed}x`;
      $('btnPause').textContent = g.paused ? '▶' : '⏸';

      const nextBtn = $('btnNextWave');
      if (!g.stage.endless && g.wave >= g.stage.totalWaves) {
        nextBtn.disabled = true;
        nextBtn.textContent = '최종 웨이브';
      } else {
        nextBtn.disabled = false;
        nextBtn.textContent = g.waveActive ? `⚡ 조기 호출 (+${30 + g.wave * 5}G)` : `▶ WAVE ${g.wave + 1}`;
      }

      this.renderDeployBar();
      if (g.selectedTower) this.renderBattleInspector(g.selectedTower);
    }

    renderDeployBar() {
      const wrap = $('deploySlots');
      wrap.innerHTML = '';
      const deck = ns.save.data.deck;

      deck.forEach((tid, idx) => {
        const def = ns.CONFIG.TOWERS[tid];
        if (!def) return;
        const cost = this.game.getDiscountedCost(def.cost);
        const unaffordable = this.game.gold < cost;
        const active = this.game.deployTowerId === tid;

        const pkt = document.createElement('div');
        pkt.className = `pvz-packet rarity-${def.rarity} ${active ? 'selected-packet' : ''} ${unaffordable ? 'unaffordable' : ''}`;
        pkt.innerHTML = `
          <span class="pvz-key">${idx + 1}</span>
          <img src="${ns.sprites.getTowerUrl(tid)}" alt="${def.name}" />
          <div class="pvz-meta">
            <strong>${def.name}</strong>
            <span class="pvz-cost">🪙${cost} · L${this.game.getCardLevel(tid)}</span>
          </div>
        `;
        pkt.addEventListener('click', () => this.selectDeployTower(tid));
        wrap.appendChild(pkt);
      });

      const hint = $('deployStatusText');
      if (this.game.deployTowerId) {
        const d = ns.CONFIG.TOWERS[this.game.deployTowerId];
        hint.textContent = `📍 [${d.name}] 배치 모드 — 빈 타일을 클릭하여 배치하세요 (ESC 취소)`;
      } else {
        hint.textContent = '카드를 클릭(또는 키보드 1~6) 후 빈 땅에 배치하세요 · [Space 일시정지 / ESC 취소]';
      }
    }

    selectDeployTower(tid) {
      ns.audio.playClick();
      if (this.game.deployTowerId === tid) {
        this.game.deployTowerId = null;
      } else {
        this.game.deployTowerId = tid;
        this.game.selectedTower = null;
        this.renderBattleInspector(null);
      }
      this.renderDeployBar();
    }

    renderBattleInspector(tower) {
      const box = $('battleInspector');
      if (!tower) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');

      const d = tower.def;
      const stats = this.game.getTowerStats(tower);
      const upCost = this.game.getUpgradeCost(tower);
      const sellVal = Math.floor(tower.totalSpent * 0.75);
      const modeObj = ns.CONFIG.TARGET_MODES.find((m) => m.id === tower.targetMode) || ns.CONFIG.TARGET_MODES[0];

      $('inspSprite').src = ns.sprites.getTowerUrl(d.id);
      $('inspName').textContent = d.name;
      const chip = $('inspRarity');
      chip.className = `rarity-badge badge-${d.rarity}`;
      chip.textContent = ns.CONFIG.RARITIES[d.rarity].label;
      $('inspMeta').textContent = `전투 Lv.${tower.battleLevel}/${ns.CONFIG.GRID.MAX_BATTLE_LEVEL} · 카드 Lv.${tower.cardLevel} · 딜 ${Math.round(tower.totalDamage).toLocaleString()}`;

      $('inspStats').innerHTML = `
        <div>⚔️ 공격력: <b>${stats.damage}</b>${stats.buffed ? ' 🔥' : ''}</div>
        <div>⚡ 공속: <b>${stats.fireRate}/s</b></div>
        <div>🎯 사거리: <b>${stats.range}</b></div>
        <div>💥 치명타: <b>${Math.round(stats.critChance * 100)}%</b></div>
      `;
      $('inspSpecial').textContent = d.desc;
      $('btnCycleTarget').textContent = modeObj.label;

      const upBtn = $('btnUpgradeTower');
      if (upCost === null) {
        upBtn.disabled = true;
        upBtn.textContent = '★ MAX LV';
      } else {
        upBtn.disabled = this.game.gold < upCost;
        upBtn.textContent = `⬆ 강화 (🪙${upCost})`;
      }
      $('btnSellTower').textContent = `💸 판매 (+${sellVal})`;
    }

    renderActiveAugments(augs) {
      const bar = $('activeAugmentsBar');
      if (!augs || augs.length === 0) {
        bar.innerHTML = '';
        return;
      }
      bar.innerHTML = augs.map((a) => `<span class="aug-chip" title="${a.desc}">${a.icon} ${a.statTag}</span>`).join('');
    }

    openAugmentModal(cards, rerolled) {
      const modal = $('augmentModal');
      const grid = $('augmentCardsGrid');
      const rBtn = $('btnRerollAugment');
      rBtn.disabled = !!rerolled;
      rBtn.textContent = rerolled ? '🎲 리롤 완료' : '🎲 무료 리롤 (1회)';

      grid.innerHTML = '';
      for (const c of cards) {
        const el = document.createElement('div');
        el.className = 'aug-card';
        el.innerHTML = `
          <div>
            <div class="aug-big-ico">${c.icon}</div>
            <h3 style="margin:6px 0;">${c.title}</h3>
            <div class="aug-big-stat">${c.statTag}</div>
            <p class="sub-txt" style="margin-top:8px;">${c.desc}</p>
          </div>
          <button class="px-btn btn-gold" style="width:100%;">선택</button>
        `;
        el.addEventListener('click', () => {
          modal.classList.add('hidden');
          this.game.applyAugment(c.id);
        });
        grid.appendChild(el);
      }
      modal.classList.remove('hidden');
    }

    showWaveBanner(text) {
      const el = $('waveBannerOverlay');
      el.textContent = text;
      el.classList.remove('hidden');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.add('hidden'), 1700);
    }

    openResultModal(summary) {
      $('resultTitle').textContent = summary.victory ? '🎉 STAGE CLEAR!' : '💀 DEFENSE FAILED';
      $('resultSubtitle').textContent = `${summary.stage.name} — WAVE ${summary.wave} 도달`;
      $('resultSummary').innerHTML = `
        <div>🌊 도달 웨이브: <b>${summary.wave}</b></div>
        <div>👾 총 처치 수: <b>${summary.kills}</b></div>
        <div>💎 획득 젬: <b class="txt-cyan">+${summary.gemsEarned}💎</b> ${summary.isFirstClear ? '(최초 클리어 포함!)' : ''}</div>
        <div>🪙 획득 로비 코인: <b class="txt-gold">+${summary.coinsEarned}🪙</b></div>
      `;

      const chestBox = $('chestRewardBox');
      const chestGrid = $('chestDropsGrid');
      if (summary.chestDrops && summary.chestDrops.length > 0) {
        chestBox.classList.remove('hidden');
        chestGrid.innerHTML = '';
        for (const drop of summary.chestDrops) {
          const def = ns.CONFIG.TOWERS[drop.id];
          if (!def) continue;
          const item = document.createElement('div');
          item.className = `chest-drop-item rarity-${def.rarity}`;
          item.innerHTML = `<img src="${ns.sprites.getTowerUrl(def.id)}" alt="${def.name}" /><span>${def.name} <b style="color:#4ade80;">+${drop.count}장</b></span>`;
          chestGrid.appendChild(item);
        }
      } else {
        chestBox.classList.add('hidden');
      }

      $('resultModal').classList.remove('hidden');
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    ns.app = new AppUI();
  });
})(window.AetherV12);
