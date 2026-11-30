window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  const TOWER_SPRITES = {
  "GUARD": {
    "palette": {
      ".": null,
      "H": "#475569",
      "h": "#94a3b8",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "U": "#334155",
      "u": "#475569",
      "G": "#64748b",
      "g": "#cbd5e1",
      "B": "#1e293b"
    },
    "grid": [
      ".....HHHHHH.....",
      "....HhhhhhhH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "....HSE..ESH....",
      "....SSSSSSSS....",
      ".....UUUUUU.....",
      "...UUUuuuuUUU...",
      "..UUUuuUUuuGGGg.",
      "..UU.UUUUuuGGGg.",
      ".....UUUUUU.....",
      ".....UU..UU.....",
      ".....UU..UU.....",
      "....BBB..BBB....",
      "...BBBB..BBBB...",
      "................"
    ]
  },
  "ARCHER": {
    "palette": {
      ".": null,
      "C": "#15803d",
      "c": "#22c55e",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "W": "#92400e",
      "A": "#fde047",
      "B": "#3f2e1d",
      "L": "#166534"
    },
    "grid": [
      ".....CCCCCC.....",
      "....CccccccC....",
      "...CCccccccCC...",
      "...CCSSSSSSCC...",
      "....CSE..ESC..W.",
      "....SSSSSSSS.W.W",
      "....CCCCCCCC.W.A",
      "...CCLLCCLLCCAAA",
      "..CCCLLLLLLCCW.A",
      "..CC.CCCCCC..W.W",
      ".....CCCCCC...W.",
      ".....BB..BB.....",
      ".....BB..BB.....",
      "....BBB..BBB....",
      "...BBBB..BBBB...",
      "................"
    ]
  },
  "ENGINEER": {
    "palette": {
      ".": null,
      "Y": "#facc15",
      "y": "#ca8a04",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "M": "#64748b",
      "m": "#94a3b8",
      "D": "#334155",
      "O": "#f97316"
    },
    "grid": [
      "....YYYYYYYY....",
      "...YyyyyyyyyY...",
      "...YYYYYYYYYY...",
      "....SSSSSSSS....",
      "....SE....ES....",
      ".....SSSSSS.....",
      "...DDDDDDDDDD...",
      "..DDDMMMMMMMOO..",
      "..DDMMmmmmMMOO..",
      "..DD.DDDDDDMM...",
      ".....DDDDDD.....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...DDDD..DDDD...",
      "................",
      "................"
    ]
  },
  "CRYO_MAGE": {
    "palette": {
      ".": null,
      "I": "#38bdf8",
      "i": "#bae6fd",
      "R": "#1d4ed8",
      "r": "#2563eb",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "W": "#78350f",
      "C": "#e0f2fe"
    },
    "grid": [
      ".......II.......",
      "......IiiI......",
      ".....IiiiiI.....",
      "....IIIIIIII....",
      "...RRSSSSSS..C..",
      "....RSE..ES.CiC.",
      ".....SSSSSS.CCC.",
      "...RRRRRRRR..W..",
      "..RRRrrrrRRR.W..",
      "..RRrrrrrrRRRW..",
      "...RRRRRRRR..W..",
      "....RRRRRR...W..",
      "....II..II...W..",
      "...III..III.....",
      "................",
      "................"
    ]
  },
  "MORTAR_SQUAD": {
    "palette": {
      ".": null,
      "G": "#3f6212",
      "g": "#65a30d",
      "M": "#475569",
      "m": "#94a3b8",
      "D": "#1e293b",
      "F": "#f97316",
      "Y": "#fde047"
    },
    "grid": [
      "...........FY...",
      "..........MMFY..",
      ".........MMmMF..",
      "........MMmMM...",
      "..GGGG.MMmMM....",
      ".GggggGMMmM.....",
      "..GGGGMMMM......",
      "..DDDDMMMM......",
      ".DDDDDDDDDD.....",
      ".DDmmmmmmDD.....",
      "DDDDDDDDDDDD....",
      ".DDD....DDD.....",
      "DDDD....DDDD....",
      "................",
      "................",
      "................"
    ]
  },
  "QUARTERMASTER": {
    "palette": {
      ".": null,
      "K": "#1e3a8a",
      "k": "#3b82f6",
      "G": "#facc15",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "C": "#10b981",
      "c": "#34d399",
      "B": "#0f172a"
    },
    "grid": [
      "....KKKKKKKK....",
      "...KKkGGGGkKK...",
      "...KKKKKKKKKK...",
      "....SSSSSSSS....",
      "....SE....ES....",
      ".....SSSSSS.....",
      "...KKKKKKKKCC...",
      "..KKKkkGGkKCcC..",
      "..KKKkkGGkKCCC..",
      "..KK.KKKKKKCC...",
      ".....KKKKKK.....",
      ".....BB..BB.....",
      ".....BB..BB.....",
      "....BBB..BBB....",
      "................",
      "................"
    ]
  },
  "TESLA_COIL": {
    "palette": {
      ".": null,
      "C": "#67e8f9",
      "c": "#06b6d4",
      "M": "#94a3b8",
      "D": "#334155",
      "B": "#0f172a",
      "W": "#e0f2fe"
    },
    "grid": [
      ".....CWWWWC.....",
      "....CWccccWC....",
      "....CWcWWcWC....",
      ".....CWWWWC.....",
      "..C...MMMM...C..",
      "...C.MMMMMM.C...",
      ".....DDDDDD.....",
      "...CCMMMMMMCC...",
      ".....DDDDDD.....",
      "....MMMMMMMM....",
      "...DDDDDDDDDD...",
      "..BBBBBBBBBBBB..",
      "..BBCCCCCCCCBB..",
      ".BBBBBBBBBBBBBB.",
      "................",
      "................"
    ]
  },
  "RAIL_SNIPER": {
    "palette": {
      ".": null,
      "P": "#a855f7",
      "p": "#e9d5ff",
      "D": "#1e1b4b",
      "M": "#475569",
      "m": "#94a3b8",
      "C": "#22d3ee",
      "B": "#0f172a"
    },
    "grid": [
      "....DDDDDDDD....",
      "...DDPPPPPPDD...",
      "...DDpCCCCpDD...",
      "...DDPPPPPPDD...",
      "....DDDDDDDD....",
      ".....MMMMMM.....",
      "..DDMMMMMMMMCCCC",
      ".DDDMMmmmmMMCCCC",
      "..DDMMMMMMMMCCCC",
      "...DDDDDDDD.....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...BBBB..BBBB...",
      "................",
      "................",
      "................"
    ]
  },
  "AETHER_ALCHEMIST": {
    "palette": {
      ".": null,
      "G": "#22c55e",
      "g": "#86efac",
      "P": "#581c87",
      "p": "#7e22ce",
      "S": "#f3cfa4",
      "E": "#0f172a",
      "L": "#4ade80"
    },
    "grid": [
      ".....PPPPPP.....",
      "....PppppppP....",
      "...PPPPPPPPPP...",
      "..PPPPPPPPPPPP..",
      "....PSSSSSS..G..",
      "....PSE..ES.GgG.",
      ".....SSSSSS.GGG.",
      "...PPPPPPPP.GGG.",
      "..PPPppLLppP.G..",
      "..PPPppLLppP....",
      "...PPPPPPPP.....",
      "....PP..PP......",
      "...PPP..PPP.....",
      "................",
      "................",
      "................"
    ]
  },
  "RONALDO": {
    "palette": {
      ".": null,
      "H": "#1c1917",
      "h": "#44403c",
      "S": "#eab68a",
      "E": "#0f172a",
      "W": "#f8fafc",
      "G": "#facc15",
      "R": "#dc2626",
      "B": "#111827"
    },
    "grid": [
      "....HHHHHHHH....",
      "...HHhhhhhhHH...",
      "...HHHHHHHHHH...",
      "....SSSSSSSS....",
      "....SE....ES....",
      ".....SSSSSS.....",
      "...WWWWGGWWWW...",
      "..WWWWGGGGWWWW..",
      "..WW.WWGGWW.WWB.",
      "..W..WWGGWW.BWB.",
      ".....WWWWWW.WBW.",
      "....RRR..RRR....",
      "....WWW..WWW....",
      "...BBBB..BBBB...",
      "................",
      "................"
    ]
  },
  "ISHOWSPEED": {
    "palette": {
      ".": null,
      "H": "#111827",
      "h": "#334155",
      "D": "#5c3317",
      "W": "#ffffff",
      "E": "#090d16",
      "R": "#ef4444",
      "Y": "#facc15",
      "B": "#1e293b"
    },
    "grid": [
      "...HHHHHHHHHH...",
      "..HHhhDDDDhhHH..",
      "..HHDDDDDDDDHH..",
      "..HHDWEWWWEWDH..",
      "..HHDDDDDDDDHH..",
      "...HDDDWWDDDH...",
      "....DDDWWDDD....",
      "...RRRRRRRRRR...",
      "..RRRYYRRYYRRR..",
      "..RR.RRRRRR.RR..",
      ".....RRRRRR.....",
      "....BBB..BBB....",
      "....BBB..BBB....",
      "...RRRR..RRRR...",
      "................",
      "................"
    ]
  },
  "GIGACHAD": {
    "palette": {
      ".": null,
      "A": "#f8fafc",
      "H": "#1f2937",
      "S": "#9ca3af",
      "L": "#e5e7eb",
      "D": "#4b5563",
      "B": "#111827"
    },
    "grid": [
      "..AA.HHHHHH.AA..",
      ".A..HHHHHHHH..A.",
      "....HHHHHHHH....",
      "....SLLLLLLS....",
      "....SD.LL.DS....",
      "....SLLLLLLS....",
      "....SDDDDDDS....",
      "...BBBLLLLBBB...",
      "..BBBBLLLLBBBB..",
      "..BB.BBBBBB.BB..",
      ".....BBBBBB.....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...BBBB..BBBB...",
      "................",
      "................"
    ]
  },
  "CASEOH": {
    "palette": {
      ".": null,
      "R": "#ea580c",
      "r": "#fb923c",
      "S": "#f5cfa8",
      "E": "#0f172a",
      "O": "#f97316",
      "o": "#c2410c",
      "B": "#1e293b"
    },
    "grid": [
      "....RRRRRRRR....",
      "...RRrrrrrrRR...",
      "...RRSSSSSSRR...",
      "...RSE....ESR...",
      "...RRSSSSSSRR...",
      "..RRRRRRRRRRRR..",
      ".OOOOOOOOOOOOOO.",
      "OOoOOOOOOOOOOoOO",
      "OOoOOOOOOOOOOoOO",
      "OOOOOOOOOOOOOOOO",
      "OOoOOOOOOOOOOoOO",
      ".OOOOOOOOOOOOOO.",
      "..BBBB....BBBB..",
      ".BBBBB....BBBBB.",
      "................",
      "................"
    ]
  },
  "RICK_ASTLEY": {
    "palette": {
      ".": null,
      "H": "#d97706",
      "h": "#f59e0b",
      "S": "#f5cfa8",
      "E": "#0f172a",
      "T": "#d6c29f",
      "t": "#a8926e",
      "B": "#111827",
      "N": "#ff3b7f"
    },
    "grid": [
      "....HHHHHhh...NN",
      "...HHHHHHHHH..NN",
      "...HHHHHHHH...N.",
      "....SSSSSSSS..N.",
      "....SE....ES.NN.",
      ".....SSSSSS.....",
      "...TTTBBBBTTT...",
      "..TTTTBBBBTTTT..",
      "..TTtTBBBBTtTT..",
      "..TT.TBBBBT.TT..",
      "...TTTBBBBTTT...",
      "....TTT..TTT....",
      "....BBB..BBB....",
      "...BBBB..BBBB...",
      "................",
      "................"
    ]
  },
  "DOGE_MASTER": {
    "palette": {
      ".": null,
      "G": "#facc15",
      "D": "#d97706",
      "d": "#b45309",
      "W": "#fef3c7",
      "B": "#090d16",
      "C": "#22d3ee",
      "R": "#ef4444"
    },
    "grid": [
      "..GG..GGGG..GG..",
      "..DDGGddddGGDD..",
      "..DDDDDDDDDDDD..",
      ".DDDBBBBBBBBDDD.",
      ".DDDBCCBBCCBBDD.",
      ".DDDWWWWWWWWDDD.",
      "..DDWWBBBBWWDD..",
      "..GGWWWWWWWWGG..",
      ".GGGGRRRRRRGGGG.",
      ".GGGGGGGGGGGGGG.",
      "..GGGGGGGGGGGG..",
      "....DDD..DDD....",
      "...DDDD..DDDD...",
      "................",
      "................",
      "................"
    ]
  }
};
  const ENEMY_SPRITES = {
  "GOBLIN": {
    "palette": {
      ".": null,
      "G": "#22c55e",
      "g": "#15803d",
      "R": "#ef4444",
      "B": "#422006"
    },
    "grid": [
      "................",
      ".GG..GGGGGG..GG.",
      "..GGGGGGGGGGGG..",
      "...GGGRGGGRGG...",
      "...GGGGGGGGGG...",
      "....GGGGGGGG....",
      "...BBBBBBBBBB...",
      "..BBBBBBBBBBBB..",
      "...ggBBBBBBgg...",
      "....gg....gg....",
      "...ggg....ggg...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "BAT": {
    "palette": {
      ".": null,
      "P": "#7c3aed",
      "p": "#a78bfa",
      "R": "#facc15",
      "B": "#1e1b4b"
    },
    "grid": [
      "................",
      "................",
      ".....P....P.....",
      "..PP.PPPPPP.PP..",
      ".PPPpPPPPPPpPPP.",
      "PPPPPPPRRPPPPPPP",
      "PPpPPBBBBBBPPpPP",
      ".PP..BBBBBB..PP.",
      ".....PPPPPP.....",
      "......P..P......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "ORC": {
    "palette": {
      ".": null,
      "G": "#16a34a",
      "M": "#64748b",
      "D": "#334155",
      "W": "#f8fafc",
      "R": "#ef4444"
    },
    "grid": [
      "....MMMMMMMM....",
      "...MMGGGGGGMM...",
      "...GGRGGGGGRG...",
      "...GGWGGGGWGG...",
      "..DDDDDDDDDDDD..",
      ".DDDMMMMMMMMDDD.",
      ".DDDDDDDDDDDDDD.",
      "..GGGDDDDDDGGG..",
      "....DDD..DDD....",
      "...DDDD..DDDD...",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "GOLEM": {
    "palette": {
      ".": null,
      "M": "#94a3b8",
      "D": "#475569",
      "C": "#38bdf8",
      "B": "#1e293b"
    },
    "grid": [
      "...MMMMMMMMMM...",
      "..MMDDDDDDDDMM..",
      "..MDCCDDDDCCDM..",
      "..MMMMMMMMMMMM..",
      ".MMDDDDDDDDDDMM.",
      ".MMMMMMMMMMMMMM.",
      ".MMDDDDDDDDDDMM.",
      "..MMMMMMMMMMMM..",
      "...BBBB..BBBB...",
      "..BBBBB..BBBBB..",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "NECRO": {
    "palette": {
      ".": null,
      "P": "#581c87",
      "p": "#a855f7",
      "G": "#4ade80",
      "B": "#0f172a"
    },
    "grid": [
      ".....PPPPPP.....",
      "....PppppppP....",
      "...PPBBBBBBPP...",
      "...PBGPPPPGBP...",
      "....PPBBBBPP....",
      "...PPPPPPPPPP...",
      "..PPpPPPPPPpPP..",
      "..PPPPPPPPPPPP..",
      "...PPPPPPPPPP...",
      "....PP....PP....",
      "...PPP....PPP...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "MAGMA": {
    "palette": {
      ".": null,
      "O": "#f97316",
      "Y": "#fde047",
      "R": "#b91c1c",
      "D": "#292524"
    },
    "grid": [
      "...DD......DD...",
      "..DDDOOOOOODDD..",
      "..DDOYOOOOYODD..",
      "..DDROOOOOORDD..",
      ".DDDOOOOOOOODDD.",
      ".DDOOYOOOOYOODD.",
      ".DDDRRRRRRRRDDD.",
      "..DDDOOOOOODDD..",
      "...DDDD..DDDD...",
      "..DDDDD..DDDDD..",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "TITAN": {
    "palette": {
      ".": null,
      "C": "#38bdf8",
      "M": "#cbd5e1",
      "D": "#1e293b",
      "R": "#ef4444",
      "B": "#0f172a"
    },
    "grid": [
      "...CCCCCCCCCC...",
      "..CMMMMMMMMMMC..",
      "..CMDRRRRRRDMC..",
      "..CMMMMMMMMMMC..",
      ".DDMMMMMMMMMMDD.",
      ".DDMMMCCCCMMMDD.",
      ".DDMMMMMMMMMMDD.",
      "..DDDDDDDDDDDD..",
      "...BBBB..BBBB...",
      "..BBBBB..BBBBB..",
      "..BBBBB..BBBBB..",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  "EMPEROR": {
    "palette": {
      ".": null,
      "G": "#facc15",
      "M": "#ff3b7f",
      "P": "#581c87",
      "C": "#22d3ee",
      "B": "#090d16"
    },
    "grid": [
      "..G..GG..GG..G..",
      "..GGGGGGGGGGGG..",
      "...PMMMMMMMMP...",
      "..PMBCCMMCCBMP..",
      "..PPMMMMMMMMPP..",
      ".PPPMMGGGGMMPPP.",
      ".PPPPMMMMMMPPPP.",
      "..PPPMMMMMMPPP..",
      "...PPP....PPP...",
      "..PPPP....PPPP..",
      "..BBBB....BBBB..",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  }
};

  function prerender(spec, scale) {
    const h = spec.grid.length;
    const w = spec.grid[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = spec.grid[y];
      for (let x = 0; x < w; x++) {
        const col = spec.palette[row[x]];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    return canvas;
  }

  class SpriteBank {
    constructor() {
      this.towerCanvas = {};
      this.towerDataUrl = {};
      this.enemyCanvas = {};
      this.initialized = false;
    }

    init() {
      if (this.initialized) return;
      for (const [id, spec] of Object.entries(TOWER_SPRITES)) {
        const c = prerender(spec, 3); // 48x48 crisp pixel art
        this.towerCanvas[id] = c;
        this.towerDataUrl[id] = c.toDataURL();
      }
      for (const [id, spec] of Object.entries(ENEMY_SPRITES)) {
        const scale = (id === 'TITAN' || id === 'EMPEROR') ? 3 : 2;
        this.enemyCanvas[id] = prerender(spec, scale);
      }
      this.initialized = true;
    }

    getTowerCanvas(id) {
      this.init();
      return this.towerCanvas[id] || this.towerCanvas.GUARD;
    }

    getTowerUrl(id) {
      this.init();
      return this.towerDataUrl[id] || this.towerDataUrl.GUARD;
    }

    getEnemyCanvas(id) {
      this.init();
      return this.enemyCanvas[id] || this.enemyCanvas.GOBLIN;
    }
  }

  ns.sprites = new SpriteBank();
})(window.AetherV12);
