(function () {
  "use strict";
  const root = document.documentElement;

  function detectThemeKey() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.endsWith("-explore-theme")) return k;
      }
    } catch (_) {}
    return "explore-theme";
  }

  const THEME_KEY = detectThemeKey();

  function getSavedTheme() {
    try {
      const v = localStorage.getItem(THEME_KEY) || localStorage.getItem("explore-theme");
      if (v === "dark" || v === "light") return v;
    } catch (_) {}
    return "light";
  }

  function applyTheme(theme) {
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    const btn = document.getElementById("course-lab-theme");
    if (btn) btn.textContent = theme === "dark" ? "☀ Sáng" : "☾ Tối";
  }

  applyTheme(getSavedTheme());

  function mountTopbar() {
    if (document.getElementById("course-lab-topbar")) return;
    const bar = document.createElement("header");
    bar.id = "course-lab-topbar";
    bar.className = "course-lab-topbar";
    const title = (document.title || "Interactive Lab").replace(/^[^\w\u00C0-\u024F\u1E00-\u1EFF]+/, "").trim();
    bar.innerHTML =
      '<div class="course-lab-topbar-left">' +
        '<a class="course-lab-btn" href="../../">← Trang chủ</a>' +
        '<a class="course-lab-btn" href="../">☰ Khám phá</a>' +
        '<span class="course-lab-brand"><span class="course-lab-dot" aria-hidden="true"></span><span class="course-lab-title"></span></span>' +
      '</div>' +
      '<div class="course-lab-topbar-right">' +
        '<button id="course-lab-theme" class="course-lab-btn" type="button" aria-label="Đổi giao diện sáng hoặc tối"></button>' +
      '</div>';
    bar.querySelector(".course-lab-title").textContent = title;
    document.body.insertBefore(bar, document.body.firstChild);
    applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");

    const themeBtn = document.getElementById("course-lab-theme");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(THEME_KEY, next);
          localStorage.setItem("explore-theme", next);
        } catch (_) {}
        applyTheme(next);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountTopbar);
  } else {
    mountTopbar();
  }
})();
