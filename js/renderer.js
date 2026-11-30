window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  class RetroRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.bgCanvas = null;
      this.bgStageId = null;
    }

    buildStageBackground(stage, gridMeta) {
      const { COLS, ROWS, TILE, WIDTH, HEIGHT } = ns.CONFIG.GRID;
      const off = document.createElement('canvas');
      off.width = WIDTH;
      off.height = HEIGHT;
      const ctx = off.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const th = stage.theme;

      // 1. Rich checkerboard pixel terrain with subtle detail dots
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? th.grassA : th.grassB;
          ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.045)';
          ctx.fillRect(c * TILE + 6, r * TILE + 8, 4, 4);
          ctx.fillRect(c * TILE + 26, r * TILE + 24, 4, 4);
          if ((r * 7 + c * 13) % 11 === 0) {
            ctx.fillStyle = th.accent;
            ctx.globalAlpha = 0.22;
            ctx.fillRect(c * TILE + 18, r * TILE + 14, 4, 4);
            ctx.globalAlpha = 1;
          }
        }
      }

      // 2. Beveled 8-bit Road Tiles
      const pathSet = new Set(gridMeta.pathTiles.map(([x, y]) => `${x},${y}`));
      for (const [c, r] of gridMeta.pathTiles) {
        const x = c * TILE;
        const y = r * TILE;
        ctx.fillStyle = th.pathBorder;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = (c + r) % 2 === 0 ? th.pathA : th.pathB;
        ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + 9, y + 11, 4, 4);
        ctx.fillRect(x + 25, y + 25, 4, 4);

        if (pathSet.has(`${c + 1},${r}`)) ctx.fillRect(x + TILE - 3, y + 3, 3, TILE - 6);
        if (pathSet.has(`${c - 1},${r}`)) ctx.fillRect(x, y + 3, 3, TILE - 6);
        if (pathSet.has(`${c},${r + 1}`)) ctx.fillRect(x + 3, y + TILE - 3, TILE - 6, 3);
        if (pathSet.has(`${c},${r - 1}`)) ctx.fillRect(x + 3, y, TILE - 6, 3);
      }

      // 3. Subtle Tactical Grid Lines
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * TILE + 0.5, 0);
        ctx.lineTo(c * TILE + 0.5, HEIGHT);
        ctx.stroke();
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * TILE + 0.5);
        ctx.lineTo(WIDTH, r * TILE + 0.5);
        ctx.stroke();
      }

      // 4. Pixel Map Props
      for (const key of gridMeta.propSet) {
        const [c, r] = key.split(',').map(Number);
        this.drawProp(ctx, c * TILE, r * TILE, th.propType, th.accent);
      }

      // 5. Spawn Gate & Bastion Core
      const [sx, sy] = stage.waypoints[0];
      const [ex, ey] = stage.waypoints[stage.waypoints.length - 1];
      this.drawPortal(ctx, sx * TILE, sy * TILE);
      this.drawCoreBase(ctx, ex * TILE, ey * TILE);

      this.bgCanvas = off;
      this.bgStageId = stage.id;
    }

    drawProp(ctx, x, y, type, accent) {
      if (type === 'TREE') {
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(x + 16, y + 24, 8, 12);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(x + 6, y + 10, 28, 16);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 10, y + 4, 20, 12);
      } else if (type === 'TOMB') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 10, y + 10, 20, 24);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 12, y + 12, 16, 4);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + 18, y + 17, 4, 12);
        ctx.fillRect(x + 14, y + 21, 12, 4);
      } else if (type === 'CRYSTAL') {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x + 14, y + 8, 12, 26);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 18, y + 12, 4, 14);
      } else {
        ctx.fillStyle = '#7e22ce';
        ctx.fillRect(x + 12, y + 6, 16, 28);
        ctx.fillStyle = accent;
        ctx.fillRect(x + 16, y + 10, 8, 16);
      }
    }

    drawPortal(ctx, x, y) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x + 2, y + 2, 36, 36);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 5, y + 5, 30, 30);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(x + 11, y + 11, 18, 18);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('IN', x + 20, y + 23);
    }

    drawCoreBase(ctx, x, y) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x + 2, y + 2, 36, 36);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(x + 5, y + 5, 30, 30);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(x + 10, y + 10, 20, 20);
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CORE', x + 20, y + 23);
    }

    render(game) {
      const ctx = this.ctx;
      const { TILE, WIDTH, HEIGHT } = ns.CONFIG.GRID;
      if (!game.stage) return;
      if (this.bgStageId !== game.stage.id || !this.bgCanvas) {
        this.buildStageBackground(game.stage, game.gridMeta);
      }

      ctx.save();
      if (game.shakeTime > 0) {
        const mag = game.shakeIntensity * (game.shakeTime / 0.25);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      ctx.drawImage(this.bgCanvas, 0, 0);

      // Placement Hover Preview
      if (game.deployTowerId && game.hoverTile) {
        const { col, row } = game.hoverTile;
        const canPlace = game.canPlaceAt(col, row);
        const def = ns.CONFIG.TOWERS[game.deployTowerId];
        const cx = col * TILE + TILE / 2;
        const cy = row * TILE + TILE / 2;
        const range = game.computePreviewRange(def);

        ctx.fillStyle = canPlace ? 'rgba(34, 197, 94, 0.35)' : 'rgba(248, 113, 113, 0.42)';
        ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
        ctx.strokeStyle = canPlace ? '#4ade80' : '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(col * TILE + 1, row * TILE + 1, TILE - 2, TILE - 2);

        ctx.beginPath();
        ctx.arc(cx, cy, range, 0, Math.PI * 2);
        ctx.fillStyle = canPlace ? 'rgba(56, 189, 248, 0.14)' : 'rgba(248, 113, 113, 0.14)';
        ctx.fill();
        ctx.strokeStyle = canPlace ? 'rgba(56, 189, 248, 0.8)' : 'rgba(248, 113, 113, 0.8)';
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        const sp = ns.sprites.getTowerCanvas(def.id);
        ctx.globalAlpha = 0.78;
        ctx.drawImage(sp, cx - 20, cy - 20, 40, 40);
        ctx.globalAlpha = 1;
      }

      // Selected Tower Range
      if (game.selectedTower) {
        const t = game.selectedTower;
        const stats = game.getTowerStats(t);
        ctx.beginPath();
        ctx.arc(t.x, t.y, stats.range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const nowSec = performance.now() / 1000;

      // Placed Towers
      for (const t of game.towers) {
        const rar = ns.CONFIG.RARITIES[t.def.rarity];
        const px = t.col * TILE;
        const py = t.row * TILE;

        if (t.def.rarity === 'MYTHIC') {
          const hue = (nowSec * 160 + t.col * 25) % 360;
          ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.28)`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 24 + Math.sin(nowSec * 6) * 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.def.rarity === 'LEGENDARY') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        }

        // Pixel Pedestal
        ctx.fillStyle = '#0d1323';
        ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = rar.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);

        if (t.rageTimer > 0) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
        }

        const sp = ns.sprites.getTowerCanvas(t.def.id);
        const bounce = t.recoil > 0 ? -Math.min(5, t.recoil * 28) : 0;
        ctx.save();
        ctx.translate(t.x, t.y + bounce);
        if (t.facingLeft) ctx.scale(-1, 1);
        ctx.drawImage(sp, -19, -19, 38, 38);
        ctx.restore();

        // Battle Level badge (top-left) & Card Level badge (bottom-right)
        ctx.fillStyle = '#090d16';
        ctx.fillRect(px + 2, py + 2, 15, 11);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('L' + t.battleLevel, px + 3, py + 10);

        if (t.cardLevel > 1) {
          ctx.fillStyle = '#090d16';
          ctx.fillRect(px + TILE - 18, py + TILE - 12, 16, 10);
          ctx.fillStyle = '#4ade80';
          ctx.textAlign = 'right';
          ctx.fillText('C' + t.cardLevel, px + TILE - 3, py + TILE - 4);
        }
      }

      // Enemies
      for (const e of game.enemies) {
        const sp = ns.sprites.getEnemyCanvas(e.type);
        const bob = Math.sin(nowSec * 10 + e.seed) * 2;
        ctx.save();
        ctx.translate(e.x, e.y + bob);
        if (e.charmed > 0) {
          ctx.strokeStyle = '#ff3b7f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);

        if (e.slowTimer > 0) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.fillRect(-sp.width / 2, -sp.height / 2, sp.width, sp.height);
        } else if (e.dotTimer > 0) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.32)';
          ctx.fillRect(-sp.width / 2, -sp.height / 2, sp.width, sp.height);
        }
        if (e.stunTimer > 0) {
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('★', 0, -e.radius - 9);
        }
        ctx.restore();

        // HP Bar
        const bw = e.boss ? 46 : 28;
        const bh = e.boss ? 6 : 4;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - 11;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = e.boss ? '#ff3b7f' : (ratio > 0.45 ? '#22c55e' : '#ef4444');
        ctx.fillRect(bx, by, Math.ceil(bw * ratio), bh);
      }

      // Effects (Rings, Beams, Pixel Sparks)
      for (const fx of game.effects) {
        if (fx.kind === 'RING') {
          const p = 1 - fx.life / fx.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = fx.lineWidth || 4;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, fx.radius * (0.25 + 0.75 * p), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.kind === 'BEAM') {
          ctx.save();
          ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = fx.lineWidth || 3;
          ctx.beginPath();
          ctx.moveTo(fx.x1, fx.y1);
          const mx = (fx.x1 + fx.x2) / 2 + (Math.random() - 0.5) * (fx.jitter || 0);
          const my = (fx.y1 + fx.y2) / 2 + (Math.random() - 0.5) * (fx.jitter || 0);
          ctx.lineTo(mx, my);
          ctx.lineTo(fx.x2, fx.y2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.kind === 'SPARK') {
          ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
          ctx.fillStyle = fx.color;
          ctx.fillRect(Math.floor(fx.x), Math.floor(fx.y), fx.size, fx.size);
          ctx.globalAlpha = 1;
        } else if (fx.kind === 'PILLAR') {
          const p = fx.life / fx.maxLife;
          const bw = (fx.width || 44) * (0.35 + 0.65 * p);
          const col = fx.color === 'RAINBOW' ? `hsl(${(nowSec * 360) % 360}, 95%, 62%)` : fx.color;
          ctx.save();
          ctx.globalAlpha = p * 0.55;
          ctx.fillStyle = col;
          ctx.fillRect(fx.x - bw / 2, 0, bw, fx.y + 18);
          ctx.globalAlpha = p * 0.85;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx.x - bw * 0.2, 0, bw * 0.4, fx.y + 18);
          ctx.restore();
        }
      }

      // Projectiles
      for (const p of game.projectiles) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(p.x - p.size / 2 - 1, p.y - p.size / 2 - 1, p.size + 2, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        if (p.label) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x, p.y - 6);
        }
      }

      // Floating Text
      for (const ft of game.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life / 0.35);
        ctx.font = `bold ${ft.size || 12}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090d16';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color || '#fff';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Paused Banner
      if (game.paused && !game.ended) {
        ctx.fillStyle = 'rgba(5, 8, 16, 0.56)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 30px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2);
      }

      ctx.restore();
    }
  }

  ns.RetroRenderer = RetroRenderer;
})(window.AetherV12);
