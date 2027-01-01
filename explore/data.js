window.EXPLORE_CHAPTERS = {
  "01": {
    "vi": "Khối, Băm & Cây Merkle",
    "en": "Blocks, Hashing & Merkle Trees"
  },
  "02": {
    "vi": "Đồng thuận (PoW / PoS)",
    "en": "Consensus (PoW / PoS)"
  },
  "03": {
    "vi": "Smart Contract & Layer 2",
    "en": "Smart Contracts & Layer 2"
  }
};

window.EXPLORE_NODES = {
  "overview": {
    "id": "overview",
    "level": 1,
    "parent": null,
    "scene": "overview",
    "children": [
      "merkle-blocks",
      "consensus",
      "smart-contracts"
    ],
    "rel": [],
    "chapters": [
      "01",
      "02",
      "03"
    ],
    "title": {
      "vi": "Bản đồ kiến trúc Blockchain",
      "en": "Blockchain Architecture Map"
    },
    "lead": {
      "vi": "Từ hàm băm mật mã và cây Merkle qua cơ chế đồng thuận phi tập trung đến Smart Contract và Rollups.",
      "en": "From cryptographic hashes and Merkle trees through decentralized consensus to Smart Contracts and Rollups."
    },
    "what": {
      "vi": "Blockchain là sổ cái phân tán bất biến được đồng thuận giữa các nút không tin cậy lẫn nhau.",
      "en": "A blockchain is an immutable distributed ledger agreed upon by mutually untrusting nodes."
    },
    "how": {
      "vi": "Mỗi khối chứa băm khối trước và gốc Merkle của giao dịch: $$H_k = \\mathrm{SHA256}(\\text{prev}=H_{k-1} \\| \\text{merkle} \\| \\text{nonce})$$",
      "en": "Each block commits to the previous hash and transaction Merkle root: $$H_k = \\mathrm{SHA256}(\\text{prev}=H_{k-1} \\| \\text{merkle} \\| \\text{nonce})$$"
    },
    "why": {
      "vi": "Ngăn chi tiêu kép (double-spending) và cho phép thực thi hợp đồng minh bạch không cần trung gian.",
      "en": "Prevents double-spending and enables transparent, trust-minimized execution."
    },
    "specs": [
      [
        {
          "vi": "Toàn vẹn",
          "en": "Integrity"
        },
        "SHA-256 / Keccak-256 + Merkle Tree"
      ],
      [
        {
          "vi": "Chữ ký ví",
          "en": "Signatures"
        },
        "ECDSA (secp256k1) / Ed25519"
      ],
      [
        {
          "vi": "Đồng thuận",
          "en": "Consensus"
        },
        "Proof of Work, Proof of Stake (BFT)"
      ]
    ],
    "fact": {
      "vi": "Mở ↗ Interactive Labs để thử nghiệm trực quan SHA-256 và giao thức đồng thuận phân tán.",
      "en": "Open ↗ Interactive Labs to play with SHA-256 and distributed consensus simulations."
    }
  },
  "merkle-blocks": {
    "id": "merkle-blocks",
    "level": 2,
    "parent": "overview",
    "scene": "merkle-blocks",
    "children": [],
    "rel": [
      "consensus",
      "smart-contracts"
    ],
    "chapters": [
      "01"
    ],
    "title": {
      "vi": "Cấu trúc Khối & Cây Merkle",
      "en": "Block Structure & Merkle Trees"
    },
    "lead": {
      "vi": "Cây Merkle cho phép light client xác minh một giao dịch thuộc khối chỉ với $O(\\log n)$ mã băm.",
      "en": "Merkle trees let light clients verify transaction inclusion with just $O(\\log n)$ hashes."
    },
    "what": {
      "vi": "Mỗi giao dịch được ký bằng khóa bí mật ví, sau đó gom cặp băm lên thành Merkle root nằm trong header khối.",
      "en": "Signed transactions are paired and hashed bottom-up into a single Merkle root in the block header."
    },
    "how": {
      "vi": "Với $N$ giao dịch, kích thước bằng chứng Merkle chỉ cần: $$|\\text{Proof}| = \\lceil \\log_2 N \\rceil \\text{ hashes}$$",
      "en": "For $N$ transactions, Merkle proof size is just: $$|\\text{Proof}| = \\lceil \\log_2 N \\rceil \\text{ hashes}$$"
    },
    "why": {
      "vi": "Nền tảng bất biến dữ liệu và đồng bộ nhanh cho ví nhẹ (SPV).",
      "en": "Provides tamper-evidence and lightweight verification for SPV wallets."
    },
    "specs": [
      [
        {
          "vi": "Băm khối",
          "en": "Block hash"
        },
        "SHA-256d (Bitcoin), Keccak-256 (Ethereum)"
      ],
      [
        {
          "vi": "Chữ ký",
          "en": "Signature"
        },
        "ECDSA trên secp256k1"
      ]
    ],
    "fact": {
      "vi": "Với 1.000.000 giao dịch, bằng chứng Merkle chỉ cần 20 giá trị băm (640 byte) thay vì tải cả khối.",
      "en": "For 1,000,000 transactions, a Merkle proof needs only 20 hashes (640 bytes)."
    }
  },
  "consensus": {
    "id": "consensus",
    "level": 2,
    "parent": "overview",
    "scene": "consensus",
    "children": [],
    "rel": [
      "merkle-blocks",
      "smart-contracts"
    ],
    "chapters": [
      "02"
    ],
    "title": {
      "vi": "Mạng P2P & Đồng thuận",
      "en": "P2P Network & Consensus"
    },
    "lead": {
      "vi": "Ngăn tấn công Sybil trên mạng mở bằng chi phí vật lý (PoW) hoặc tài sản đặt cọc (PoS).",
      "en": "Defends open P2P networks against Sybil attacks via energy (PoW) or stake (PoS)."
    },
    "what": {
      "vi": "Các node trao đổi giao dịch qua giao thức Gossip và thống nhất thứ tự khối mới bất chấp nút độc hại.",
      "en": "Nodes broadcast transactions via gossip and agree on block ordering despite Byzantine faults."
    },
    "how": {
      "vi": "BFT truyền thống an toàn khi số nút ác ý $f$ thỏa: $$N \\ge 3f + 1$$",
      "en": "Classical BFT consensus remains safe while Byzantine faults $f$ satisfy: $$N \\ge 3f + 1$$"
    },
    "why": {
      "vi": "Đảm bảo mọi nút trung thực đều nhìn thấy cùng một lịch sử giao dịch duy nhất.",
      "en": "Ensures all honest nodes converge on one canonical transaction history."
    },
    "specs": [
      [
        {
          "vi": "Proof of Work",
          "en": "PoW"
        },
        "Tìm nonce sao cho băm nhỏ hơn target"
      ],
      [
        {
          "vi": "Proof of Stake",
          "en": "PoS"
        },
        "Validator ký xác nhận, phạt slashing"
      ]
    ],
    "fact": {
      "vi": "Ethereum chuyển từ PoW sang PoS giúp giảm hơn 99% điện năng tiêu thụ.",
      "en": "Ethereum's shift to PoS reduced energy consumption by over 99%."
    }
  },
  "smart-contracts": {
    "id": "smart-contracts",
    "level": 2,
    "parent": "overview",
    "scene": "smart-contracts",
    "children": [],
    "rel": [
      "merkle-blocks",
      "consensus"
    ],
    "chapters": [
      "03"
    ],
    "title": {
      "vi": "Smart Contract & Layer 2",
      "en": "Smart Contracts & Layer 2"
    },
    "lead": {
      "vi": "Smart contract chạy tất định trên mọi nút; Layer 2 Rollups tăng thông lượng gấp hàng chục lần.",
      "en": "Smart contracts run deterministically across nodes; Layer 2 Rollups scale throughput dramatically."
    },
    "what": {
      "vi": "EVM giới hạn chi phí tính toán bằng `gas` để tránh vòng lặp vô hạn; Rollups nén hàng nghìn giao dịch gửi lên Layer 1.",
      "en": "EVM meters compute with `gas` to prevent infinite loops; Rollups batch thousands of transactions onto L1."
    },
    "how": {
      "vi": "Chuyển đổi trạng thái toàn cục: $$S_{t+1} = \\delta(S_t, \\text{tx}),\\quad \\text{fee} = \\text{gasUsed} \\times \\text{gasPrice}$$",
      "en": "Global state transition: $$S_{t+1} = \\delta(S_t, \\text{tx}),\\quad \\text{fee} = \\text{gasUsed} \\times \\text{gasPrice}$$"
    },
    "why": {
      "vi": "Giảm mạnh phí giao dịch mà vẫn thừa hưởng độ bảo mật của mạng gốc Layer 1.",
      "en": "Slashes fees while inheriting the security guarantees of Layer 1."
    },
    "specs": [
      [
        {
          "vi": "Optimistic Rollup",
          "en": "Optimistic"
        },
        "Chứng minh gian lận (fraud proof)"
      ],
      [
        {
          "vi": "ZK Rollup",
          "en": "ZK Rollup"
        },
        "Chứng minh hợp lệ (validity proof)"
      ]
    ],
    "fact": {
      "vi": "ZK-SNARK/STARK cho phép kiểm chứng một tính toán lớn chỉ trong vài mili-giây mà không lộ dữ liệu đầu vào.",
      "en": "ZK-SNARKs/STARKs verify massive off-chain computations in milliseconds without exposing private inputs."
    }
  }
};
