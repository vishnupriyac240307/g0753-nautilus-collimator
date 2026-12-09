/**
 * High-detail 2D Canvas Renderer for G0753 - Nautilus Collimator.
 * Renders multi-layer abyssal trenches, volumetric light, bioluminescent flora,
 * machinery, collimated parallel ray beams, and the animated Nautilus vehicle.
 */

const THEME_PALETTES = {
  entry: {
    top: '#041936',
    mid: '#031024',
    bot: '#020712',
    ray: 'rgba(0, 229, 255, 0.065)',
    silhouette: 'rgba(8, 36, 72, 0.55)',
    wallTop: '#0d2b4e',
    wallBot: '#07172c',
    wallTrim: '#1c5a88'
  },
  corridor: {
    top: '#03162b',
    mid: '#020d1d',
    bot: '#01060f',
    ray: 'rgba(24, 255, 214, 0.05)',
    silhouette: 'rgba(10, 32, 58, 0.6)',
    wallTop: '#132a46',
    wallBot: '#081424',
    wallTrim: '#2b6a8e'
  },
  trench: {
    top: '#0b0a22',
    mid: '#050614',
    bot: '#020208',
    ray: 'rgba(157, 78, 221, 0.055)',
    silhouette: 'rgba(24, 14, 46, 0.58)',
    wallTop: '#1b1736',
    wallBot: '#0b0918',
    wallTrim: '#5c3b8c'
  },
  core: {
    top: '#041432',
    mid: '#030b1e',
    bot: '#01040c',
    ray: 'rgba(0, 229, 255, 0.075)',
    silhouette: 'rgba(10, 28, 64, 0.62)',
    wallTop: '#12264f',
    wallBot: '#071026',
    wallTrim: '#00a8cc'
  }
};

