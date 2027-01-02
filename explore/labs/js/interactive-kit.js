/*
 * WiredKit — Shared Interactive Runtime Library for Interactive Math (118 lessons)
 * Provides:
 *   1. WiredKit.setupHiDPI(canvas, drawFn, opts)      — Crisp Retina HiDPI + ResizeObserver
 *   2. WiredKit.makeDraggable(canvas, config)         — Unified Pointer drag handles (mouse + touch)
 *   3. WiredKit.drawHandle(ctx, x, y, opts)           — Warm Blueprint visual handle renderer
 *   4. WiredKit.createScrubber(container, config)     — Step-by-step Prev/Play/Next/Speed bar
 *   5. WiredKit.createChallenge(container, config)    — Interactive Micro-Challenge verifier bar
 *   6. WiredKit.createPresets(container, presets)     — Scenario preset pill switcher
 *   7. WiredKit.shareState() / restoreState()         — URL hash state persistence (#wk=...)
 *   8. WiredKit.resetPage() / onReset(fn)             — Unified Reset + Keyboard Shortcuts (Space/R/←/→)
 * Auto-initializes unobtrusive global utilities (Reset, Share State, Shortcuts, Sidebar Resize Sync)
 * on every lesson page without breaking legacy scripts.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "wired_kit_solved_v1";
  var activeScrubbers = [];
  var customResetHooks = [];
  var initialControlDefaults = {};
  var resizeTimer = null;

  function notify(msg) {
    if (typeof global.wiredNotify === "function") {
      global.wiredNotify(msg);
    } else if (typeof console !== "undefined") {
      console.info("[WiredKit]", msg);
    }
  }

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    return node;
  }

  function isLessonPage() {
    var p = (global.location && global.location.pathname) || "";
    if (!p || p.endsWith("/") || p.endsWith("/index.html") || p === "index.html") {
      return false;
    }
    return true;
  }

  function isTypingTarget(target) {
    if (!target) return false;
    var tag = (target.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") {
      var type = (target.type || "text").toLowerCase();
      return type !== "range" && type !== "checkbox" && type !== "radio" && type !== "button";
    }
    return Boolean(target.isContentEditable);
  }

  /* ── 1. HiDPI & Responsive Canvas Engine ─────────────────────── */
  function setupHiDPI(canvas, drawFn, opts) {
    if (!canvas) return null;
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var logicalW = opts.width || canvas.clientWidth || canvas.width || 640;
    var logicalH = opts.height || canvas.clientHeight || canvas.height || 420;
    var aspect = opts.aspect || (logicalH / Math.max(1, logicalW));
    var minHeight = opts.minHeight || 260;
    var maxHeight = opts.maxHeight || 680;
    var dpr = Math.min(global.devicePixelRatio || 1, 2.5);
    var destroyed = false;

    function measureAndResize() {
      if (destroyed) return;
      dpr = Math.min(global.devicePixelRatio || 1, 2.5);
      var parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
      var cssW = opts.fixedWidth || (parentW > 80 ? Math.floor(parentW) : logicalW);
      if (opts.maxWidth && cssW > opts.maxWidth) cssW = opts.maxWidth;
      var cssH = opts.fixedHeight || Math.round(cssW * aspect);
      if (cssH < minHeight) cssH = minHeight;
      if (cssH > maxHeight) cssH = maxHeight;

      logicalW = cssW;
      logicalH = cssH;
      canvas.style.width = cssW + "px";
      canvas.style.height = cssH + "px";

      var targetW = Math.round(cssW * dpr);
      var targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function redraw() {
      if (destroyed) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (typeof drawFn === "function") {
        drawFn(ctx, logicalW, logicalH, dpr);
      }
    }

    measureAndResize();
    redraw();

    var ro = null;
    if (typeof ResizeObserver === "function" && canvas.parentElement) {
      ro = new ResizeObserver(function () {
        measureAndResize();
        redraw();
      });
      ro.observe(canvas.parentElement);
    } else {
      global.addEventListener("resize", function () {
        measureAndResize();
        redraw();
      });
    }

    canvas.dataset.wkHidpi = "1";

    return {
      redraw: redraw,
      resize: function () { measureAndResize(); redraw(); },
      getSize: function () { return { width: logicalW, height: logicalH, dpr: dpr }; },
      destroy: function () {
        destroyed = true;
        if (ro) ro.disconnect();
      }
    };
  }

  /* ── 2. Unified Pointer Drag-Handle Engine ───────────────────── */
  function drawHandle(ctx, x, y, opts) {
    opts = opts || {};
    var r = opts.radius || 8;
    var active = Boolean(opts.active);
    var hovered = Boolean(opts.hovered);
    var color = opts.color || "#c0652d";
    var label = opts.label || "";

    ctx.save();
    if (active || hovered) {
      ctx.beginPath();
      ctx.arc(x, y, r + (active ? 7 : 5), 0, Math.PI * 2);
      ctx.fillStyle = active ? "rgba(26, 163, 161, 0.22)" : "rgba(192, 101, 45, 0.16)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = "#f9f2e5";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#1aa3a1" : color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#18213d";
    ctx.stroke();

    if (label) {
      ctx.font = "600 12px 'JetBrains Mono', monospace";
      var padX = 6;
      var textW = ctx.measureText(label).width;
      var bx = x + r + 8;
      var by = y - 10;
      var maxCanvasX = (ctx.canvas.dataset.wkHidpi === "1") ? ctx.canvas.clientWidth : ctx.canvas.width;
      if (bx + textW + padX * 2 > maxCanvasX - 6) {
        bx = x - r - 8 - textW - padX * 2;
      }
      ctx.fillStyle = "rgba(249, 242, 229, 0.94)";
      ctx.strokeStyle = "#cec0ad";
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(bx, by, textW + padX * 2, 20, 5);
      } else {
        ctx.rect(bx, by, textW + padX * 2, 20);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#18213d";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + padX, by + 10);
    }
    ctx.restore();
  }

  function makeDraggable(canvas, config) {
    if (!canvas || !config) return null;
    canvas.style.touchAction = "none";
    canvas.dataset.wkDraggable = "1";

    var activeHandle = null;
    var hoveredHandle = null;
    var hitMouse = config.hitRadius || 18;
    var hitTouch = config.touchHitRadius || 28;

    function getLogicalPos(evt) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = (canvas.dataset.wkHidpi === "1") ? 1 : (canvas.width / Math.max(1, rect.width));
      var scaleY = (canvas.dataset.wkHidpi === "1") ? 1 : (canvas.height / Math.max(1, rect.height));
      return {
        x: (evt.clientX - rect.left) * scaleX,
        y: (evt.clientY - rect.top) * scaleY
      };
    }

    function findHandle(pos, isTouch) {
      var handles = typeof config.getHandles === "function" ? config.getHandles() : [];
      var maxDist = isTouch ? hitTouch : hitMouse;
      var best = null;
      var bestDist = maxDist;
      for (var i = 0; i < handles.length; i++) {
        var h = handles[i];
        var d = Math.hypot(pos.x - h.x, pos.y - h.y);
        var r = h.hitRadius || maxDist;
        if (d <= r && d < bestDist) {
          bestDist = d;
          best = h;
        }
      }
      return best;
    }

    function onPointerDown(evt) {
      if (evt.button !== undefined && evt.button !== 0 && evt.pointerType === "mouse") return;
      if (evt.isPrimary === false) return;
      var vpFrame = canvas.closest && canvas.closest(".wk-vp-frame");
      if (vpFrame && (vpFrame.classList.contains("is-pan-mode") || vpFrame.dataset.wkPinching === "1")) return;
      var pos = getLogicalPos(evt);
      var hit = findHandle(pos, evt.pointerType === "touch");
      if (hit) {
        activeHandle = hit;
        canvas.style.cursor = "grabbing";
        try { canvas.setPointerCapture(evt.pointerId); } catch (_) {}
        if (global.WiredSound) global.WiredSound.dragDetent(0.5);
        if (typeof config.onDragStart === "function") config.onDragStart(hit, pos, evt);
        if (typeof config.onDrag === "function") config.onDrag(hit, pos, evt);
        evt.preventDefault();
      } else if (typeof config.onClickEmpty === "function") {
        config.onClickEmpty(pos, evt);
      }
    }

    function onPointerMove(evt) {
      var pos = getLogicalPos(evt);
      if (activeHandle) {
        if (typeof config.onDrag === "function") config.onDrag(activeHandle, pos, evt);
        evt.preventDefault();
        return;
      }
      var hit = findHandle(pos, evt.pointerType === "touch");
      var prevId = hoveredHandle ? hoveredHandle.id : null;
      var nextId = hit ? hit.id : null;
      hoveredHandle = hit;
      canvas.style.cursor = hit ? "grab" : (config.defaultCursor || "default");
      if (prevId !== nextId && typeof config.onHover === "function") {
        config.onHover(hit, pos);
      }
    }

    function endDrag(evt) {
      if (!activeHandle) return;
      var finished = activeHandle;
      activeHandle = null;
      canvas.style.cursor = hoveredHandle ? "grab" : (config.defaultCursor || "default");
      try { canvas.releasePointerCapture(evt.pointerId); } catch (_) {}
      if (typeof config.onDragEnd === "function") config.onDragEnd(finished, evt);
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    return {
      getActiveId: function () { return activeHandle ? activeHandle.id : null; },
      getHoveredId: function () { return hoveredHandle ? hoveredHandle.id : null; },
      destroy: function () {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", endDrag);
        canvas.removeEventListener("pointercancel", endDrag);
      }
    };
  }

  /* ── 3. Step-by-Step Transport Scrubber ──────────────────────── */
  function createScrubber(container, config) {
    if (!container || !config) return null;
    var total = Math.max(1, config.totalSteps || 1);
    var current = Math.max(0, Math.min(total - 1, config.currentStep || 0));
    var baseSpeed = config.speedMs || 700;
    var speedMult = 1;
    var timer = null;
    var playing = false;

    var bar = el("div", "wk-scrubber tex2jax_ignore");
    var row = el("div", "wk-scrubber-row");

    var btnFirst = el("button", "wk-btn wk-btn-icon", { type: "button", title: "Về bước đầu (Home)", "aria-label": "Về bước đầu" });
    btnFirst.textContent = "⏮";
    var btnPrev = el("button", "wk-btn wk-btn-icon", { type: "button", title: "Bước trước (←)", "aria-label": "Bước trước" });
    btnPrev.textContent = "◀";
    var btnPlay = el("button", "wk-btn wk-btn-primary", { type: "button", title: "Chạy / Tạm dừng (Space)" });
    btnPlay.textContent = "▶ Chạy";
    var btnNext = el("button", "wk-btn wk-btn-icon", { type: "button", title: "Bước sau (→)", "aria-label": "Bước sau" });
    btnNext.textContent = "▶";

    var range = el("input", "wk-scrubber-range", {
      type: "range",
      min: "0",
      max: String(Math.max(0, total - 1)),
      value: String(current),
      "aria-label": "Thanh tua từng bước"
    });

    var counter = el("span", "wk-scrubber-count");
    var speedWrap = el("div", "wk-speed-group");
    var speeds = [0.5, 1, 2];
    var speedBtns = speeds.map(function (mult) {
      var b = el("button", "wk-btn wk-btn-mini" + (mult === 1 ? " is-active" : ""), { type: "button" });
      b.textContent = mult + "×";
      b.addEventListener("click", function () {
        speedMult = mult;
        speedBtns.forEach(function (sb, idx) {
          sb.classList.toggle("is-active", speeds[idx] === mult);
        });
        if (playing) {
          pause();
          play();
        }
      });
      speedWrap.appendChild(b);
      return b;
    });

    var caption = el("div", "wk-scrubber-caption");

    function updateUI() {
      range.max = String(Math.max(0, total - 1));
      range.value = String(current);
      counter.textContent = "Bước " + (current + 1) + " / " + total;
      btnPlay.textContent = playing ? "⏸ Dừng" : "▶ Chạy";
      btnPrev.disabled = current <= 0;
      btnFirst.disabled = current <= 0;
      btnNext.disabled = current >= total - 1;
      if (config.labels && config.labels[current]) {
        caption.textContent = config.labels[current];
        caption.style.display = "block";
      } else {
        caption.style.display = "none";
      }
    }

    function setStep(idx, silent) {
      current = Math.max(0, Math.min(total - 1, idx));
      updateUI();
      if (!silent && global.WiredSound) global.WiredSound.tick(current, total);
      if (!silent && typeof config.onStep === "function") {
        config.onStep(current);
      }
    }

    function pause() {
      playing = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      updateUI();
    }

    function play() {
      if (current >= total - 1) {
        setStep(0);
      }
      playing = true;
      updateUI();
      timer = setInterval(function () {
        if (current < total - 1) {
          setStep(current + 1);
        } else {
          pause();
        }
      }, Math.max(120, Math.round(baseSpeed / speedMult)));
    }

    function toggle() {
      if (playing) pause(); else play();
    }

    function reset() {
      pause();
      if (typeof config.onReset === "function") config.onReset();
      setStep(0);
    }

    btnFirst.addEventListener("click", function () { pause(); setStep(0); });
    btnPrev.addEventListener("click", function () { pause(); setStep(current - 1); });
    btnNext.addEventListener("click", function () { pause(); setStep(current + 1); });
    btnPlay.addEventListener("click", toggle);
    range.addEventListener("input", function () {
      pause();
      setStep(parseInt(range.value, 10) || 0);
    });

    row.appendChild(btnFirst);
    row.appendChild(btnPrev);
    row.appendChild(btnPlay);
    row.appendChild(btnNext);
    row.appendChild(range);
    row.appendChild(counter);
    row.appendChild(speedWrap);
    bar.appendChild(row);
    bar.appendChild(caption);

    container.innerHTML = "";
    container.appendChild(bar);
    updateUI();

    var api = {
      setStep: setStep,
      setTotal: function (n, labels) {
        total = Math.max(1, n || 1);
        if (labels) config.labels = labels;
        current = Math.min(current, total - 1);
        updateUI();
      },
      play: play,
      pause: pause,
      toggle: toggle,
      reset: reset,
      next: function () { pause(); setStep(current + 1); },
      prev: function () { pause(); setStep(current - 1); },
      getStep: function () { return current; }
    };
    activeScrubbers.push(api);
    return api;
  }

  /* ── 4. Micro-Challenge Verifier Bar ─────────────────────────── */
  function readSolvedSet() {
    try {
      return JSON.parse(global.localStorage.getItem(STORAGE_KEY) || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  function markSolved(key) {
    try {
      var map = readSolvedSet();
      map[key] = 1;
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function createChallenge(container, config) {
    if (!container || !config || !Array.isArray(config.challenges) || !config.challenges.length) {
      return null;
    }
    var idx = 0;
    var solvedMap = readSolvedSet();
    var showHint = false;
    var passedNow = false;

    var box = el("div", "wk-challenge tex2jax_ignore", { "aria-live": "polite" });
    var header = el("div", "wk-challenge-head");
    var badge = el("span", "wk-badge");
    var titleEl = el("strong", "wk-challenge-title");
    var statusEl = el("span", "wk-challenge-status");
    var actions = el("div", "wk-challenge-actions");

    var btnHint = el("button", "wk-btn wk-btn-mini", { type: "button" });
    btnHint.textContent = "Gợi ý";
    var btnNext = el("button", "wk-btn wk-btn-mini wk-btn-primary", { type: "button" });
    btnNext.textContent = "Thử thách kế →";
    btnNext.style.display = "none";

    var promptEl = el("p", "wk-challenge-prompt");
    var hintEl = el("p", "wk-challenge-hint");
    hintEl.style.display = "none";
    var insightEl = el("p", "wk-challenge-insight");
    insightEl.style.display = "none";

    function currentKey() {
      return (config.id || global.location.pathname) + "::" + idx;
    }

    function renderMeta() {
      var ch = config.challenges[idx];
      showHint = false;
      passedNow = Boolean(solvedMap[currentKey()]);
      badge.textContent = "Thử thách " + (idx + 1) + "/" + config.challenges.length;
      titleEl.textContent = ch.title || "Khám phá trực tiếp";
      promptEl.textContent = ch.prompt || "";
      hintEl.textContent = ch.hint ? ("Gợi ý: " + ch.hint) : "";
      hintEl.style.display = "none";
      btnHint.style.display = ch.hint ? "inline-flex" : "none";
      insightEl.textContent = ch.insight ? ("Bản chất: " + ch.insight) : "";
      insightEl.style.display = passedNow && ch.insight ? "block" : "none";
      btnNext.style.display = (config.challenges.length > 1) ? "inline-flex" : "none";
      btnNext.textContent = (idx < config.challenges.length - 1) ? "Thử thách kế →" : "Quay lại thử thách 1";
      box.classList.toggle("is-passed", passedNow);
      statusEl.textContent = passedNow ? "✓ Đã hoàn thành" : "Đang thử...";
    }

    function evaluate() {
      var ch = config.challenges[idx];
      if (!ch || typeof ch.check !== "function") return false;
      var res = ch.check();
      var ok = Boolean(res && res.passed);
      if (ok && !passedNow) {
        passedNow = true;
        solvedMap[currentKey()] = 1;
        markSolved(currentKey());
        box.classList.add("is-passed");
        if (ch.insight) insightEl.style.display = "block";
        if (global.WiredSound) global.WiredSound.success();
        notify("Đạt thử thách: " + (ch.title || "Hoàn thành!"));
      }
      if (ok) {
        statusEl.textContent = "✓ Đạt mục tiêu" + (res.progress ? (" · " + res.progress) : "");
      } else {
        statusEl.textContent = (res && res.progress) ? res.progress : "Đang thử...";
      }
      return ok;
    }

    btnHint.addEventListener("click", function () {
      showHint = !showHint;
      hintEl.style.display = showHint ? "block" : "none";
    });

    btnNext.addEventListener("click", function () {
      idx = (idx + 1) % config.challenges.length;
      renderMeta();
      evaluate();
    });

    header.appendChild(badge);
    header.appendChild(titleEl);
    header.appendChild(statusEl);
    actions.appendChild(btnHint);
    actions.appendChild(btnNext);
    header.appendChild(actions);

    box.appendChild(header);
    box.appendChild(promptEl);
    box.appendChild(hintEl);
    box.appendChild(insightEl);

    container.innerHTML = "";
    container.appendChild(box);
    renderMeta();

    return {
      evaluate: evaluate,
      select: function (i) {
        idx = Math.max(0, Math.min(config.challenges.length - 1, i));
        renderMeta();
        evaluate();
      }
    };
  }

  /* ── 5. Scenario Presets Pill Bar ────────────────────────────── */
  function createPresets(container, presets) {
    if (!container || !Array.isArray(presets) || !presets.length) return null;
    var wrap = el("div", "wk-presets tex2jax_ignore");
    var label = el("span", "wk-presets-label");
    label.textContent = "Kịch bản mẫu:";
    wrap.appendChild(label);

    var buttons = presets.map(function (p, i) {
      var b = el("button", "wk-btn wk-btn-pill" + (i === 0 ? " is-active" : ""), {
        type: "button",
        title: p.title || p.label
      });
      b.textContent = p.label;
      b.addEventListener("click", function () {
        buttons.forEach(function (btn, j) { btn.classList.toggle("is-active", j === i); });
        if (global.WiredSound) global.WiredSound.click();
        if (typeof p.apply === "function") p.apply();
      });
      wrap.appendChild(b);
      return b;
    });

    container.innerHTML = "";
    container.appendChild(wrap);
    return {
      activate: function (i) {
        if (buttons[i]) buttons[i].click();
      }
    };
  }

  /* ── 6. Universal State Capture, URL Hash Sharing & Reset ────── */
  function collectControls() {
    var nodes = document.querySelectorAll("input[id], select[id]");
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.closest("#site-nav") || n.closest(".wk-scrubber")) continue;
      var t = (n.type || "").toLowerCase();
      if (t === "button" || t === "submit" || t === "file" || t === "hidden") continue;
      out.push(n);
    }
    return out;
  }

  function captureDefaults() {
    collectControls().forEach(function (n) {
      if (n.id in initialControlDefaults) return;
      var t = (n.type || "").toLowerCase();
      initialControlDefaults[n.id] = (t === "checkbox" || t === "radio") ? n.checked : n.value;
    });
  }

  function shareState() {
    var params = new URLSearchParams();
    collectControls().forEach(function (n) {
      var t = (n.type || "").toLowerCase();
      var val = (t === "checkbox" || t === "radio") ? (n.checked ? "1" : "0") : String(n.value);
      var def = initialControlDefaults[n.id];
      var defStr = (typeof def === "boolean") ? (def ? "1" : "0") : String(def === undefined ? "" : def);
      if (val !== defStr) {
        params.set(n.id, val);
      }
    });
    var hash = params.toString() ? ("#wk=" + encodeURIComponent(params.toString())) : "";
    var url = global.location.origin + global.location.pathname + global.location.search + hash;
    try {
      global.history.replaceState(null, "", hash || global.location.pathname + global.location.search);
    } catch (_) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        notify("Đã sao chép liên kết trạng thái hiện tại vào clipboard!");
      }, function () {
        notify("Đã cập nhật liên kết trạng thái trên thanh địa chỉ.");
      });
    } else {
      notify("Đã cập nhật liên kết trạng thái trên thanh địa chỉ.");
    }
    return url;
  }

  function restoreState() {
    var h = global.location.hash || "";
    if (h.indexOf("#wk=") !== 0) return false;
    var raw = "";
    try {
      raw = decodeURIComponent(h.slice(4));
    } catch (_) {
      return false;
    }
    var params = new URLSearchParams(raw);
    var changed = false;
    params.forEach(function (val, id) {
      var node = document.getElementById(id);
      if (!node) return;
      var t = (node.type || "").toLowerCase();
      if (t === "checkbox" || t === "radio") {
        node.checked = (val === "1" || val === "true");
      } else {
        node.value = val;
      }
      node.dispatchEvent(new Event("input", { bubbles: true }));
      node.dispatchEvent(new Event("change", { bubbles: true }));
      changed = true;
    });
    if (changed) notify("Đã khôi phục trạng thái tương tác từ liên kết chia sẻ.");
    return changed;
  }

  function resetPage() {
    if (customResetHooks.length > 0) {
      customResetHooks.forEach(function (fn) { try { fn(); } catch (_) {} });
      notify("Đã đặt lại trạng thái mặc định.");
      return;
    }
    // Check if there is a clear single reset button on the page
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest("#site-nav") || b.closest(".wk-global-bar") || b.closest(".wk-scrubber")) continue;
      var txt = (b.textContent || "").toLowerCase();
      var id = (b.id || "").toLowerCase();
      if (id.indexOf("reset") >= 0 || txt.indexOf("reset") >= 0 || txt.indexOf("đặt lại") >= 0) {
        b.click();
        notify("Đã đặt lại trạng thái mặc định.");
        return;
      }
    }
    // Fallback: restore all captured defaults
    collectControls().forEach(function (n) {
      if (!(n.id in initialControlDefaults)) return;
      var t = (n.type || "").toLowerCase();
      if (t === "checkbox" || t === "radio") {
        n.checked = Boolean(initialControlDefaults[n.id]);
      } else {
        n.value = initialControlDefaults[n.id];
      }
      n.dispatchEvent(new Event("input", { bubbles: true }));
      n.dispatchEvent(new Event("change", { bubbles: true }));
    });
    notify("Đã đặt lại các tham số về mặc định.");
  }

  function triggerPlayPause() {
    if (activeScrubbers.length > 0) {
      activeScrubbers[0].toggle();
      return true;
    }
    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest("#site-nav") || b.closest(".wk-global-bar")) continue;
      var txt = (b.textContent || "").toLowerCase();
      var id = (b.id || "").toLowerCase();
      if (id.indexOf("play") >= 0 || id.indexOf("pause") >= 0 || id.indexOf("anim") >= 0 ||
          txt.indexOf("play") >= 0 || txt.indexOf("pause") >= 0 || txt.indexOf("tạm dừng") >= 0 ||
          txt.indexOf("chạy") >= 0) {
        b.click();
        return true;
      }
    }
    return false;
  }

  /* ── 7. Auto-Enhancement Bootstrap (runs safely on all lessons) ─ */
  function mountGlobalUtilityBar() {
    if (!isLessonPage()) return;
    if (document.querySelector(".wk-global-bar")) return;

    var bar = el("div", "wk-global-bar tex2jax_ignore", { "aria-label": "Tiện ích tương tác" });

    var btnReset = el("button", "wk-btn wk-btn-mini", { type: "button", title: "Đặt lại mặc định (phím R)" });
    btnReset.textContent = "↺ Đặt lại (R)";
    btnReset.addEventListener("click", resetPage);

    var btnShare = el("button", "wk-btn wk-btn-mini", { type: "button", title: "Sao chép đường dẫn giữ nguyên tham số hiện tại" });
    btnShare.textContent = "🔗 Chia sẻ trạng thái";
    btnShare.addEventListener("click", shareState);

    var btnSound = el("button", "wk-btn wk-btn-mini", { type: "button", title: "Bật/tắt hiệu ứng âm thanh (phím M)" });
    btnSound.textContent = "🔊 Âm thanh (M)";
    btnSound.addEventListener("click", function () { if (global.WiredSound) global.WiredSound.toggle(); });
    if (global.WiredSound) global.WiredSound.registerToggleButton(btnSound);

    var btnKeys = el("button", "wk-btn wk-btn-mini", { type: "button", title: "Xem phím tắt hỗ trợ" });
    btnKeys.textContent = "⌨ Phím tắt";
    btnKeys.addEventListener("click", function () {
      notify("Phím tắt: Space = Chạy/Dừng · R = Đặt lại · M = Bật/tắt âm thanh · ← / → = Tua bước");
    });

    bar.appendChild(btnReset);
    bar.appendChild(btnShare);
    bar.appendChild(btnSound);
    bar.appendChild(btnKeys);

    var target = document.querySelector(".wired-right-panel") ||
                 document.querySelector(".controls") ||
                 document.querySelector(".control-panel") ||
                 document.querySelector(".container") ||
                 document.body;
    target.appendChild(bar);
  }

  function bindGlobalKeyboard() {
    if (!isLessonPage()) return;
    document.addEventListener("keydown", function (evt) {
      if (evt.metaKey || evt.ctrlKey || evt.altKey) return;
      if (isTypingTarget(evt.target)) return;
      if (evt.key === "m" || evt.key === "M") {
        if (global.WiredSound) { evt.preventDefault(); global.WiredSound.toggle(); }
      } else if (evt.key === "r" || evt.key === "R") {
        evt.preventDefault();
        resetPage();
      } else if (evt.code === "Space" && evt.target.tagName !== "BUTTON") {
        if (triggerPlayPause()) evt.preventDefault();
      } else if (evt.key === "ArrowRight" && activeScrubbers.length > 0) {
        evt.preventDefault();
        activeScrubbers[0].next();
      } else if (evt.key === "ArrowLeft" && activeScrubbers.length > 0) {
        evt.preventDefault();
        activeScrubbers[0].prev();
      }
    });
  }

  function observeSidebarResize() {
    if (typeof MutationObserver !== "function" || !document.body) return;
    var mo = new MutationObserver(function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        global.dispatchEvent(new Event("resize"));
      }, 240);
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }


  /* ── 9. Universal Stage Zoom In/Out & Pan (Mouse + 2-Finger Pinch) ─ */
  function attachStageCamera(elNode) {
    if (!elNode || !elNode.parentElement) return null;
    if (elNode.dataset.wkCamera === "1") return null;
    if (elNode.closest("#site-nav") || elNode.closest(".wired-3d-viewport") || elNode.closest(".js-plotly-plot") || elNode.closest(".wk-vp-frame")) {
      return null;
    }
    var wAttr = parseInt(elNode.getAttribute("width") || "0", 10);
    var rect0 = elNode.getBoundingClientRect();
    if (Math.max(wAttr, rect0.width || 0) < 180) return null;

    elNode.dataset.wkCamera = "1";

    var frame = el("div", "wk-vp-frame");
    var stage = el("div", "wk-vp-stage");
    elNode.parentElement.insertBefore(frame, elNode);
    stage.appendChild(elNode);
    frame.appendChild(stage);

    var scale = 1;
    var tx = 0;
    var ty = 0;
    var panMode = false;
    var isPanning = false;
    var panStart = { x: 0, y: 0, tx: 0, ty: 0 };
    var pinch = null;

    var hud = el("div", "wk-cam-hud tex2jax_ignore", { "aria-label": "Thu phóng và di chuyển hình" });
    var btnOut = el("button", "wk-cam-btn", { type: "button", title: "Thu nhỏ (−)" });
    btnOut.textContent = "−";
    var btnReset = el("button", "wk-cam-btn", { type: "button", title: "Đưa về 100% mặc định" });
    btnReset.textContent = "100%";
    var btnIn = el("button", "wk-cam-btn", { type: "button", title: "Phóng to (+)" });
    btnIn.textContent = "+";
    var btnPan = el("button", "wk-cam-btn", { type: "button", title: "Bật/tắt chế độ kéo di chuyển hình" });
    btnPan.textContent = "✋";

    hud.appendChild(btnOut);
    hud.appendChild(btnReset);
    hud.appendChild(btnIn);
    hud.appendChild(btnPan);
    frame.appendChild(hud);

    function clampTransform() {
      scale = Math.max(0.6, Math.min(4.0, scale));
      var fw = frame.clientWidth || 320;
      var fh = frame.clientHeight || 240;
      var maxX = fw * 0.75;
      var maxY = fh * 0.75;
      var minX = fw * (1 - scale) - fw * 0.75;
      var minY = fh * (1 - scale) - fh * 0.75;
      tx = Math.max(minX, Math.min(maxX, tx));
      ty = Math.max(minY, Math.min(maxY, ty));
    }

    function applyTransform() {
      clampTransform();
      stage.style.transform = "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + scale.toFixed(3) + ")";
      btnReset.textContent = Math.round(scale * 100) + "%";
    }

    function zoomAt(factor, cx, cy) {
      var prev = scale;
      var next = Math.max(0.6, Math.min(4.0, prev * factor));
      var ratio = next / prev;
      tx = cx - (cx - tx) * ratio;
      ty = cy - (cy - ty) * ratio;
      scale = next;
      applyTransform();
    }

    function resetCamera() {
      scale = 1; tx = 0; ty = 0;
      applyTransform();
    }

    btnIn.addEventListener("click", function () {
      if (global.WiredSound) global.WiredSound.zoom(1);
      zoomAt(1.25, frame.clientWidth / 2, frame.clientHeight / 2);
    });
    btnOut.addEventListener("click", function () {
      if (global.WiredSound) global.WiredSound.zoom(-1);
      zoomAt(0.8, frame.clientWidth / 2, frame.clientHeight / 2);
    });
    btnReset.addEventListener("click", resetCamera);
    btnPan.addEventListener("click", function () {
      panMode = !panMode;
      btnPan.classList.toggle("is-active", panMode);
      frame.classList.toggle("is-pan-mode", panMode);
    });

    // Wheel zoom (Ctrl/Meta + wheel, trackpad pinch, or wheel when Pan Mode is ON)
    frame.addEventListener("wheel", function (evt) {
      if (!evt.ctrlKey && !evt.metaKey && !panMode) return;
      evt.preventDefault();
      var rect = frame.getBoundingClientRect();
      var cx = evt.clientX - rect.left;
      var cy = evt.clientY - rect.top;
      var factor = evt.deltaY < 0 ? 1.14 : 0.88;
      zoomAt(factor, cx, cy);
    }, { passive: false });

    // Mouse/Single-pointer pan when Pan Mode is ON, Middle-click, or Shift+Drag
    frame.addEventListener("pointerdown", function (evt) {
      if (evt.target.closest(".wk-cam-hud")) return;
      var wantPan = panMode || evt.button === 1 || evt.shiftKey;
      if (!wantPan) return;
      isPanning = true;
      frame.classList.add("is-panning");
      panStart = { x: evt.clientX, y: evt.clientY, tx: tx, ty: ty };
      try { frame.setPointerCapture(evt.pointerId); } catch (_) {}
      evt.preventDefault();
    });

    frame.addEventListener("pointermove", function (evt) {
      if (!isPanning) return;
      tx = panStart.tx + (evt.clientX - panStart.x);
      ty = panStart.ty + (evt.clientY - panStart.y);
      applyTransform();
      evt.preventDefault();
    });

    function stopPan(evt) {
      if (!isPanning) return;
      isPanning = false;
      frame.classList.remove("is-panning");
      try { frame.releasePointerCapture(evt.pointerId); } catch (_) {}
    }
    frame.addEventListener("pointerup", stopPan);
    frame.addEventListener("pointercancel", stopPan);

    // 2-Finger Pinch-to-Zoom & 2-Finger Pan on mobile touchscreens
    frame.addEventListener("touchstart", function (evt) {
      if (evt.touches.length === 2) {
        var t1 = evt.touches[0], t2 = evt.touches[1];
        var rect = frame.getBoundingClientRect();
        pinch = {
          dist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1,
          midX: (t1.clientX + t2.clientX) / 2 - rect.left,
          midY: (t1.clientY + t2.clientY) / 2 - rect.top,
          scale: scale,
          tx: tx,
          ty: ty
        };
        frame.dataset.wkPinching = "1";
      }
    }, { passive: true });

    frame.addEventListener("touchmove", function (evt) {
      if (evt.touches.length === 2 && pinch) {
        evt.preventDefault();
        var t1 = evt.touches[0], t2 = evt.touches[1];
        var rect = frame.getBoundingClientRect();
        var curDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
        var curMidX = (t1.clientX + t2.clientX) / 2 - rect.left;
        var curMidY = (t1.clientY + t2.clientY) / 2 - rect.top;
        var nextScale = Math.max(0.6, Math.min(4.0, pinch.scale * (curDist / pinch.dist)));
        var ratio = nextScale / pinch.scale;
        scale = nextScale;
        tx = curMidX - (pinch.midX - pinch.tx) * ratio;
        ty = curMidY - (pinch.midY - pinch.ty) * ratio;
        applyTransform();
      }
    }, { passive: false });

    frame.addEventListener("touchend", function (evt) {
      if (evt.touches.length < 2) {
        pinch = null;
        delete frame.dataset.wkPinching;
      }
    }, { passive: true });

    return {
      zoomIn: function () { zoomAt(1.25, frame.clientWidth / 2, frame.clientHeight / 2); },
      zoomOut: function () { zoomAt(0.8, frame.clientWidth / 2, frame.clientHeight / 2); },
      reset: resetCamera
    };
  }

  function initAllStageCameras() {
    if (!isLessonPage()) return;
    var targets = document.querySelectorAll("canvas, svg");
    targets.forEach(function (node) {
      attachStageCamera(node);
    });
  }


  /* ── 10. Universal Auto-Tab Split (Interactive vs Theory) ────── */
  function hasNativeTabs() {
    return Boolean(document.querySelector(
      ".nav-tabs, .tab-buttons, .toggle-buttons, .co-tab-bar, .tab-bar, .tab-nav, .tabs-container, .section-tabs, .wk-autotab-bar, " +
      "[onclick*='showSection'], [onclick*='switchTab'], [onclick*='openTab'], [onclick*='showTab'], [onclick*='selectTab']"
    ));
  }

  function isInteractiveBlock(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.matches("canvas, svg, video, input, select, .wired-stage-split, .wired-3d-shell, .wired-3d-viewport, .wk-autolab, #wk-3d-host, .wk-global-bar, .demo-container, .demo-grid, .visualization-container, .visualization-panel, .interactive-section, .canvas-container, #canvas-container, .controls, .control-panel")) {
      return true;
    }
    if (node.matches(".pedagogical-pack")) return false;
    return Boolean(node.querySelector("canvas, svg, .js-plotly-plot, input, select, video, .wired-3d-viewport, #canvas-container, .wk-autolab, #wk-3d-host, button:not(.back-link):not(.back-btn)"));
  }

  function isHeaderChrome(node) {
    if (!node || node.nodeType !== 1) return true;
    var tag = node.tagName.toUpperCase();
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "NAV" || tag === "HEADER") return true;
    if (tag === "H1") return true;
    if (node.id === "site-nav" || node.id === "wired-toast-stack") return true;
    if (node.matches(".header, .hero, .page-header, .subtitle, .back-link, .back-btn, .wk-autotab-bar")) return true;
    return false;
  }

  function initAutoTabs() {
    if (!isLessonPage() || hasNativeTabs()) return;
    // Skip full-viewport 3D HUD pages where #container holds #canvas-container + #info
    if (document.querySelector(".wired-3d-shell, #container > #canvas-container")) return;

    var root = document.querySelector("main") ||
               document.querySelector(".main-container") ||
               document.querySelector(".container") ||
               document.body;

    // If root only wraps a single inner container, step into it
    var rawChildren = Array.prototype.slice.call(root.children).filter(function (c) {
      var t = c.tagName.toUpperCase();
      return t !== "SCRIPT" && t !== "STYLE" && t !== "LINK" && c.id !== "site-nav" && c.id !== "wired-toast-stack";
    });
    if (rawChildren.length === 1 && rawChildren[0].matches(".container, .main-container, .content")) {
      root = rawChildren[0];
      rawChildren = Array.prototype.slice.call(root.children).filter(function (c) {
        var t = c.tagName.toUpperCase();
        return t !== "SCRIPT" && t !== "STYLE" && t !== "LINK";
      });
    }

    var labNodes = [];
    var theoryNodes = [];
    var firstContentNode = null;

    rawChildren.forEach(function (child) {
      if (isHeaderChrome(child)) return;
      if (!firstContentNode) firstContentNode = child;
      if (isInteractiveBlock(child)) {
        labNodes.push(child);
      } else {
        theoryNodes.push(child);
      }
    });

    if (labNodes.length === 0 || theoryNodes.length === 0 || !firstContentNode) return;

    var bar = el("div", "wk-autotab-bar tex2jax_ignore", { role: "tablist", "aria-label": "Chuyển giữa Minh họa và Lý thuyết" });
    var btnLab = el("button", "wk-autotab-btn is-active", { type: "button", role: "tab", "aria-selected": "true" });
    btnLab.textContent = "🎛️ Minh họa tương tác";
    var btnTheory = el("button", "wk-autotab-btn", { type: "button", role: "tab", "aria-selected": "false" });
    btnTheory.textContent = "📚 Lý thuyết & Ví dụ";

    bar.appendChild(btnLab);
    bar.appendChild(btnTheory);
    root.insertBefore(bar, firstContentNode);

    function setTab(mode) {
      var isLab = mode === "lab";
      btnLab.classList.toggle("is-active", isLab);
      btnLab.setAttribute("aria-selected", isLab ? "true" : "false");
      btnTheory.classList.toggle("is-active", !isLab);
      btnTheory.setAttribute("aria-selected", !isLab ? "true" : "false");

      labNodes.forEach(function (n) { n.classList.toggle("wk-autotab-hidden", !isLab); });
      theoryNodes.forEach(function (n) { n.classList.toggle("wk-autotab-hidden", isLab); });

      if (!isLab && global.MathJax && global.MathJax.typesetPromise) {
        global.MathJax.typesetPromise(theoryNodes).catch(function () {});
      }
      if (isLab) {
        setTimeout(function () { global.dispatchEvent(new Event("resize")); }, 60);
      }
    }

    btnLab.addEventListener("click", function () {
      if (global.WiredSound) global.WiredSound.click();
      setTab("lab");
    });
    btnTheory.addEventListener("click", function () {
      if (global.WiredSound) global.WiredSound.click();
      setTab("theory");
    });

    // Default to Interactive Lab so learners land directly on the simulation without scrolling past walls of theory
    setTab("lab");
  }

  function boot() {
    captureDefaults();
    mountGlobalUtilityBar();
    bindGlobalKeyboard();
    observeSidebarResize();
    setTimeout(initAllStageCameras, 260);
    setTimeout(initAutoTabs, 340);
    setTimeout(restoreState, 120);
  }


  /* ── 8. Smart Parametric AutoLab (Presets + Sweep Scrubber + Challenges) ─ */
  function mountAutoLab(config) {
    if (!config || !config.id) return null;
    if (document.getElementById("wk-autolab-" + config.id)) return null;

    var anchor =
      document.querySelector(".wired-stage-main") ||
      document.querySelector(".visualization-area") ||
      document.querySelector(".canvas-container") ||
      (document.querySelector("canvas") && document.querySelector("canvas").parentElement) ||
      (document.querySelector(".js-plotly-plot") && document.querySelector(".js-plotly-plot").parentElement) ||
      (document.querySelector("svg:not(#site-nav svg)") && document.querySelector("svg:not(#site-nav svg)").parentElement) ||
      document.querySelector(".container") ||
      document.body;

    var wrap = el("div", "wk-autolab tex2jax_ignore", { id: "wk-autolab-" + config.id });
    if (config.hint) {
      var hintEl = el("div", "wk-drag-hint");
      hintEl.textContent = config.hint;
      wrap.appendChild(hintEl);
    }

    var presetsHost = el("div");
    var scrubberHost = el("div");
    var challengeHost = el("div");
    wrap.appendChild(presetsHost);
    wrap.appendChild(scrubberHost);
    wrap.appendChild(challengeHost);
    anchor.appendChild(wrap);

    var primaryEl = config.primaryId ? document.getElementById(config.primaryId) : null;
    var selectEl = config.selectId ? document.getElementById(config.selectId) : null;

    function fireControl(node, val) {
      if (!node) return;
      node.value = String(val);
      node.dispatchEvent(new Event("input", { bubbles: true }));
      node.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function getRangeBounds(node) {
      if (!node) return { min: 0, max: 10, val: 5, step: 0.5 };
      var min = parseFloat(node.min);
      var max = parseFloat(node.max);
      var val = parseFloat(node.value);
      if (!isFinite(val)) val = 1;
      if (!isFinite(min)) min = Math.min(0, val - 5);
      if (!isFinite(max)) max = Math.max(min + 10, val + 5);
      if (max <= min) max = min + 10;
      var step = parseFloat(node.step);
      if (!isFinite(step) || step <= 0) step = (max - min) / 20;
      return { min: min, max: max, val: val, step: step };
    }

    var bounds = getRangeBounds(primaryEl);
    var defaultVal = bounds.val;
    var defaultSelect = selectEl ? selectEl.value : null;
    var challenge = null;

    function roundToStep(v, b) {
      var k = Math.round((v - b.min) / b.step);
      var out = b.min + k * b.step;
      out = Math.max(b.min, Math.min(b.max, out));
      var dec = (String(b.step).split(".")[1] || "").length;
      return Number(out.toFixed(Math.min(3, dec)));
    }

    // Build presets
    var presetItems = [];
    if (primaryEl) {
      var lowV = roundToStep(bounds.min + (bounds.max - bounds.min) * 0.18, bounds);
      var midV = roundToStep(defaultVal, bounds);
      var highV = roundToStep(bounds.min + (bounds.max - bounds.min) * 0.86, bounds);
      presetItems.push({
        label: "Mặc định chuẩn (" + midV + ")",
        apply: function () {
          fireControl(primaryEl, midV);
          if (selectEl && defaultSelect !== null) fireControl(selectEl, defaultSelect);
          if (challenge) challenge.evaluate();
        }
      });
      presetItems.push({
        label: "Biên nhỏ (" + lowV + ")",
        apply: function () {
          fireControl(primaryEl, lowV);
          if (challenge) challenge.evaluate();
        }
      });
      presetItems.push({
        label: "Biên cực trị (" + highV + ")",
        apply: function () {
          fireControl(primaryEl, highV);
          if (challenge) challenge.evaluate();
        }
      });
    }
    if (selectEl && selectEl.options && selectEl.options.length > 1) {
      var altOpt = selectEl.options[selectEl.selectedIndex === 0 ? 1 : 0];
      if (altOpt) {
        presetItems.push({
          label: "Chế độ: " + altOpt.textContent.trim().slice(0, 22),
          apply: function () {
            fireControl(selectEl, altOpt.value);
            if (challenge) challenge.evaluate();
          }
        });
      }
    }
    if (presetItems.length > 0) {
      createPresets(presetsHost, presetItems);
    }

    // Build Parameter Sweep Scrubber (11 steps from min -> max, or select options)
    var scrubber = null;
    if (primaryEl) {
      var sweepVals = [];
      var sweepLabels = [];
      var pLabel = config.primaryLabel || primaryEl.id;
      for (var i = 0; i <= 10; i++) {
        var v = roundToStep(bounds.min + (bounds.max - bounds.min) * (i / 10), bounds);
        sweepVals.push(v);
        sweepLabels.push("Quét tham số " + pLabel + " = " + v + " (bước " + (i + 1) + "/11)");
      }
      scrubber = createScrubber(scrubberHost, {
        totalSteps: sweepVals.length,
        labels: sweepLabels,
        speedMs: 550,
        onStep: function (idx) {
          fireControl(primaryEl, sweepVals[idx]);
          if (challenge) challenge.evaluate();
        }
      });
    } else if (selectEl && selectEl.options && selectEl.options.length > 1) {
      var opts = Array.prototype.slice.call(selectEl.options);
      scrubber = createScrubber(scrubberHost, {
        totalSteps: opts.length,
        labels: opts.map(function (o, idx) { return "Kịch bản " + (idx + 1) + ": " + o.textContent.trim(); }),
        speedMs: 1100,
        onStep: function (idx) {
          fireControl(selectEl, opts[idx].value);
          if (challenge) challenge.evaluate();
        }
      });
    }

    // Build Micro-Challenges
    var chList = [];
    if (primaryEl) {
      var pName = config.primaryLabel || primaryEl.id;
      var highTarget = roundToStep(bounds.min + (bounds.max - bounds.min) * 0.80, bounds);
      var lowTarget = roundToStep(bounds.min + (bounds.max - bounds.min) * 0.25, bounds);
      chList.push({
        title: "Khảo sát vùng biên cực trị (" + pName + " ≥ " + highTarget + ")",
        prompt: "Kéo thanh trượt hoặc dùng thanh quét đưa " + pName + " lên vùng ≥ " + highTarget + " để quan sát hành vi tiệm cận của mô hình.",
        hint: "Bạn có thể bấm phím Space để quét liên tục hoặc chọn nhanh kịch bản 'Biên cực trị'.",
        insight: config.insightHigh || "Quan sát vùng biên giúp bộc lộ độ nhạy, tốc độ hội tụ hoặc giới hạn ổn định của mô hình toán học.",
        check: function () {
          var cur = parseFloat(primaryEl.value);
          return { passed: isFinite(cur) && cur >= highTarget - 1e-6, progress: pName + " = " + primaryEl.value + " / mục tiêu ≥ " + highTarget };
        }
      });
      chList.push({
        title: "Đối chiếu vùng biên nhỏ (" + pName + " ≤ " + lowTarget + ")",
        prompt: "Đưa " + pName + " về vùng ≤ " + lowTarget + " để so sánh hình học và tốc độ biến thiên với trạng thái cực trị vừa rồi.",
        hint: "Kéo thanh trượt sang trái hoặc nhấn phím ← trên thanh quét tham số.",
        insight: config.insightLow || "So sánh hai đầu biên cho thấy vai trò định tính của tham số trong phương trình gốc.",
        check: function () {
          var cur = parseFloat(primaryEl.value);
          return { passed: isFinite(cur) && cur <= lowTarget + 1e-6, progress: pName + " = " + primaryEl.value + " / mục tiêu ≤ " + lowTarget };
        }
      });
    } else if (selectEl && selectEl.options && selectEl.options.length > 1) {
      chList.push({
        title: "So sánh ít nhất 2 kịch bản bài toán",
        prompt: "Chuyển sang một kịch bản bài toán khác bằng thanh tua hoặc danh sách chọn để đối chiếu cấu trúc nghiệm.",
        hint: "Nhấn nút ▶ hoặc chọn kịch bản kế tiếp trên thanh điều khiển.",
        insight: config.insightHigh || "Mỗi cấu hình bài toán cho thấy một dạng hình học nghiệm khác nhau trên miền khả thi.",
        check: function () {
          return { passed: selectEl.value !== defaultSelect, progress: "Đang chọn: " + (selectEl.options[selectEl.selectedIndex] ? selectEl.options[selectEl.selectedIndex].textContent.trim().slice(0, 24) : selectEl.value) };
        }
      });
    }

    if (chList.length > 0) {
      challenge = createChallenge(challengeHost, { id: config.id, challenges: chList });
      if (primaryEl) {
        primaryEl.addEventListener("input", function () { if (global.WiredSound) { var v = parseFloat(primaryEl.value); if (isFinite(v)) global.WiredSound.sonify(v, bounds.min, bounds.max); } challenge.evaluate(); });
        primaryEl.addEventListener("change", function () { challenge.evaluate(); });
      }
      if (selectEl) {
        selectEl.addEventListener("change", function () { challenge.evaluate(); });
      }
    }

    return { scrubber: scrubber, challenge: challenge };
  }

  var WiredKit = {
    version: "1.4.0",
    initAutoTabs: initAutoTabs,
    attachStageCamera: attachStageCamera,
    mountAutoLab: mountAutoLab,
    setupHiDPI: setupHiDPI,
    makeDraggable: makeDraggable,
    drawHandle: drawHandle,
    createScrubber: createScrubber,
    createChallenge: createChallenge,
    createPresets: createPresets,
    shareState: shareState,
    restoreState: restoreState,
    resetPage: resetPage,
    onReset: function (fn) { if (typeof fn === "function") customResetHooks.push(fn); },
    notify: notify
  };

  global.WiredKit = WiredKit;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  if (Array.isArray(global.__WIRED_KIT_QUEUE)) {
    global.__WIRED_KIT_QUEUE.forEach(function (fn) {
      try { fn(WiredKit); } catch (e) { console.error(e); }
    });
    global.__WIRED_KIT_QUEUE = [];
  }
})(window);
