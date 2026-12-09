import { LEVEL_METADATA, createLevel, getLevelHint, getActiveObjective, getLevelClueLog } from './levels.js';
import { clamp, stepVehiclePhysics, solveParticleBeams } from './physics.js';
import { GameRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';

const STORAGE_KEY = 'g0753_nautilus_collimator_v1';

const THEMES = [
  { id: 'abyssal', label: 'Abyssal' },
  { id: 'violet', label: 'Violet' },
  { id: 'thermal', label: 'Thermal' },
  { id: 'emerald', label: 'Emerald' },
  { id: 'high-contrast', label: 'Hi-Contrast' }
];

const TUTORIAL_STEPS = [
  {
    tag: 'TRAINING 1/5',
    title: 'Horizontal Propulsion',
    desc: 'Press A / D or Left / Right Arrow to pilot the Nautilus forward and backward.'
  },
  {
    tag: 'TRAINING 2/5',
    title: 'Vertical Navigation',
    desc: 'Press W / Up Arrow to ascend and S / Down Arrow to dive.'
  },
  {
    tag: 'TRAINING 3/5',
    title: 'Ballast Chamber Trim',
    desc: 'Press Q (Left Chamber) and E (Right Chamber) to adjust vehicle buoyancy and tilt.'
  },
  {
    tag: 'TRAINING 4/5',
    title: 'Particle Beam & Relay Activation',
    desc: 'Aim your Mouse at RELAY A above and hold Space to energize Emitter 1.'
  },
  {
    tag: 'TRAINING 5/5',
    title: 'Collimator Narrowing & Alignment',
    desc: 'Fly inside NODE A1 (dashed ring) and press Q & E until Width <= 14 px to lock GATE APERTURE.'
  }
];

export class GameEngine {
  constructor() {
    this.appEl = document.getElementById('app');
    this.canvas = document.getElementById('game-canvas');
    this.fxOverlay = document.getElementById('fx-overlay');
    this.hudOverlay = document.getElementById('hud-overlay');

    this.renderer = new GameRenderer(this.canvas);
    this.sound = new SoundEngine();

    this.screen = 'menu'; // menu | intro | playing | paused | level_complete | game_over | cinematic | victory
    this.currentLevelId = 1;
    this.completedLevels = new Set();
    this.levelRecords = {};
    this.reducedFx = false;
    this.touchPadEnabled = false;
    this.theme = 'abyssal';

    this.state = null;
    this.lastTime = 0;
    this.rafId = null;

    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      beam: false,
      mouseX: 0,
      mouseY: 0,
      mouseWorldX: 0,
      mouseWorldY: 0,
      hasMouseMoved: false
    };

    this.tutorial = {
      active: false,
      skipped: false,
      step: 0,
      movedLeft: false,
      movedRight: false,
      movedUp: false,
      movedDown: false,
      usedQ: false,
      usedE: false
    };

    this.hintState = {
      open: false,
      tier: 1,
      lastTitle: ''
    };

    this._cacheDom();
    this._loadProgress();
    this._bindUI();
    this._bindInputs();
    this._handleResize();

    window.addEventListener('resize', () => this._handleResize());
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  _cacheDom() {
    this.dom = {
      // HUD
      levelBadge: document.getElementById('hud-level-badge'),
      levelName: document.getElementById('hud-level-name'),
      timerVal: document.getElementById('hud-timer-val'),
      objective: document.getElementById('hud-objective'),
      healthVal: document.getElementById('hud-health-val'),
      healthBar: document.getElementById('hud-health-bar'),
      energyVal: document.getElementById('hud-energy-val'),
      energyBar: document.getElementById('hud-energy-bar'),
      depthVal: document.getElementById('hud-depth-val'),
      pressureVal: document.getElementById('hud-pressure-val'),
      tempVal: document.getElementById('hud-temp-val'),
      tempPhase: document.getElementById('hud-temp-phase'),
      manifoldMode: document.getElementById('hud-manifold-mode'),
      ballastLPct: document.getElementById('hud-ballast-l-pct'),
      ballastRPct: document.getElementById('hud-ballast-r-pct'),
      ballastLPips: document.getElementById('hud-ballast-l-pips').children,
      ballastRPips: document.getElementById('hud-ballast-r-pips').children,
      beamStatus: document.getElementById('hud-beam-status'),
      beamWidth: document.getElementById('hud-beam-width'),
      targetsVal: document.getElementById('hud-targets-val'),
      alignBar: document.getElementById('hud-align-bar'),
      alignCoach: document.getElementById('hud-align-coach'),
      alertStrip: document.getElementById('hud-alert'),
      toastBanner: document.getElementById('hud-toast'),

      // Tutorial & Hints
      tutBanner: document.getElementById('tutorial-banner'),
      tutTag: document.getElementById('tutorial-step-tag'),
      tutTitle: document.getElementById('tutorial-title'),
      tutDesc: document.getElementById('tutorial-desc'),
      btnHudHint: document.getElementById('btn-hud-hint'),
      btnHudNotes: document.getElementById('btn-hud-notes'),
      btnHudTheme: document.getElementById('btn-hud-theme'),
      btnHudSonar: document.getElementById('btn-hud-sonar'),
      btnHudCoolant: document.getElementById('btn-hud-coolant'),
      btnGameoverCheckpoint: document.getElementById('btn-gameover-checkpoint'),
      hintBanner: document.getElementById('hint-banner'),
      hintStageTag: document.getElementById('hint-stage-tag'),
      hintTitle: document.getElementById('hint-title'),
      hintDesc: document.getElementById('hint-desc'),
      hintMechanics: document.getElementById('hint-mechanics'),
      hintExact: document.getElementById('hint-exact'),
      btnHintExact: document.getElementById('btn-hint-exact'),
      btnHintLocate: document.getElementById('btn-hint-locate'),
      btnHintClose: document.getElementById('btn-hint-close'),

      // Dialogs
      dlgIntro: document.getElementById('dialog-intro'),
      dlgNotes: document.getElementById('dialog-notes'),
      notesSub: document.getElementById('notes-sector-sub'),
      notesList: document.getElementById('notes-list'),
      dlgLevels: document.getElementById('dialog-levels'),
      dlgHowto: document.getElementById('dialog-howto'),
      dlgSettings: document.getElementById('dialog-settings'),
      dlgPause: document.getElementById('dialog-pause'),
      dlgComplete: document.getElementById('dialog-complete'),
      dlgGameover: document.getElementById('dialog-gameover'),
      dlgVictory: document.getElementById('dialog-victory'),

      // Intro fields
      introSector: document.getElementById('intro-sector'),
      introTitle: document.getElementById('intro-title'),
      introDifficulty: document.getElementById('intro-difficulty'),
      introBrief: document.getElementById('intro-brief'),
      introObjectives: document.getElementById('intro-objectives'),

      // Levels grid & stats
      levelsGrid: document.getElementById('levels-grid'),
      completeDesc: document.getElementById('complete-desc'),
      completeStats: document.getElementById('complete-stats'),
      completeRankBadge: document.getElementById('complete-rank-badge'),
      gameoverReason: document.getElementById('gameover-reason'),
      victoryStats: document.getElementById('victory-stats'),
      victoryRankBadge: document.getElementById('victory-rank-badge'),
      pauseInfo: document.getElementById('pause-sector-info'),

      // Settings controls
      volMaster: document.getElementById('vol-master'),
      volMasterOut: document.getElementById('vol-master-out'),
      volMusic: document.getElementById('vol-music'),
      volMusicOut: document.getElementById('vol-music-out'),
      volSfx: document.getElementById('vol-sfx'),
      volSfxOut: document.getElementById('vol-sfx-out'),
      chkMute: document.getElementById('chk-mute'),
      chkReducedFx: document.getElementById('chk-reduced-fx'),
      chkTouchPad: document.getElementById('chk-touch-pad'),
      touchPad: document.getElementById('touch-pad'),
      btnTouchBeam: document.getElementById('btn-touch-beam'),
      selTheme: document.getElementById('sel-theme'),
      btnMenuTheme: document.getElementById('btn-menu-theme'),
      btnMenuMute: document.getElementById('btn-menu-mute'),
      btnHudMute: document.getElementById('btn-hud-mute')
    };
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.completedLevels)) {
        this.completedLevels = new Set(saved.completedLevels);
      }
      if (saved.levelRecords && typeof saved.levelRecords === 'object') {
        this.levelRecords = saved.levelRecords;
      }
      if (saved.audio) {
        this.sound.setSettings(saved.audio);
        this.dom.volMaster.value = Math.round(saved.audio.masterVol * 100);
        this.dom.volMusic.value = Math.round(saved.audio.musicVol * 100);
        this.dom.volSfx.value = Math.round(saved.audio.sfxVol * 100);
        this.dom.chkMute.checked = Boolean(saved.audio.muted);
      }
      if (typeof saved.reducedFx === 'boolean') {
        this.reducedFx = saved.reducedFx;
        this.dom.chkReducedFx.checked = saved.reducedFx;
      }
      if (typeof saved.touchPadEnabled === 'boolean') {
        this.touchPadEnabled = saved.touchPadEnabled;
        this.dom.chkTouchPad.checked = saved.touchPadEnabled;
        this.dom.touchPad.hidden = !saved.touchPadEnabled;
      }
      if (saved.theme) {
        this.setTheme(saved.theme, false);
      }
      this._syncAudioLabels();
    } catch {
      // Ignore corrupt storage
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completedLevels: [...this.completedLevels],
          levelRecords: this.levelRecords,
          reducedFx: this.reducedFx,
          touchPadEnabled: this.touchPadEnabled,
          theme: this.theme,
          audio: {
            masterVol: this.sound.masterVol,
            musicVol: this.sound.musicVol,
            sfxVol: this.sound.sfxVol,
            muted: this.sound.muted
          }
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  setTheme(themeId, persist = true) {
    const valid = THEMES.find((t) => t.id === themeId) || THEMES[0];
    this.theme = valid.id;
    document.documentElement.dataset.theme = valid.id;
    this.renderer.setTheme(valid.id);
    if (this.dom.selTheme) this.dom.selTheme.value = valid.id;
    if (this.dom.btnMenuTheme) this.dom.btnMenuTheme.textContent = `Theme: ${valid.label}`;
    if (persist) this._saveProgress();
  }

  cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === this.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    this.setTheme(next.id, true);
    this.sound.playThemeSwitch();
    if (this.screen === 'playing') {
      this.showToast(`THEME: ${next.label.toUpperCase()}`);
    }
  }

  showToast(message, durationMs = 2400) {
    if (!this.dom.toastBanner) return;
    clearTimeout(this._toastTimer);
    this.dom.toastBanner.textContent = message;
    this.dom.toastBanner.hidden = false;
    this._toastTimer = setTimeout(() => {
      this.dom.toastBanner.hidden = true;
    }, durationMs);
  }

  _syncAudioLabels() {
    this.dom.volMasterOut.textContent = `${this.dom.volMaster.value}%`;
    this.dom.volMusicOut.textContent = `${this.dom.volMusic.value}%`;
    this.dom.volSfxOut.textContent = `${this.dom.volSfx.value}%`;
    const muted = this.sound.muted;
    this.dom.btnMenuMute.textContent = muted ? 'Audio: Muted' : 'Audio: Active';
    this.dom.btnMenuMute.setAttribute('aria-pressed', String(muted));
    this.dom.btnHudMute.textContent = muted ? '🔇' : '🔊';
    this.dom.btnHudMute.setAttribute('aria-pressed', String(muted));
  }

  _bindUI() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.sound.ensureContext();
      this.startLevel(1, true);
    });

    document.getElementById('btn-levels').addEventListener('click', () => {
      this.sound.ensureContext();
      this._renderLevelsGrid();
      this.dom.dlgLevels.showModal();
    });

    document.getElementById('btn-howto').addEventListener('click', () => {
      this.sound.ensureContext();
      this.dom.dlgHowto.showModal();
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.sound.ensureContext();
      this.dom.dlgSettings.showModal();
    });

    document.getElementById('btn-intro-start').addEventListener('click', () => {
      this.sound.ensureContext();
      this.dom.dlgIntro.close();
      this._setScreen('playing');
    });

    this.dom.btnHudCoolant.addEventListener('click', () => this.triggerCryoCoolant());
    this.dom.btnHudSonar.addEventListener('click', () => this.triggerSonarPing());
    this.dom.btnHudHint.addEventListener('click', () => this.toggleHint());
    this.dom.btnHudNotes.addEventListener('click', () => this.openFieldNotes());
    this.dom.btnHudTheme.addEventListener('click', () => this.cycleTheme());

    document.getElementById('btn-ballast-l-dec').addEventListener('click', () => this._adjustBallast('left', -1));
    document.getElementById('btn-ballast-l-inc').addEventListener('click', () => this._adjustBallast('left', 1));
    document.getElementById('btn-ballast-r-dec').addEventListener('click', () => this._adjustBallast('right', -1));
    document.getElementById('btn-ballast-r-inc').addEventListener('click', () => this._adjustBallast('right', 1));
    this.dom.btnHintExact.addEventListener('click', () => {
      this.hintState.tier = (this.hintState.tier % 3) + 1;
      this.sound.playClueChime();
      this._renderHintBanner();
    });
    this.dom.btnHintLocate.addEventListener('click', () => {
      this.triggerSonarPing();
      this.showToast('CLUE TARGETS HIGHLIGHTED ON MAP');
    });
    this.dom.btnHintClose.addEventListener('click', () => this.toggleHint(false));
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-skip-tutorial').addEventListener('click', () => {
      this.tutorial.skipped = true;
      this.tutorial.active = false;
      this.dom.tutBanner.hidden = true;
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      this.dom.dlgPause.close();
      this._setScreen('playing');
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      this.dom.dlgPause.close();
      this.startLevel(this.currentLevelId, false);
    });

    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.dom.dlgSettings.showModal();
    });

    document.getElementById('btn-pause-howto').addEventListener('click', () => {
      this.dom.dlgHowto.showModal();
    });

    document.getElementById('btn-quit-menu').addEventListener('click', () => {
      this.dom.dlgPause.close();
      this.returnToMenu();
    });

    // If user closes pause dialog with Esc natively, resume play
    this.dom.dlgPause.addEventListener('cancel', () => {
      if (this.screen === 'paused') {
        this._setScreen('playing');
      }
    });

    document.getElementById('btn-complete-retry').addEventListener('click', () => {
      this.dom.dlgComplete.close();
      this.startLevel(this.currentLevelId, false);
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      this.dom.dlgComplete.close();
      const next = Math.min(4, this.currentLevelId + 1);
      this.startLevel(next, true);
    });

    document.getElementById('btn-gameover-retry').addEventListener('click', () => {
      this.dom.dlgGameover.close();
      this.startLevel(this.currentLevelId, false);
    });

    this.dom.btnGameoverCheckpoint.addEventListener('click', () => {
      this.dom.dlgGameover.close();
      this.respawnAtCheckpoint();
    });

    document.getElementById('btn-gameover-menu').addEventListener('click', () => {
      this.dom.dlgGameover.close();
      this.returnToMenu();
    });

    document.getElementById('btn-victory-menu').addEventListener('click', () => {
      this.dom.dlgVictory.close();
      this.returnToMenu();
    });

    document.getElementById('btn-victory-replay').addEventListener('click', () => {
      this.dom.dlgVictory.close();
      this.startLevel(1, true);
    });

    // Audio settings bindings
    const updateAudio = () => {
      this.sound.ensureContext();
      this.sound.setSettings({
        masterVol: Number(this.dom.volMaster.value) / 100,
        musicVol: Number(this.dom.volMusic.value) / 100,
        sfxVol: Number(this.dom.volSfx.value) / 100,
        muted: this.dom.chkMute.checked
      });
      this._syncAudioLabels();
      this._saveProgress();
    };

    this.dom.volMaster.addEventListener('input', updateAudio);
    this.dom.volMusic.addEventListener('input', updateAudio);
    this.dom.volSfx.addEventListener('input', updateAudio);
    this.dom.chkMute.addEventListener('change', updateAudio);

    const toggleMute = () => {
      this.sound.ensureContext();
      this.dom.chkMute.checked = !this.sound.muted;
      updateAudio();
    };
    this.dom.btnMenuMute.addEventListener('click', toggleMute);
    this.dom.btnHudMute.addEventListener('click', toggleMute);

    this.dom.chkReducedFx.addEventListener('change', () => {
      this.reducedFx = this.dom.chkReducedFx.checked;
      if (this.state) this.state.reducedFx = this.reducedFx;
      this._saveProgress();
    });

    this.dom.chkTouchPad.addEventListener('change', () => {
      this.touchPadEnabled = this.dom.chkTouchPad.checked;
      this.dom.touchPad.hidden = !this.touchPadEnabled;
      this._saveProgress();
    });

    for (const btn of this.dom.touchPad.querySelectorAll('[data-dir]')) {
      const dir = btn.dataset.dir;
      const setDir = (val) => {
        this.input[dir] = val;
        if (val) {
          if (dir === 'left') this.tutorial.movedLeft = true;
          if (dir === 'right') this.tutorial.movedRight = true;
          if (dir === 'up') this.tutorial.movedUp = true;
          if (dir === 'down') this.tutorial.movedDown = true;
        }
      };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setDir(true); });
      btn.addEventListener('pointerup', () => setDir(false));
      btn.addEventListener('pointerleave', () => setDir(false));
      btn.addEventListener('pointercancel', () => setDir(false));
    }

    const setBeam = (val) => { this.input.beam = val; };
    this.dom.btnTouchBeam.addEventListener('pointerdown', (e) => { e.preventDefault(); setBeam(true); });
    this.dom.btnTouchBeam.addEventListener('pointerup', () => setBeam(false));
    this.dom.btnTouchBeam.addEventListener('pointerleave', () => setBeam(false));
    this.dom.btnTouchBeam.addEventListener('pointercancel', () => setBeam(false));

    this.dom.selTheme.addEventListener('change', () => {
      this.setTheme(this.dom.selTheme.value, true);
    });
    this.dom.btnMenuTheme.addEventListener('click', () => {
      this.cycleTheme();
    });

    const resetBtn = document.getElementById('btn-reset-progress');
    let armedReset = false;
    let resetTimer = null;
    resetBtn.addEventListener('click', () => {
      if (!armedReset) {
        armedReset = true;
        resetBtn.textContent = 'Confirm Reset?';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          armedReset = false;
          resetBtn.textContent = 'Reset Progress';
        }, 3000);
        return;
      }
      armedReset = false;
      clearTimeout(resetTimer);
      this.completedLevels.clear();
      this.levelRecords = {};
      this.tutorial.skipped = false;
      this._saveProgress();
      resetBtn.textContent = 'Progress Cleared';
      setTimeout(() => { resetBtn.textContent = 'Reset Progress'; }, 1800);
    });
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Escape') {
        if (this.screen === 'playing') {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (this.screen !== 'playing') return;

      if (code === 'KeyW' || code === 'ArrowUp') {
        this.input.up = true;
        this.tutorial.movedUp = true;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        this.input.down = true;
        this.tutorial.movedDown = true;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        this.input.left = true;
        this.tutorial.movedLeft = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        this.input.right = true;
        this.tutorial.movedRight = true;
      } else if (code === 'Space') {
        e.preventDefault();
        this.input.beam = true;
      } else if (code === 'KeyQ' && !e.repeat) {
        this._adjustBallast('left', e.shiftKey ? -1 : 1);
      } else if (code === 'KeyE' && !e.repeat) {
        this._adjustBallast('right', e.shiftKey ? -1 : 1);
      } else if (code === 'KeyF' && !e.repeat) {
        this.triggerSonarPing();
      } else if (code === 'KeyC' && !e.repeat) {
        this.triggerCryoCoolant();
      } else if (code === 'KeyH' && !e.repeat) {
        this.toggleHint();
      } else if (code === 'KeyN' && !e.repeat) {
        this.openFieldNotes();
      } else if (code === 'KeyT' && !e.repeat) {
        this.cycleTheme();
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.input.up = false;
      else if (code === 'KeyS' || code === 'ArrowDown') this.input.down = false;
      else if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = false;
      else if (code === 'KeyD' || code === 'ArrowRight') this.input.right = false;
      else if (code === 'Space') this.input.beam = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.input.mouseX = e.clientX - rect.left;
      this.input.mouseY = e.clientY - rect.top;
      this.input.hasMouseMoved = true;
    });

    window.addEventListener('blur', () => {
      this.input.up = false;
      this.input.down = false;
      this.input.left = false;
      this.input.right = false;
      this.input.beam = false;
    });
  }

  _adjustBallast(side, dir) {
    if (!this.state) return;
    this.sound.ensureContext();
    const target = this.state.coupledNode;

    if (target) {
      if (side === 'left') {
        target.leftChamber = (target.leftChamber + dir + 4) % 4;
        this.sound.playBallast(target.leftChamber);
      } else {
        target.rightChamber = (target.rightChamber + dir + 4) % 4;
        this.sound.playBallast(target.rightChamber);
      }
    } else {
      if (side === 'left') {
        this.state.sub.leftBallast = (this.state.sub.leftBallast + dir + 4) % 4;
        this.tutorial.usedQ = true;
        this.sound.playBallast(this.state.sub.leftBallast);
      } else {
        this.state.sub.rightBallast = (this.state.sub.rightBallast + dir + 4) % 4;
        this.tutorial.usedE = true;
        this.sound.playBallast(this.state.sub.rightBallast);
      }
    }
  }

  _renderLevelsGrid() {
    const cards = LEVEL_METADATA.map((meta) => {
      const card = document.createElement('article');
      const done = this.completedLevels.has(meta.id);
      const rec = this.levelRecords[meta.id];
      card.className = `level-card${done ? ' completed' : ''}`;

      const head = document.createElement('div');
      const badgeRow = document.createElement('div');
      badgeRow.className = 'level-badge-row';
      const badge = document.createElement('span');
      badge.className = `badge ${done ? 'badge-teal' : 'badge-cyan'}`;
      badge.textContent = done ? `${meta.code} • CLEARED` : meta.code;
      badgeRow.append(badge);

      if (rec?.rank) {
        const rankBadge = document.createElement('span');
        rankBadge.className = `badge ${rec.rank === 'S' ? 'badge-gold' : 'badge-cyan'}`;
        rankBadge.textContent = `RANK ${rec.rank}`;
        badgeRow.append(rankBadge);
      }

      const title = document.createElement('h2');
      title.textContent = meta.name;

      const diff = document.createElement('p');
      diff.textContent = `Difficulty: ${meta.difficulty} — ${meta.summary}`;

      head.append(badgeRow, title, diff);

      if (rec) {
        const metaStats = document.createElement('p');
        metaStats.className = 'level-record-line';
        metaStats.textContent = `Best: ${this._formatTime(rec.bestTime)} • Hull: ${rec.bestHull}%${rec.zeroHints ? ' • No-Hint Mastery' : ''}`;
        head.append(metaStats);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = `Deploy to Sector 0${meta.id}`;
      btn.addEventListener('click', () => {
        this.dom.dlgLevels.close();
        this.startLevel(meta.id, true);
      });

      card.append(head, btn);
      return card;
    });

    this.dom.levelsGrid.replaceChildren(...cards);
  }

  _setScreen(newScreen) {
    this.screen = newScreen;
    this.appEl.dataset.screen = newScreen;
    const showHud = newScreen === 'playing' || newScreen === 'paused' || newScreen === 'intro';
    this.hudOverlay.hidden = !showHud;
  }

  returnToMenu() {
    this.sound.updateContinuous({ active: false });
    this.fxOverlay.className = 'fx-overlay';
    this.dom.tutBanner.hidden = true;
    this.toggleHint(false);
    this._setScreen('menu');
  }

  startLevel(levelId, showIntro = true) {
    this.sound.ensureContext();
    this.currentLevelId = levelId;
    const level = createLevel(levelId);

    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
    this.input.beam = false;

    this.state = {
      level,
      time: 0,
      elapsed: 0,
      hintsUsed: 0,
      shake: 0,
      reducedFx: this.reducedFx,
      input: this.input,
      coupledNode: null,
      ambientTemp: { tempC: level.baseTempC, shift: 0, phase: 'NOMINAL' },
      beamSegments: [],
      hudBeamWidth: 18,
      hudAlignProgress: 0,
      subBeamWidth: 18,
      cinematicActive: false,
      cinematicProgress: 0,
      activeObjective: getActiveObjective(level),
      clueHighlightIds: [],
      activeCheckpoint: null,
      sonarPing: {
        active: false,
        x: 0,
        y: 0,
        elapsed: 0,
        duration: 1.55,
        maxRadius: 960,
        cooldown: 0
      },
      cryoPulse: {
        active: false,
        x: 0,
        y: 0,
        elapsed: 0,
        duration: 0.75,
        maxRadius: 175,
        cooldown: 0
      },
      camera: {
        x: clamp(level.spawn.x - this.renderer.width * 0.5, 0, Math.max(0, level.width - this.renderer.width)),
        y: clamp(level.spawn.y - this.renderer.height * 0.5, 0, Math.max(0, level.height - this.renderer.height))
      },
      sub: {
        x: level.spawn.x,
        y: level.spawn.y,
        vx: 0,
        vy: 0,
        radius: 23,
        angle: 0,
        facing: 1,
        aimAngle: 0,
        leftBallast: 1,
        rightBallast: 1,
        health: 100,
        energy: 100,
        beamActive: false,
        overheated: false,
        inCurrent: false,
        nearVent: false,
        inSafeZone: false,
        pressureDanger: false,
        depthMeters: level.baseDepth,
        pressureMPa: +(level.baseDepth * 0.0101).toFixed(2),
        localTempC: level.baseTempC,
        damageFlash: 0
      },
      events: {
        beamToggle: (on) => this.sound.playBeamToggle(on),
        collision: (str) => this.sound.playCollision(str),
        powerNodeRestored: (pnode) => {
          this.sound.playPowerNodeRestore();
          this.renderer.spawnSpark(pnode.x, pnode.y, '#18ffd6', 16);
          this.showToast(`POWER RESTORED: ${pnode.label}`);
          if (this.hintState.open) {
            this.hintState.tier = 1;
            this._renderHintBanner();
          }
        },
        targetLocked: (target) => {
          this.sound.playCollimatorAlign();
          this.renderer.spawnSpark(target.x, target.y, '#18ffd6', 22);
          this.showToast(`APERTURE LOCKED: ${target.label}`);
          if (this.hintState.open) {
            this.hintState.tier = 1;
            this._renderHintBanner();
          }
        },
        repairPicked: (cell) => {
          this.sound.playRepairPickup();
          this.renderer.spawnSpark(cell.x, cell.y, '#18ffd6', 18);
          this.showToast(`REPAIR CELL ACQUIRED (+${cell.heal || 28}% HULL)`);
        },
        checkpointActivated: (cp) => {
          this.sound.playCheckpoint();
          this.renderer.spawnSpark(cp.x, cp.y, '#66f0ff', 16);
          this.showToast(`CHECKPOINT SAVED: ${cp.label}`);
        }
      }
    };

    // Level 1 interactive tutorial
    this.toggleHint(false);
    if (levelId === 1 && !this.tutorial.skipped) {
      this.tutorial.active = true;
      this.tutorial.step = 0;
      this.tutorial.movedLeft = false;
      this.tutorial.movedRight = false;
      this.tutorial.movedUp = false;
      this.tutorial.movedDown = false;
      this.tutorial.usedQ = false;
      this.tutorial.usedE = false;
      this._renderTutorialBanner();
    } else {
      this.tutorial.active = false;
      this.dom.tutBanner.hidden = true;
    }

    this._syncHUD();

    if (showIntro) {
      this._setScreen('intro');
      this.dom.introSector.textContent = level.code;
      this.dom.introTitle.textContent = level.name;
      this.dom.introDifficulty.textContent = `Difficulty: ${level.difficulty}`;
      this.dom.introBrief.textContent = level.summary;
      const items = level.objectives.map((obj) => {
        const li = document.createElement('li');
        li.textContent = obj;
        return li;
      });
      this.dom.introObjectives.replaceChildren(...items);
      this.dom.dlgIntro.showModal();
    } else {
      this._setScreen('playing');
    }
  }

  triggerCryoCoolant() {
    if (!this.state || this.screen !== 'playing') return;
    const { sub, level, cryoPulse } = this.state;
    if (cryoPulse.cooldown > 0 || sub.energy < 25) return;

    this.sound.ensureContext();
    this.sound.playCryoPulse();
    sub.energy = Math.max(0, sub.energy - 25);

    cryoPulse.active = true;
    cryoPulse.x = sub.x;
    cryoPulse.y = sub.y;
    cryoPulse.elapsed = 0;
    cryoPulse.cooldown = 4.5;

    for (const node of level.collimators) {
      if (Math.hypot(node.x - sub.x, node.y - sub.y) <= cryoPulse.maxRadius + 20) {
        node.coolantTimer = 6.5;
        node.coolantStrength = 0.9;
        this.renderer.spawnSpark(node.x, node.y, '#b2f7ff', 14);
      }
    }
  }

  respawnAtCheckpoint() {
    if (!this.state || !this.state.activeCheckpoint) {
      this.startLevel(this.currentLevelId, false);
      return;
    }
    const { sub, activeCheckpoint } = this.state;
    sub.x = activeCheckpoint.x;
    sub.y = activeCheckpoint.y;
    sub.vx = 0;
    sub.vy = 0;
    sub.health = 100;
    sub.energy = 100;
    sub.damageFlash = 0;
    sub.pressureDanger = false;
    this.sound.ensureContext();
    this.sound.playCheckpoint();
    this._setScreen('playing');
  }

  triggerSonarPing() {
    if (!this.state || this.screen !== 'playing') return;
    const ping = this.state.sonarPing;
    if (ping.cooldown > 0) return;

    this.sound.ensureContext();
    this.sound.playSonarPing();
    ping.active = true;
    ping.x = this.state.sub.x;
    ping.y = this.state.sub.y;
    ping.elapsed = 0;
    ping.cooldown = 1.6;
  }

  openFieldNotes() {
    if (!this.state) return;
    this.sound.playClueChime();
    const { level } = this.state;
    this.dom.notesSub.textContent = `${level.code} – ${level.name} (${level.difficulty})`;
    const entries = getLevelClueLog(level).map((item) => {
      const li = document.createElement('li');
      li.className = `notes-item${item.done ? ' done' : ''}`;
      li.textContent = `${item.done ? '✓' : '○'} ${item.label}`;
      return li;
    });
    this.dom.notesList.replaceChildren(...entries);
    this.dom.dlgNotes.showModal();
  }

  toggleHint(force) {
    if (!this.state) return;
    const nextOpen = typeof force === 'boolean' ? force : !this.hintState.open;
    this.hintState.open = nextOpen;
    this.hintState.tier = 1;
    if (nextOpen) {
      this.state.hintsUsed += 1;
      this.sound.playClueChime();
    }
    this.dom.btnHudHint.setAttribute('aria-expanded', String(nextOpen));
    this._renderHintBanner();
  }

  _renderHintBanner() {
    if (!this.hintState.open || !this.state) {
      this.dom.hintBanner.hidden = true;
      if (this.state) this.state.clueHighlightIds = [];
      return;
    }
    const hint = getLevelHint(this.state.level);
    if (this.hintState.lastTitle !== hint.title) {
      this.hintState.lastTitle = hint.title;
      this.hintState.tier = 1;
    }
    const tier = this.hintState.tier;
    this.state.clueHighlightIds = hint.targetNodeIds || [];

    this.dom.hintBanner.hidden = false;
    this.dom.hintStageTag.textContent = `CLUE ${tier}/3`;
    this.dom.hintTitle.textContent = hint.title;
    this.dom.hintDesc.textContent = hint.clue;

    this.dom.hintMechanics.textContent = hint.mechanicsTip || '';
    this.dom.hintMechanics.hidden = tier < 2 || !hint.mechanicsTip;

    this.dom.hintExact.textContent = hint.exactSolution;
    this.dom.hintExact.hidden = tier < 3;

    this.dom.btnHintExact.textContent =
      tier === 1 ? 'Mechanics Tip' : tier === 2 ? 'Show Exact' : 'Reset Clues';
  }

  togglePause() {
    if (this.screen === 'playing') {
      this._setScreen('paused');
      this.sound.updateContinuous({ active: false });
      this.dom.pauseInfo.textContent = `${this.state.level.code} – ${this.state.level.name}`;
      this.dom.dlgPause.showModal();
    } else if (this.screen === 'paused') {
      this.dom.dlgPause.close();
      this._setScreen('playing');
    }
  }

  _renderTutorialBanner() {
    if (!this.tutorial.active || this.tutorial.step >= TUTORIAL_STEPS.length) {
      this.dom.tutBanner.hidden = true;
      return;
    }
    const stepData = TUTORIAL_STEPS[this.tutorial.step];
    this.dom.tutBanner.hidden = false;
    this.dom.tutTag.textContent = stepData.tag;
    this.dom.tutTitle.textContent = stepData.title;
    this.dom.tutDesc.textContent = stepData.desc;
  }

  _updateTutorial() {
    if (!this.tutorial.active || !this.state) return;
    const { level } = this.state;
    const s = this.tutorial.step;

    if (s === 0 && this.tutorial.movedLeft && this.tutorial.movedRight) {
      this.tutorial.step = 1;
      this._renderTutorialBanner();
    } else if (s === 1 && this.tutorial.movedUp && this.tutorial.movedDown) {
      this.tutorial.step = 2;
      this._renderTutorialBanner();
    } else if (s === 2 && this.tutorial.usedQ && this.tutorial.usedE) {
      this.tutorial.step = 3;
      this._renderTutorialBanner();
    } else if (s === 3 && level.powerNodes[0]?.activated) {
      this.tutorial.step = 4;
      this._renderTutorialBanner();
    } else if (s === 4 && level.targets[0]?.locked) {
      this.tutorial.active = false;
      this.dom.tutBanner.hidden = true;
    }
  }

  _syncHUD() {
    if (!this.state) return;
    const { sub, level, coupledNode, ambientTemp } = this.state;
    const lockedCount = level.targets.filter((t) => t.locked).length;
    const totalTargets = level.targets.length;

    this.dom.levelBadge.textContent = level.code;
    this.dom.levelName.textContent = level.name;
    this.dom.timerVal.textContent = this._formatTime(this.state.elapsed);

    if (lockedCount < totalTargets) {
      const pendingPowers = level.powerNodes.filter((p) => !p.activated).length;
      this.dom.objective.textContent =
        pendingPowers > 0
          ? `Restore ${pendingPowers} offline Power Node(s) and lock ${totalTargets - lockedCount} remaining Target Aperture(s).`
          : `Align & narrow collimator beams into ${totalTargets - lockedCount} remaining Target Aperture(s).`;
    } else if (level.exitZone) {
      this.dom.objective.textContent = `All apertures synchronized! Pilot submersible to ${level.exitZone.label}.`;
    } else {
      this.dom.objective.textContent = 'Nautilus Core energizing...';
    }

    const hp = Math.round(sub.health);
    const en = Math.round(sub.energy);
    this.dom.healthVal.textContent = `${hp}%`;
    this.dom.healthBar.style.setProperty('--pct', `${hp}%`);
    this.dom.healthBar.classList.toggle('low', hp < 35);

    this.dom.energyVal.textContent = `${en}%`;
    this.dom.energyBar.style.setProperty('--pct', `${en}%`);

    this.dom.depthVal.textContent = `${sub.depthMeters.toLocaleString()} m`;
    this.dom.pressureVal.textContent = `${sub.pressureMPa.toFixed(1)} MPa`;
    this.dom.tempVal.textContent = `${sub.localTempC.toFixed(1)} °C`;
    this.dom.tempPhase.textContent = sub.nearVent ? 'THERMAL VENT' : ambientTemp.phase;
    this.dom.tempPhase.className = 'temp-pill';
    if (sub.nearVent || ambientTemp.phase === 'HOT EXPANSION') this.dom.tempPhase.classList.add('hot');
    else if (ambientTemp.phase === 'COLD CONTRACTION') this.dom.tempPhase.classList.add('cold');

    // Ballast display (coupled node or sub)
    let valL = sub.leftBallast;
    let valR = sub.rightBallast;
    let hotL = false;
    let hotR = false;
    if (coupledNode) {
      this.dom.manifoldMode.textContent = `MANIFOLD: ${coupledNode.label}`;
      this.dom.manifoldMode.className = 'badge badge-cyan';
      valL = coupledNode.leftChamber;
      valR = coupledNode.rightChamber;
      hotL = (coupledNode.optics?.thermalL || 0) > 0.35;
      hotR = (coupledNode.optics?.thermalR || 0) > 0.35;
    } else {
      this.dom.manifoldMode.textContent = 'SUB BALLAST TRIM';
      this.dom.manifoldMode.className = 'badge badge-teal';
    }

    this.dom.ballastLPct.textContent = `${Math.round((valL / 3) * 100)}%`;
    this.dom.ballastRPct.textContent = `${Math.round((valR / 3) * 100)}%`;

    for (let i = 0; i < 3; i++) {
      this.dom.ballastLPips[i].className = i < valL ? (hotL ? 'thermal-hot' : 'active') : '';
      this.dom.ballastRPips[i].className = i < valR ? (hotR ? 'thermal-hot' : 'active') : '';
    }

    // Beam & Alignment
    const shownWidth = coupledNode?.optics ? coupledNode.optics.outWidth : this.state.hudBeamWidth;
    this.dom.beamWidth.textContent = `${shownWidth.toFixed(1)} px`;
    this.dom.targetsVal.textContent = `${lockedCount} / ${totalTargets}`;
    this.dom.alignBar.style.setProperty('--pct', `${Math.round(this.state.hudAlignProgress * 100)}%`);

    if (coupledNode?.optics) {
      const opt = coupledNode.optics;
      const steerDeg = Math.round(((opt.effL - opt.effR) * 14));
      if (opt.outWidth > 14.5) {
        this.dom.alignCoach.textContent = (hotL || hotR)
          ? `Thermal heat widening ray! Compress Q/E or press [C] Cryo.`
          : `Ray too wide (${opt.outWidth.toFixed(0)}px > 14px): compress Q & E.`;
      } else {
        this.dom.alignCoach.textContent = `Collimated (${opt.outWidth.toFixed(0)}px ✓) • Deflection ${steerDeg >= 0 ? '+' : ''}${steerDeg}°`;
      }
    } else if (sub.inSafeZone) {
      this.dom.alignCoach.textContent = 'Safe Zone active: recharging hull & beam energy.';
    } else {
      this.dom.alignCoach.textContent = 'Enter a Collimator ring to tune Q/E or press [H] for clues.';
    }

    if (sub.overheated) {
      this.dom.beamStatus.textContent = 'RECHARGING';
      this.dom.beamStatus.className = 'badge badge-danger';
    } else if (sub.beamActive) {
      this.dom.beamStatus.textContent = 'EMITTING';
      this.dom.beamStatus.className = 'badge badge-teal';
    } else {
      this.dom.beamStatus.textContent = 'STANDBY [SPACE]';
      this.dom.beamStatus.className = 'badge badge-amber';
    }

    const sonarReady = this.state.sonarPing.cooldown <= 0;
    this.dom.btnHudSonar.disabled = !sonarReady;
    this.dom.btnHudSonar.textContent = sonarReady ? 'Sonar [F]' : 'Scanning...';

    const cryoReady = this.state.cryoPulse.cooldown <= 0 && sub.energy >= 25;
    this.dom.btnHudCoolant.disabled = !cryoReady;
    this.dom.btnHudCoolant.textContent =
      this.state.cryoPulse.cooldown > 0
        ? `Cryo ${Math.ceil(this.state.cryoPulse.cooldown)}s`
        : 'Cryo [C]';

    // Pressure alert & vignette
    this.dom.alertStrip.hidden = !sub.pressureDanger && sub.health >= 25;
    if (sub.pressureDanger) {
      this.dom.alertStrip.textContent = 'PRESSURE WARNING: CRUSHING DEPTH GRADIENT';
    } else if (sub.health < 25) {
      this.dom.alertStrip.textContent = 'CRITICAL HULL INTEGRITY — SEEK SAFE ZONE';
    }

    this.fxOverlay.classList.toggle('danger-pressure', sub.pressureDanger);
    this.fxOverlay.classList.toggle('damage-flash', sub.damageFlash > 0.08);
    this.fxOverlay.classList.toggle('thermal-glow', sub.nearVent);
  }

  _handleResize() {
    this.renderer.resize();
  }

  _loop(ts) {
    if (!this.lastTime) this.lastTime = ts;
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;

    if (this.screen === 'menu') {
      this.renderer.renderMenuBackdrop(ts / 1000);
    } else if (this.state) {
      if (this.screen === 'playing') {
        this.state.time += dt;
        this.state.elapsed += dt;
        this.state.shake = Math.max(0, this.state.shake - 18 * dt);

        // Update world mouse coords
        this.input.mouseWorldX = this.input.mouseX + this.state.camera.x;
        this.input.mouseWorldY = this.input.mouseY + this.state.camera.y;

        stepVehiclePhysics(this.state, this.input, dt);
        solveParticleBeams(this.state, dt);
        this.state.activeObjective = getActiveObjective(this.state.level);
        if (this.state.sonarPing.cooldown > 0) {
          this.state.sonarPing.cooldown = Math.max(0, this.state.sonarPing.cooldown - dt);
        }
        if (this.state.sonarPing.active) {
          this.state.sonarPing.elapsed += dt;
          if (this.state.sonarPing.elapsed >= this.state.sonarPing.duration) {
            this.state.sonarPing.active = false;
          }
        }
        if (this.state.cryoPulse.cooldown > 0) {
          this.state.cryoPulse.cooldown = Math.max(0, this.state.cryoPulse.cooldown - dt);
        }
        if (this.state.cryoPulse.active) {
          this.state.cryoPulse.elapsed += dt;
          if (this.state.cryoPulse.elapsed >= this.state.cryoPulse.duration) {
            this.state.cryoPulse.active = false;
          }
        }
        this.renderer.updateFX(dt, this.state);
        this._updateCamera(dt);
        this._updateTutorial();
        this._syncHUD();

        const spdRatio = Math.hypot(this.state.sub.vx, this.state.sub.vy) / 300;
        this.sound.updateContinuous({
          active: true,
          speedRatio: spdRatio,
          beamActive: this.state.sub.beamActive,
          beamWidth: this.state.subBeamWidth,
          pressureDanger: this.state.sub.pressureDanger,
          nearVent: this.state.sub.nearVent,
          nowMs: ts
        });

        this._checkOutcomes();
      } else if (this.screen === 'cinematic') {
        this.state.time += dt;
        this.state.cinematicProgress += dt / 3.6;
        this.renderer.updateFX(dt, this.state);
        const core = this.state.level.coreCenter;
        const targetCamX = clamp(core.x - this.renderer.width * 0.5, 0, Math.max(0, this.state.level.width - this.renderer.width));
        const targetCamY = clamp(core.y - this.renderer.height * 0.5, 0, Math.max(0, this.state.level.height - this.renderer.height));
        this.state.camera.x += (targetCamX - this.state.camera.x) * 3 * dt;
        this.state.camera.y += (targetCamY - this.state.camera.y) * 3 * dt;

        if (this.state.cinematicProgress >= 1) {
          this.completedLevels.add(4);
          this._recordSectorCompletion(4);
          this._saveProgress();
          this._setScreen('victory');
          this._showVictoryDialog();
        }
      }

      this.renderer.renderGame(this.state);
    }

    this.rafId = requestAnimationFrame((next) => this._loop(next));
  }

  _updateCamera(dt) {
    const { sub, level, camera } = this.state;
    const viewW = this.renderer.width;
    const viewH = this.renderer.height;
    const targetX = clamp(sub.x - viewW * 0.5, 0, Math.max(0, level.width - viewW));
    const targetY = clamp(sub.y - viewH * 0.5, 0, Math.max(0, level.height - viewH));
    camera.x += (targetX - camera.x) * Math.min(1, 6.5 * dt);
    camera.y += (targetY - camera.y) * Math.min(1, 6.5 * dt);
  }

  _checkOutcomes() {
    const { sub, level } = this.state;
    if (sub.health <= 0) {
      this.sound.updateContinuous({ active: false });
      this._setScreen('game_over');
      this.dom.gameoverReason.textContent = sub.pressureDanger
        ? 'A crushing depth gradient fractured the submersible pressure hull.'
        : 'Hull integrity dropped to zero from collision and thermal stress.';
      this.dom.btnGameoverCheckpoint.hidden = !this.state.activeCheckpoint;
      this.dom.dlgGameover.showModal();
      return;
    }

    const allLocked = level.targets.every((t) => t.locked);
    if (!allLocked) return;

    if (level.id === 4) {
      // Trigger Level 4 awakening cinematic!
      this.sound.updateContinuous({ active: false });
      this.sound.playVictoryFanfare();
      this.state.cinematicActive = true;
      this.state.cinematicProgress = 0;
      this._setScreen('cinematic');
      return;
    }

    if (level.exitZone) {
      const d = Math.hypot(sub.x - level.exitZone.x, sub.y - level.exitZone.y);
      if (d <= level.exitZone.radius + sub.radius * 0.55) {
        this.sound.updateContinuous({ active: false });
        this.sound.playLevelComplete();
        this.completedLevels.add(level.id);
        this._recordSectorCompletion(level.id);
        this._saveProgress();
        this._setScreen('level_complete');
        this._showCompleteDialog();
      }
    }
  }

  _computeRank(levelId, elapsed, hull, hintsUsed) {
    const parTimes = { 1: 95, 2: 140, 3: 210, 4: 260 };
    const par = parTimes[levelId] || 150;
    if (hull >= 80 && elapsed <= par && hintsUsed === 0) return 'S';
    if (hull >= 50 && elapsed <= par * 1.45) return 'A';
    return 'B';
  }

  _recordSectorCompletion(levelId) {
    if (!this.state) return;
    const elapsed = Math.round(this.state.elapsed);
    const hull = Math.round(this.state.sub.health);
    const zeroHints = this.state.hintsUsed === 0;
    const rank = this._computeRank(levelId, elapsed, hull, this.state.hintsUsed);
    const rankOrder = { S: 3, A: 2, B: 1 };

    const prev = this.levelRecords[levelId] || {};
    this.levelRecords[levelId] = {
      bestTime: prev.bestTime !== undefined ? Math.min(prev.bestTime, elapsed) : elapsed,
      bestHull: prev.bestHull !== undefined ? Math.max(prev.bestHull, hull) : hull,
      zeroHints: Boolean(prev.zeroHints || zeroHints),
      rank: (rankOrder[rank] || 0) >= (rankOrder[prev.rank] || 0) ? rank : prev.rank
    };
  }

  _formatTime(totalSeconds) {
    const secs = Math.max(0, Math.floor(totalSeconds));
    const mins = String(Math.floor(secs / 60)).padStart(2, '0');
    const rem = String(secs % 60).padStart(2, '0');
    return `${mins}:${rem}`;
  }

  _buildStatTiles(container) {
    const { sub, elapsed, level, hintsUsed } = this.state;
    const rank = this._computeRank(level.id, Math.round(elapsed), Math.round(sub.health), hintsUsed);
    const stats = [
      { label: 'TIME', val: this._formatTime(elapsed) },
      { label: 'HULL LEFT', val: `${Math.round(sub.health)}%` },
      { label: 'HINTS USED', val: String(hintsUsed) },
      { label: 'RANK', val: rank }
    ];
    const nodes = stats.map((st) => {
      const div = document.createElement('div');
      div.className = 'stat-tile';
      const span = document.createElement('span');
      span.textContent = st.label;
      const strong = document.createElement('strong');
      strong.textContent = st.val;
      div.append(span, strong);
      return div;
    });
    container.replaceChildren(...nodes);
  }

  _showCompleteDialog() {
    const { level, sub, elapsed, hintsUsed } = this.state;
    const rank = this._computeRank(level.id, Math.round(elapsed), Math.round(sub.health), hintsUsed);
    this.dom.completeRankBadge.textContent = `RANK ${rank}`;
    this.dom.completeDesc.textContent = `${level.code} (${level.name}) collimators are synchronized and sealed.`;
    this._buildStatTiles(this.dom.completeStats);
    this.dom.dlgComplete.showModal();
  }

  _showVictoryDialog() {
    const { level, sub, elapsed, hintsUsed } = this.state;
    const rank = this._computeRank(level.id, Math.round(elapsed), Math.round(sub.health), hintsUsed);
    this.dom.victoryRankBadge.textContent = `RANK ${rank}`;
    this._buildStatTiles(this.dom.victoryStats);
    this.dom.dlgVictory.showModal();
  }
}
