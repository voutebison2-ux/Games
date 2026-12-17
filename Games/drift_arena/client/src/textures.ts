export interface MaterialPatterns {
  asphaltDry: CanvasPattern;
  asphaltWet: CanvasPattern;
  concrete: CanvasPattern;
  gravel: CanvasPattern;
  grass: CanvasPattern;
  water: CanvasPattern;
  urbanDark: CanvasPattern;
  sand: CanvasPattern;
  tarmac: CanvasPattern;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTile(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Tile 2D context unavailable");
  draw(c, size);
  return canvas;
}

function createPatternSet(ctx: CanvasRenderingContext2D): MaterialPatterns {
  const asphaltDryTile = makeTile(128, (c, s) => {
    const rng = makeRng(101);
    c.fillStyle = "#222630";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = 24 + Math.floor(rng() * 34);
      c.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
      c.fillRect(rng() * s, rng() * s, 1 + rng() * 1.5, 1 + rng() * 1.5);
    }
    c.strokeStyle = "rgba(12, 14, 20, 0.35)";
    c.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      const x = rng() * s;
      const y = rng() * s;
      c.moveTo(x, y);
      c.lineTo(x + (rng() - 0.5) * 28, y + (rng() - 0.5) * 28);
      c.stroke();
    }
  });

  const asphaltWetTile = makeTile(128, (c, s) => {
    const rng = makeRng(202);
    c.fillStyle = "#151a24";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) {
      const px = rng() * s;
      const py = rng() * s;
      const r = 14 + rng() * 24;
      const grad = c.createRadialGradient(px, py, 2, px, py, r);
      grad.addColorStop(0, "rgba(72, 118, 175, 0.16)");
      grad.addColorStop(1, "rgba(21, 26, 36, 0)");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 550; i++) {
      const bright = rng() > 0.88;
      c.fillStyle = bright ? "rgba(186, 230, 253, 0.22)" : "rgba(10, 14, 22, 0.45)";
      c.fillRect(rng() * s, rng() * s, 1.4, 1.4);
    }
  });

  const concreteTile = makeTile(160, (c, s) => {
    const rng = makeRng(303);
    c.fillStyle = "#474d59";
    c.fillRect(0, 0, s, s);
    const step = s / 4;
    c.strokeStyle = "rgba(22, 26, 34, 0.45)";
    c.lineWidth = 1.5;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, s);
      c.moveTo(0, i * step);
      c.lineTo(s, i * step);
      c.stroke();
    }
    for (let i = 0; i < 650; i++) {
      const v = 58 + Math.floor(rng() * 32);
      c.fillStyle = `rgba(${v},${v + 3},${v + 8},0.35)`;
      c.fillRect(rng() * s, rng() * s, 2, 2);
    }
  });

  const gravelTile = makeTile(128, (c, s) => {
    const rng = makeRng(404);
    c.fillStyle = "#363331";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 750; i++) {
      const v = 38 + Math.floor(rng() * 52);
      c.fillStyle = `rgb(${v + 8},${v + 4},${v})`;
      c.beginPath();
      c.arc(rng() * s, rng() * s, 1 + rng() * 1.8, 0, Math.PI * 2);
      c.fill();
    }
  });

  const grassTile = makeTile(160, (c, s) => {
    const rng = makeRng(505);
    c.fillStyle = "#2b3d26";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 80; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const r = 8 + rng() * 18;
      c.fillStyle = rng() > 0.5 ? "rgba(58, 92, 48, 0.28)" : "rgba(24, 42, 22, 0.3)";
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(96, 134, 74, 0.22)" : "rgba(22, 36, 18, 0.3)";
      c.fillRect(rng() * s, rng() * s, 2, 4);
    }
  });

  const waterTile = makeTile(160, (c, s) => {
    const rng = makeRng(606);
    c.fillStyle = "#10283d";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 45; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const w = 18 + rng() * 34;
      c.strokeStyle = rng() > 0.35 ? "rgba(56, 189, 248, 0.14)" : "rgba(14, 165, 233, 0.1)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + w * 0.5, y - 3, x + w, y);
      c.stroke();
    }
  });

  const urbanDarkTile = makeTile(160, (c, s) => {
    const rng = makeRng(707);
    c.fillStyle = "#161924";
    c.fillRect(0, 0, s, s);
    const step = s / 4;
    c.strokeStyle = "rgba(56, 189, 248, 0.08)";
    c.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, s);
      c.moveTo(0, i * step);
      c.lineTo(s, i * step);
      c.stroke();
    }
    for (let i = 0; i < 350; i++) {
      const v = 24 + Math.floor(rng() * 20);
      c.fillStyle = `rgba(${v},${v + 4},${v + 14},0.45)`;
      c.fillRect(rng() * s, rng() * s, 2, 2);
    }
  });

  const sandTile = makeTile(160, (c, s) => {
    const rng = makeRng(808);
    c.fillStyle = "#6c5840";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 55; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const r = 10 + rng() * 22;
      c.fillStyle = rng() > 0.5 ? "rgba(180, 148, 106, 0.2)" : "rgba(86, 68, 48, 0.22)";
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = rng() > 0.5 ? "rgba(222, 194, 148, 0.24)" : "rgba(74, 56, 38, 0.28)";
      c.fillRect(rng() * s, rng() * s, 1.8, 1.8);
    }
  });

  const tarmacTile = makeTile(160, (c, s) => {
    const rng = makeRng(909);
    c.fillStyle = "#363c46";
    c.fillRect(0, 0, s, s);
    const step = s / 2;
    c.strokeStyle = "rgba(18, 22, 28, 0.55)";
    c.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * step, 0);
      c.lineTo(i * step, s);
      c.moveTo(0, i * step);
      c.lineTo(s, i * step);
      c.stroke();
    }
    for (let i = 0; i < 520; i++) {
      const v = 42 + Math.floor(rng() * 32);
      c.fillStyle = `rgba(${v},${v + 4},${v + 10},0.35)`;
      c.fillRect(rng() * s, rng() * s, 2, 2);
    }
  });

  const pat = (tile: HTMLCanvasElement): CanvasPattern => {
    const p = ctx.createPattern(tile, "repeat");
    if (!p) throw new Error("Failed to create CanvasPattern");
    return p;
  };

  return {
    asphaltDry: pat(asphaltDryTile),
    asphaltWet: pat(asphaltWetTile),
    concrete: pat(concreteTile),
    gravel: pat(gravelTile),
    grass: pat(grassTile),
    water: pat(waterTile),
    urbanDark: pat(urbanDarkTile),
    sand: pat(sandTile),
    tarmac: pat(tarmacTile)
  };
}

const CACHE = new WeakMap<CanvasRenderingContext2D, MaterialPatterns>();

export function getMaterialPatterns(ctx: CanvasRenderingContext2D): MaterialPatterns {
  const existing = CACHE.get(ctx);
  if (existing) return existing;
  const created = createPatternSet(ctx);
  CACHE.set(ctx, created);
  return created;
}