const USER_THEME_OVERRIDES = {
  abyssal: null,
  violet: {
    top: '#12072b',
    mid: '#0a041a',
    bot: '#04010c',
    ray: 'rgba(199, 125, 255, 0.07)',
    silhouette: 'rgba(34, 15, 74, 0.58)',
    wallTop: '#24144b',
    wallBot: '#110826',
    wallTrim: '#9d4edd'
  },
  thermal: {
    top: '#1d0b06',
    mid: '#110604',
    bot: '#080201',
    ray: 'rgba(255, 158, 0, 0.065)',
    silhouette: 'rgba(54, 21, 10, 0.56)',
    wallTop: '#3a1a0e',
    wallBot: '#1c0b05',
    wallTrim: '#ff7043'
  },
  emerald: {
    top: '#032319',
    mid: '#02150f',
    bot: '#010a07',
    ray: 'rgba(128, 255, 219, 0.065)',
    silhouette: 'rgba(8, 54, 41, 0.55)',
    wallTop: '#0d3d2f',
    wallBot: '#062018',
    wallTrim: '#2ec4b6'
  },
  'high-contrast': {
    top: '#020612',
    mid: '#010308',
    bot: '#000000',
    ray: 'rgba(0, 245, 255, 0.08)',
    silhouette: 'rgba(12, 26, 54, 0.65)',
    wallTop: '#0f2342',
    wallBot: '#050c1a',
    wallTrim: '#00f5ff'
  }
};

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.userTheme = 'abyssal';

    this.ambientParticles = Array.from({ length: 95 }, () => ({
      x: Math.random() * 2600,
      y: Math.random() * 1300,
      r: 0.8 + Math.random() * 2.2,
      speed: 8 + Math.random() * 18,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.45,
      hue: Math.random() > 0.7 ? '#18ffd6' : '#7ae7ff'
    }));

    this.jellyfish = Array.from({ length: 9 }, (_, i) => ({
      x: 180 + i * 260,
      y: 160 + (i % 3) * 210,
      scale: 0.65 + (i % 4) * 0.16,
      phase: i * 1.1,
      color: i % 2 === 0 ? '#00e5ff' : '#9d4edd'
    }));

    this.schoolFish = Array.from({ length: 14 }, (_, i) => ({
      x: 100 + i * 185,
      y: 140 + (i % 5) * 145,
      speed: 22 + (i % 4) * 9,
      dir: i % 2 === 0 ? 1 : -1,
      phase: i * 0.85,
      color: i % 3 === 0 ? '#18ffd6' : '#66f0ff'
    }));

    this.bubbles = [];
    this.sparks = [];
    this.wakeTrail = [];
  }

  setTheme(themeName) {
    this.userTheme = USER_THEME_OVERRIDES[themeName] !== undefined ? themeName : 'abyssal';
  }

  _resolvePalette(levelTheme) {
    return USER_THEME_OVERRIDES[this.userTheme] || THEME_PALETTES[levelTheme] || THEME_PALETTES.entry;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  spawnBubble(x, y, vx = 0, vy = -40, size = 3) {
    if (this.bubbles.length > 140) return;
    this.bubbles.push({ x, y, vx, vy, r: size, life: 1.6 + Math.random() * 1.2, maxLife: 2.8 });
  }

  spawnSpark(x, y, color = '#00e5ff', count = 6) {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length > 180) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  updateFX(dt, state) {
    // Sub propeller bubbles
    if (state && state.sub) {
      const sub = state.sub;
      const spd = Math.hypot(sub.vx, sub.vy);
      if (spd > 35 && Math.random() < 0.45) {
        const tailX = sub.x - sub.facing * Math.cos(sub.angle) * 32;
        const tailY = sub.y - sub.facing * Math.sin(sub.angle) * 32;
        this.spawnBubble(tailX, tailY + (Math.random() - 0.5) * 8, -sub.vx * 0.15, -24 - Math.random() * 20, 1.8 + Math.random() * 2.2);
      }
      if (spd > 20) {
        this.wakeTrail.push({ x: sub.x, y: sub.y, life: 0.7 });
        if (this.wakeTrail.length > 22) this.wakeTrail.shift();
      }
      if (sub.damageFlash > 0.1 && Math.random() < 0.5) {
        this.spawnSpark(sub.x + (Math.random() - 0.5) * 20, sub.y + (Math.random() - 0.5) * 14, '#ff5722', 2);
      }
    }

    for (let i = this.wakeTrail.length - 1; i >= 0; i--) {
      this.wakeTrail[i].life -= dt;
      if (this.wakeTrail[i].life <= 0) this.wakeTrail.splice(i, 1);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.x += b.vx * dt + Math.sin(b.life * 6) * 8 * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) this.bubbles.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  renderMenuBackdrop(time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const menuPalette = this._resolvePalette('entry');
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, menuPalette.top);
    grad.addColorStop(0.55, menuPalette.mid);
    grad.addColorStop(1, menuPalette.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    this._drawGodRays(ctx, time, menuPalette.ray, 0);
    this._drawParallaxRuins(ctx, time * 12, menuPalette.silhouette);
    this._drawJellyfish(ctx, time, 0, 0);
    this._drawAmbientParticles(ctx, time, 0, 0, this.width, this.height);

    // Showcase drifting submarine silhouette in background
    const demoSub = {
      x: this.width * 0.22 + Math.sin(time * 0.4) * 30,
      y: this.height * 0.72 + Math.cos(time * 0.7) * 14,
      vx: 40,
      vy: 0,
      angle: Math.sin(time * 0.5) * 0.06,
      facing: 1,
      aimAngle: -0.1,
      leftBallast: 1,
      rightBallast: 1,
      beamActive: false,
      health: 100,
      damageFlash: 0,
      pressureDanger: false
    };
    this._drawSubmarine(ctx, demoSub, time, { up: false, down: false, left: false, right: false });

    ctx.restore();
  }

  renderGame(state) {
    const ctx = this.ctx;
    const { level, sub, camera, time, reducedFx } = state;
    const palette = this._resolvePalette(level.theme);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Deep ocean background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, palette.top);
    bg.addColorStop(0.55, palette.mid);
    bg.addColorStop(1, palette.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (!reducedFx && state.shake > 0.1) {
      shakeX = (Math.random() - 0.5) * state.shake * 2;
      shakeY = (Math.random() - 0.5) * state.shake * 2;
    }

    this._drawGodRays(ctx, time, palette.ray, camera.x * 0.25);
    this._drawParallaxRuins(ctx, camera.x * 0.35, palette.silhouette);

    // Enter world space
    ctx.save();
    ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

    this._drawJellyfish(ctx, time, camera.x, camera.y);
    this._drawSchoolingFish(ctx, time, camera.x, camera.y);
    this._drawFlora(ctx, level.flora, time);
    this._drawSafeZones(ctx, level.safeZones, time);
    this._drawCurrents(ctx, level.currents, time);
    this._drawVents(ctx, level.vents, time);
    this._drawGradients(ctx, level.gradients, time);

    if (level.coreCenter) {
      this._drawNautilusCore(ctx, level, time, state.cinematicProgress || 0);
    }

    this._drawExitZone(ctx, level, time);
    this._drawCheckpoints(ctx, level.checkpoints || [], time);
    this._drawRepairCells(ctx, level.repairCells || [], time);
    this._drawWallsAndDoors(ctx, level, palette, time);
    this._drawPowerNodes(ctx, level.powerNodes, time);
    this._drawEmitters(ctx, level.emitters, time);
    this._drawCollimators(ctx, level.collimators, state.coupledNode, sub, time);
    this._drawSplitters(ctx, level.splitters || [], time);
    this._drawTargets(ctx, level.targets, time);
    this._drawParticleBeams(ctx, state.beamSegments, time);
    this._drawWakeTrail(ctx);
    this._drawSubmarine(ctx, sub, time, state.input);
    this._drawBubblesAndSparks(ctx);
    this._drawSonarPulse(ctx, state);
    this._drawCryoPulse(ctx, state);
    this._drawClueHighlights(ctx, state);

    if (state.cinematicActive) {
      this._drawCoreAwakeningCinematic(ctx, level, state.cinematicProgress, time);
    }

    ctx.restore();

    // Foreground drifting marine snow
    this._drawAmbientParticles(ctx, time, camera.x * 0.6, camera.y * 0.6, this.width, this.height);

    // Ambient temperature color wash
    if (state.ambientTemp && Math.abs(state.ambientTemp.shift) > 0.2) {
      const a = Math.min(0.11, Math.abs(state.ambientTemp.shift) * 0.08);
      ctx.fillStyle = state.ambientTemp.shift > 0 ? `rgba(255, 87, 34, ${a})` : `rgba(0, 229, 255, ${a})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Navigation & Situational Awareness overlays (skip during finale cinematic)
    if (!state.cinematicActive) {
      this._drawOffscreenObjectiveMarker(ctx, state);
      this._drawSonarMinimap(ctx, state);
    }

    ctx.restore();
  }

  _drawGodRays(ctx, time, color, scrollX) {
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < 6; i++) {
      const base = ((i * 290 - (scrollX % 290)) + 290) % (this.width + 300) - 150;
      const sway = Math.sin(time * 0.35 + i) * 28;
      ctx.beginPath();
      ctx.moveTo(base + sway, 0);
      ctx.lineTo(base + 110 + sway, 0);
      ctx.lineTo(base + 290 + sway, this.height);
      ctx.lineTo(base + 80 + sway, this.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParallaxRuins(ctx, offsetX, color) {
    ctx.save();
    ctx.fillStyle = color;
    const step = 360;
    const start = -((offsetX % step) + step) % step;

    // Distant undulating abyssal trench ridge contour
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let rx = 0; rx <= this.width + 60; rx += 60) {
      const worldX = rx + offsetX * 0.6;
      const ridgeY = this.height * 0.78 + Math.sin(worldX * 0.006) * 28 + Math.cos(worldX * 0.015) * 14;
      ctx.lineTo(rx, ridgeY);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    for (let x = start; x < this.width + step; x += step) {
      // Distant industrial pillars & archways
      ctx.fillRect(x + 40, this.height * 0.25, 48, this.height * 0.75);
      ctx.fillRect(x + 210, this.height * 0.38, 36, this.height * 0.62);
      ctx.beginPath();
      ctx.arc(x + 145, this.height * 0.42, 74, Math.PI, 0);
      ctx.lineWidth = 18;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSchoolingFish(ctx, time, camX, camY) {
    for (const f of this.schoolFish) {
      const span = 2600;
      const fx = ((f.x + time * f.speed * f.dir) % span + span) % span;
      const fy = f.y + Math.sin(time * 2.2 + f.phase) * 14;
      if (fx < camX - 60 || fx > camX + this.width + 60 || fy < camY - 60 || fy > camY + this.height + 60) continue;

      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(f.dir, 1);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-12, -3.5);
      ctx.lineTo(-12, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _drawJellyfish(ctx, time, camX, camY) {
    for (const j of this.jellyfish) {
      const y = j.y + Math.sin(time * 0.9 + j.phase) * 26;
      const x = j.x + Math.cos(time * 0.45 + j.phase) * 18;
      if (x < camX - 100 || x > camX + this.width + 100 || y < camY - 100 || y > camY + this.height + 100) continue;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(j.scale, j.scale);
      ctx.globalAlpha = 0.48;
      const pulse = 1 + Math.sin(time * 3 + j.phase) * 0.12;

      ctx.fillStyle = j.color;
      ctx.beginPath();
      ctx.arc(0, 0, 16 * pulse, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = j.color;
      ctx.lineWidth = 1.6;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        ctx.moveTo(t * 5, 0);
        ctx.quadraticCurveTo(t * 7 + Math.sin(time * 4 + t) * 5, 16, t * 5, 34);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawFlora(ctx, flora, time) {
    for (const f of flora) {
      ctx.save();
      ctx.translate(f.x, f.y);
      const sway = Math.sin(time * 1.5 + f.swayOffset) * 10;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = f.type === 'kelp' ? 3 : 2;
      ctx.globalAlpha = 0.62;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -f.h * 0.5, sway * 1.3, -f.h);
      ctx.stroke();

      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(sway * 1.3, -f.h, f.type === 'anemone' ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawSafeZones(ctx, zones, time) {
    for (const z of zones) {
      ctx.save();
      const pulse = 0.12 + Math.sin(time * 2.4) * 0.04;
      ctx.fillStyle = `rgba(24, 255, 214, ${pulse})`;
      ctx.strokeStyle = 'rgba(24, 255, 214, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.setLineDash([]);

      ctx.fillStyle = '#18ffd6';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(z.label || 'SAFE ZONE', z.x + z.w / 2, z.y + 15);
      ctx.restore();
    }
  }

  _drawCurrents(ctx, currents, time) {
    for (const c of currents) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 229, 255, 0.06)';
      ctx.fillRect(c.x, c.y, c.w, c.h);

      const angle = Math.atan2(c.fy, c.fx);
      const spd = Math.hypot(c.fx, c.fy);
      const len = Math.hypot(c.w, c.h);

      ctx.beginPath();
      ctx.rect(c.x, c.y, c.w, c.h);
      ctx.clip();

      ctx.strokeStyle = 'rgba(102, 240, 255, 0.36)';
      ctx.lineWidth = 2;
      const offset = (time * spd * 1.2) % 48;
      for (let row = -c.h; row < c.h * 2; row += 28) {
        for (let col = -c.w; col < c.w * 2; col += 48) {
          const px = c.x + col + Math.cos(angle) * offset;
          const py = c.y + row + Math.sin(angle) * offset;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(angle) * 20, py + Math.sin(angle) * 20);
          ctx.stroke();
        }
      }

      ctx.fillStyle = 'rgba(102, 240, 255, 0.78)';
      ctx.font = '700 10px monospace';
      const arrow =
        Math.abs(c.fx) > Math.abs(c.fy) * 1.6
          ? (c.fx > 0 ? '→' : '←')
          : Math.abs(c.fy) > Math.abs(c.fx) * 1.6
            ? (c.fy > 0 ? '↓' : '↑')
            : c.fx > 0
              ? (c.fy > 0 ? '↘' : '↗')
              : (c.fy > 0 ? '↙' : '↖');
      ctx.fillText(`${c.label || 'CURRENT'} ${arrow}`, c.x + 8, c.y + 14);
      ctx.restore();
    }
  }

  _drawVents(ctx, vents, time) {
    for (const v of vents) {
      ctx.save();
      const grad = ctx.createLinearGradient(v.x, v.y + v.h, v.x, v.y);
      grad.addColorStop(0, 'rgba(255, 87, 34, 0.62)');
      grad.addColorStop(0.5, 'rgba(255, 179, 0, 0.24)');
      grad.addColorStop(1, 'rgba(255, 87, 34, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(v.x, v.y, v.w, v.h);

      // Seabed volcanic chimney base
      ctx.fillStyle = '#241412';
      ctx.beginPath();
      ctx.moveTo(v.x - 10, v.y + v.h);
      ctx.lineTo(v.x + 12, v.y + v.h - 24);
      ctx.lineTo(v.x + v.w - 12, v.y + v.h - 24);
      ctx.lineTo(v.x + v.w + 10, v.y + v.h);
      ctx.closePath();
      ctx.fill();

      // Glowing vent mouth
      ctx.fillStyle = '#ff7043';
      ctx.fillRect(v.x + 16, v.y + v.h - 26, v.w - 32, 6);

      // Rising shimmer waves
      ctx.strokeStyle = 'rgba(255, 179, 0, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const yOff = ((time * 55 + i * 38) % v.h);
        const y = v.y + v.h - yOff;
        ctx.beginPath();
        ctx.moveTo(v.x + 12, y);
        ctx.quadraticCurveTo(v.x + v.w / 2 + Math.sin(time * 5 + i) * 10, y - 8, v.x + v.w - 12, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawGradients(ctx, gradients, time) {
    for (const g of gradients) {
      ctx.save();
      const active = g._activeNow !== false;
      const telegraph = g._telegraphNow === true;

      if (active) {
        const grad = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y + g.h);
        grad.addColorStop(0, 'rgba(157, 78, 221, 0.34)');
        grad.addColorStop(0.5, 'rgba(255, 59, 92, 0.42)');
        grad.addColorStop(1, 'rgba(157, 78, 221, 0.34)');
        ctx.fillStyle = grad;
        ctx.fillRect(g.x, g.y, g.w, g.h);

        // Animated pressure wave bands
        ctx.strokeStyle = 'rgba(255, 110, 140, 0.65)';
        ctx.lineWidth = 2;
        const shift = (time * 60) % 28;
        for (let y = g.y + shift; y < g.y + g.h; y += 28) {
          ctx.beginPath();
          ctx.moveTo(g.x + 4, y);
          ctx.lineTo(g.x + g.w - 4, y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#ff3b5c';
        ctx.strokeRect(g.x, g.y, g.w, g.h);
      } else if (telegraph) {
        ctx.fillStyle = `rgba(255, 179, 0, ${0.14 + Math.sin(time * 12) * 0.08})`;
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = '#ffb300';
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(157, 78, 221, 0.22)';
        ctx.setLineDash([4, 8]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.setLineDash([]);
      }

      ctx.fillStyle = active ? '#ffd6de' : '#c79dff';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(active ? 'CRUSH ZONE' : telegraph ? 'PRESSURE BUILDING' : 'DORMANT', g.x + g.w / 2, g.y + 16);
      ctx.restore();
    }
  }

  _drawWallsAndDoors(ctx, level, palette, time) {
    for (const w of level.walls) {
      ctx.save();
      const grad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      grad.addColorStop(0, palette.wallTop);
      grad.addColorStop(1, palette.wallBot);
      ctx.fillStyle = grad;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Industrial plate seams & subtle rivets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let px = w.x + 80; px < w.x + w.w - 10; px += 80) {
        ctx.beginPath();
        ctx.moveTo(px, w.y + 4);
        ctx.lineTo(px, w.y + w.h - 4);
        ctx.stroke();
      }
      for (let py = w.y + 80; py < w.y + w.h - 10; py += 80) {
        ctx.beginPath();
        ctx.moveTo(w.x + 4, py);
        ctx.lineTo(w.x + w.w - 4, py);
        ctx.stroke();
      }

      ctx.strokeStyle = palette.wallTrim;
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
      ctx.restore();
    }

    for (const d of level.doors) {
      const openRatio = d.openProgress || 0;
      const closedSpan = (d.horizontal ? d.w : d.h) * (1 - openRatio);
      if (closedSpan <= 2) continue;

      ctx.save();
      const rw = d.horizontal ? closedSpan : d.w;
      const rh = d.horizontal ? d.h : closedSpan;
      ctx.fillStyle = '#1b2c44';
      ctx.fillRect(d.x, d.y, rw, rh);

      // Hydraulic caution stripes clipped to door body
      ctx.save();
      ctx.beginPath();
      ctx.rect(d.x, d.y, rw, rh);
      ctx.clip();
      ctx.strokeStyle = d.unlocked ? 'rgba(24, 255, 214, 0.14)' : 'rgba(255, 179, 0, 0.15)';
      ctx.lineWidth = 6;
      for (let s = -rh; s < rw + rh; s += 20) {
        ctx.beginPath();
        ctx.moveTo(d.x + s, d.y);
        ctx.lineTo(d.x + s + rh * 0.6, d.y + rh);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = d.unlocked ? '#18ffd6' : '#ffb300';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(d.x + 1, d.y + 1, rw - 2, rh - 2);

      // Status beacon on door
      ctx.fillStyle = d.unlocked ? '#18ffd6' : (Math.sin(time * 5) > 0 ? '#ffb300' : '#7a5200');
      ctx.beginPath();
      ctx.arc(d.x + rw / 2, d.y + rh / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawNautilusCore(ctx, level, time, cine) {
    const c = level.coreCenter;
    const lockedCount = level.targets.filter((t) => t.locked).length;
    const ratio = lockedCount / level.targets.length;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Outer orbital ring
    ctx.save();
    ctx.rotate(time * (0.4 + ratio * 1.4));
    ctx.strokeStyle = lockedCount === 3 ? '#18ffd6' : '#00e5ff';
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, c.radius + 14 + cine * 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Core sphere glow
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, c.radius + cine * 60);
    glow.addColorStop(0, lockedCount === 3 ? '#ffffff' : '#66f0ff');
    glow.addColorStop(0.45, lockedCount === 3 ? 'rgba(24, 255, 214, 0.8)' : 'rgba(0, 229, 255, 0.45)');
    glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius + cine * 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e8f6ff';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`NAUTILUS CORE (${lockedCount}/3)`, 0, c.radius + 36);
    ctx.restore();
  }

  _drawExitZone(ctx, level, time) {
    const ez = level.exitZone;
    if (!ez) return;
    const allLocked = level.targets.every((t) => t.locked);

    ctx.save();
    ctx.translate(ez.x, ez.y);
    ctx.rotate(time * (allLocked ? 1.2 : 0.2));
    ctx.strokeStyle = allLocked ? '#18ffd6' : 'rgba(147, 183, 212, 0.4)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, ez.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = allLocked ? 'rgba(24, 255, 214, 0.16)' : 'rgba(147, 183, 212, 0.06)';
    ctx.beginPath();
    ctx.arc(ez.x, ez.y, ez.radius - 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = allLocked ? '#18ffd6' : '#93b7d4';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ez.label, ez.x, ez.y - ez.radius - 10);
    ctx.fillText(allLocked ? 'DOCK TO COMPLETE' : 'LOCK ALL APERTURES', ez.x, ez.y + 4);
    ctx.restore();
  }

  _drawCheckpoints(ctx, checkpoints, time) {
    for (const cp of checkpoints) {
      ctx.save();
      ctx.translate(cp.x, cp.y);
      ctx.strokeStyle = cp.activated ? '#18ffd6' : 'rgba(102, 240, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, cp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = cp.activated ? 'rgba(24, 255, 214, 0.16)' : 'rgba(0, 229, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(0, 0, cp.radius - 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cp.activated ? '#18ffd6' : '#66f0ff';
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cp.activated ? 'CHECKPOINT SAVED' : 'CHECKPOINT', 0, -cp.radius - 8);
      ctx.restore();
    }
  }

  _drawRepairCells(ctx, cells, time) {
    for (const c of cells) {
      if (c.collected) continue;
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(time * 3.2 + c.x) * 4);

      ctx.fillStyle = 'rgba(24, 255, 214, 0.18)';
      ctx.strokeStyle = '#18ffd6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius || 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Medical / hull repair cross glyph
      ctx.fillStyle = '#18ffd6';
      ctx.fillRect(-2.5, -7, 5, 14);
      ctx.fillRect(-7, -2.5, 14, 5);

      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('REPAIR CELL', 0, -(c.radius || 16) - 8);
      ctx.restore();
    }
  }

  _drawPowerNodes(ctx, nodes, time) {
    for (const p of nodes) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#0c1f3a';
      ctx.strokeStyle = p.activated ? '#18ffd6' : '#ffb300';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Charge arc
      const pct = p.activated ? 1 : p.charge;
      if (pct > 0) {
        ctx.strokeStyle = p.activated ? '#18ffd6' : '#00e5ff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      ctx.fillStyle = p.activated ? '#18ffd6' : '#ffb300';
      ctx.beginPath();
      ctx.arc(0, 0, 8 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e8f6ff';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.activated ? `${p.label} [ONLINE]` : `${p.label} [FIRE BEAM]`, 0, -p.radius - 12);
      ctx.restore();
    }
  }

  _drawEmitters(ctx, emitters, time) {
    for (const em of emitters) {
      ctx.save();
      ctx.translate(em.x, em.y);
      ctx.rotate(em.angle);
      ctx.fillStyle = '#122745';
      ctx.strokeStyle = em.powered ? '#00e5ff' : '#4a6482';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-22, -18, 44, 36, 8);
      ctx.fill();
      ctx.stroke();

      // Projector lens
      ctx.fillStyle = em.powered ? (em.color === 'amber' ? '#ffb300' : '#00e5ff') : '#293c54';
      ctx.beginPath();
      ctx.arc(16, 0, 8 + (em.powered ? Math.sin(time * 6) * 1.2 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawCollimators(ctx, collimators, coupledNode, sub, time) {
    for (const node of collimators) {
      const isCoupled = coupledNode && coupledNode.id === node.id;
      const opt = node.optics || { outWidth: 28, outAngle: node.baseAngle, thermalL: 0, thermalR: 0 };

      ctx.save();
      ctx.translate(node.x, node.y);

      // Coupling halo
      ctx.strokeStyle = isCoupled ? 'rgba(24, 255, 214, 0.8)' : 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = isCoupled ? 2.5 : 1.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, node.coupleRadius || 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Manifold tether line to submarine when coupled
      if (isCoupled && sub) {
        ctx.save();
        ctx.strokeStyle = 'rgba(24, 255, 214, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sub.x - node.x, sub.y - node.y);
        ctx.stroke();
        ctx.restore();
      }

      // Collimator directional guide preview
      ctx.save();
      ctx.rotate(opt.outAngle);
      ctx.strokeStyle = opt.outWidth <= 14.5 ? 'rgba(24, 255, 214, 0.45)' : 'rgba(255, 179, 0, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(95, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer mechanical ring
      ctx.rotate(-opt.outAngle + time * (node.receiving ? 0.8 : 0.15));
      ctx.strokeStyle = node.receiving ? '#18ffd6' : '#2e6b9e';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Core optical aperture circle
      ctx.fillStyle = '#091b33';
      ctx.beginPath();
      ctx.arc(0, 0, node.radius - 5, 0, Math.PI * 2);
      ctx.fill();

      // Left (Upper Q) & Right (Lower E) Chamber visual pistons
      const drawPod = (yOff, level, thermal, keyLabel) => {
        ctx.fillStyle = '#040e1e';
        ctx.fillRect(-16, yOff - 5, 32, 10);
        const fillW = (level / 3) * 28;
        ctx.fillStyle = thermal > 0.35 ? '#ff7043' : '#00e5ff';
        ctx.fillRect(-14, yOff - 3, fillW, 6);
        ctx.strokeStyle = isCoupled ? '#18ffd6' : '#35608a';
        ctx.lineWidth = 1;
        ctx.strokeRect(-16, yOff - 5, 32, 10);
        ctx.fillStyle = '#e8f6ff';
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${keyLabel}:${level}`, 0, yOff + (yOff < 0 ? -9 : 16));
      };

      drawPod(-12, node.leftChamber, opt.thermalL, 'Q');
      drawPod(12, node.rightChamber, opt.thermalR, 'E');

      // Node label & width readout
      ctx.fillStyle = opt.outWidth <= 14.5 ? '#18ffd6' : '#ffb300';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      const statusText = `${node.label} • W:${opt.outWidth.toFixed(0)}px`;
      ctx.fillText(statusText, 0, -node.radius - 14);

      if (isCoupled) {
        ctx.fillStyle = '#18ffd6';
        ctx.fillText('MANIFOLD LINKED [Q / E]', 0, node.radius + 22);
      }

      if (node.coolantTimer && node.coolantTimer > 0) {
        ctx.strokeStyle = 'rgba(178, 247, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#b2f7ff';
        ctx.fillText(`CRYO ${node.coolantTimer.toFixed(1)}s`, 0, -node.radius - 26);
      }

      ctx.restore();
    }
  }

  _drawSplitters(ctx, splitters, time) {
    for (const sp of splitters) {
      ctx.save();
      ctx.translate(sp.x, sp.y);

      // Output angle direction ticks
      for (const a of sp.angles || []) {
        ctx.save();
        ctx.rotate(a);
        ctx.strokeStyle = sp.receiving ? '#18ffd6' : 'rgba(102, 240, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sp.radius + 2, 0);
        ctx.lineTo(sp.radius + 14, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Octagonal crystal prism housing
      ctx.save();
      ctx.rotate(time * (sp.receiving ? 0.9 : 0.25));
      ctx.fillStyle = sp.receiving ? 'rgba(24, 255, 214, 0.25)' : 'rgba(0, 229, 255, 0.12)';
      ctx.strokeStyle = sp.receiving ? '#18ffd6' : '#66f0ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const r = sp.radius;
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#b2f7ff';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(sp.label || 'PRISM SPLITTER', 0, sp.radius + 18);
      ctx.restore();
    }
  }

  _drawTargets(ctx, targets, time) {
    for (const t of targets) {
      ctx.save();
      ctx.translate(t.x, t.y);

      // Expected intake indicator chevron pointing opposite expectedDir
      ctx.save();
      ctx.rotate(t.expectedDir);
      ctx.strokeStyle = t.locked ? '#18ffd6' : '#ffb300';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-t.radius - 14, -10);
      ctx.lineTo(-t.radius - 4, 0);
      ctx.lineTo(-t.radius - 14, 10);
      ctx.stroke();
      ctx.restore();

      // Target aperture housing
      ctx.fillStyle = t.locked ? 'rgba(24, 255, 214, 0.22)' : 'rgba(255, 179, 0, 0.1)';
      ctx.strokeStyle = t.locked ? '#18ffd6' : '#ffb300';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lock progress ring
      const prog = t.locked ? 1 : t.lockProgress;
      if (prog > 0) {
        ctx.strokeStyle = '#18ffd6';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
        ctx.stroke();
      }

      // Inner crystal core
      ctx.fillStyle = t.locked ? '#18ffd6' : '#ffb300';
      ctx.beginPath();
      ctx.arc(0, 0, 7 + (t.locked ? Math.sin(time * 5) * 2 : 0), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = t.locked ? '#18ffd6' : '#ffe082';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.locked ? `${t.label} [LOCKED]` : t.label, 0, -t.radius - 14);

      if (!t.locked && t._feedback) {
        ctx.fillStyle = '#ffd54f';
        ctx.fillText(t._feedback, 0, t.radius + 18);
      }

      ctx.restore();
    }
  }

  _drawParticleBeams(ctx, segments, time) {
    if (!segments || segments.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const seg of segments) {
      const baseColor =
        seg.color === 'turquoise' ? '#18ffd6' :
        seg.color === 'amber' ? '#ffb300' : '#00e5ff';

      // Outer plasma glow
      ctx.strokeStyle = baseColor;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = seg.width * 1.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Individual parallel ray strands inside beam envelope
      const angle = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const strandCount = 3;
      const spread = (seg.width * 0.34) * (1 - seg.parallelism * 0.45);

      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1.5, seg.width * 0.14);
      for (let i = -1; i <= 1; i++) {
        const wobble = (1 - seg.parallelism) * Math.sin(time * 12 + i * 2) * 3.5;
        const off = i * spread + wobble;
        ctx.strokeStyle = i === 0 ? '#ffffff' : baseColor;
        ctx.beginPath();
        ctx.moveTo(seg.x1 + nx * off, seg.y1 + ny * off);
        ctx.lineTo(seg.x2 + nx * off, seg.y2 + ny * off);
        ctx.stroke();
      }

      // Impact flare at termination
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(seg.x2, seg.y2, 4 + Math.sin(time * 18) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWakeTrail(ctx) {
    if (this.wakeTrail.length < 2) return;
    ctx.save();
    for (let i = 1; i < this.wakeTrail.length; i++) {
      const p0 = this.wakeTrail[i - 1];
      const p1 = this.wakeTrail[i];
      const a = Math.max(0, p1.life / 0.7) * 0.25;
      ctx.strokeStyle = `rgba(102, 240, 255, ${a})`;
      ctx.lineWidth = (i / this.wakeTrail.length) * 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSubmarine(ctx, sub, time, input) {
    ctx.save();
    const bob = Math.sin(time * 2.5) * 2.5;
    ctx.translate(sub.x, sub.y + bob);

    // Volumetric Headlight cone (follows facing + angle)
    ctx.save();
    ctx.rotate(sub.aimAngle);
    const beamGrad = ctx.createRadialGradient(20, 0, 4, 150, 0, 210);
    beamGrad.addColorStop(0, 'rgba(102, 240, 255, 0.22)');
    beamGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(230, -68);
    ctx.lineTo(230, 68);
    ctx.lineTo(18, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Rotate hull by pitch & flip by facing
    ctx.save();
    ctx.rotate(sub.angle);
    ctx.scale(sub.facing, 1);

    // Thruster flames
    if (input.left || input.right || input.up || input.down) {
      ctx.fillStyle = 'rgba(0, 229, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-36, 0, 10 + Math.sin(time * 28) * 4, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rear propeller blades
    const spin = Math.sin(time * (8 + Math.hypot(sub.vx, sub.vy) * 0.1));
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(-33, -11 * Math.abs(spin) - 1, 5, 22 * Math.abs(spin) + 2);

    // Main pressure hull
    const hullGrad = ctx.createLinearGradient(0, -18, 0, 18);
    hullGrad.addColorStop(0, '#2c547d');
    hullGrad.addColorStop(0.5, '#173454');
    hullGrad.addColorStop(1, '#0b1b30');
    ctx.fillStyle = sub.damageFlash > 0 ? '#ff5252' : hullGrad;
    ctx.strokeStyle = sub.pressureDanger ? '#ff3b5c' : '#66f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Forward observation dome
    ctx.fillStyle = 'rgba(0, 229, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(17, -2, 8.5, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();

    // Dorsal & Ventral Ballast Chamber Pods (reflect Q & E fill!)
    const drawSubPod = (y, val, label) => {
      ctx.fillStyle = '#040d1e';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-14, y, 22, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18ffd6';
      ctx.fillRect(-12, y + 1.5, (val / 3) * 18, 3);
    };
    drawSubPod(-22, sub.leftBallast, 'L');
    drawSubPod(16, sub.rightBallast, 'R');

    // Emergency warning strobe if low hull or crushing pressure
    if (sub.health < 35 || sub.pressureDanger) {
      const pulse = Math.sin(time * 16) > 0;
      if (pulse) {
        ctx.fillStyle = '#ff3b5c';
        ctx.beginPath();
        ctx.arc(-4, -18, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Articulated Particle Emitter Turret (aims toward mouse in world space)
    ctx.save();
    ctx.rotate(sub.aimAngle);
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(14, -3.5, 16, 7);
    ctx.fillStyle = sub.beamActive ? '#ffffff' : '#00e5ff';
    ctx.beginPath();
    ctx.arc(30, 0, sub.beamActive ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  _drawBubblesAndSparks(ctx) {
    ctx.save();
    for (const b of this.bubbles) {
      ctx.strokeStyle = `rgba(170, 244, 255, ${Math.min(0.7, b.life)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const s of this.sparks) {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAmbientParticles(ctx, time, camX, camY, viewW, viewH) {
    ctx.save();
    for (const p of this.ambientParticles) {
      const px = ((p.x - camX * 0.4 + Math.sin(time * 0.6 + p.drift) * 18) % viewW + viewW) % viewW;
      const py = ((p.y - camY * 0.4 - time * p.speed) % viewH + viewH) % viewH;
      ctx.fillStyle = p.hue;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCoreAwakeningCinematic(ctx, level, progress, time) {
    const c = level.coreCenter;
    if (!c) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Expanding golden-turquoise energy shockwaves
    for (let i = 0; i < 3; i++) {
      const p = (progress * 1.4 - i * 0.25);
      if (p > 0 && p < 1.2) {
        ctx.strokeStyle = i % 2 === 0 ? '#18ffd6' : '#ffd54f';
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 80 + p * 760, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Radial facility restoration beams
    ctx.globalAlpha = Math.min(1, progress * 1.6) * 0.7;
    ctx.strokeStyle = '#66f0ff';
    ctx.lineWidth = 3;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + time * 0.25;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + Math.cos(a) * 900 * progress, c.y + Math.sin(a) * 900 * progress);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSonarPulse(ctx, state) {
    const ping = state.sonarPing;
    if (!ping || !ping.active) return;

    const progress = ping.elapsed / ping.duration;
    const radius = progress * ping.maxRadius;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    // Expanding primary acoustic wave + echo trail
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const r = radius - rIdx * 55;
      if (r <= 4) continue;
      ctx.strokeStyle = rIdx === 0 ? `rgba(24, 255, 214, ${alpha * 0.85})` : `rgba(0, 229, 255, ${alpha * 0.45})`;
      ctx.lineWidth = rIdx === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(ping.x, ping.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Highlight world features as the wave sweeps past them
    const { level } = state;
    const band = 130;
    const pingItems = [
      ...level.powerNodes.map((p) => ({ x: p.x, y: p.y, color: p.activated ? '#18ffd6' : '#ffb300', label: p.label })),
      ...level.targets.map((t) => ({ x: t.x, y: t.y, color: t.locked ? '#18ffd6' : '#ffb300', label: t.label })),
      ...level.safeZones.map((z) => ({ x: z.x + z.w / 2, y: z.y + z.h / 2, color: '#18ffd6', label: z.label || 'SAFE ZONE' })),
      ...level.gradients.map((g) => ({ x: g.x + g.w / 2, y: g.y + g.h / 2, color: '#ff3b5c', label: g.label || 'CRUSH ZONE' }))
    ];
    if (level.exitZone) {
      pingItems.push({ x: level.exitZone.x, y: level.exitZone.y, color: '#18ffd6', label: level.exitZone.label });
    }

    for (const item of pingItems) {
      const d = Math.hypot(item.x - ping.x, item.y - ping.y);
      const delta = Math.abs(d - radius);
      if (delta < band) {
        const hitAlpha = (1 - delta / band) * alpha;
        ctx.strokeStyle = item.color;
        ctx.globalAlpha = hitAlpha;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(item.x, item.y, 38 + (1 - hitAlpha) * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = item.color;
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`◈ ${item.label}`, item.x, item.y - 44);
      }
    }
    ctx.restore();
  }

  _drawCryoPulse(ctx, state) {
    const cryo = state.cryoPulse;
    if (!cryo || !cryo.active) return;

    const prog = cryo.elapsed / cryo.duration;
    const radius = prog * cryo.maxRadius;
    const alpha = Math.max(0, 1 - prog);

    ctx.save();
    const grad = ctx.createRadialGradient(cryo.x, cryo.y, Math.max(2, radius * 0.6), cryo.x, cryo.y, radius);
    grad.addColorStop(0, 'rgba(178, 247, 255, 0)');
    grad.addColorStop(0.8, `rgba(102, 240, 255, ${alpha * 0.28})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cryo.x, cryo.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(178, 247, 255, ${alpha * 0.9})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cryo.x, cryo.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawClueHighlights(ctx, state) {
    const ids = state.clueHighlightIds;
    if (!ids || ids.length === 0) return;

    const { level, time } = state;
    const pool = [
      ...level.powerNodes,
      ...level.collimators,
      ...(level.splitters || []),
      ...level.targets
    ];

    ctx.save();
    for (const id of ids) {
      const node = pool.find((item) => item.id === id);
      if (!node) continue;
      const pulse = 1 + Math.sin(time * 5.5) * 0.14;
      const r = ((node.radius || 28) + 14) * pulse;
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _drawOffscreenObjectiveMarker(ctx, state) {
    const obj = state.activeObjective;
    if (!obj) return;

    const { camera, sub, time } = state;
    const sx = obj.x - camera.x;
    const sy = obj.y - camera.y;

    // Only draw edge chevron when objective is off-screen (with safe inner HUD margin)
    const padX = 48;
    const padTop = 108;
    const padBot = 108;
    const inView =
      sx >= padX &&
      sx <= this.width - padX &&
      sy >= padTop &&
      sy <= this.height - padBot;

    if (inView) {
      // If sonar was just pinged, draw a brief subtle reticle on the in-view objective too
      if (state.sonarPing?.active) {
        const a = Math.max(0, 1 - state.sonarPing.elapsed / state.sonarPing.duration);
        ctx.save();
        ctx.strokeStyle = obj.kind === 'exit' ? '#18ffd6' : '#ffb300';
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 36 + Math.sin(time * 8) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const angle = Math.atan2(sy - cy, sx - cx);
    const maxRx = cx - padX;
    const maxRy = cy - padTop;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tX = Math.abs(cos) > 1e-4 ? maxRx / Math.abs(cos) : Infinity;
    const tY = Math.abs(sin) > 1e-4 ? maxRy / Math.abs(sin) : Infinity;
    const t = Math.min(tX, tY);

    const mx = cx + cos * t;
    const my = Math.max(padTop, Math.min(this.height - padBot, cy + sin * t));
    const distM = Math.round(Math.hypot(obj.x - sub.x, obj.y - sub.y) * 0.5);
    const color = obj.kind === 'exit' ? '#18ffd6' : '#ffb300';

    ctx.save();
    // Directional arrow
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(angle);
    const pulse = 1 + Math.sin(time * 6) * 0.12;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Label pill pulled cleanly inward so it never obscures the edge chevron
    const lx = Math.max(108, Math.min(this.width - 108, mx - cos * 82));
    const ly = Math.max(padTop + 14, Math.min(this.height - padBot - 14, my - sin * 34));
    const text = `${obj.label} (${distM}m)`;
    ctx.font = '700 10px monospace';
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(4, 14, 32, 0.86)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(lx - tw / 2, ly - 10, tw, 20, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, lx, ly + 0.5);
    ctx.restore();
  }

  _drawSonarMinimap(ctx, state) {
    if (this.width < 680 || this.height < 480) return;

    const { level, sub, camera, time, activeObjective, sonarPing } = state;
    const mapW = 186;
    const mapH = Math.round((level.height / level.width) * mapW);
    const x0 = this.width - mapW - 16;
    const y0 = this.height - mapH - 114;
    const sx = mapW / level.width;
    const sy = mapH / level.height;

    ctx.save();

    // Radar housing panel
    ctx.fillStyle = 'rgba(3, 12, 28, 0.82)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x0 - 4, y0 - 20, mapW + 8, mapH + 24, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#66f0ff';
    ctx.font = '700 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TACTICAL SONAR', x0 + 2, y0 - 7);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93b7d4';
    ctx.fillText(`${level.code}`, x0 + mapW - 2, y0 - 7);

    // Clip radar interior
    ctx.beginPath();
    ctx.rect(x0, y0, mapW, mapH);
    ctx.clip();

    // Subtle radar grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + mapW / 2, y0);
    ctx.lineTo(x0 + mapW / 2, y0 + mapH);
    ctx.moveTo(x0, y0 + mapH / 2);
    ctx.lineTo(x0 + mapW, y0 + mapH / 2);
    ctx.stroke();

    // Walls & closed doors
    ctx.fillStyle = '#1b3d63';
    for (const w of level.walls) {
      ctx.fillRect(x0 + w.x * sx, y0 + w.y * sy, Math.max(1.5, w.w * sx), Math.max(1.5, w.h * sy));
    }
    for (const d of level.doors) {
      if (d.openProgress < 0.85) {
        ctx.fillStyle = '#ffb300';
        ctx.fillRect(x0 + d.x * sx, y0 + d.y * sy, Math.max(2, d.w * sx), Math.max(2, d.h * sy));
      }
    }

    // Safe Zones & uncollected Repair Cells
    ctx.strokeStyle = 'rgba(24, 255, 214, 0.65)';
    ctx.lineWidth = 1;
    for (const z of level.safeZones) {
      ctx.strokeRect(x0 + z.x * sx, y0 + z.y * sy, z.w * sx, z.h * sy);
    }
    ctx.fillStyle = '#18ffd6';
    for (const c of level.repairCells || []) {
      if (!c.collected) {
        ctx.fillRect(x0 + c.x * sx - 1.5, y0 + c.y * sy - 1.5, 3, 3);
      }
    }

    // Crushing Gradients
    for (const g of level.gradients) {
      const active = g._activeNow !== false;
      ctx.fillStyle = active ? 'rgba(255, 59, 92, 0.52)' : 'rgba(157, 78, 221, 0.22)';
      ctx.fillRect(x0 + g.x * sx, y0 + g.y * sy, Math.max(2, g.w * sx), Math.max(2, g.h * sy));
    }

    // Power Nodes & Targets
    for (const p of level.powerNodes) {
      ctx.fillStyle = p.activated ? '#18ffd6' : '#ffb300';
      ctx.beginPath();
      ctx.arc(x0 + p.x * sx, y0 + p.y * sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const t of level.targets) {
      ctx.fillStyle = t.locked ? '#18ffd6' : '#ffb300';
      ctx.beginPath();
      ctx.arc(x0 + t.x * sx, y0 + t.y * sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Exit Airlock / Core
    if (level.exitZone) {
      ctx.strokeStyle = '#18ffd6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x0 + level.exitZone.x * sx, y0 + level.exitZone.y * sy, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active objective highlight ring
    if (activeObjective) {
      const pulseR = 5 + Math.sin(time * 6) * 1.8;
      ctx.strokeStyle = activeObjective.kind === 'exit' ? '#18ffd6' : '#ffe082';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x0 + activeObjective.x * sx, y0 + activeObjective.y * sy, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active Sonar wave synced on minimap
    if (sonarPing?.active) {
      const prog = sonarPing.elapsed / sonarPing.duration;
      ctx.strokeStyle = `rgba(24, 255, 214, ${Math.max(0, 1 - prog)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x0 + sonarPing.x * sx, y0 + sonarPing.y * sy, prog * sonarPing.maxRadius * sx, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Current camera frame
    ctx.strokeStyle = 'rgba(232, 246, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + camera.x * sx, y0 + camera.y * sy, this.width * sx, this.height * sy);

    // Submarine blip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0 + sub.x * sx, y0 + sub.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}
