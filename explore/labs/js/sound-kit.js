/*
 * WiredSound — Zero-Asset Procedural Web Audio Sound Engine for Interactive Math (126 pages)
 * Aesthetic: Warm Tactile Studio (soft sine/triangle + lowpass + DynamicsCompressor, C-Major Pentatonic)
 * Features:
 *   - Zero external MP3/WAV files (instant load on GitHub Pages & mobile 4G)
 *   - Automatic iOS Safari / Chrome Mobile AudioContext unlock on first user gesture
 *   - 45ms rate-limiter + master DynamicsCompressor (no clipping or buzz at 60fps)
 *   - Auto-ducking when any <video> (Manim reel) is playing
 *   - Persistent mute/unmute toggle in localStorage + keyboard shortcut 'M'
 */
(function (global) {
  "use strict";

  var PREF_KEY = "wired_sound_enabled_v1";
  var PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];

  var ctx = null;
  var masterGain = null;
  var lowpass = null;
  var enabled = true;
  var lastPlayMs = 0;
  var toggleButtons = [];

  try {
    var saved = global.localStorage.getItem(PREF_KEY);
    if (saved === "0") enabled = false;
  } catch (_) {}

  function isVideoPlaying() {
    var vids = document.querySelectorAll("video");
    for (var i = 0; i < vids.length; i++) {
      if (!vids[i].paused && !vids[i].ended && !vids[i].muted) return true;
    }
    return false;
  }

  function ensureContext() {
    if (!enabled || isVideoPlaying()) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.value = 2800;

        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;

        masterGain = ctx.createGain();
        masterGain.gain.value = 0.24;

        lowpass.connect(comp);
        comp.connect(masterGain);
        masterGain.connect(ctx.destination);
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function unlockOnce() {
    if (!enabled) return;
    ensureContext();
  }

  ["pointerdown", "touchstart", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, unlockOnce, { passive: true, once: true });
  });

  function rateOk(minGapMs) {
    var now = Date.now();
    if (now - lastPlayMs < (minGapMs || 45)) return false;
    lastPlayMs = now;
    return true;
  }

  function playTone(freq, durSec, gainVal, waveType, delaySec) {
    var ac = ensureContext();
    if (!ac || !lowpass) return;
    var t0 = ac.currentTime + (delaySec || 0);
    var dur = Math.max(0.015, durSec || 0.06);
    var vol = Math.min(0.45, Math.max(0.01, gainVal || 0.18));

    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = waveType || "sine";
    osc.frequency.setValueAtTime(Math.max(70, Math.min(2400, freq || 440)), t0);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.008, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(g);
    g.connect(lowpass);
    osc.start(t0);
    osc.stop(t0 + dur + 0.015);
  }

  /* ── 1. Base UI Micro-Sounds ─────────────────────────────────── */
  function click() {
    if (!rateOk(35)) return;
    playTone(540, 0.022, 0.16, "triangle", 0);
  }

  function tick(step, total) {
    if (!rateOk(45)) return;
    var ratio = total > 1 ? Math.max(0, Math.min(1, step / (total - 1))) : 0.5;
    var idx = Math.min(PENTATONIC.length - 1, Math.floor(ratio * PENTATONIC.length));
    playTone(PENTATONIC[idx], 0.065, 0.17, "sine", 0);
  }

  function dragDetent(norm) {
    if (!rateOk(65)) return;
    var n = (typeof norm === "number" && isFinite(norm)) ? Math.max(0, Math.min(1, norm)) : 0.5;
    var freq = 320 + n * 240;
    playTone(freq, 0.03, 0.11, "triangle", 0);
  }

  function zoom(dir) {
    if (!rateOk(45)) return;
    playTone(dir >= 0 ? 587.33 : 440.00, 0.045, 0.13, "sine", 0);
  }

  function success() {
    // Bright C5 -> E5 -> G5 arpeggio (320ms)
    lastPlayMs = Date.now();
    playTone(523.25, 0.14, 0.20, "sine", 0.00);
    playTone(659.25, 0.16, 0.20, "sine", 0.085);
    playTone(783.99, 0.22, 0.22, "triangle", 0.17);
  }

  function error() {
    if (!rateOk(80)) return;
    playTone(175, 0.09, 0.20, "triangle", 0.00);
    playTone(145, 0.11, 0.18, "triangle", 0.06);
  }

  /* ── 2. Mathematical Sonification APIs ───────────────────────── */
  function sonify(value, min, max, opts) {
    opts = opts || {};
    if (!rateOk(opts.minGapMs || 55)) return;
    var span = (max - min) || 1;
    var norm = Math.max(0, Math.min(1, (value - min) / span));
    var freq;
    if (opts.continuous) {
      freq = 220 * Math.pow(2, norm * 1.5);
    } else {
      var idx = Math.min(PENTATONIC.length - 1, Math.floor(norm * PENTATONIC.length));
      freq = PENTATONIC[idx];
    }
    playTone(freq, opts.duration || 0.11, opts.gain || 0.18, opts.wave || "sine", 0);
  }

  function chord(freqs, durSec) {
    if (!rateOk(120)) return;
    var list = Array.isArray(freqs) && freqs.length ? freqs : [261.63, 329.63, 392.00];
    var perGain = Math.min(0.16, 0.34 / list.length);
    list.forEach(function (f, i) {
      playTone(f, durSec || 0.26, perGain, "sine", i * 0.015);
    });
  }

  function impulse(strength) {
    if (!rateOk(70)) return;
    var ac = ensureContext();
    if (!ac || !lowpass) return;
    var s = Math.max(0.15, Math.min(1.0, Number(strength) || 0.6));
    var dur = 0.06 + s * 0.09;
    var bufLen = Math.floor(ac.sampleRate * dur);
    var buffer = ac.createBuffer(1, bufLen, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.32));
    }
    var src = ac.createBufferSource();
    src.buffer = buffer;

    var bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 180 + s * 620;
    bp.Q.value = 1.4;

    var g = ac.createGain();
    g.gain.setValueAtTime(0.28 * s, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(lowpass);
    src.start(ac.currentTime);
  }

  /* ── 3. Mute / Unmute State & UI Sync ────────────────────────── */
  function syncButtons() {
    toggleButtons.forEach(function (btn) {
      btn.textContent = enabled ? "🔊 Âm thanh (M)" : "🔇 Đã tắt tiếng (M)";
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    });
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    try { global.localStorage.setItem(PREF_KEY, enabled ? "1" : "0"); } catch (_) {}
    syncButtons();
    if (enabled) click();
  }

  function toggle() {
    setEnabled(!enabled);
    if (typeof global.wiredNotify === "function") {
      global.wiredNotify(enabled ? "🔊 Đã bật hiệu ứng âm thanh (phím M để tắt)." : "🔇 Đã tắt hiệu ứng âm thanh (phím M để bật lại).");
    }
    return enabled;
  }

  function registerToggleButton(btn) {
    if (!btn) return;
    toggleButtons.push(btn);
    syncButtons();
  }

  global.WiredSound = {
    version: "1.0.0",
    click: click,
    tick: tick,
    dragDetent: dragDetent,
    zoom: zoom,
    success: success,
    error: error,
    sonify: sonify,
    chord: chord,
    impulse: impulse,
    isEnabled: function () { return enabled; },
    setEnabled: setEnabled,
    toggle: toggle,
    registerToggleButton: registerToggleButton
  };
})(window);
