import * as THREE from "three";

export interface WorldTextures {
  roadDry: THREE.CanvasTexture;
  roadWet: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  gravel: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  tarmac: THREE.CanvasTexture;
  urbanDark: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  facades: {
    brick: THREE.CanvasTexture;
    glass: THREE.CanvasTexture;
    chinatown: THREE.CanvasTexture;
    casino: THREE.CanvasTexture;
    container: THREE.CanvasTexture;
    terminal: THREE.CanvasTexture;
    cliff: THREE.CanvasTexture;
  };
  emissives: {
    windows: THREE.CanvasTexture;
    neon: THREE.CanvasTexture;
    chinatown: THREE.CanvasTexture;
  };
  roofs: {
    concrete: THREE.CanvasTexture;
    helipad: THREE.CanvasTexture;
    container: THREE.CanvasTexture;
  };
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTex(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D context unavailable");
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawRoadTexture(c: CanvasRenderingContext2D, w: number, h: number, wet: boolean): void {
  const rng = makeRng(wet ? 881 : 771);
  // Base asphalt (u = across road width 0..1, v = along road length)
  c.fillStyle = wet ? "#161b24" : "#2b303a";
  c.fillRect(0, 0, w, h);

  // Subtle tire wear lanes
  c.fillStyle = wet ? "rgba(10, 14, 20, 0.35)" : "rgba(22, 26, 34, 0.3)";
  c.fillRect(w * 0.16, 0, w * 0.24, h);
  c.fillRect(w * 0.6, 0, w * 0.24, h);

  if (wet) {
    for (let i = 0; i < 18; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const r = 18 + rng() * 34;
      const g = c.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, "rgba(110, 165, 225, 0.22)");
      g.addColorStop(1, "rgba(22, 27, 36, 0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }
  }

  for (let i = 0; i < 1800; i++) {
    const v = wet ? 18 + Math.floor(rng() * 24) : 34 + Math.floor(rng() * 30);
    c.fillStyle = wet && rng() > 0.9 ? "rgba(186,230,253,0.22)" : `rgb(${v},${v + 2},${v + 6})`;
    c.fillRect(rng() * w, rng() * h, 1.5, 1.5);
  }

  // Crisp edge shoulder lines
  c.fillStyle = "rgba(241, 245, 249, 0.72)";
  c.fillRect(w * 0.03, 0, w * 0.018, h);
  c.fillRect(w * 0.952, 0, w * 0.018, h);

  // Dashed yellow/amber GTA centerline
  c.fillStyle = "#facc15";
  c.fillRect(w * 0.488, h * 0.08, w * 0.024, h * 0.34);
  c.fillRect(w * 0.488, h * 0.58, w * 0.024, h * 0.34);
}

function drawGtaBrickFacade(c: CanvasRenderingContext2D, w: number, h: number): void {
  const rng = makeRng(1997);
  // Warm ochre/terracotta GTA brickwork piers
  c.fillStyle = "#8a5a2b";
  c.fillRect(0, 0, w, h);
  const brickH = 8;
  const brickW = 16;
  for (let y = 0; y < h; y += brickH) {
    const off = (Math.floor(y / brickH) % 2) * (brickW * 0.5);
    for (let x = -brickW; x < w + brickW; x += brickW) {
      const shade = 0.84 + rng() * 0.3;
      const r = Math.min(255, Math.round(145 * shade));
      const g = Math.min(255, Math.round(92 * shade));
      const b = Math.min(255, Math.round(42 * shade));
      c.fillStyle = `rgb(${r},${g},${b})`;
      c.fillRect(x + off + 1, y + 1, brickW - 2, brickH - 2);
    }
  }

  // 4 columns x 4 floors of multi-pane reflective GTA windows
  const cols = 4;
  const rows = 4;
  const cellW = w / cols;
  const cellH = h / rows;
  for (let r = 0; r < rows; r++) {
    // Floor slab ledge shadow
    c.fillStyle = "rgba(24, 16, 10, 0.55)";
    c.fillRect(0, r * cellH, w, 5);
    c.fillStyle = "#d6b88d";
    c.fillRect(0, r * cellH + 5, w, 3);

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + 9;
      const wy = r * cellH + 12;
      const ww = cellW - 18;
      const wh = cellH - 20;

      // Dark window frame
      c.fillStyle = "#181d26";
      c.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      // Diagonal cyan/sky glass gradient inside frame
      const grad = c.createLinearGradient(wx, wy, wx + ww, wy + wh);
      grad.addColorStop(0, "#1e3a4c");
      grad.addColorStop(0.5, "#67e8f9");
      grad.addColorStop(0.85, "#0f293a");
      grad.addColorStop(1, "#38bdf8");
      c.fillStyle = grad;
      c.fillRect(wx, wy, ww, wh);

      // Mullion crossbars
      c.fillStyle = "#11161f";
      c.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
      c.fillRect(wx, wy + wh * 0.45 - 1.5, ww, 3);
      // Bright sill
      c.fillStyle = "#e2c89c";
      c.fillRect(wx - 3, wy + wh + 1, ww + 6, 3);
    }
  }
}

export function createWorldTextures(): WorldTextures {
  const roadDry = makeTex(256, 256, (c, w, h) => drawRoadTexture(c, w, h, false), true, 1, 1);
  const roadWet = makeTex(256, 256, (c, w, h) => drawRoadTexture(c, w, h, true), true, 1, 1);

  const sidewalk = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(303);
    c.fillStyle = "#9da39a";
    c.fillRect(0, 0, w, h);
    const step = w / 4;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const v = 148 + Math.floor(rng() * 18);
        c.fillStyle = `rgb(${v},${v + 2},${v - 6})`;
        c.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      }
    }
    c.strokeStyle = "rgba(42, 46, 44, 0.55)";
    c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, h);
      c.moveTo(0, i * step);
      c.lineTo(w, i * step);
      c.stroke();
    }
    for (let i = 0; i < 600; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 1, 1);

  const gravel = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(404);
    c.fillStyle = "#3f3b38";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = 42 + Math.floor(rng() * 58);
      c.fillStyle = `rgb(${v + 8},${v + 4},${v})`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 1, 1);

  const grass = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(505);
    c.fillStyle = "#2b4528";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(64, 112, 54, 0.28)" : "rgba(22, 42, 20, 0.3)";
      c.beginPath();
      c.arc(rng() * w, rng() * h, 10 + rng() * 24, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 800; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(104, 152, 82, 0.24)" : "rgba(20, 38, 18, 0.28)";
      c.fillRect(rng() * w, rng() * h, 2, 5);
    }
  }, true, 24, 24);

  const water = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(606);
    c.fillStyle = "#0f2942";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 24 + rng() * 44;
      c.strokeStyle = rng() > 0.3 ? "rgba(56, 189, 248, 0.18)" : "rgba(125, 211, 252, 0.12)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + len * 0.5, y - 4, x + len, y);
      c.stroke();
    }
  }, true, 26, 26);

  const sand = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(808);
    c.fillStyle = "#7a6347";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(196, 162, 118, 0.22)" : "rgba(92, 74, 52, 0.22)";
      c.beginPath();
      c.arc(rng() * w, rng() * h, 14 + rng() * 26, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(232, 204, 158, 0.22)" : "rgba(76, 58, 40, 0.26)";
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 24, 24);

  const tarmac = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(909);
    c.fillStyle = "#3b424d";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(18, 22, 28, 0.55)";
    c.lineWidth = 2;
    const step = w / 2;
    for (let i = 0; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, h);
      c.moveTo(0, i * step);
      c.lineTo(w, i * step);
      c.stroke();
    }
    for (let i = 0; i < 800; i++) {
      const v = 46 + Math.floor(rng() * 32);
      c.fillStyle = `rgba(${v},${v + 4},${v + 10},0.35)`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 26, 26);

  const urbanDark = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(707);
    c.fillStyle = "#181c28";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(56, 189, 248, 0.12)";
    c.lineWidth = 1.5;
    const step = w / 4;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, h);
      c.moveTo(0, i * step);
      c.lineTo(w, i * step);
      c.stroke();
    }
    for (let i = 0; i < 600; i++) {
      const v = 26 + Math.floor(rng() * 22);
      c.fillStyle = `rgba(${v},${v + 4},${v + 14},0.45)`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 28, 28);

  const concrete = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(1111);
    c.fillStyle = "#525866";
    c.fillRect(0, 0, w, h);
    const step = w / 4;
    c.strokeStyle = "rgba(24, 28, 36, 0.5)";
    c.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, h);
      c.moveTo(0, i * step);
      c.lineTo(w, i * step);
      c.stroke();
    }
    for (let i = 0; i < 900; i++) {
      const v = 64 + Math.floor(rng() * 36);
      c.fillStyle = `rgba(${v},${v + 3},${v + 8},0.35)`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 26, 26);

  const brick = makeTex(256, 256, drawGtaBrickFacade, true, 1, 1);

  const glass = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#1c2636";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 5;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = "#2b374b";
      c.fillRect(0, r * ch, w, 5);
      for (let col = 0; col < cols; col++) {
        const g = c.createLinearGradient(col * cw, r * ch, (col + 1) * cw, (r + 1) * ch);
        g.addColorStop(0, "#1e3a5f");
        g.addColorStop(0.55, "#38bdf8");
        g.addColorStop(1, "#0f172a");
        c.fillStyle = g;
        c.fillRect(col * cw + 5, r * ch + 7, cw - 10, ch - 11);
      }
    }
  }, true, 1, 1);

  const chinatown = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#5c1722";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = "#d97706";
      c.fillRect(0, r * ch, w, 6);
      for (let col = 0; col < cols; col++) {
        c.fillStyle = "#111827";
        c.fillRect(col * cw + 8, r * ch + 10, cw - 16, ch - 18);
        c.fillStyle = r === 0 ? "#fb7185" : "#fde047";
        c.fillRect(col * cw + 12, r * ch + 14, cw - 24, ch - 26);
      }
    }
  }, true, 1, 1);

  const casino = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#2d1942";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 5;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = "#eab308";
      c.fillRect(0, r * ch, w, 4);
      for (let col = 0; col < cols; col++) {
        c.fillStyle = col % 2 === 0 ? "#f43f5e" : "#2dd4bf";
        c.fillRect(col * cw + 7, r * ch + 8, cw - 14, ch - 14);
        c.fillStyle = "#1e1b4b";
        c.fillRect(col * cw + 11, r * ch + 12, cw - 22, ch - 22);
      }
    }
  }, true, 1, 1);

  const container = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#b45309";
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      c.fillStyle = "rgba(0,0,0,0.24)";
      c.fillRect(x, 0, 6, h);
      c.fillStyle = "rgba(255,255,255,0.12)";
      c.fillRect(x + 6, 0, 4, h);
    }
    c.fillStyle = "rgba(15, 23, 42, 0.45)";
    c.fillRect(0, 0, w, 10);
    c.fillRect(0, h - 10, w, 10);
  }, true, 1, 1);

  const terminal = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#475569";
    c.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) {
      const y = r * (h / 3) + 12;
      c.fillStyle = "#0ea5e9";
      c.fillRect(8, y, w - 16, h / 3 - 26);
      c.fillStyle = "#94a3b8";
      for (let x = 0; x < w; x += 32) {
        c.fillRect(x, y, 4, h / 3 - 26);
      }
    }
  }, true, 1, 1);

  const cliff = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(555);
    c.fillStyle = "#6e3828";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = rng() > 0.5 ? "rgba(168, 92, 58, 0.45)" : "rgba(56, 26, 18, 0.4)";
      c.fillRect(0, y, w, 8 + rng() * 6);
    }
    for (let i = 0; i < 600; i++) {
      c.fillStyle = "rgba(24, 12, 8, 0.25)";
      c.fillRect(rng() * w, rng() * h, 3, 2);
    }
  }, true, 1, 1);

  const windowsEmissive = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(2026);
    c.fillStyle = "#000000";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (rng() < 0.28) continue;
        c.fillStyle = rng() > 0.3 ? "#fde68a" : "#7dd3fc";
        c.fillRect(col * cw + 12, r * ch + 15, cw - 24, ch - 24);
      }
    }
  }, true, 1, 1);

  const neonEmissive = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(3030);
    c.fillStyle = "#000000";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 5;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (rng() < 0.2) continue;
        c.fillStyle = (r + col) % 2 === 0 ? "#e879f9" : "#38bdf8";
        c.fillRect(col * cw + 11, r * ch + 12, cw - 22, ch - 22);
      }
    }
  }, true, 1, 1);

  const chinatownEmissive = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#000000";
    c.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        c.fillStyle = r === 0 ? "#fb7185" : "#fde047";
        c.fillRect(col * cw + 13, r * ch + 15, cw - 26, ch - 28);
      }
    }
  }, true, 1, 1);

  const roofConcrete = makeTex(256, 256, (c, w, h) => {
    const rng = makeRng(901);
    c.fillStyle = "#4b5260";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(18, 22, 28, 0.45)";
    c.lineWidth = 6;
    c.strokeRect(4, 4, w - 8, h - 8);
    // HVAC boxes
    c.fillStyle = "#64748b";
    c.fillRect(42, 48, 52, 40);
    c.fillRect(156, 148, 48, 44);
    c.strokeStyle = "rgba(15, 23, 42, 0.5)";
    c.lineWidth = 2;
    c.strokeRect(42, 48, 52, 40);
    c.strokeRect(156, 148, 48, 44);
    for (let i = 0; i < 400; i++) {
      c.fillStyle = "rgba(0,0,0,0.08)";
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true, 1, 1);

  const roofHelipad = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#3f4654";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#facc15";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(w / 2, h / 2, 82, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#f8fafc";
    c.fillRect(w / 2 - 34, h / 2 - 44, 16, 88);
    c.fillRect(w / 2 + 18, h / 2 - 44, 16, 88);
    c.fillRect(w / 2 - 34, h / 2 - 8, 68, 16);
  }, true, 1, 1);

  const roofContainer = makeTex(256, 256, (c, w, h) => {
    c.fillStyle = "#9a3412";
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 14) {
      c.fillStyle = "rgba(0,0,0,0.22)";
      c.fillRect(x, 0, 5, h);
    }
  }, true, 1, 1);

  return {
    roadDry,
    roadWet,
    sidewalk,
    gravel,
    grass,
    water,
    sand,
    tarmac,
    urbanDark,
    concrete,
    facades: {
      brick,
      glass,
      chinatown,
      casino,
      container,
      terminal,
      cliff
    },
    emissives: {
      windows: windowsEmissive,
      neon: neonEmissive,
      chinatown: chinatownEmissive
    },
    roofs: {
      concrete: roofConcrete,
      helipad: roofHelipad,
      container: roofContainer
    }
  };
}
