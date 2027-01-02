(function () {
  "use strict";
  const STORAGE_KEY = "bc-explore-lang";
  const GROUPS = [
  {
    "title": {
      "vi": "Phòng thí nghiệm tích hợp (5)",
      "en": "Built-in Interactive Labs (5)"
    },
    "items": [
      {
        "vi": "Nền tảng Blockchain & Băm khối",
        "en": "Blockchain Fundamentals",
        "url": "./labs/blockchain-fundamentals.html"
      },
      {
        "vi": "Smart Contract & Cơ chế Đồng thuận",
        "en": "Smart Contracts & Consensus",
        "url": "./labs/smart-contracts-consensus.html"
      },
      {
        "vi": "Toán học DeFi: AMM & Thanh khoản",
        "en": "DeFi Mathematics: AMMs & Liquidity",
        "url": "./labs/defi-mathematics.html"
      },
      {
        "vi": "NFT & Kinh tế học Token",
        "en": "NFT & Token Economics",
        "url": "./labs/nft-token-economics.html"
      },
      {
        "vi": "Bằng chứng Không tiết lộ (ZKP)",
        "en": "Zero-Knowledge Proofs (ZKP)",
        "url": "./labs/zero-knowledge-proofs.html"
      }
    ]
  },
  {
    "title": {
      "vi": "CS Visual Lab & Open Source",
      "en": "CS Visual Lab & Open Source"
    },
    "items": [
      {
        "vi": "Hàm băm SHA-256",
        "en": "SHA-256 Hashing",
        "url": "https://cs-visual-lab.vercel.app/modules/9-2-sha256"
      },
      {
        "vi": "Đồng thuận Raft",
        "en": "Raft Consensus",
        "url": "https://cs-visual-lab.vercel.app/modules/7-1-raft"
      },
      {
        "vi": "Đồng hồ vector",
        "en": "Vector Clocks",
        "url": "https://cs-visual-lab.vercel.app/modules/7-6-vector-clocks"
      },
      {
        "vi": "blockchain-visualizer (P2P)",
        "en": "blockchain-visualizer (P2P)",
        "url": "https://github.com/atjn/blockchain-visualizer"
      }
    ]
  }
];
  const btn = document.getElementById("btn-labs");
  const dialog = document.getElementById("labs-dialog");
  const closeBtn = document.getElementById("labs-close");
  const search = document.getElementById("labs-search");
  const tree = document.getElementById("labs-tree");
  const titleEl = document.getElementById("labs-title");
  const subEl = document.getElementById("labs-sub");
  const btnLang = document.getElementById("btn-lang");
  if (!btn || !dialog || !tree) return;

  function getLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "vi") return saved;
    } catch (_) {}
    if (btnLang && btnLang.textContent.trim() === "VI") return "en";
    return "vi";
  }

  function render() {
    const lang = getLang();
    const q = (search && search.value || "").trim().toLowerCase();
    if (titleEl) titleEl.textContent = lang === "en" ? "Interactive Labs & Visualizers" : "Phòng thí nghiệm & Mô phỏng tương tác";
    if (subEl) subEl.textContent = lang === "en" ? "Interactive labs for SHA-256, Raft, Merkle chains, and P2P blockchains." : "M\u00f4 ph\u1ecfng SHA-256, Raft, Merkle chain v\u00e0 m\u1ea1ng P2P blockchain.";
    if (closeBtn) {
      closeBtn.textContent = lang === "en" ? "✕ Close" : "✕ Đóng";
      closeBtn.setAttribute("aria-label", lang === "en" ? "Close" : "Đóng");
    }
    if (search) search.placeholder = lang === "en" ? "Filter simulations..." : "Tìm nhanh mô phỏng...";

    let html = "";
    let count = 0;
    for (const g of GROUPS) {
      const filtered = g.items.filter((it) => {
        if (!q) return true;
        return it.vi.toLowerCase().includes(q) || it.en.toLowerCase().includes(q) || it.url.toLowerCase().includes(q);
      });
      if (!filtered.length) continue;
      count += filtered.length;
      html += '<div class="ov-group"><h3 class="ov-group-title">' + g.title[lang] + '</h3><div class="csvis-grid">';
      for (const it of filtered) {
        html += '<a class="csvis-card" href="' + it.url + '" target="_blank" rel="noopener noreferrer">' +
          '<span>' + it[lang] + '</span><span class="csvis-card-arrow" aria-hidden="true">↗</span></a>';
      }
      html += "</div></div>";
    }
    tree.innerHTML = count ? html : '<p class="csvis-empty">' + (lang === "en" ? "No matching labs." : "Không tìm thấy mô phỏng phù hợp.") + "</p>";
  }

  btn.addEventListener("click", () => {
    render();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "open");
    if (search) search.focus();
  });
  if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  if (search) search.addEventListener("input", render);
  if (btnLang) btnLang.addEventListener("click", () => setTimeout(render, 0));
})();
