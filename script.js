/**
 * ═══════════════════════════════════════════════════════════════════
 * TIMEPRO — PREMIUM CYBERPUNK STOPWATCH ENGINE
 * ═══════════════════════════════════════════════════════════════════
 * Features:
 *  - High-precision timing via performance.now()
 *  - Animated SVG progress ring
 *  - Animated particle canvas background
 *  - Animated lap performance chart (Canvas API)
 *  - Web Audio API synthesized sound effects
 *  - Dark/Light mode + 5 color themes
 *  - Local Storage persistence (theme, laps, sound prefs)
 *  - Keyboard shortcuts
 *  - CSV / TXT export
 *  - Fullscreen mode
 *  - Live clock & date
 *  - Toast notifications
 *  - ARIA-compliant accessible interface
 *
 * Author: TIMEPRO Premium
 * Version: 2.0.0
 * License: MIT
 * ═══════════════════════════════════════════════════════════════════
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {

  // ════════════════════════════════════════════════════════════════
  // 1. DOM ELEMENT CACHE
  // ════════════════════════════════════════════════════════════════

  /** @type {Object} Cached DOM references */
  const el = {
    // Timer display segments
    hours:   document.getElementById('t-hours'),
    mins:    document.getElementById('t-minutes'),
    secs:    document.getElementById('t-seconds'),
    ms:      document.getElementById('t-ms'),

    // Status & branding
    statusBadge:  document.getElementById('status-badge'),
    statusDot:    document.getElementById('status-dot'),
    statusText:   document.getElementById('status-text'),
    watchDial:    document.getElementById('watch-dial'),
    timerDisplay: document.getElementById('timer-display'),
    ringProgress: document.getElementById('ring-progress'),
    dialLapNum:   document.getElementById('dial-lap-num'),

    // Buttons
    btnStart:  document.getElementById('btn-start'),
    btnPause:  document.getElementById('btn-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnLap:    document.getElementById('btn-lap'),
    btnReset:  document.getElementById('btn-reset'),
    btnClear:  document.getElementById('btn-clear'),
    btnExport: document.getElementById('btn-export'),

    // Nav controls
    btnTheme:      document.getElementById('btn-theme-toggle'),
    btnSound:      document.getElementById('btn-sound-toggle'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    hamburger:     document.getElementById('hamburger'),
    mobileMenu:    document.getElementById('mobile-menu'),
    navLinks:      document.querySelectorAll('.nav-link'),
    mobileLinks:   document.querySelectorAll('.mobile-nav-link'),

    // Icons
    iconSun:       document.querySelector('.icon-sun'),
    iconMoon:      document.querySelector('.icon-moon'),
    iconSoundOn:   document.querySelector('.icon-sound-on'),
    iconSoundOff:  document.querySelector('.icon-sound-off'),
    iconFsEnter:   document.querySelector('.icon-fs-enter'),
    iconFsExit:    document.querySelector('.icon-fs-exit'),

    // Live clock
    navTime:      document.getElementById('nav-time'),
    currentDate:  document.getElementById('current-date'),
    currentTime:  document.getElementById('current-time'),

    // Session stats (left sidebar)
    statElapsed:   document.getElementById('stat-elapsed'),
    statLaps:      document.getElementById('stat-total-laps'),
    statBest:      document.getElementById('stat-best-lap'),
    statWorst:     document.getElementById('stat-worst-lap'),
    statAvg:       document.getElementById('stat-avg-lap'),

    // Stats cards (right sidebar)
    scBest:  document.getElementById('sc-best'),
    scSplit: document.getElementById('sc-split'),
    scAvg:   document.getElementById('sc-avg'),
    scTotal: document.getElementById('sc-total'),

    // Lap history
    lapList:       document.getElementById('lap-list'),
    lapScrollArea: document.getElementById('lap-scroll-area'),
    lapEmpty:      document.getElementById('lap-empty'),
    lapCountBadge: document.getElementById('lap-count-badge'),

    // Chart
    lapChart:   document.getElementById('lap-chart'),
    chartEmpty: document.getElementById('chart-empty'),

    // Theme swatches
    themeSwatches: document.querySelectorAll('.theme-swatch'),

    // Export modal
    exportModal:     document.getElementById('export-modal'),
    exportModalClose:document.getElementById('export-modal-close'),
    btnExportCsv:    document.getElementById('btn-export-csv'),
    btnExportTxt:    document.getElementById('btn-export-txt'),

    // Toast
    toast: document.getElementById('toast'),
  };

  // ════════════════════════════════════════════════════════════════
  // 2. APPLICATION STATE
  // ════════════════════════════════════════════════════════════════

  const state = {
    isRunning:    false,
    startTime:    0,       // performance.now() snapshot when last started/resumed
    elapsed:      0,       // accumulated milliseconds from previous sessions
    rafId:        null,    // requestAnimationFrame handle
    lastSecond:   -1,      // tracks second boundary for tick sound

    laps:         [],      // array of { number, duration, split, timestamp }
    lastLapSplit: 0,       // total elapsed ms at last lap

    theme:        localStorage.getItem('tp_theme') || 'dark',
    colorTheme:   localStorage.getItem('tp_color') || 'cyan-purple',
    soundEnabled: localStorage.getItem('tp_sound') !== 'false',

    audioCtx:     null,    // Web Audio API context (lazy init)
    toastTimer:   null,    // setTimeout handle for toast
  };

  // Ring circumference constant (2π × r = 2π × 162 ≈ 1018.0)
  const RING_CIRC = 2 * Math.PI * 162;

  // ════════════════════════════════════════════════════════════════
  // 3. INITIALIZATION
  // ════════════════════════════════════════════════════════════════

  function init() {
    applyTheme(state.theme);
    applyColorTheme(state.colorTheme);
    updateSoundIcon();
    restoreLapsFromStorage();
    startLiveClock();
    initParticles();
    attachEventListeners();

    // Remove loading class after a short delay for entrance animations
    setTimeout(() => document.body.classList.remove('page-loading'), 80);
  }

  // ════════════════════════════════════════════════════════════════
  // 4. PARTICLE BACKGROUND (Canvas API)
  // ════════════════════════════════════════════════════════════════

  function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d');

    let particles = [];
    let width, height;

    const PARTICLE_COUNT = 60;

    /** Resize canvas to fill viewport */
    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    /** Create a single particle */
    function createParticle() {
      const hue = Math.random() > 0.5
        ? getComputedRGB('--accent-1')
        : getComputedRGB('--accent-2');
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: Math.random() * 2.5 + 0.5,
        opacity: Math.random() * 0.5 + 0.1,
        color: hue,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleDir: Math.random() > 0.5 ? 1 : -1,
      };
    }

    /** Spawn all particles */
    function spawnParticles() {
      particles = Array.from({ length: PARTICLE_COUNT }, createParticle);
    }

    /** Draw one animation frame */
    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(p => {
        // Move
        p.x += p.vx;
        p.y += p.vy;

        // Twinkle
        p.opacity += p.twinkleSpeed * p.twinkleDir;
        if (p.opacity > 0.7 || p.opacity < 0.05) p.twinkleDir *= -1;

        // Wrap edges
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Draw glowing dot
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.shadowBlur = p.size * 4;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      requestAnimationFrame(drawFrame);
    }

    resize();
    spawnParticles();
    drawFrame();
    window.addEventListener('resize', () => { resize(); });
  }

  /** Get a CSS custom property as an RGB color string */
  function getComputedRGB(prop) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(prop).trim();
    return val || '#00F5FF';
  }

  // ════════════════════════════════════════════════════════════════
  // 5. LIVE CLOCK
  // ════════════════════════════════════════════════════════════════

  function startLiveClock() {
    function tick() {
      const now = new Date();

      // Nav bar time (HH:MM:SS)
      el.navTime.textContent = now.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });

      // Center banner date
      el.currentDate.textContent = now.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      });

      // Center banner time
      el.currentTime.textContent = now.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
      });
    }

    tick();
    setInterval(tick, 1000);
  }

  // ════════════════════════════════════════════════════════════════
  // 6. WEB AUDIO API — SYNTHESIZED SOUNDS (zero dependency)
  // ════════════════════════════════════════════════════════════════

  /** Lazily initialize AudioContext on first user gesture */
  function getAudioCtx() {
    if (!state.audioCtx) {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
    return state.audioCtx;
  }

  /**
   * Play a synthesized tone.
   * @param {number} freq - Starting frequency (Hz)
   * @param {number} endFreq - Ending frequency for sweep
   * @param {number} gain - Peak volume (0–1)
   * @param {number} duration - Duration in seconds
   * @param {string} type - Oscillator type
   */
  function playSynth(freq, endFreq, gain, duration, type = 'sine') {
    if (!state.soundEnabled) return;
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);

      gainNode.gain.setValueAtTime(gain, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // AudioContext may be blocked — silently ignore
    }
  }

  /** Button click sound */
  function soundClick() { playSynth(800, 400, 0.1, 0.08); }

  /** Start sound — rising arpeggio */
  function soundStart() {
    playSynth(440, 880, 0.08, 0.12);
    setTimeout(() => playSynth(880, 1320, 0.06, 0.1), 80);
  }

  /** Pause sound — falling tone */
  function soundPause() { playSynth(660, 220, 0.08, 0.18); }

  /** Lap recorded — bright chime */
  function soundLap() {
    playSynth(1047, 1047, 0.06, 0.05);
    setTimeout(() => playSynth(1319, 1319, 0.05, 0.05), 60);
    setTimeout(() => playSynth(1568, 1568, 0.04, 0.12), 120);
  }

  /** Reset sound — descending sweep */
  function soundReset() { playSynth(400, 100, 0.07, 0.2, 'triangle'); }

  /** Per-second subtle tick */
  function soundTick() { playSynth(1200, 800, 0.015, 0.025, 'triangle'); }

  // ════════════════════════════════════════════════════════════════
  // 7. STOPWATCH CORE ENGINE
  // ════════════════════════════════════════════════════════════════

  /**
   * Start the stopwatch from zero (initial state only).
   */
  function start() {
    if (state.isRunning) return;
    soundStart();

    state.isRunning = true;
    state.startTime = performance.now();
    state.lastSecond = Math.floor(state.elapsed / 1000);

    setStatus('ACTIVE', 'running');
    el.watchDial.classList.add('running');
    el.timerDisplay.classList.add('running');

    // Button states
    show(el.btnPause);
    hide(el.btnStart);
    hide(el.btnResume);
    setDisabled(el.btnLap,   false);
    setDisabled(el.btnReset, true);

    state.rafId = requestAnimationFrame(tick);
  }

  /**
   * Pause the stopwatch — preserves elapsed time.
   */
  function pause() {
    if (!state.isRunning) return;
    soundPause();

    state.elapsed += performance.now() - state.startTime;
    state.isRunning = false;
    cancelAnimationFrame(state.rafId);

    setStatus('PAUSED', 'paused');
    el.watchDial.classList.remove('running');
    el.timerDisplay.classList.remove('running');

    // Button states
    hide(el.btnPause);
    show(el.btnResume);
    setDisabled(el.btnLap,   true);
    setDisabled(el.btnReset, false);
  }

  /**
   * Resume from a paused state.
   */
  function resume() {
    if (state.isRunning) return;
    soundStart();

    state.isRunning = true;
    state.startTime = performance.now();
    state.lastSecond = Math.floor(state.elapsed / 1000);

    setStatus('ACTIVE', 'running');
    el.watchDial.classList.add('running');
    el.timerDisplay.classList.add('running');

    hide(el.btnResume);
    show(el.btnPause);
    setDisabled(el.btnLap,   false);
    setDisabled(el.btnReset, true);

    state.rafId = requestAnimationFrame(tick);
  }

  /**
   * Reset the timer display back to 00:00:00:00.
   * Does NOT clear lap history (by design).
   */
  function reset() {
    if (state.isRunning) return;
    soundReset();

    state.elapsed     = 0;
    state.lastLapSplit = 0;
    cancelAnimationFrame(state.rafId);

    setStatus('READY', '');
    el.watchDial.classList.remove('running');
    el.timerDisplay.classList.remove('running');

    renderDisplay(0);
    updateProgressRing(0);
    updateSidebarStats();

    // Buttons
    show(el.btnStart);
    hide(el.btnPause);
    hide(el.btnResume);
    setDisabled(el.btnLap,    true);
    setDisabled(el.btnReset,  true);

    showToast('⟳ Timer reset', 'info');
  }

  /**
   * Record a lap at the current elapsed time.
   */
  function recordLap() {
    if (!state.isRunning) return;
    soundLap();

    const totalElapsed = state.elapsed + (performance.now() - state.startTime);
    const lapDuration  = totalElapsed - state.lastLapSplit;
    state.lastLapSplit = totalElapsed;

    const lap = {
      number:    state.laps.length + 1,
      duration:  lapDuration,    // ms for this lap
      split:     totalElapsed,   // total ms at this lap
      timestamp: new Date().toLocaleTimeString(),
    };

    state.laps.push(lap);
    appendLapToDOM(lap);
    updateSidebarStats();
    updateChart();
    saveLapsToStorage();

    setDisabled(el.btnClear,  false);
    setDisabled(el.btnExport, false);

    showToast(`🏁 Lap ${lap.number} — ${formatMs(lapDuration)}`, 'success');
  }

  /**
   * Clear all lap history (with confirmation).
   */
  function clearHistory() {
    if (state.laps.length === 0) return;
    soundClick();

    if (!confirm('Clear all lap history? This cannot be undone.')) return;

    state.laps = [];
    state.lastLapSplit = 0;

    el.lapList.innerHTML = '';
    el.lapEmpty.style.display = '';
    el.lapCountBadge.textContent = '0 Laps';
    el.dialLapNum.textContent = '0';

    setDisabled(el.btnClear,  true);
    setDisabled(el.btnExport, true);

    updateSidebarStats();
    updateChart();
    saveLapsToStorage();

    showToast('🗑 Lap history cleared', 'warn');
  }

  // ════════════════════════════════════════════════════════════════
  // 8. TIMER LOOP (rAF)
  // ════════════════════════════════════════════════════════════════

  /**
   * High-performance animation frame callback.
   * Runs at ~60fps while the stopwatch is active.
   */
  function tick() {
    if (!state.isRunning) return;

    const totalMs = state.elapsed + (performance.now() - state.startTime);

    // Render display
    renderDisplay(totalMs);

    // Animate the progress ring (cycles every 60s)
    updateProgressRing(totalMs);

    // Update sidebar elapsed time
    el.statElapsed.textContent = formatMs(totalMs, true);

    // Play tick sound on second boundary
    const currentSecond = Math.floor(totalMs / 1000);
    if (currentSecond > state.lastSecond) {
      soundTick();
      state.lastSecond = currentSecond;
    }

    state.rafId = requestAnimationFrame(tick);
  }

  // ════════════════════════════════════════════════════════════════
  // 9. DISPLAY RENDERING
  // ════════════════════════════════════════════════════════════════

  /**
   * Update the 4 time segment DOM elements.
   * Uses string comparison to avoid unnecessary repaints.
   * @param {number} ms - Total milliseconds
   */
  function renderDisplay(ms) {
    const t = msToComponents(ms);

    if (el.hours.textContent !== t.hh) el.hours.textContent = t.hh;
    if (el.mins.textContent  !== t.mm) el.mins.textContent  = t.mm;
    if (el.secs.textContent  !== t.ss) el.secs.textContent  = t.ss;
    // Milliseconds update every ~16ms so always update
    el.ms.textContent = t.ms;
  }

  /**
   * Animate the SVG progress ring.
   * One full rotation = 60 seconds.
   * @param {number} ms - Total milliseconds
   */
  function updateProgressRing(ms) {
    const seconds = (ms / 1000) % 60;
    const progress = seconds / 60;
    const offset = RING_CIRC - (progress * RING_CIRC);
    el.ringProgress.style.strokeDashoffset = offset;
  }

  // ════════════════════════════════════════════════════════════════
  // 10. STATISTICS & CHART
  // ════════════════════════════════════════════════════════════════

  /**
   * Recalculate and render all sidebar stats from the current laps array.
   */
  function updateSidebarStats() {
    const laps = state.laps;
    const count = laps.length;

    el.statLaps.textContent    = count;
    el.dialLapNum.textContent  = count;
    el.lapCountBadge.textContent = `${count} Lap${count !== 1 ? 's' : ''}`;

    if (count === 0) {
      const dash = '--:--';
      el.statBest.textContent  = dash;
      el.statWorst.textContent = dash;
      el.statAvg.textContent   = dash;
      el.scBest.textContent    = '—';
      el.scSplit.textContent   = '—';
      el.scAvg.textContent     = '—';
      el.scTotal.textContent   = '—';
      return;
    }

    const durations = laps.map(l => l.duration);
    const best      = Math.min(...durations);
    const worst     = Math.max(...durations);
    const avg       = durations.reduce((a, b) => a + b, 0) / count;
    const total     = laps[laps.length - 1].split;

    el.statBest.textContent  = formatMs(best);
    el.statWorst.textContent = formatMs(worst);
    el.statAvg.textContent   = formatMs(avg);

    el.scBest.textContent  = formatMs(best);
    el.scSplit.textContent = formatMs(Math.min(...durations));
    el.scAvg.textContent   = formatMs(avg);
    el.scTotal.textContent = formatMs(total);

    // Re-mark best/worst laps in DOM
    markBestWorstLaps();
  }

  /**
   * Add CSS classes to best and worst lap items in the DOM.
   */
  function markBestWorstLaps() {
    const laps = state.laps;
    if (laps.length < 2) return;

    const durations = laps.map(l => l.duration);
    const bestMs  = Math.min(...durations);
    const worstMs = Math.max(...durations);

    const items = el.lapList.querySelectorAll('.lap-item');
    items.forEach(item => {
      item.classList.remove('best-lap', 'worst-lap');
      const rankBadge = item.querySelector('.lap-rank-badge');
      if (rankBadge) rankBadge.remove();
    });

    laps.forEach((lap, i) => {
      const item = items[i];
      if (!item) return;

      if (lap.duration === bestMs) {
        item.classList.add('best-lap');
        const badge = document.createElement('span');
        badge.className = 'lap-rank-badge best';
        badge.textContent = 'BEST';
        item.appendChild(badge);
      } else if (lap.duration === worstMs) {
        item.classList.add('worst-lap');
        const badge = document.createElement('span');
        badge.className = 'lap-rank-badge worst';
        badge.textContent = 'SLOW';
        item.appendChild(badge);
      }
    });
  }

  // ════════════════════════════════════════════════════════════════
  // 11. ANIMATED LINE CHART (Canvas API)
  // ════════════════════════════════════════════════════════════════

  let chartAnimFrame = null;
  let chartTargetData = [];

  /**
   * Render the lap performance chart using native Canvas API.
   * Draws a smooth gradient-filled area chart.
   */
  function updateChart() {
    const canvas = el.lapChart;
    const ctx = canvas.getContext('2d');
    const laps = state.laps;

    if (laps.length === 0) {
      el.chartEmpty.style.display = '';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    el.chartEmpty.style.display = 'none';

    // Set canvas dimensions to match CSS layout size
    const rect = canvas.getBoundingClientRect();
    canvas.width  = rect.width  * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const W = rect.width;
    const H = rect.height;
    const data = laps.map(l => l.duration);
    const minD = Math.min(...data);
    const maxD = Math.max(...data);
    const range = maxD - minD || 1;
    const pad = { top: 12, right: 8, bottom: 20, left: 8 };

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Compute points
    const points = data.map((d, i) => ({
      x: pad.left + (i / Math.max(data.length - 1, 1)) * plotW,
      y: pad.top + plotH - ((d - minD) / range) * plotH,
    }));

    const accent1 = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent-1').trim() || '#00F5FF';
    const accent2 = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent-2').trim() || '#A855F7';

    ctx.clearRect(0, 0, W, H);

    if (points.length < 2) {
      // Single point — draw a dot
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, 4, 0, Math.PI * 2);
      ctx.fillStyle = accent1;
      ctx.fill();
      return;
    }

    // Draw gradient fill area
    const grad = ctx.createLinearGradient(0, pad.top, 0, H);
    grad.addColorStop(0, accent1 + '50');
    grad.addColorStop(1, accent1 + '00');

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      // Smooth curve using quadratic bezier
      const midX = (points[i - 1].x + points[i].x) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, midX, (points[i - 1].y + points[i].y) / 2);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.lineTo(points[points.length - 1].x, H - pad.bottom);
    ctx.lineTo(points[0].x, H - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Draw the line
    const lineGrad = ctx.createLinearGradient(0, 0, W, 0);
    lineGrad.addColorStop(0, accent1);
    lineGrad.addColorStop(1, accent2);

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const midX = (points[i - 1].x + points[i].x) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, midX, (points[i - 1].y + points[i].y) / 2);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 8;
    ctx.shadowColor = accent1;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw data point circles
    points.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = i === points.length - 1 ? accent1 : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = accent1;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // X-axis labels (lap numbers)
    ctx.fillStyle = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-muted').trim() || '#475569';
    ctx.font = `9px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    points.forEach((p, i) => {
      if (points.length <= 8 || i % Math.ceil(points.length / 8) === 0) {
        ctx.fillText(i + 1, p.x, H - 4);
      }
    });
  }

  // ════════════════════════════════════════════════════════════════
  // 12. LAP HISTORY DOM
  // ════════════════════════════════════════════════════════════════

  /**
   * Append a single lap card to the DOM lap list.
   * @param {Object} lap - { number, duration, split, timestamp }
   */
  function appendLapToDOM(lap) {
    // Hide empty state
    el.lapEmpty.style.display = 'none';

    // Remove 'latest' highlight from previous item
    const prev = el.lapList.querySelector('.lap-item.latest');
    if (prev) prev.classList.remove('latest');

    // Create lap item
    const li = document.createElement('li');
    li.className = 'lap-item latest';
    li.setAttribute('role', 'listitem');
    li.setAttribute('data-lap', lap.number);
    li.innerHTML = `
      <span class="lap-num-badge" aria-label="Lap ${lap.number}">${lap.number}</span>
      <span class="lap-label">Lap ${lap.number}
        <small style="display:block;font-size:0.6rem;opacity:0.5;font-family:var(--font-mono)">${lap.timestamp}</small>
      </span>
      <span class="lap-delta" title="Lap duration">${formatMs(lap.duration)}</span>
      <span class="lap-time" title="Split time">${formatMs(lap.split)}</span>
    `;

    el.lapList.appendChild(li);

    // Smooth scroll to newest lap
    requestAnimationFrame(() => {
      el.lapScrollArea.scrollTo({
        top: el.lapScrollArea.scrollHeight,
        behavior: 'smooth',
      });
    });
  }

  // ════════════════════════════════════════════════════════════════
  // 13. LOCAL STORAGE PERSISTENCE
  // ════════════════════════════════════════════════════════════════

  /** Serialize and save laps array to localStorage */
  function saveLapsToStorage() {
    try {
      localStorage.setItem('tp_laps', JSON.stringify(state.laps));
    } catch (e) {
      // Storage quota exceeded — silently skip
    }
  }

  /** Restore laps from localStorage on page load */
  function restoreLapsFromStorage() {
    try {
      const raw = localStorage.getItem('tp_laps');
      if (!raw) return;
      const laps = JSON.parse(raw);
      if (!Array.isArray(laps) || laps.length === 0) return;

      state.laps = laps;

      laps.forEach(lap => appendLapToDOM(lap));
      updateSidebarStats();
      updateChart();

      setDisabled(el.btnClear,  false);
      setDisabled(el.btnExport, false);

      showToast(`📂 Restored ${laps.length} lap${laps.length !== 1 ? 's' : ''} from storage`, 'info');
    } catch (e) {
      // Corrupt data — clear it
      localStorage.removeItem('tp_laps');
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 14. EXPORT
  // ════════════════════════════════════════════════════════════════

  /** Export laps as a CSV file */
  function exportCSV() {
    if (state.laps.length === 0) return;

    const header = 'Lap,Duration,Split Time,Timestamp\n';
    const rows = state.laps.map(l =>
      `${l.number},${formatMs(l.duration)},${formatMs(l.split)},${l.timestamp}`
    ).join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `timepro_laps_${datestamp()}.csv`);
    closeExportModal();
    showToast('📊 Exported as CSV', 'success');
  }

  /** Export laps as a TXT file */
  function exportTXT() {
    if (state.laps.length === 0) return;

    const header = `TIMEPRO — Lap History Export\nGenerated: ${new Date().toLocaleString()}\n${'─'.repeat(50)}\n\n`;
    const rows = state.laps.map(l =>
      `Lap ${String(l.number).padStart(3, '0')} │ Duration: ${formatMs(l.duration)} │ Split: ${formatMs(l.split)} │ ${l.timestamp}`
    ).join('\n');
    const footer = `\n${'─'.repeat(50)}\nTotal Laps: ${state.laps.length}`;

    const blob = new Blob([header + rows + footer], { type: 'text/plain;charset=utf-8;' });
    downloadBlob(blob, `timepro_laps_${datestamp()}.txt`);
    closeExportModal();
    showToast('📄 Exported as TXT', 'success');
  }

  /** Trigger a file download from a Blob */
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /** Date string for filenames, e.g. "2026-06-30" */
  function datestamp() {
    return new Date().toISOString().split('T')[0];
  }

  /** Open export modal */
  function openExportModal() {
    if (state.laps.length === 0) {
      showToast('⚠ No laps to export', 'warn');
      return;
    }
    soundClick();
    el.exportModal.classList.remove('hidden');
    el.exportModalClose.focus();
  }

  /** Close export modal */
  function closeExportModal() {
    el.exportModal.classList.add('hidden');
    el.btnExport.focus();
  }

  // ════════════════════════════════════════════════════════════════
  // 15. THEME MANAGEMENT
  // ════════════════════════════════════════════════════════════════

  /**
   * Apply dark/light theme to document root.
   * @param {'dark'|'light'} theme
   */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;
    localStorage.setItem('tp_theme', theme);

    if (theme === 'light') {
      el.iconSun.classList.add('hidden');
      el.iconMoon.classList.remove('hidden');
    } else {
      el.iconSun.classList.remove('hidden');
      el.iconMoon.classList.add('hidden');
    }
  }

  /** Toggle between dark and light */
  function toggleTheme() {
    soundClick();
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    showToast(state.theme === 'light' ? '☀ Light mode' : '🌙 Dark mode', 'info');
  }

  /**
   * Apply a color accent theme.
   * @param {string} colorTheme - data-color-theme attribute value
   */
  function applyColorTheme(colorTheme) {
    document.documentElement.setAttribute('data-color-theme', colorTheme);
    state.colorTheme = colorTheme;
    localStorage.setItem('tp_color', colorTheme);

    // Update active swatch
    el.themeSwatches.forEach(sw => {
      const isActive = sw.dataset.colorTheme === colorTheme;
      sw.classList.toggle('active', isActive);
      sw.setAttribute('aria-pressed', isActive);
    });

    // Re-render chart with new colors
    if (state.laps.length > 0) {
      setTimeout(updateChart, 50);
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 16. SOUND MANAGEMENT
  // ════════════════════════════════════════════════════════════════

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem('tp_sound', state.soundEnabled);
    updateSoundIcon();
    if (state.soundEnabled) soundClick();
    showToast(state.soundEnabled ? '🔊 Sound on' : '🔇 Sound off', 'info');
  }

  function updateSoundIcon() {
    if (state.soundEnabled) {
      el.iconSoundOn.classList.remove('hidden');
      el.iconSoundOff.classList.add('hidden');
    } else {
      el.iconSoundOn.classList.add('hidden');
      el.iconSoundOff.classList.remove('hidden');
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 17. FULLSCREEN
  // ════════════════════════════════════════════════════════════════

  function toggleFullscreen() {
    soundClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.() ||
      document.documentElement.webkitRequestFullscreen?.();
    } else {
      document.exitFullscreen?.() || document.webkitExitFullscreen?.();
    }
  }

  function onFullscreenChange() {
    const isFs = !!document.fullscreenElement;
    el.iconFsEnter.classList.toggle('hidden', isFs);
    el.iconFsExit.classList.toggle('hidden', !isFs);
  }

  // ════════════════════════════════════════════════════════════════
  // 18. STATUS BADGE
  // ════════════════════════════════════════════════════════════════

  /**
   * Update the status badge text and CSS modifier class.
   * @param {string} text - Display text (e.g. 'ACTIVE')
   * @param {string} mod  - CSS modifier (e.g. 'running', 'paused', '')
   */
  function setStatus(text, mod) {
    el.statusText.textContent = text;
    el.statusBadge.className = `status-badge ${mod}`.trim();
  }

  // ════════════════════════════════════════════════════════════════
  // 19. TOAST NOTIFICATION
  // ════════════════════════════════════════════════════════════════

  /**
   * Show a temporary toast notification.
   * @param {string} message - Toast content
   * @param {'success'|'info'|'warn'} type
   */
  function showToast(message, type = 'info') {
    clearTimeout(state.toastTimer);
    el.toast.textContent = message;
    el.toast.className = `toast toast-${type} show`;
    state.toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2800);
  }

  // ════════════════════════════════════════════════════════════════
  // 20. MOBILE NAVIGATION
  // ════════════════════════════════════════════════════════════════

  function toggleMobileMenu() {
    const isOpen = el.hamburger.classList.toggle('open');
    el.mobileMenu.classList.toggle('open', isOpen);
    el.hamburger.setAttribute('aria-expanded', isOpen);
    el.mobileMenu.setAttribute('aria-hidden', !isOpen);
  }

  function closeMobileMenu() {
    el.hamburger.classList.remove('open');
    el.mobileMenu.classList.remove('open');
    el.hamburger.setAttribute('aria-expanded', false);
    el.mobileMenu.setAttribute('aria-hidden', true);
  }

  // ════════════════════════════════════════════════════════════════
  // 21. KEYBOARD SHORTCUTS
  // ════════════════════════════════════════════════════════════════

  /**
   * Global keydown handler for all keyboard shortcuts.
   * @param {KeyboardEvent} e
   */
  function onKeydown(e) {
    // Skip if focus is inside an input
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    const key = e.key.toLowerCase();

    switch (key) {
      case ' ':
      case 'spacebar':
        e.preventDefault();
        toggleStartPause();
        break;

      case 'l':
        e.preventDefault();
        if (state.isRunning) recordLap();
        break;

      case 'r':
        e.preventDefault();
        if (!state.isRunning && state.elapsed > 0) reset();
        break;

      case 'c':
        e.preventDefault();
        clearHistory();
        break;

      case 's':
        e.preventDefault();
        toggleSound();
        break;

      case 't':
        e.preventDefault();
        toggleTheme();
        break;

      case 'f':
        e.preventDefault();
        toggleFullscreen();
        break;

      case 'escape':
        closeExportModal();
        closeMobileMenu();
        break;
    }
  }

  /** Toggle start/pause/resume based on current state */
  function toggleStartPause() {
    if (state.isRunning) {
      pause();
    } else if (state.elapsed > 0) {
      resume();
    } else {
      start();
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 22. EVENT LISTENERS
  // ════════════════════════════════════════════════════════════════

  function attachEventListeners() {
    // Core stopwatch controls
    el.btnStart.addEventListener('click',  start);
    el.btnPause.addEventListener('click',  pause);
    el.btnResume.addEventListener('click', resume);
    el.btnLap.addEventListener('click',   recordLap);
    el.btnReset.addEventListener('click', reset);
    el.btnClear.addEventListener('click', clearHistory);
    el.btnExport.addEventListener('click', openExportModal);

    // Nav
    el.btnTheme.addEventListener('click',      toggleTheme);
    el.btnSound.addEventListener('click',      toggleSound);
    el.btnFullscreen.addEventListener('click', toggleFullscreen);
    el.hamburger.addEventListener('click',     toggleMobileMenu);

    // Close mobile menu when any mobile link is clicked
    el.mobileLinks.forEach(link => {
      link.addEventListener('click', closeMobileMenu);
    });

    // Smooth active state for nav links
    el.navLinks.forEach(link => {
      link.addEventListener('click', () => {
        el.navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      });
    });

    // Theme swatches
    el.themeSwatches.forEach(sw => {
      sw.addEventListener('click', () => {
        soundClick();
        applyColorTheme(sw.dataset.colorTheme);
        showToast(`🎨 Theme: ${sw.textContent.trim()}`, 'info');
      });
    });

    // Export modal
    el.exportModalClose.addEventListener('click', closeExportModal);
    el.btnExportCsv.addEventListener('click', exportCSV);
    el.btnExportTxt.addEventListener('click', exportTXT);

    // Close modal on backdrop click
    el.exportModal.addEventListener('click', e => {
      if (e.target === el.exportModal) closeExportModal();
    });

    // Fullscreen change events
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    // Keyboard shortcuts
    document.addEventListener('keydown', onKeydown);

    // Button ripple animation on any pill button
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.addEventListener('click', createRipple);
    });

    // Resize — re-draw chart
    window.addEventListener('resize', () => {
      if (state.laps.length > 0) updateChart();
    });
  }

  // ════════════════════════════════════════════════════════════════
  // 23. RIPPLE EFFECT
  // ════════════════════════════════════════════════════════════════

  /**
   * Create a CSS ripple circle at the click coordinates.
   * @param {MouseEvent} e
   */
  function createRipple(e) {
    const btn = e.currentTarget;
    if (btn.disabled) return;

    const circle = document.createElement('span');
    const diameter = Math.max(btn.clientWidth, btn.clientHeight);
    const rect = btn.getBoundingClientRect();

    circle.style.cssText = `
      position:absolute;
      width:${diameter}px;height:${diameter}px;
      border-radius:50%;
      background:rgba(255,255,255,0.25);
      top:${e.clientY - rect.top - diameter / 2}px;
      left:${e.clientX - rect.left - diameter / 2}px;
      pointer-events:none;
      transform:scale(0);
      animation:rippleEffect 0.55s ease-out forwards;
    `;

    // Inject ripple keyframe once
    if (!document.getElementById('ripple-style')) {
      const style = document.createElement('style');
      style.id = 'ripple-style';
      style.textContent = `
        @keyframes rippleEffect {
          to { transform: scale(2.5); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
  }

  // ════════════════════════════════════════════════════════════════
  // 24. UTILITY HELPERS
  // ════════════════════════════════════════════════════════════════

  /**
   * Convert milliseconds to { hh, mm, ss, ms } string components.
   * @param {number} totalMs
   * @returns {{ hh:string, mm:string, ss:string, ms:string }}
   */
  function msToComponents(totalMs) {
    const t = Math.max(0, totalMs);
    const hh = Math.floor(t / 3600000);
    const mm = Math.floor((t % 3600000) / 60000);
    const ss = Math.floor((t % 60000) / 1000);
    const ms = Math.floor((t % 1000) / 10);
    return {
      hh: pad(hh),
      mm: pad(mm),
      ss: pad(ss),
      ms: pad(ms),
    };
  }

  /**
   * Format milliseconds to a human-readable time string.
   * @param {number} ms
   * @param {boolean} long - Include hours always
   * @returns {string} e.g. "01:23.45" or "00:01:23.45"
   */
  function formatMs(ms, long = false) {
    const c = msToComponents(ms);
    if (long || parseInt(c.hh) > 0) {
      return `${c.hh}:${c.mm}:${c.ss}.${c.ms}`;
    }
    return `${c.mm}:${c.ss}.${c.ms}`;
  }

  /**
   * Pad a number to 2 digits.
   * @param {number} n
   * @returns {string}
   */
  function pad(n) {
    return String(Math.floor(n)).padStart(2, '0');
  }

  /** Show an element (removes 'hidden' class) */
  function show(el) { el.classList.remove('hidden'); }

  /** Hide an element (adds 'hidden' class) */
  function hide(el) { el.classList.add('hidden'); }

  /**
   * Set the disabled state of a button.
   * @param {HTMLElement} btn
   * @param {boolean} disabled
   */
  function setDisabled(btn, disabled) {
    btn.disabled = disabled;
    btn.setAttribute('aria-disabled', disabled);
  }

  // ════════════════════════════════════════════════════════════════
  // 25. BOOT
  // ════════════════════════════════════════════════════════════════

  init();

}); // end DOMContentLoaded
