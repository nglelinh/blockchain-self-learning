/*
 * Wired3D v1.1.0 — Zero-Dependency Interactive 3D Surface, Vector & Attractor Engine
 * WITH AUTOMATIC TWO-WAY 2D ↔ 3D SYNCHRONIZATION:
 *   - Syncs 2D function selectors (#functionType, #functionSelect) → 3D surface equation
 *   - Syncs 2D point sliders/drags (#pointX/#pointY, #startX/#startY, #x0/#y0) ↔ 3D point & downhill ball roll
 *   - Syncs 2D matrix/vector inputs (#a11..#a22, #a..#d) → 3D transformed unit cube & basis vectors
 */
(function (global) {
  "use strict";

  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
    }
    return n;
  }

  function firstEl(ids) {
    for (var i = 0; i < ids.length; i++) {
      var node = document.getElementById(ids[i]);
      if (node) return node;
    }
    return null;
  }

  function fireInput(node, val) {
    if (!node) return;
    node.value = String(val);
    node.dispatchEvent(new Event("input", { bubbles: true }));
    node.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function heightColor(t) {
    var c = Math.max(0, Math.min(1, t));
    var r = Math.round(24 + c * 195);
    var g = Math.round(62 + (1 - Math.abs(c - 0.45)) * 125);
    var b = Math.round(118 + (1 - c) * 95);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function project(x, y, z, yaw, pitch, zoom, W, H, zOffset) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cy - y * sy;
    var y1 = x * sy + y * cy;
    var zo = z - (zOffset || 1.0);
    var y2 = y1 * cp - zo * sp;
    var z2 = y1 * sp + zo * cp;
    var fov = Math.min(W, H) * 1.15 * zoom;
    var dist = 9.0;
    var k = fov / Math.max(2.4, dist - y2);
    return { x: W * 0.5 + x1 * k, y: H * 0.56 - z2 * k, depth: y2 };
  }

  function drawArrow(ctx, p0, p1, color, width, label) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 3;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p1.x - 10 * Math.cos(ang - 0.42), p1.y - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(p1.x - 10 * Math.cos(ang + 0.42), p1.y - 10 * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = "600 12.5px 'JetBrains Mono', monospace";
      ctx.fillText(label, p1.x + 7, p1.y - 5);
    }
    ctx.restore();
  }

  function attachOrbitControls(canvas, state, redraw) {
    var dragging = false;
    var last = { x: 0, y: 0 };
    var pinchDist = 0;

    canvas.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return;
      dragging = true;
      state.autoSpin = false;
      last = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      state.yaw += (e.clientX - last.x) * 0.01;
      state.pitch = Math.max(0.08, Math.min(1.45, state.pitch + (e.clientY - last.y) * 0.01));
      last = { x: e.clientX, y: e.clientY };
      redraw();
      e.preventDefault();
    });
    function stop(e) {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      state.zoom = Math.max(0.6, Math.min(2.4, state.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
      redraw();
    }, { passive: false });

    canvas.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        dragging = false;
        pinchDist = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY) || 1;
      }
    }, { passive: true });
    canvas.addEventListener("touchmove", function (e) {
      if (e.touches.length === 2 && pinchDist > 0) {
        e.preventDefault();
        var d = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY) || 1;
        state.zoom = Math.max(0.6, Math.min(2.4, state.zoom * (d / pinchDist)));
        pinchDist = d;
        redraw();
      }
    }, { passive: false });
  }

  /* ── Built-in Mathematical Surface Presets ───────────────────── */
  var SURFACES = {
    paraboloid: {
      title: "Paraboloid lồi z = x² + y²",
      fn: function (x, y) { return x * x + y * y; },
      norm: function (z) { return Math.min(3.5, z * 0.22); }
    },
    quadratic: {
      title: "Paraboloid lồi z = x² + y²",
      fn: function (x, y) { return x * x + y * y; },
      norm: function (z) { return Math.min(3.5, z * 0.22); }
    },
    saddle: {
      title: "Mặt yên ngựa z = x² − y²",
      fn: function (x, y) { return x * x - y * y; },
      norm: function (z) { return Math.max(-2.2, Math.min(2.2, z * 0.24)) + 1.4; }
    },
    rosenbrock: {
      title: "Thung lũng cong Rosenbrock",
      fn: function (x, y) { var a = 1 - x, b = y - x * x; return 0.05 * (a * a + 10 * b * b); },
      norm: function (z) { return Math.min(3.5, Math.log1p(Math.max(0, z)) * 1.15); }
    },
    himmelblau: {
      title: "Hàm đa cực trị Himmelblau",
      fn: function (x, y) { var u = x * x + y - 3, v = x + y * y - 2; return 0.1 * (u * u + v * v); },
      norm: function (z) { return Math.min(3.5, Math.log1p(Math.max(0, z)) * 1.1); }
    },
    ackley: {
      title: "Bề mặt gợn sóng Ackley",
      fn: function (x, y) {
        var r = Math.sqrt(0.5 * (x * x + y * y));
        var c = 0.5 * (Math.cos(Math.PI * x) + Math.cos(Math.PI * y));
        return -4 * Math.exp(-0.4 * r) - Math.exp(c) + 4 + Math.E;
      },
      norm: function (z) { return Math.min(3.5, z * 0.45); }
    },
    l1cone: {
      title: "Mất mát không khả vi L1: z = 0.35(x²+y²) + |x| + |y|",
      fn: function (x, y) { return 0.35 * (x * x + y * y) + Math.abs(x) + Math.abs(y); },
      norm: function (z) { return Math.min(3.5, z * 0.38); }
    },
    complexMod: {
      title: "Bề mặt mô-đun phức |f(z)| = |z² − 1|",
      fn: function (x, y) { var re = x * x - y * y - 1, im = 2 * x * y; return Math.hypot(re, im); },
      norm: function (z) { return Math.min(3.5, Math.log1p(z) * 1.15); }
    },
    harmonicRe: {
      title: "Hàm điều hoà Re(z²) = x² − y²",
      fn: function (x, y) { return x * x - y * y; },
      norm: function (z) { return Math.max(-2.2, Math.min(2.2, z * 0.24)) + 1.4; }
    },
    mseBowl: {
      title: "Chảo hàm mất mát MSE J(w, b)",
      fn: function (x, y) { return 0.9 * (x - 0.6) * (x - 0.6) + 1.4 * (y + 0.4) * (y + 0.4) + 0.5 * (x - 0.6) * (y + 0.4); },
      norm: function (z) { return Math.min(3.5, z * 0.26); }
    },
    wave3d: {
      title: "Giao thoa sóng điều hoà 3D",
      fn: function (x, y) { var r = Math.hypot(x, y); return 1.8 * Math.cos(r * 1.7) * Math.exp(-r * 0.22) + 1.6; },
      norm: function (z) { return Math.max(0.1, Math.min(3.4, z)); }
    }
  };

  function resolveSurfaceKey(rawVal, fallbackKey) {
    if (!rawVal) return fallbackKey;
    var s = String(rawVal).toLowerCase();
    if (s.indexOf("rosen") >= 0) return "rosenbrock";
    if (s.indexOf("himmel") >= 0) return "himmelblau";
    if (s.indexOf("ackley") >= 0 || s.indexOf("rastrigin") >= 0) return "ackley";
    if (s.indexOf("saddle") >= 0 || s.indexOf("hyper") >= 0) return "saddle";
    if (s.indexOf("l1") >= 0 || s.indexOf("lasso") >= 0 || s.indexOf("abs") >= 0) return "l1cone";
    if (s.indexOf("quad") >= 0 || s.indexOf("para") >= 0 || s.indexOf("sphere") >= 0) return "paraboloid";
    return SURFACES[s] ? s : fallbackKey;
  }

  function mountSurface(host, opts) {
    if (!host) return null;
    opts = opts || {};
    var defaultKey = opts.preset || "paraboloid";

    // Auto-discover 2D controls on the page for live two-way sync!
    var selEl = firstEl(["functionType", "functionSelect", "funcSelect", "lossFunction", "objectiveFunc"]);
    var xEl = firstEl(["pointX", "startX", "x0", "xSlider", "initX", "paramX"]);
    var yEl = firstEl(["pointY", "startY", "y0", "ySlider", "initY", "paramY"]);
    var scaleEl = firstEl(["vectorScale", "lambda", "alpha", "learningRate"]);
    var hasSync = Boolean(selEl || xEl || yEl || scaleEl);

    var activeKey = selEl ? resolveSurfaceKey(selEl.value, defaultKey) : defaultKey;
    var surf = SURFACES[activeKey] || SURFACES.paraboloid;

    var wrap = el("div", "wk-3d-wrap tex2jax_ignore", { style: "margin:16px 0;" });
    var bar = el("div", "wk-presets");
    var lbl = el("span", "wk-presets-label");
    lbl.textContent = hasSync ? "🧊 3D (🔗 Đồng bộ 2D ↔ 3D):" : "🧊 Không gian 3D:";
    bar.appendChild(lbl);

    var btnSpin = el("button", "wk-btn wk-btn-pill", { type: "button" });
    btnSpin.textContent = "↻ Tự xoay";
    var btnRoll = el("button", "wk-btn wk-btn-pill", { type: "button" });
    btnRoll.textContent = "▶ Lăn theo −∇f";
    var btnReset = el("button", "wk-btn wk-btn-pill", { type: "button" });
    btnReset.textContent = "↺ Góc mặc định";
    bar.appendChild(btnRoll);
    bar.appendChild(btnSpin);
    bar.appendChild(btnReset);

    var hint = el("div", "wk-drag-hint");
    hint.textContent = "🧊 Kéo chuột / 1 ngón để xoay 3D · Cuộn / 2 ngón chụm để zoom · " + (opts.title || surf.title);

    var canvas = el("canvas", "", {
      width: String(opts.width || 860),
      height: String(opts.height || 460),
      "data-wk-camera": "1",
      style: "width:100%;max-width:860px;height:auto;border-radius:10px;background:#141824;cursor:grab;touch-action:none;display:block;"
    });

    wrap.appendChild(bar);
    wrap.appendChild(hint);
    wrap.appendChild(canvas);
    host.appendChild(wrap);

    var initX = xEl && isFinite(parseFloat(xEl.value)) ? parseFloat(xEl.value) : 1.8;
    var initY = yEl && isFinite(parseFloat(yEl.value)) ? parseFloat(yEl.value) : 1.4;
    var state = { yaw: -0.68, pitch: 0.56, zoom: 1.0, autoSpin: false, px: initX, py: initY, trail: [] };
    var rollTimer = null;
    var lastSnap = "";

    function currentFn(x, y) {
      if (typeof global.evalGradFunc === "function" && selEl) {
        return global.evalGradFunc(selEl.value, x, y);
      }
      var s = SURFACES[activeKey] || SURFACES.paraboloid;
      return s.fn(x, y);
    }

    function currentNorm(z) {
      var s = SURFACES[activeKey] || SURFACES.paraboloid;
      return s.norm(z);
    }

    function grad(x, y) {
      var h = 1e-3;
      return {
        gx: (currentFn(x + h, y) - currentFn(x - h, y)) / (2 * h),
        gy: (currentFn(x, y + h) - currentFn(x, y - h)) / (2 * h)
      };
    }

    function pullFrom2D() {
      var changed = false;
      if (selEl) {
        var nextKey = resolveSurfaceKey(selEl.value, defaultKey);
        if (nextKey !== activeKey) { activeKey = nextKey; state.trail = []; changed = true; }
      }
      if (xEl) {
        var nx = parseFloat(xEl.value);
        if (isFinite(nx) && Math.abs(nx - state.px) > 1e-4) { state.px = nx; changed = true; }
      }
      if (yEl) {
        var ny = parseFloat(yEl.value);
        if (isFinite(ny) && Math.abs(ny - state.py) > 1e-4) { state.py = ny; changed = true; }
      }
      var snap = activeKey + "|" + state.px.toFixed(3) + "|" + state.py.toFixed(3) + "|" + (scaleEl ? scaleEl.value : "");
      if (snap !== lastSnap) {
        lastSnap = snap;
        changed = true;
      }
      return changed;
    }

    function draw() {
      var ctx = canvas.getContext("2d");
      var W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#141824";
      ctx.fillRect(0, 0, W, H);

      var R = 2.8;
      ctx.strokeStyle = "rgba(148,163,184,0.22)";
      ctx.lineWidth = 1;
      for (var g = -2; g <= 2; g++) {
        var a1 = project(g, -R, 0, state.yaw, state.pitch, state.zoom, W, H);
        var a2 = project(g, R, 0, state.yaw, state.pitch, state.zoom, W, H);
        ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
        var b1 = project(-R, g, 0, state.yaw, state.pitch, state.zoom, W, H);
        var b2 = project(R, g, 0, state.yaw, state.pitch, state.zoom, W, H);
        ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }

      var N = 22;
      var grid = [];
      for (var i = 0; i <= N; i++) {
        var row = [];
        var x = -R + (2 * R * i) / N;
        for (var j = 0; j <= N; j++) {
          var y = -R + (2 * R * j) / N;
          var z = currentNorm(currentFn(x, y));
          var pr = project(x, y, z, state.yaw, state.pitch, state.zoom, W, H);
          row.push({ x: pr.x, y: pr.y, depth: pr.depth, z: z });
        }
        grid.push(row);
      }
      var quads = [];
      for (var qi = 0; qi < N; qi++) {
        for (var qj = 0; qj < N; qj++) {
          var p00 = grid[qi][qj], p10 = grid[qi + 1][qj], p11 = grid[qi + 1][qj + 1], p01 = grid[qi][qj + 1];
          quads.push({
            pts: [p00, p10, p11, p01],
            depth: (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25,
            zAvg: (p00.z + p10.z + p11.z + p01.z) * 0.25
          });
        }
      }
      quads.sort(function (a, b) { return a.depth - b.depth; });
      for (var k = 0; k < quads.length; k++) {
        var q = quads[k];
        ctx.beginPath();
        ctx.moveTo(q.pts[0].x, q.pts[0].y); ctx.lineTo(q.pts[1].x, q.pts[1].y);
        ctx.lineTo(q.pts[2].x, q.pts[2].y); ctx.lineTo(q.pts[3].x, q.pts[3].y);
        ctx.closePath();
        ctx.fillStyle = heightColor(q.zAvg / 3.4);
        ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(15,23,42,0.28)"; ctx.lineWidth = 0.6; ctx.stroke();
      }

      if (state.trail.length > 1) {
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5;
        ctx.beginPath();
        state.trail.forEach(function (tp, idx) {
          var pr = project(tp.x, tp.y, currentNorm(currentFn(tp.x, tp.y)) + 0.05, state.yaw, state.pitch, state.zoom, W, H);
          if (idx === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
        });
        ctx.stroke();
      }

      var cpx = Math.max(-R, Math.min(R, state.px));
      var cpy = Math.max(-R, Math.min(R, state.py));
      var fVal = currentFn(cpx, cpy);
      var zP = currentNorm(fVal);
      var gv = grad(cpx, cpy);
      var mag = Math.hypot(gv.gx, gv.gy);
      var pSurf = project(cpx, cpy, zP, state.yaw, state.pitch, state.zoom, W, H);
      var pBase = project(cpx, cpy, 0, state.yaw, state.pitch, state.zoom, W, H);
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(248,250,252,0.6)";
      ctx.beginPath(); ctx.moveTo(pBase.x, pBase.y); ctx.lineTo(pSurf.x, pSurf.y); ctx.stroke(); ctx.restore();

      if (mag > 1e-4) {
        var vMult = scaleEl && scaleEl.id === "vectorScale" ? (parseFloat(scaleEl.value) || 1) : 1;
        var u = Math.min(1.4, Math.max(0.45, Math.log1p(mag) * 0.5 * vMult));
        var dx = (gv.gx / mag) * u, dy = (gv.gy / mag) * u;
        drawArrow(ctx, pBase, project(cpx + dx, cpy + dy, 0, state.yaw, state.pitch, state.zoom, W, H), "#1aa3a1", 3, "∇f");
      }
      ctx.fillStyle = "#c0652d"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pSurf.x, pSurf.y, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Compact synced HUD readout
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      ctx.fillRect(14, 14, 310, 44);
      ctx.strokeStyle = "rgba(26,163,161,0.45)";
      ctx.strokeRect(14, 14, 310, 44);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 12px 'JetBrains Mono', monospace";
      ctx.fillText("P(" + cpx.toFixed(2) + ", " + cpy.toFixed(2) + ")  f = " + fVal.toFixed(2), 22, 32);
      ctx.fillStyle = "#1aa3a1";
      ctx.fillText("‖∇f‖ = " + mag.toFixed(2) + (hasSync ? " · 🔗 Synced 2D↔3D" : ""), 22, 50);
    }

    attachOrbitControls(canvas, state, draw);

    // 2D -> 3D live listeners
    [selEl, xEl, yEl, scaleEl].forEach(function (node) {
      if (!node) return;
      node.addEventListener("input", function () { if (pullFrom2D()) draw(); });
      node.addEventListener("change", function () { if (pullFrom2D()) draw(); });
    });

    btnSpin.addEventListener("click", function () {
      state.autoSpin = !state.autoSpin;
      btnSpin.classList.toggle("is-active", state.autoSpin);
      if (global.WiredSound) WiredSound.click();
    });
    btnReset.addEventListener("click", function () {
      state.yaw = -0.68; state.pitch = 0.56; state.zoom = 1.0; state.autoSpin = false;
      btnSpin.classList.remove("is-active");
      if (global.WiredSound) WiredSound.click();
      draw();
    });
    btnRoll.addEventListener("click", function () {
      if (rollTimer) { clearInterval(rollTimer); rollTimer = null; }
      pullFrom2D();
      if (Math.hypot(state.px, state.py) < 0.25) { state.px = 2.1; state.py = 1.7; }
      state.trail = [{ x: state.px, y: state.py }];
      var step = 0;
      rollTimer = setInterval(function () {
        var gv = grad(state.px, state.py);
        var mag = Math.hypot(gv.gx, gv.gy);
        var lr = Math.min(0.16, 0.22 / Math.max(1, mag));
        state.px = Math.max(-2.6, Math.min(2.6, state.px - lr * gv.gx));
        state.py = Math.max(-2.6, Math.min(2.6, state.py - lr * gv.gy));
        state.trail.push({ x: state.px, y: state.py });
        // 3D -> 2D sync! Push updated coordinates straight back into 2D sliders & canvas
        if (xEl) fireInput(xEl, state.px.toFixed(2));
        if (yEl) fireInput(yEl, state.py.toFixed(2));
        lastSnap = activeKey + "|" + state.px.toFixed(3) + "|" + state.py.toFixed(3) + "|" + (scaleEl ? scaleEl.value : "");
        draw();
        if (global.WiredSound) WiredSound.sonify(Math.max(0, 4 - currentNorm(currentFn(state.px, state.py))), 0, 4, { minGapMs: 85 });
        if (++step >= 32 || mag < 0.05) {
          clearInterval(rollTimer); rollTimer = null;
          if (global.WiredSound) WiredSound.success();
        }
      }, 65);
    });

    // Animation + lightweight 2D-canvas-drag sync observer
    var tickCount = 0;
    function loop() {
      tickCount++;
      var dirty = false;
      if (state.autoSpin) { state.yaw += 0.008; dirty = true; }
      if (hasSync && tickCount % 6 === 0 && pullFrom2D()) dirty = true;
      if (dirty) draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    pullFrom2D();
    draw();
    return { redraw: draw, state: state };
  }

  /* ── 3D Vector & Linear Transformation Cube/Ellipsoid (Synced with 2D Matrix!) ─ */
  function mountVectors(host, opts) {
    if (!host) return null;
    opts = opts || {};

    // Auto-discover 2D matrix inputs (#a11..#a22 or #a..#d)
    var mIds = document.getElementById("a11") ? ["a11", "a12", "a21", "a22"]
             : (document.getElementById("a") && document.getElementById("d") ? ["a", "b", "c", "d"] : null);
    var mEls = mIds ? mIds.map(function (id) { return document.getElementById(id); }) : null;
    var hasSync = Boolean(mEls && mEls.every(Boolean));

    var wrap = el("div", "wk-3d-wrap tex2jax_ignore", { style: "margin:16px 0;" });
    var bar = el("div", "wk-presets");
    var lbl = el("span", "wk-presets-label");
    lbl.textContent = hasSync ? "🧊 3D (🔗 Đồng bộ ma trận 2D ↔ 3D):" : "🧊 Không gian 3D:";
    bar.appendChild(lbl);

    var btnSpin = el("button", "wk-btn wk-btn-pill is-active", { type: "button" });
    btnSpin.textContent = "↻ Tự xoay";
    var btnMode = el("button", "wk-btn wk-btn-pill", { type: "button" });
    btnMode.textContent = "Đổi ma trận mẫu";
    bar.appendChild(btnMode);
    bar.appendChild(btnSpin);

    var hint = el("div", "wk-drag-hint");
    hint.textContent = "🧊 Kéo chuột / 1 ngón để xoay không gian 3D · " + (opts.title || "Biến đổi tuyến tính 3D đồng bộ trực tiếp với ma trận 2D");

    var canvas = el("canvas", "", {
      width: "860",
      height: "440",
      "data-wk-camera": "1",
      style: "width:100%;max-width:860px;height:auto;border-radius:10px;background:#141824;cursor:grab;touch-action:none;display:block;"
    });
    wrap.appendChild(bar); wrap.appendChild(hint); wrap.appendChild(canvas);
    host.appendChild(wrap);

    var presets = [
      { name: "Kéo giãn + Xoay", M: [[1.5, 0.5, 0], [0, 1.2, 0.4], [0.2, 0, 1.0]] },
      { name: "Kéo trượt 3D (Shear)", M: [[1.0, 0.9, 0.4], [0, 1.0, 0.6], [0, 0, 1.0]] },
      { name: "Nén gần suy biến", M: [[1.8, 0, 0], [0, 1.1, 0], [0, 0, 0.25]] }
    ];
    var mIdx = 0;
    var state = { yaw: -0.65, pitch: 0.48, zoom: 1.0, autoSpin: true };
    var lastMatSnap = "";

    function getLiveMatrix() {
      if (hasSync) {
        var v0 = parseFloat(mEls[0].value) || 0;
        var v1 = parseFloat(mEls[1].value) || 0;
        var v2 = parseFloat(mEls[2].value) || 0;
        var v3 = parseFloat(mEls[3].value) || 0;
        var maxAbs = Math.max(1.8, Math.abs(v0), Math.abs(v1), Math.abs(v2), Math.abs(v3));
        var s = maxAbs > 2.2 ? (2.2 / maxAbs) : 1.0;
        return {
          name: "Đồng bộ [[" + v0.toFixed(1) + ", " + v1.toFixed(1) + "], [" + v2.toFixed(1) + ", " + v3.toFixed(1) + "]]",
          M: [[v0 * s, v1 * s, 0], [v2 * s, v3 * s, 0], [0, 0, 1.0]]
        };
      }
      return presets[mIdx];
    }

    function mul(M, v) {
      return [
        M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
        M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
        M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]
      ];
    }

    function draw() {
      var ctx = canvas.getContext("2d");
      var W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#141824"; ctx.fillRect(0, 0, W, H);
      var live = getLiveMatrix();
      var M = live.M;
      var O = project(0, 0, 0, state.yaw, state.pitch, state.zoom, W, H, 0.2);

      var verts = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
      var edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(148,163,184,0.35)"; ctx.lineWidth = 1.2;
      edges.forEach(function (e) {
        var p1 = project(verts[e[0]][0], verts[e[0]][1], verts[e[0]][2], state.yaw, state.pitch, state.zoom, W, H, 0.2);
        var p2 = project(verts[e[1]][0], verts[e[1]][1], verts[e[1]][2], state.yaw, state.pitch, state.zoom, W, H, 0.2);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      });
      ctx.restore();

      ctx.strokeStyle = "#1aa3a1"; ctx.lineWidth = 2.2;
      edges.forEach(function (e) {
        var v1 = mul(M, verts[e[0]]), v2 = mul(M, verts[e[1]]);
        var p1 = project(v1[0], v1[1], v1[2], state.yaw, state.pitch, state.zoom, W, H, 0.2);
        var p2 = project(v2[0], v2[1], v2[2], state.yaw, state.pitch, state.zoom, W, H, 0.2);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      });

      var b1 = mul(M, [1,0,0]), b2 = mul(M, [0,1,0]), b3 = mul(M, [0,0,1]);
      drawArrow(ctx, O, project(b1[0], b1[1], b1[2], state.yaw, state.pitch, state.zoom, W, H, 0.2), "#ef4444", 3.2, "Ae₁");
      drawArrow(ctx, O, project(b2[0], b2[1], b2[2], state.yaw, state.pitch, state.zoom, W, H, 0.2), "#10b981", 3.2, "Ae₂");
      drawArrow(ctx, O, project(b3[0], b3[1], b3[2], state.yaw, state.pitch, state.zoom, W, H, 0.2), "#f59e0b", 3.2, "Ae₃");

      ctx.fillStyle = "#f8fafc"; ctx.font = "600 13px 'JetBrains Mono', monospace";
      ctx.fillText("3D: " + live.name, 18, 26);
    }

    attachOrbitControls(canvas, state, draw);
    if (hasSync) {
      mEls.forEach(function (node) {
        node.addEventListener("input", draw);
        node.addEventListener("change", draw);
      });
    }
    btnSpin.addEventListener("click", function () {
      state.autoSpin = !state.autoSpin;
      btnSpin.classList.toggle("is-active", state.autoSpin);
      if (global.WiredSound) WiredSound.click();
    });
    btnMode.addEventListener("click", function () {
      mIdx = (mIdx + 1) % presets.length;
      if (hasSync) {
        var M = presets[mIdx].M;
        fireInput(mEls[0], M[0][0]); fireInput(mEls[1], M[0][1]);
        fireInput(mEls[2], M[1][0]); fireInput(mEls[3], M[1][1]);
      }
      if (global.WiredSound) WiredSound.click();
      draw();
    });

    var tick = 0;
    function loop() {
      tick++;
      var dirty = false;
      if (state.autoSpin) { state.yaw += 0.007; dirty = true; }
      if (hasSync && tick % 6 === 0) {
        var snap = mEls.map(function (n) { return n.value; }).join("|");
        if (snap !== lastMatSnap) { lastMatSnap = snap; dirty = true; }
      }
      if (dirty) draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    draw();
    return { redraw: draw };
  }

  /* ── 3D Lorenz Chaotic Attractor (for Nonlinear Dynamics) ────── */
  function mountAttractor(host, opts) {
    if (!host) return null;
    opts = opts || {};
    var wrap = el("div", "wk-3d-wrap tex2jax_ignore", { style: "margin:16px 0;" });
    var hint = el("div", "wk-drag-hint");
    hint.textContent = "🧊 Quỹ đạo hỗn loạn 3D Lorenz Attractor (σ=10, ρ=28, β=8/3) · Kéo để xoay không gian pha (x, y, z)";
    var canvas = el("canvas", "", {
      width: "860",
      height: "440",
      "data-wk-camera": "1",
      style: "width:100%;max-width:860px;height:auto;border-radius:10px;background:#141824;cursor:grab;touch-action:none;display:block;"
    });
    wrap.appendChild(hint); wrap.appendChild(canvas);
    host.appendChild(wrap);

    var pts = [];
    var x = 0.1, y = 0, z = 0, dt = 0.008;
    for (var i = 0; i < 1600; i++) {
      var dx = 10 * (y - x);
      var dy = x * (28 - z) - y;
      var dz = x * y - (8 / 3) * z;
      x += dx * dt; y += dy * dt; z += dz * dt;
      pts.push({ x: x * 0.12, y: y * 0.12, z: (z - 25) * 0.11 });
    }
    var state = { yaw: -0.6, pitch: 0.45, zoom: 1.05, autoSpin: true };
    function draw() {
      var ctx = canvas.getContext("2d");
      var W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#141824"; ctx.fillRect(0, 0, W, H);
      for (var k = 1; k < pts.length; k++) {
        var p1 = project(pts[k - 1].x, pts[k - 1].y, pts[k - 1].z, state.yaw, state.pitch, state.zoom, W, H, 0);
        var p2 = project(pts[k].x, pts[k].y, pts[k].z, state.yaw, state.pitch, state.zoom, W, H, 0);
        ctx.strokeStyle = heightColor(k / pts.length);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      ctx.fillStyle = "#f8fafc"; ctx.font = "600 13px 'JetBrains Mono', monospace";
      ctx.fillText("Lorenz Attractor 3D · 1.600 bước tích phân", 18, 26);
    }
    attachOrbitControls(canvas, state, draw);
    function loop() { if (state.autoSpin) { state.yaw += 0.006; draw(); } requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
    draw();
    return { redraw: draw };
  }

  function mountLesson3D(config) {
    if (!config || document.getElementById("wk-3d-host")) return null;
    var anchor =
      document.querySelector(".wired-stage-main") ||
      document.querySelector(".visualization-area") ||
      document.querySelector(".canvas-container") ||
      (document.querySelector("canvas") && document.querySelector("canvas").parentElement) ||
      document.querySelector(".container") ||
      document.body;

    var host = el("div", "", { id: "wk-3d-host" });
    anchor.appendChild(host);
    if (config.kind === "vectors") return mountVectors(host, config);
    if (config.kind === "attractor") return mountAttractor(host, config);
    return mountSurface(host, config);
  }

  global.Wired3D = {
    version: "1.1.0",
    mountSurface: mountSurface,
    mountVectors: mountVectors,
    mountAttractor: mountAttractor,
    mountLesson3D: mountLesson3D
  };
})(window);
