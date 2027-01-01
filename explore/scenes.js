window.EXPLORE_SCENES = {};
(function () {
  const K = window.ExploreKit;

  window.EXPLORE_SCENES["overview"] = function (ctx) {
    const svg = ctx.svg, L = ctx.lang, go = ctx.go;
    K.initStage(svg);
    K.header(svg, L === "en" ? "Blockchain \u2014 Distributed Ledger & Consensus" : "Blockchain \u2014 S\u1ed5 c\u00e1i Ph\u00e2n t\u00e1n & \u0110\u1ed3ng thu\u1eadn", L === "en" ? "Click each pillar (\u2197) to zoom into blocks and consensus protocols" : "B\u1ea5m t\u1eebng tr\u1ee5 c\u1ed9t (\u2197) \u0111\u1ec3 ph\u00f3ng s\u00e2u v\u00e0o c\u1ea5u tr\u00fac kh\u1ed1i v\u00e0 giao th\u1ee9c");
    const c1 = K.card(svg, 42, 102, 274, 466, {
      accent: "#10b981",
      badge: L === "en" ? "PILLAR 1 \u00b7 DATA" : "TR\u1ee4 C\u1ed8T 1 \u00b7 D\u1eee LI\u1ec6U",
      title: L === "en" ? "Block Structure & Merkle Trees" : "C\u1ea5u tr\u00fac Kh\u1ed1i & C\u00e2y Merkle",
      sub: "Hash Link \u00b7 Nonce \u00b7 SPV Proof",
      formula: "H_k = H(H_{k-1} || root || nonce)",
      targetId: "merkle-blocks", go: go
    });
    K.block(svg, "merkle-chain", 66, 212, 104, 92, { label: "Merkle Chain", targetId: "merkle-blocks", go: go });
    K.block(svg, "key-pair", 188, 212, 104, 92, { label: "ECDSA Wallet", targetId: "merkle-blocks", go: go });
    K.block(svg, "lock-crypto", 94, 344, 170, 108, { label: "SHA-256", targetId: "merkle-blocks", go: go });
    K.mathPill(svg, 179, 498, 224, "Merkle Proof: O(log n)", { accent: "#10b981" });
    const c2 = K.card(svg, 343, 102, 274, 466, {
      accent: "#2563eb",
      badge: L === "en" ? "PILLAR 2 \u00b7 CONSENSUS" : "TR\u1ee4 C\u1ed8T 2 \u00b7 \u0110\u1ed2NG THU\u1eacN",
      title: L === "en" ? "P2P Network & Consensus" : "M\u1ea1ng P2P & \u0110\u1ed3ng thu\u1eadn",
      sub: "PoW \u00b7 PoS \u00b7 Finality",
      formula: "H(hdr || nonce) < target",
      targetId: "consensus", go: go
    });
    K.block(svg, "graph-network", 367, 212, 104, 92, { label: "P2P Gossip", targetId: "consensus", go: go });
    K.block(svg, "hash-table", 489, 212, 104, 92, { label: "PoW Mining", targetId: "consensus", go: go });
    K.block(svg, "cloud-network", 395, 344, 170, 108, { label: "Validators", targetId: "consensus", go: go });
    K.mathPill(svg, 480, 498, 224, "BFT: n \u2265 3f + 1", { accent: "#2563eb" });
    const c3 = K.card(svg, 644, 102, 274, 466, {
      accent: "#7c3aed",
      badge: L === "en" ? "PILLAR 3 \u00b7 EXECUTION" : "TR\u1ee4 C\u1ed8T 3 \u00b7 \u1ee8NG D\u1ee4NG",
      title: L === "en" ? "Smart Contracts & Layer 2" : "Smart Contract & Layer 2",
      sub: "EVM \u00b7 Gas \u00b7 ZK / Optimistic",
      formula: "State' = apply(State, Tx)",
      targetId: "smart-contracts", go: go
    });
    K.block(svg, "automata-fsm", 668, 212, 104, 92, { label: "EVM Machine", targetId: "smart-contracts", go: go });
    K.block(svg, "container-pod", 790, 212, 104, 92, { label: "L2 Rollup", targetId: "smart-contracts", go: go });
    K.block(svg, "lock-crypto", 696, 344, 170, 108, { label: "ZK Proof", targetId: "smart-contracts", go: go });
    K.mathPill(svg, 781, 498, 224, "ZK Proof: verify O(1)", { accent: "#7c3aed" });
    K.connector(svg, [[316, 330], [343, 330]], { arrow: true, flow: true, color: "#10b981" });
    K.connector(svg, [[617, 330], [644, 330]], { arrow: true, flow: true, color: "#2563eb" });
    const steps = [
      {
            "ch": "01",
            "title": {
                  "vi": "Chuỗi khối & Merkle",
                  "en": "Blocks & Merkle"
            },
            "desc": {
                  "vi": "Liên kết băm khiến mọi sửa đổi lịch sử đều bị phát hiện ngay lập tức.",
                  "en": "Hash chaining makes any historical tampering immediately evident."
            }
      },
      {
            "ch": "02",
            "title": {
                  "vi": "Đồng thuận",
                  "en": "Consensus"
            },
            "desc": {
                  "vi": "PoW hoặc PoS giải bài toán chịu lỗi Byzantine trên mạng P2P mở.",
                  "en": "PoW/PoS solve Byzantine fault tolerance across open P2P networks."
            }
      },
      {
            "ch": "03",
            "title": {
                  "vi": "Smart Contract",
                  "en": "Smart Contracts"
            },
            "desc": {
                  "vi": "Máy trạng thái tất định EVM thực thi mã on-chain và mở rộng bằng Layer 2.",
                  "en": "Deterministic state machines (EVM) execute code on-chain with L2 scaling."
            }
      }
];
    const groups = [c1, c2, c3];
    return K.stepController(ctx, steps, function (i) { K.highlightGroup(groups, i); });
  };

  window.EXPLORE_SCENES["merkle-blocks"] = function (ctx) {
    const svg = ctx.svg, L = ctx.lang, go = ctx.go;
    K.initStage(svg);
    K.header(svg, L === "en" ? "Block Structure & Merkle Trees" : "C\u1ea5u tr\u00fac Kh\u1ed1i & C\u00e2y Merkle", L === "en" ? "Immutable chaining and $O(\\log n)$ membership proofs" : "Li\u00ean k\u1ebft b\u1ea5t bi\u1ebfn v\u00e0 ch\u1ee9ng minh th\u00e0nh vi\u00ean $O(\\log n)$");
    const s1 = K.card(svg, 48, 134, 248, 360, {
      accent: "#10b981",
      badge: "STEP 01",
      title: L === "en" ? "Signed Tx" : "Giao d\u1ecbch k\u00fd s\u1ed1",
      sub: "ECDSA verify",
      formula: "Verify(pk, tx, \u03c3)"
    });
    K.block(svg, "key-pair", 102, 256, 140, 118, { label: "Signature" });
    K.mathPill(svg, 172, 428, 208, "Ownership proof", { accent: "#10b981" });
    const s2 = K.card(svg, 356, 134, 248, 360, {
      accent: "#2563eb",
      badge: "STEP 02",
      title: L === "en" ? "Merkle Tree" : "C\u00e2y Merkle",
      sub: "Gom c\u1eb7p b\u0103m",
      formula: "H(L || R)"
    });
    K.block(svg, "binary-tree", 410, 256, 140, 118, { label: "Merkle Root" });
    K.mathPill(svg, 480, 428, 208, "O(log N) proof", { accent: "#2563eb" });
    const s3 = K.card(svg, 664, 134, 248, 360, {
      accent: "#7c3aed",
      badge: "STEP 03",
      title: L === "en" ? "Hash Chain" : "N\u1ed1i chu\u1ed7i kh\u1ed1i",
      sub: "Immutable link",
      formula: "prev = H_{k-1}"
    });
    K.block(svg, "merkle-chain", 718, 256, 140, 118, { label: "Block k" });
    K.mathPill(svg, 788, 428, 208, "Tamper-evident", { accent: "#7c3aed" });
    K.connector(svg, [[296, 314], [356, 314]], { arrow: true, flow: true, color: "#10b981" });
    K.connector(svg, [[604, 314], [664, 314]], { arrow: true, flow: true, color: "#2563eb" });
    K.mathPill(svg, 480, 540, 560, "Change 1 tx \u2192 Merkle root & all future hashes break", { accent: "#10b981" });
    const steps = [
      {
            "ch": "01",
            "title": {
                  "vi": "Ký giao dịch",
                  "en": "Sign Tx"
            },
            "desc": {
                  "vi": "Chỉ chủ khóa bí mật mới tạo được chữ ký hợp lệ chi tiêu tài sản.",
                  "en": "Only the private-key holder can authorize spending."
            }
      },
      {
            "ch": "01",
            "title": {
                  "vi": "Cây Merkle",
                  "en": "Merkle Tree"
            },
            "desc": {
                  "vi": "Nén toàn bộ giao dịch thành một giá trị gốc duy nhất.",
                  "en": "Summarizes all transactions into one root digest."
            }
      },
      {
            "ch": "01",
            "title": {
                  "vi": "Liên kết khối",
                  "en": "Chain Blocks"
            },
            "desc": {
                  "vi": "Mỗi header trỏ ngược về mã băm của khối liền trước.",
                  "en": "Each header commits to the hash of the preceding block."
            }
      }
];
    const groups = [s1, s2, s3];
    return K.stepController(ctx, steps, function (i) { K.highlightGroup(groups, i); });
  };

  window.EXPLORE_SCENES["consensus"] = function (ctx) {
    const svg = ctx.svg, L = ctx.lang, go = ctx.go;
    K.initStage(svg);
    K.header(svg, L === "en" ? "P2P Network & Consensus" : "M\u1ea1ng P2P & \u0110\u1ed3ng thu\u1eadn", L === "en" ? "Gossip propagation, Sybil resistance via PoW/PoS, and finality" : "Lan truy\u1ec1n Gossip, ch\u1ed1ng Sybil b\u1eb1ng PoW/PoS v\u00e0 t\u00ednh cu\u1ed1i c\u00f9ng (finality)");
    const s1 = K.card(svg, 48, 134, 248, 360, {
      accent: "#10b981",
      badge: "STEP 01",
      title: L === "en" ? "P2P Gossip" : "Lan truy\u1ec1n Gossip",
      sub: "Mempool broadcast",
      formula: "O(log N) hops"
    });
    K.block(svg, "graph-network", 102, 256, 140, 118, { label: "Mempool" });
    K.mathPill(svg, 172, 428, 208, "Decentralized net", { accent: "#10b981" });
    const s2 = K.card(svg, 356, 134, 248, 360, {
      accent: "#2563eb",
      badge: "STEP 02",
      title: L === "en" ? "Block Proposal" : "\u0110\u1ec1 xu\u1ea5t kh\u1ed1i",
      sub: "PoW / PoS",
      formula: "H < Target / Stake"
    });
    K.block(svg, "hash-table", 410, 256, 140, 118, { label: "PoW / PoS" });
    K.mathPill(svg, 480, 428, 208, "Sybil defense", { accent: "#2563eb" });
    const s3 = K.card(svg, 664, 134, 248, 360, {
      accent: "#7c3aed",
      badge: "STEP 03",
      title: L === "en" ? "Finality" : "Ch\u1ed1t kh\u1ed1i (Finality)",
      sub: "2/3 supermajority",
      formula: "3f + 1 safety"
    });
    K.block(svg, "cloud-network", 718, 256, 140, 118, { label: "Finalized" });
    K.mathPill(svg, 788, 428, 208, "No double-spend", { accent: "#7c3aed" });
    K.connector(svg, [[296, 314], [356, 314]], { arrow: true, flow: true, color: "#10b981" });
    K.connector(svg, [[604, 314], [664, 314]], { arrow: true, flow: true, color: "#2563eb" });
    K.mathPill(svg, 480, 540, 560, "PoW: Longest chain \u00b7 PoS: 2/3 stake finality", { accent: "#2563eb" });
    const steps = [
      {
            "ch": "02",
            "title": {
                  "vi": "Gossip",
                  "en": "Gossip"
            },
            "desc": {
                  "vi": "Giao dịch lan truyền nhanh tới toàn mạng qua các kết nối ngang hàng.",
                  "en": "Transactions flood quickly across peer-to-peer links."
            }
      },
      {
            "ch": "02",
            "title": {
                  "vi": "Chọn khối",
                  "en": "Proposal"
            },
            "desc": {
                  "vi": "Miner hoặc validator giành quyền đóng gói giao dịch thành khối tiếp theo.",
                  "en": "Miners or validators earn the right to propose the next block."
            }
      },
      {
            "ch": "02",
            "title": {
                  "vi": "Tính cuối cùng",
                  "en": "Finality"
            },
            "desc": {
                  "vi": "Sau khi đủ xác nhận hoặc 2/3 stake ký, khối không thể đảo ngược.",
                  "en": "Once confirmed or signed by 2/3 stake, blocks cannot revert."
            }
      }
];
    const groups = [s1, s2, s3];
    return K.stepController(ctx, steps, function (i) { K.highlightGroup(groups, i); });
  };

  window.EXPLORE_SCENES["smart-contracts"] = function (ctx) {
    const svg = ctx.svg, L = ctx.lang, go = ctx.go;
    K.initStage(svg);
    K.header(svg, L === "en" ? "Smart Contracts & Layer 2" : "Smart Contract & Layer 2", L === "en" ? "Deterministic state machines, gas metering, and Rollup scaling" : "M\u00e1y tr\u1ea1ng th\u00e1i t\u1ea5t \u0111\u1ecbnh, ph\u00ed gas v\u00e0 m\u1edf r\u1ed9ng quy m\u00f4 b\u1eb1ng Rollups");
    const s1 = K.card(svg, 48, 134, 248, 360, {
      accent: "#10b981",
      badge: "STEP 01",
      title: L === "en" ? "EVM Execution" : "EVM & Gas",
      sub: "Bytecode t\u1ea5t \u0111\u1ecbnh",
      formula: "S' = \u03b4(S, tx)"
    });
    K.block(svg, "automata-fsm", 102, 256, 140, 118, { label: "EVM" });
    K.mathPill(svg, 172, 428, 208, "Deterministic", { accent: "#10b981" });
    const s2 = K.card(svg, 356, 134, 248, 360, {
      accent: "#2563eb",
      badge: "STEP 02",
      title: L === "en" ? "L2 Batching" : "Gom l\u00f4 Layer 2",
      sub: "N\u00e9n giao d\u1ecbch",
      formula: "N txs \u2192 1 batch"
    });
    K.block(svg, "container-pod", 410, 256, 140, 118, { label: "Rollup" });
    K.mathPill(svg, 480, 428, 208, "High TPS", { accent: "#2563eb" });
    const s3 = K.card(svg, 664, 134, 248, 360, {
      accent: "#7c3aed",
      badge: "STEP 03",
      title: L === "en" ? "L1 Settlement" : "Ch\u1ee9ng minh L1",
      sub: "Fraud / ZK proof",
      formula: "Verify(\u03c0) = true"
    });
    K.block(svg, "lock-crypto", 718, 256, 140, 118, { label: "ZK / Proof" });
    K.mathPill(svg, 788, 428, 208, "L1 security", { accent: "#7c3aed" });
    K.connector(svg, [[296, 314], [356, 314]], { arrow: true, flow: true, color: "#10b981" });
    K.connector(svg, [[604, 314], [664, 314]], { arrow: true, flow: true, color: "#2563eb" });
    K.mathPill(svg, 480, 540, 560, "Rollups: execute off-chain, settle proof on L1", { accent: "#7c3aed" });
    const steps = [
      {
            "ch": "03",
            "title": {
                  "vi": "Thực thi",
                  "en": "Execute"
            },
            "desc": {
                  "vi": "Mọi nút chạy cùng bytecode và thu phí gas tương ứng từng opcode.",
                  "en": "Nodes execute identical bytecode metered per opcode."
            }
      },
      {
            "ch": "03",
            "title": {
                  "vi": "Gom lô L2",
                  "en": "Batching"
            },
            "desc": {
                  "vi": "Layer 2 xử lý nhanh off-chain rồi nén dữ liệu gửi về chuỗi chính.",
                  "en": "L2 executes fast off-chain and posts compressed batches to L1."
            }
      },
      {
            "ch": "03",
            "title": {
                  "vi": "Chốt L1",
                  "en": "Settlement"
            },
            "desc": {
                  "vi": "Bằng chứng toán học ZK hoặc cửa sổ phản biện bảo đảm tính đúng đắn.",
                  "en": "ZK validity proofs or fraud challenges guarantee correctness."
            }
      }
];
    const groups = [s1, s2, s3];
    return K.stepController(ctx, steps, function (i) { K.highlightGroup(groups, i); });
  };

  window.CourseExplorer.init({
    storageKey: "bc-explore-lang",
    brand: { vi: "Kh\u00e1m ph\u00e1 Blockchain", en: "Blockchain Explorer" },
    docTitle: { vi: "Kh\u00e1m ph\u00e1 Blockchain \u2014 Interactive Explorer", en: "Blockchain Explorer \u2014 Interactive Concept Map" },
    rootId: "overview"
  });
})();
