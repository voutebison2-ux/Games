import * as THREE from "three";
import { t } from "./i18n";
import { createWorldTextures, type WorldTextures } from "./textures3d";
import { sampleTerrainHeight } from "./tracks";
import type {
  BuildingDef,
  CarState,
  DriftEvent,
  GroundMaterial,
  Lang,
  MiniTurboTier,
  RaceTrack,
  RemotePeerState,
  ThemePalette,
  TimeOfDay,
  WeatherKind
} from "./types";

interface SmokeParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  maxLife: number;
  life: number;
  color: string;
}

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingCallout {
  x: number;
  y: number;
  z: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface ShockwaveRing {
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface PuddleSplash {
  x: number;
  z: number;
  r: number;
  life: number;
  maxLife: number;
}

interface FogPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  alpha: number;
}

interface WheelPair {
  lx: number;
  lz: number;
  rx: number;
  rz: number;
}

interface CarVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheels: [THREE.Mesh, THREE.Mesh];
  spoiler: THREE.Mesh;
  tailMat: THREE.MeshBasicMaterial;
  flameL: THREE.Mesh;
  flameR: THREE.Mesh;
  headLightCone: THREE.Mesh;
  spotLight: THREE.SpotLight;
  spotTarget: THREE.Object3D;
}

const TIER_COLORS: Record<MiniTurboTier, string> = {
  0: "#94a3b8",
  1: "#38bdf8",
  2: "#f59e0b",
  3: "#d946ef"
};

const BIOME_BG_COLOR: Record<GroundMaterial, string> = {
  concrete: "#525866",
  grass: "#2b4528",
  water: "#0f2942",
  urban_dark: "#181c28",
  sand: "#7a6347",
  tarmac: "#3b424d"
};

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function footprintCorners(x: number, y: number, w: number, h: number, rot: number): Array<{ x: number; y: number }> {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  return [
    { x: x + (-hw * ca - -hh * sa), y: y + (-hw * sa + -hh * ca) },
    { x: x + (hw * ca - -hh * sa), y: y + (hw * sa + -hh * ca) },
    { x: x + (hw * ca - hh * sa), y: y + (hw * sa + hh * ca) },
    { x: x + (-hw * ca - hh * sa), y: y + (-hw * sa + hh * ca) }
  ];
}

export function renderTrackPreviewCanvas(
  canvas: HTMLCanvasElement,
  track: RaceTrack,
  weather: WeatherKind,
  timeOfDay: TimeOfDay
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of track.points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = track.roadWidth + 240;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min(w / spanX, h / spanY);
  const worldCenterX = (minX + maxX) * 0.5;
  const worldCenterY = (minY + maxY) * 0.5;

  const toScreen = (wx: number, wy: number): { x: number; y: number } => ({
    x: w * 0.5 + (wx - worldCenterX) * scale,
    y: h * 0.5 + (wy - worldCenterY) * scale
  });

  // Biome backdrop
  ctx.fillStyle = BIOME_BG_COLOR[track.groundMaterial];
  ctx.fillRect(0, 0, w, h);

  // Subtle contour shading
  if (track.heightAmplitude >= 25) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    for (let gx = 0; gx < w; gx += 22) {
      for (let gy = 0; gy < h; gy += 22) {
        const wx = worldCenterX + (gx - w * 0.5) / scale;
        const wy = worldCenterY + (gy - h * 0.5) / scale;
        if (sampleTerrainHeight(track, wx, wy) > 12) {
          ctx.beginPath();
          ctx.arc(gx, gy, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Sidewalk & road ribbon
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < track.points.length; i++) {
    const sp = toScreen(track.points[i]!.x, track.points[i]!.y);
    if (i === 0) ctx.moveTo(sp.x, sp.y);
    else ctx.lineTo(sp.x, sp.y);
  }
  ctx.closePath();

  ctx.strokeStyle = "#9da39a";
  ctx.lineWidth = Math.max(7, (track.roadWidth + 70) * scale);
  ctx.stroke();

  ctx.strokeStyle = track.palette.curbA;
  ctx.lineWidth = Math.max(5.5, track.roadWidth * scale + 2.5);
  ctx.stroke();

  ctx.strokeStyle = weather === "rain" || weather === "storm" ? "#151a24" : "#272c36";
  ctx.lineWidth = Math.max(4, track.roadWidth * scale);
  ctx.stroke();

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Miniature 3D perspective buildings
  const sorted = [...track.buildings].sort((a, b) => {
    const da = (a.x - worldCenterX) * (a.x - worldCenterX) + (a.y - worldCenterY) * (a.y - worldCenterY);
    const db = (b.x - worldCenterX) * (b.x - worldCenterX) + (b.y - worldCenterY) * (b.y - worldCenterY);
    return db - da;
  });

  const cx = w * 0.5;
  const cy = h * 0.5;
  const ambient = timeOfDay === "day" ? 1.15 : timeOfDay === "sunset" ? 0.96 : 0.82;

  for (const b of sorted) {
    const base = footprintCorners(b.x, b.y, b.w, b.h, b.rot).map((p) => toScreen(p.x, p.y));
    const ext = 1 + b.height * 0.0011;
    const roof = base.map((p) => ({
      x: cx + (p.x - cx) * ext,
      y: cy + (p.y - cy) * ext
    }));

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.beginPath();
    ctx.moveTo(base[0]!.x + 2.5, base[0]!.y + 2.5);
    ctx.lineTo(base[1]!.x + 2.5, base[1]!.y + 2.5);
    ctx.lineTo(base[2]!.x + 2.5, base[2]!.y + 2.5);
    ctx.lineTo(base[3]!.x + 2.5, base[3]!.y + 2.5);
    ctx.closePath();
    ctx.fill();

    // Extruded walls
    for (let i = 0; i < 4; i++) {
      const p0 = base[i]!;
      const p1 = base[(i + 1) % 4]!;
      const nx = p1.y - p0.y;
      const ny = -(p1.x - p0.x);
      const toCx = cx - (p0.x + p1.x) * 0.5;
      const toCy = cy - (p0.y + p1.y) * 0.5;
      if (nx * toCx + ny * toCy <= 0) continue;

      const r0 = roof[i]!;
      const r1 = roof[(i + 1) % 4]!;
      ctx.fillStyle = shadeHex(b.style === "skyscraper" ? "#8a5a2b" : b.baseColor, 0.85 * ambient);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.lineTo(r0.x, r0.y);
      ctx.closePath();
      ctx.fill();
    }

    // Roof
    ctx.fillStyle = shadeHex(b.roofColor, ambient);
    ctx.beginPath();
    ctx.moveTo(roof[0]!.x, roof[0]!.y);
    ctx.lineTo(roof[1]!.x, roof[1]!.y);
    ctx.lineTo(roof[2]!.x, roof[2]!.y);
    ctx.lineTo(roof[3]!.x, roof[3]!.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle =
      timeOfDay === "night" || b.style === "neon_tower" || b.style === "casino"
        ? b.accentColor
        : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Time-of-Day & Weather atmospheric pass
  if (timeOfDay === "sunset") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "rgba(249, 115, 22, 0.2)");
    grad.addColorStop(1, "rgba(88, 28, 135, 0.24)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (timeOfDay === "night") {
    ctx.fillStyle = "rgba(8, 12, 30, 0.34)";
    ctx.fillRect(0, 0, w, h);
  }

  if (weather === "rain" || weather === "storm") {
    ctx.strokeStyle = "rgba(186, 230, 253, 0.44)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const rx = (i * 41) % w;
      const ry = (i * 27) % h;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 11);
    }
    ctx.stroke();
  } else if (weather === "fog") {
    ctx.fillStyle = "rgba(215, 225, 238, 0.25)";
    ctx.fillRect(0, 0, w, h);
  }
}

export class DriftRenderer {
  private container: HTMLElement;
  private webglRenderer: THREE.WebGLRenderer;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: WorldTextures;

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;

  private trackGroup: THREE.Group;
  private roadMat!: THREE.MeshStandardMaterial;
  private buildingMatCache: THREE.Material[] = [];
  private boostPadMeshes: THREE.Mesh[] = [];
  private clipZoneMeshes = new Map<string, { mesh: THREE.Mesh; baseColor: number }>();
  private clipFlashUntil = new Map<string, number>();

  private carVisuals = new Map<string, CarVisual>();
  private peerMeshes = new Map<string, THREE.Group>();

  // Ring-buffer 3D skid marks
  private readonly maxSkids = 2400;
  private skidWriteIdx = 0;
  private skidMesh!: THREE.Mesh;
  private skidPositions!: Float32Array;
  private skidColors!: Float32Array;
  private prevWheels = new Map<string, WheelPair>();

  private smoke: SmokeParticle[] = [];
  private sparks: SparkParticle[] = [];
  private callouts: FloatingCallout[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private splashes: PuddleSplash[] = [];
  private rainDrops: RainDrop[] = [];
  private fogPuffs: FogPuff[] = [];

  private camX = 0;
  private camZ = 0;
  private camHeight = 355;
  private shakeTime = 0;
  private shakeImpulse = 0;
  private turboPunch = 0;
  private lightningAlpha = 0;
  private nextLightningTimer = 5.5;
  private width = 1280;
  private height = 720;

  constructor(container: HTMLElement, track: RaceTrack) {
    this.container = container;

    this.webglRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.webglRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.webglRenderer.shadowMap.enabled = true;
    this.webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.webglRenderer.toneMappingExposure = 1.1;

    const glDom = this.webglRenderer.domElement;
    glDom.style.position = "absolute";
    glDom.style.inset = "0";
    glDom.style.width = "100%";
    glDom.style.height = "100%";
    glDom.style.zIndex = "0";
    this.container.appendChild(glDom);

    this.overlayCanvas = document.createElement("canvas");
    this.overlayCanvas.style.position = "absolute";
    this.overlayCanvas.style.inset = "0";
    this.overlayCanvas.style.width = "100%";
    this.overlayCanvas.style.height = "100%";
    this.overlayCanvas.style.pointerEvents = "none";
    this.overlayCanvas.style.zIndex = "1";
    this.container.appendChild(this.overlayCanvas);
    const oCtx = this.overlayCanvas.getContext("2d");
    if (!oCtx) throw new Error("Overlay 2D context unavailable");
    this.overlayCtx = oCtx;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#141923");
    this.camera = new THREE.PerspectiveCamera(54, 16 / 9, 10, 3600);

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 50;
    this.dirLight.shadow.camera.far = 2200;
    const d = 950;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.textures = createWorldTextures();
    this.trackGroup = new THREE.Group();
    this.scene.add(this.trackGroup);

    this.initSkidBuffer();
    this.initWeatherPools();
    this.resetTrackSurface(track);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.webglRenderer.setPixelRatio(dpr);
    this.webglRenderer.setSize(this.width, this.height, false);

    this.overlayCanvas.width = Math.floor(this.width * dpr);
    this.overlayCanvas.height = Math.floor(this.height * dpr);
    this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  private initWeatherPools(): void {
    this.rainDrops = [];
    for (let i = 0; i < 120; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        len: 16 + Math.random() * 20,
        speed: 1.45 + Math.random() * 0.9
      });
    }
    this.fogPuffs = [];
    for (let i = 0; i < 18; i++) {
      this.fogPuffs.push({
        x: Math.random(),
        y: Math.random(),
        r: 140 + Math.random() * 190,
        vx: (Math.random() - 0.5) * 0.03,
        alpha: 0.08 + Math.random() * 0.09
      });
    }
  }

  private initSkidBuffer(): void {
    const vertCount = this.maxSkids * 4;
    const idxCount = this.maxSkids * 6;
    this.skidPositions = new Float32Array(vertCount * 3);
    this.skidColors = new Float32Array(vertCount * 3);
    const indices = new Uint32Array(idxCount);
    for (let i = 0; i < this.maxSkids; i++) {
      const v = i * 4;
      const o = i * 6;
      indices[o] = v;
      indices[o + 1] = v + 1;
      indices[o + 2] = v + 2;
      indices[o + 3] = v;
      indices[o + 4] = v + 2;
      indices[o + 5] = v + 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.skidPositions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.skidColors, 3));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.skidMesh = new THREE.Mesh(geo, mat);
    this.skidMesh.frustumCulled = false;
    this.scene.add(this.skidMesh);
  }

  private stampSkidQuad(x1: number, z1: number, x2: number, z2: number, y: number, r: number, g: number, b: number): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const nx = (-dz / len) * 2.3;
    const nz = (dx / len) * 2.3;

    const base = this.skidWriteIdx * 4 * 3;
    const p = this.skidPositions;
    p[base] = x1 - nx;
    p[base + 1] = y;
    p[base + 2] = z1 - nz;
    p[base + 3] = x1 + nx;
    p[base + 4] = y;
    p[base + 5] = z1 + nz;
    p[base + 6] = x2 + nx;
    p[base + 7] = y;
    p[base + 8] = z2 + nz;
    p[base + 9] = x2 - nx;
    p[base + 10] = y;
    p[base + 11] = z2 - nz;

    const c = this.skidColors;
    for (let k = 0; k < 4; k++) {
      c[base + k * 3] = r;
      c[base + k * 3 + 1] = g;
      c[base + k * 3 + 2] = b;
    }

    this.skidWriteIdx = (this.skidWriteIdx + 1) % this.maxSkids;
    const posAttr = this.skidMesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const colAttr = this.skidMesh.geometry.getAttribute("color") as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  resetTrackSurface(track: RaceTrack): void {
    // Clear previous track meshes & cloned textures
    while (this.trackGroup.children.length > 0) {
      const child = this.trackGroup.children[0]!;
      this.trackGroup.remove(child);
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            const std = m as THREE.MeshStandardMaterial;
            if (std.map && this.buildingMatCache.includes(m)) std.map.dispose();
            if (std.emissiveMap && this.buildingMatCache.includes(m)) std.emissiveMap.dispose();
            m.dispose();
          }
        }
      });
    }
    this.buildingMatCache = [];
    this.boostPadMeshes = [];
    this.clipZoneMeshes.clear();

    // Clear skids
    this.skidPositions.fill(0);
    this.skidWriteIdx = 0;
    (this.skidMesh.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;

    this.prevWheels.clear();
    this.smoke = [];
    this.sparks = [];
    this.callouts = [];
    this.shockwaves = [];
    this.splashes = [];
    this.clipFlashUntil.clear();
    this.shakeImpulse = 0;
    this.turboPunch = 0;
    this.lightningAlpha = 0;

    this.buildTrack3D(track);

    const p0 = track.points[0]!;
    this.camX = p0.x;
    this.camZ = p0.y;
    this.camHeight = 355;
  }

  private buildTrack3D(track: RaceTrack): void {
    const pts = track.points;
    const n = pts.length;
    const half = track.roadWidth * 0.5;

    // 1. Bounds for terrain mesh
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 1100;
    const spanX = maxX - minX + pad * 2;
    const spanZ = maxY - minY + pad * 2;
    const centerX = (minX + maxX) * 0.5;
    const centerZ = (minY + maxY) * 0.5;

    const terrainGeo = new THREE.PlaneGeometry(spanX, spanZ, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(centerX, 0, centerZ);
    const pos = terrainGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      let minDist = Infinity;
      for (let k = 0; k < n; k += 3) {
        const pt = pts[k]!;
        const d2 = (vx - pt.x) * (vx - pt.x) + (vz - pt.y) * (vz - pt.y);
        if (d2 < minDist) minDist = d2;
      }
      const d = Math.sqrt(minDist);
      // Flatten smoothly under road + sidewalk so road surface stays cleanly above ground
      const blend = Math.max(0, Math.min(1, (d - (half + 85)) / 180));
      const h = sampleTerrainHeight(track, vx, vz) * blend * 0.75 - (1 - blend) * 1.5;
      pos.setY(i, h);
    }
    terrainGeo.computeVertexNormals();

    const groundTex =
      track.groundMaterial === "concrete"
        ? this.textures.concrete
        : track.groundMaterial === "grass"
          ? this.textures.grass
          : track.groundMaterial === "water"
            ? this.textures.water
            : track.groundMaterial === "sand"
              ? this.textures.sand
              : track.groundMaterial === "tarmac"
                ? this.textures.tarmac
                : this.textures.urbanDark;

    const terrainMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: track.groundMaterial === "water" ? 0.16 : 0.92,
      metalness: track.groundMaterial === "water" ? 0.35 : 0.04
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.trackGroup.add(terrainMesh);

    // 2. Road ribbon (asphalt)
    const roadTex = this.textures.roadDry.clone();
    roadTex.needsUpdate = true;
    roadTex.repeat.set(1, Math.round(track.totalLength / 180));
    this.roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.84,
      metalness: 0.06
    });
    this.buildingMatCache.push(this.roadMat);
    const roadMesh = this.buildRibbonMesh(track, -half, half, 0.5, this.roadMat);
    roadMesh.receiveShadow = true;
    this.trackGroup.add(roadMesh);

    // 3. Raised 3D GTA Sidewalks / Shoulders
    const swTex = this.textures.sidewalk.clone();
    swTex.needsUpdate = true;
    swTex.repeat.set(2, Math.round(track.totalLength / 140));
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: track.roadStyle === "city" ? swTex : this.textures.gravel,
      roughness: 0.88,
      metalness: 0.04
    });
    this.buildingMatCache.push(shoulderMat);
    for (const [o0, o1] of [
      [-half - 58, -half],
      [half, half + 58]
    ] as const) {
      const sw = this.buildRibbonMesh(track, o0, o1, 4.2, shoulderMat);
      sw.receiveShadow = true;
      this.trackGroup.add(sw);
    }

    // 4. Checkered Start/Finish Line + Overhead 3D Gantry
    const p0 = pts[0]!;
    const startAngle = -Math.atan2(p0.ty, p0.tx);
    const finishTex = this.makeCheckeredTexture();
    const finishLine = new THREE.Mesh(
      new THREE.PlaneGeometry(24, track.roadWidth),
      new THREE.MeshBasicMaterial({ map: finishTex })
    );
    finishLine.rotation.x = -Math.PI / 2;
    finishLine.rotation.z = startAngle;
    finishLine.position.set(p0.x, 0.8, p0.y);
    this.trackGroup.add(finishLine);

    const gantry = new THREE.Group();
    gantry.position.set(p0.x, 0, p0.y);
    gantry.rotation.y = startAngle;
    const pillarGeo = new THREE.BoxGeometry(8, 52, 8);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
    for (const pz of [-half - 12, half + 12]) {
      const pMesh = new THREE.Mesh(pillarGeo, pillarMat);
      pMesh.position.set(0, 26, pz);
      pMesh.castShadow = true;
      gantry.add(pMesh);
    }
    const crossBar = new THREE.Mesh(
      new THREE.BoxGeometry(10, 12, track.roadWidth + 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    crossBar.position.set(0, 50, 0);
    crossBar.castShadow = true;
    gantry.add(crossBar);
    this.trackGroup.add(gantry);

    // 5. Clipping Zones (glowing 3D strips)
    for (const cz of track.clippingZones) {
      const isApex = cz.kind === "apex";
      const baseHex = isApex ? 0xf59e0b : 0xd946ef;
      const offset = cz.side * (half - (isApex ? 16 : -14));
      const czPts: THREE.Vector3[] = [];
      let idx = cz.startIdx;
      for (let step = 0; step < 30; step++) {
        const pt = pts[idx]!;
        czPts.push(new THREE.Vector3(pt.x + pt.nx * offset, 1.3, pt.y + pt.ny * offset));
        if (idx === cz.endIdx) break;
        idx = (idx + 1) % n;
      }
      if (czPts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(czPts);
        const geo = new THREE.TubeGeometry(curve, 16, 4.2, 6, false);
        const mat = new THREE.MeshBasicMaterial({ color: baseHex });
        const mesh = new THREE.Mesh(geo, mat);
        this.trackGroup.add(mesh);
        this.clipZoneMeshes.set(cz.id, { mesh, baseColor: baseHex });
      }
    }

    // 6. Nitro Boost Pads
    for (const pad of track.boostPads) {
      const padGeo = new THREE.BoxGeometry(44, 1.6, 32);
      const padMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
        roughness: 0.2
      });
      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.set(pad.x, 1.1, pad.y);
      padMesh.rotation.y = -pad.angle;
      this.trackGroup.add(padMesh);
      this.boostPadMeshes.push(padMesh);
    }

    // 7. 3D Street Props (lamps, trees, palms, pylons)
    const poleGeo = new THREE.CylinderGeometry(2, 2.5, 58, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    const trunkGeo = new THREE.CylinderGeometry(3.5, 5, 36, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });

    for (const prop of track.streetProps) {
      if (prop.kind === "tree" || prop.kind === "palm") {
        const g = new THREE.Group();
        g.position.set(prop.x, 2, prop.y);
        const trk = new THREE.Mesh(trunkGeo, trunkMat);
        trk.position.y = 18;
        trk.castShadow = true;
        g.add(trk);

        const crownGeo =
          prop.kind === "palm" ? new THREE.ConeGeometry(22, 18, 7) : new THREE.DodecahedronGeometry(18, 0);
        const crownMat = new THREE.MeshStandardMaterial({ color: prop.color, roughness: 0.85 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 42;
        crown.castShadow = true;
        g.add(crown);
        this.trackGroup.add(g);
      } else {
        const g = new THREE.Group();
        g.position.set(prop.x, 2, prop.y);
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 29;
        pole.castShadow = true;
        g.add(pole);
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(5, 8, 8),
          new THREE.MeshBasicMaterial({ color: prop.color })
        );
        bulb.position.y = 60;
        g.add(bulb);
        this.trackGroup.add(g);
      }
    }

    // 8. Real 3D GTA Extruded Buildings
    for (const b of track.buildings) {
      this.addBuildingMesh(b);
    }
  }

  private makeCheckeredTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 512;
    const c = canvas.getContext("2d")!;
    const cols = 2;
    const rows = 10;
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? "#f8fafc" : "#0f172a";
        c.fillRect(col * cw, r * ch, cw, ch);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildRibbonMesh(
    track: RaceTrack,
    offsetL: number,
    offsetR: number,
    yPos: number,
    mat: THREE.Material
  ): THREE.Mesh {
    const pts = track.points;
    const n = pts.length;
    const positions = new Float32Array((n + 1) * 2 * 3);
    const uvs = new Float32Array((n + 1) * 2 * 2);
    const indices: number[] = [];

    for (let i = 0; i <= n; i++) {
      const p = pts[i % n]!;
      const lx = p.x + p.nx * offsetL;
      const lz = p.y + p.ny * offsetL;
      const rx = p.x + p.nx * offsetR;
      const rz = p.y + p.ny * offsetR;

      const vi = i * 2;
      positions[vi * 3] = lx;
      positions[vi * 3 + 1] = yPos;
      positions[vi * 3 + 2] = lz;
      positions[(vi + 1) * 3] = rx;
      positions[(vi + 1) * 3 + 1] = yPos;
      positions[(vi + 1) * 3 + 2] = rz;

      const vCoord = i / n;
      uvs[vi * 2] = 0;
      uvs[vi * 2 + 1] = vCoord;
      uvs[(vi + 1) * 2] = 1;
      uvs[(vi + 1) * 2 + 1] = vCoord;

      if (i < n) {
        const a = vi;
        const b = vi + 1;
        const c = vi + 2;
        const d = vi + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  private addBuildingMesh(b: BuildingDef): void {
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.y);
    group.rotation.y = -b.rot;

    const wallBaseTex =
      b.style === "skyscraper"
        ? b.seed % 3 === 0
          ? this.textures.facades.glass
          : this.textures.facades.brick
        : b.style === "pagoda_block"
          ? this.textures.facades.chinatown
          : b.style === "casino"
            ? this.textures.facades.casino
            : b.style === "container" || b.style === "warehouse"
              ? this.textures.facades.container
              : b.style === "terminal" || b.style === "atc_tower"
                ? this.textures.facades.terminal
                : b.style === "cliff"
                  ? this.textures.facades.cliff
                  : this.textures.facades.glass;

    const emissiveBaseTex =
      b.style === "pagoda_block"
        ? this.textures.emissives.chinatown
        : b.style === "neon_tower" || b.style === "casino"
          ? this.textures.emissives.neon
          : b.style === "container" || b.style === "cliff"
            ? null
            : this.textures.emissives.windows;

    const addTier = (w: number, d: number, h: number, baseY: number, isTop: boolean): void => {
      const repX = Math.max(1, Math.round(w / 72));
      const repY = Math.max(1, Math.round(h / 72));

      const sideTex = wallBaseTex.clone();
      sideTex.needsUpdate = true;
      sideTex.repeat.set(repX, repY);

      let emTex: THREE.CanvasTexture | null = null;
      if (emissiveBaseTex) {
        emTex = emissiveBaseTex.clone();
        emTex.needsUpdate = true;
        emTex.repeat.set(repX, repY);
      }

      const wallMat = new THREE.MeshStandardMaterial({
        map: sideTex,
        color: b.style === "container" ? b.baseColor : 0xffffff,
        emissive: emTex ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: emTex,
        emissiveIntensity: 0.35,
        roughness: b.style === "skyscraper" ? 0.55 : 0.78,
        metalness: b.style === "container" || b.style === "terminal" ? 0.28 : 0.08
      });

      const roofTex =
        b.style === "container"
          ? this.textures.roofs.container
          : isTop && (b.hasHelipad || b.style === "atc_tower")
            ? this.textures.roofs.helipad
            : this.textures.roofs.concrete;

      const roofMat = new THREE.MeshStandardMaterial({
        map: roofTex,
        color: b.style === "container" || b.style === "cliff" ? b.roofColor : 0xffffff,
        roughness: 0.85,
        metalness: 0.08
      });

      this.buildingMatCache.push(wallMat, roofMat);

      const geo = new THREE.BoxGeometry(w, h, d);
      const mats: THREE.Material[] = [wallMat, wallMat, roofMat, wallMat, wallMat, wallMat];
      const mesh = new THREE.Mesh(geo, mats);
      mesh.position.y = baseY + h * 0.5;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    };

    const hasTier1 = Boolean(b.tierHeight && b.tierHeight > 10);
    const hasTier2 = Boolean(hasTier1 && b.tier2Height && b.tier2Height > 10);
    addTier(b.w, b.h, b.height, 0, !hasTier1);

    if (hasTier1 && b.tierHeight) {
      addTier(b.w * 0.66, b.h * 0.66, b.tierHeight, b.height, !hasTier2);
      if (hasTier2 && b.tier2Height) {
        addTier(b.w * 0.4, b.h * 0.4, b.tier2Height, b.height + b.tierHeight, true);
      }
    }

    this.trackGroup.add(group);
  }

  private getOrCreateCarVisual(car: CarState): CarVisual {
    const existing = this.carVisuals.get(car.id);
    if (existing) return existing;

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: car.color,
      roughness: 0.25,
      metalness: 0.55
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: car.accent,
      roughness: 0.35,
      metalness: 0.3
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.12,
      metalness: 0.8
    });

    // Lower chassis
    const hull = new THREE.Mesh(new THREE.BoxGeometry(42, 7.5, 20), bodyMat);
    hull.position.y = 6;
    hull.castShadow = true;
    bodyGroup.add(hull);

    // Racing stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(42.5, 7.8, 4.5), accentMat);
    stripe.position.y = 6.1;
    bodyGroup.add(stripe);

    // Cabin greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 15.5), glassMat);
    cabin.position.set(-2, 12, 0);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    // Rear spoiler
    const spoilerMat = new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x000000 });
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.5, 22), spoilerMat);
    spoiler.position.set(-19, 12, 0);
    bodyGroup.add(spoiler);

    // Taillights
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 17), tailMat);
    tail.position.set(-21.2, 6.8, 0);
    bodyGroup.add(tail);

    // Exhaust flames
    const flameGeo = new THREE.ConeGeometry(2.6, 16, 6);
    flameGeo.rotateZ(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-29, 4.5, -5);
    flameR.position.set(-29, 4.5, 5);
    flameL.visible = false;
    flameR.visible = false;
    bodyGroup.add(flameL, flameR);

    // 4 3D Wheels
    const wheelGeo = new THREE.CylinderGeometry(4.4, 4.4, 3.2, 10);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.9 });
    const fl = new THREE.Mesh(wheelGeo, wheelMat);
    const fr = new THREE.Mesh(wheelGeo, wheelMat);
    const rl = new THREE.Mesh(wheelGeo, wheelMat);
    const rr = new THREE.Mesh(wheelGeo, wheelMat);
    fl.position.set(13, 4.4, -10.5);
    fr.position.set(13, 4.4, 10.5);
    rl.position.set(-13, 4.4, -10.5);
    rr.position.set(-13, 4.4, 10.5);
    root.add(fl, fr, rl, rr);

    // Headlight beam cone + SpotLight for Night mode
    const coneGeo = new THREE.ConeGeometry(42, 220, 12, 1, true);
    coneGeo.translate(0, -110, 0);
    coneGeo.rotateZ(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const headLightCone = new THREE.Mesh(coneGeo, coneMat);
    headLightCone.position.set(20, 5, 0);
    headLightCone.visible = false;
    root.add(headLightCone);

    const spotLight = new THREE.SpotLight(0xfef3c7, 0, 340, 0.55, 0.65, 1.2);
    spotLight.position.set(18, 9, 0);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(180, 0, 0);
    root.add(spotLight, spotTarget);
    spotLight.target = spotTarget;

    this.scene.add(root);

    const vis: CarVisual = {
      root,
      bodyGroup,
      frontWheels: [fl, fr],
      spoiler,
      tailMat,
      flameL,
      flameR,
      headLightCone,
      spotLight,
      spotTarget
    };
    this.carVisuals.set(car.id, vis);
    return vis;
  }

  snapCameraTo(car: CarState): void {
    this.camX = car.x;
    this.camZ = car.y;
  }

  onDriftEvent(ev: DriftEvent, lang: Lang, nowMs: number): void {
    if (ev.kind === "mini_turbo" && ev.isPlayer) {
      this.turboPunch = Math.min(28, 14 + ev.tier * 5);
      this.shakeImpulse = Math.max(this.shakeImpulse, 6 + ev.tier * 3);
      const labelKey =
        ev.tier === 3 ? "calloutTurbo3" : ev.tier === 2 ? "calloutTurbo2" : "calloutTurbo1";
      this.addCallout(ev.x, 22, ev.y, t(lang, labelKey), TIER_COLORS[ev.tier], 1.25);
      this.spawnSparkBurst(ev.x, 8, ev.y, 16 + ev.tier * 8, TIER_COLORS[ev.tier]);
    } else if (ev.kind === "nitro_burst" && ev.isPlayer) {
      this.turboPunch = 34;
      this.shakeImpulse = Math.max(this.shakeImpulse, 11);
      this.addCallout(ev.x, 26, ev.y, t(lang, "calloutShockwave"), "#22d3ee", 1.35);
      this.spawnSparkBurst(ev.x, 8, ev.y, 26, "#38bdf8");
      this.shockwaves.push({
        x: ev.x,
        z: ev.y,
        radius: 18,
        maxRadius: 190,
        life: 0.42,
        maxLife: 0.42,
        color: "#38bdf8"
      });
    } else if (ev.kind === "nitro_vent" && ev.isPlayer) {
      this.addCallout(ev.x, 24, ev.y, `${t(lang, "calloutPerfectVent")} +${ev.value}`, "#facc15", 1.2);
      this.spawnSparkBurst(ev.x, 8, ev.y, 14, "#facc15");
    } else if (ev.kind === "nitro_overheat" && ev.isPlayer) {
      this.shakeImpulse = Math.max(this.shakeImpulse, 7);
      this.addCallout(ev.x, 22, ev.y, t(lang, "calloutOverheat"), "#ef4444", 1.2);
    } else if (ev.kind === "nitro_pad" && ev.isPlayer) {
      this.turboPunch = 18;
      this.addCallout(ev.x, 22, ev.y, t(lang, "calloutNitroPad"), "#38bdf8", 1.18);
      this.shockwaves.push({
        x: ev.x,
        z: ev.y,
        radius: 14,
        maxRadius: 115,
        life: 0.34,
        maxLife: 0.34,
        color: "#22d3ee"
      });
    } else if (ev.kind === "slipstream" && ev.isPlayer) {
      this.addCallout(ev.x, 22, ev.y, t(lang, "calloutSlipstream"), "#bae6fd", 1.05);
    } else if (ev.kind === "tier_up" && ev.isPlayer) {
      this.spawnSparkBurst(ev.x, 8, ev.y, 10, TIER_COLORS[ev.tier]);
    } else if (ev.kind === "apex_clip" && ev.isPlayer) {
      this.addCallout(ev.x, 24, ev.y, `${t(lang, "calloutApex")} +${ev.value}`, "#f59e0b", 1.15);
      this.spawnSparkBurst(ev.x, 8, ev.y, 14, "#f59e0b");
    } else if (ev.kind === "wall_kiss" && ev.isPlayer) {
      this.addCallout(ev.x, 24, ev.y, `${t(lang, "calloutWallKiss")} +${ev.value}`, "#d946ef", 1.25);
      this.spawnSparkBurst(ev.x, 8, ev.y, 20, "#d946ef");
      this.shakeImpulse = Math.max(this.shakeImpulse, 4.5);
    } else if (ev.kind === "combo_link" && ev.isPlayer) {
      this.addCallout(ev.x, 28, ev.y, `${t(lang, "calloutLink")} x${ev.combo}`, "#38bdf8", 1.2);
    } else if (ev.kind === "wall_crash" && ev.isPlayer) {
      this.shakeImpulse = Math.max(this.shakeImpulse, 14);
      this.addCallout(ev.x, 24, ev.y, t(lang, "calloutLost"), "#ef4444", 1.2);
      this.spawnSparkBurst(ev.x, 8, ev.y, 22, "#fb923c");
    } else if (ev.kind === "backfire") {
      this.spawnSparkBurst(ev.x, 6, ev.y, 7, "#fb923c");
    } else if (ev.kind === "lap" && ev.isPlayer) {
      this.addCallout(ev.x, 28, ev.y, `${t(lang, "calloutLap")} ${ev.value}`, "#22c55e", 1.3);
    }
    void nowMs;
  }

  markClipZoneFlash(zoneId: string, nowMs: number): void {
    this.clipFlashUntil.set(zoneId, nowMs + 700);
  }

  private addCallout(x: number, y: number, z: number, text: string, color: string, scale = 1): void {
    this.callouts.push({
      x,
      y,
      z,
      vy: 34,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale
    });
  }

  private spawnSparkBurst(x: number, y: number, z: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 230;
      this.sparks.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 30 + Math.random() * 80,
        vz: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        color
      });
    }
  }

  updateEffects(cars: CarState[], dt: number, weather: WeatherKind = "clear"): boolean {
    this.shakeTime += dt;
    this.shakeImpulse *= Math.exp(-8 * dt);
    this.turboPunch *= Math.exp(-6.5 * dt);
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.2);

    let lightningTriggered = false;
    if (weather === "storm") {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.nextLightningTimer = 4.5 + Math.random() * 7;
        this.lightningAlpha = 0.72;
        lightningTriggered = true;
      }
    }

    const wet = weather === "rain" || weather === "storm";
    if (wet && Math.random() < (weather === "storm" ? 0.75 : 0.45)) {
      this.splashes.push({
        x: this.camX + (Math.random() - 0.5) * 900,
        z: this.camZ + (Math.random() - 0.5) * 650,
        r: 2,
        life: 0.35,
        maxLife: 0.35
      });
    }

    for (const r of this.rainDrops) {
      r.x -= r.speed * dt * 0.32;
      r.y += r.speed * dt;
      if (r.y > 1.05) {
        r.y = -0.05;
        r.x = Math.random();
      }
      if (r.x < -0.05) r.x += 1.1;
    }

    for (const f of this.fogPuffs) {
      f.x += f.vx * dt;
      if (f.x < -0.2) f.x = 1.2;
      if (f.x > 1.2) f.x = -0.2;
    }

    for (const car of cars) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const rearX = car.x - cos * 16;
      const rearZ = car.y - sin * 16;
      const lx = rearX - sin * 10;
      const lz = rearZ + cos * 10;
      const rx = rearX + sin * 10;
      const rz = rearZ - cos * 10;

      const prev = this.prevWheels.get(car.id);
      if (prev && (car.driftIntensity > 0.18 || car.offRoad) && Math.hypot(car.vx, car.vy) > 95) {
        const isEmber = car.miniTurboTier >= 2;
        const rCol = car.offRoad ? 0.42 : isEmber ? (car.miniTurboTier === 3 ? 0.85 : 0.95) : 0.05;
        const gCol = car.offRoad ? 0.33 : isEmber ? (car.miniTurboTier === 3 ? 0.25 : 0.62) : 0.06;
        const bCol = car.offRoad ? 0.24 : isEmber ? (car.miniTurboTier === 3 ? 0.93 : 0.1) : 0.08;
        this.stampSkidQuad(prev.lx, prev.lz, lx, lz, 0.9, rCol, gCol, bCol);
        this.stampSkidQuad(prev.rx, prev.rz, rx, rz, 0.9, rCol, gCol, bCol);
      }
      this.prevWheels.set(car.id, { lx, lz, rx, rz });

      if (
        (car.driftIntensity > 0.2 ||
          (car.offRoad && Math.hypot(car.vx, car.vy) > 120) ||
          (wet && Math.hypot(car.vx, car.vy) > 260)) &&
        Math.random() < 0.85
      ) {
        const count = car.driftIntensity > 0.68 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const wx = k === 0 ? lx : rx;
          const wz = k === 0 ? lz : rz;
          const smokeCol = car.offRoad
            ? "rgba(194, 168, 128, 0.45)"
            : wet
              ? "rgba(186, 230, 253, 0.38)"
              : car.miniTurboTier === 3
                ? "rgba(226, 214, 248, 0.52)"
                : "rgba(235, 242, 252, 0.46)";
          this.smoke.push({
            x: wx + (Math.random() - 0.5) * 6,
            y: 4,
            z: wz + (Math.random() - 0.5) * 6,
            vx: car.vx * 0.1 + (Math.random() - 0.5) * 32,
            vy: 14 + Math.random() * 14,
            vz: car.vy * 0.1 + (Math.random() - 0.5) * 32,
            radius: wet && car.driftIntensity < 0.2 ? 4 : 6 + car.driftIntensity * 6,
            life: 0.42 + Math.random() * 0.25,
            maxLife: 0.68,
            color: smokeCol
          });
        }
      }

      if (car.nitroOverheated && Math.random() < 0.75) {
        this.smoke.push({
          x: rearX,
          y: 7,
          z: rearZ,
          vx: -cos * 80 + (Math.random() - 0.5) * 40,
          vy: 20,
          vz: -sin * 80 + (Math.random() - 0.5) * 40,
          radius: 8,
          life: 0.38,
          maxLife: 0.38,
          color: "rgba(255, 255, 255, 0.62)"
        });
      }

      if (car.miniTurboTier >= 1 && car.drifting && Math.random() < 0.65) {
        const col = TIER_COLORS[car.miniTurboTier];
        const sidePick = Math.random() < 0.5;
        this.sparks.push({
          x: sidePick ? lx : rx,
          y: 5,
          z: sidePick ? lz : rz,
          vx: -cos * (110 + Math.random() * 90) + (Math.random() - 0.5) * 80,
          vy: 20 + Math.random() * 45,
          vz: -sin * (110 + Math.random() * 90) + (Math.random() - 0.5) * 80,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          color: col
        });
      }

      if (car.wallGrindTimer > 0 && Math.random() < 0.9) {
        this.sparks.push({
          x: rearX,
          y: 6,
          z: rearZ,
          vx: (Math.random() - 0.5) * 180,
          vy: 28 + Math.random() * 50,
          vz: (Math.random() - 0.5) * 180,
          life: 0.24,
          maxLife: 0.24,
          color: "#fbbf24"
        });
      }
    }

    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i]!;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.radius += 18 * dt;
      s.life -= dt;
      if (s.life <= 0) this.smoke.splice(i, 1);
    }
    if (this.smoke.length > 260) this.smoke.splice(0, this.smoke.length - 260);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i]!;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      sp.vy -= 140 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.sparks.length > 240) this.sparks.splice(0, this.sparks.length - 240);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i]!;
      sw.life -= dt;
      const p = 1 - sw.life / sw.maxLife;
      sw.radius = 16 + (sw.maxRadius - 16) * p;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i]!;
      sp.life -= dt;
      sp.r += 26 * dt;
      if (sp.life <= 0) this.splashes.splice(i, 1);
    }
    if (this.splashes.length > 70) this.splashes.splice(0, this.splashes.length - 70);

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i]!;
      c.y += c.vy * dt;
      c.vy *= Math.exp(-3 * dt);
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }

    return lightningTriggered;
  }

  private applyEnvironmentLighting(weather: WeatherKind, timeOfDay: TimeOfDay, nowMs: number): void {
    const wet = weather === "rain" || weather === "storm";
    if (this.roadMat) {
      const targetMap = wet ? this.textures.roadWet : this.textures.roadDry;
      if (this.roadMat.map !== targetMap) {
        const prevRep = this.roadMat.map?.repeat.clone();
        const cloned = targetMap.clone();
        if (prevRep) cloned.repeat.copy(prevRep);
        cloned.needsUpdate = true;
        this.roadMat.map = cloned;
        this.roadMat.needsUpdate = true;
      }
      this.roadMat.roughness = wet ? 0.2 : 0.85;
      this.roadMat.metalness = wet ? 0.35 : 0.05;
    }

    if (weather === "fog") {
      this.scene.fog = new THREE.FogExp2(timeOfDay === "night" ? 0x111827 : 0x94a3b8, 0.00145);
    } else {
      this.scene.fog = null;
    }

    if (timeOfDay === "day") {
      this.scene.background = new THREE.Color(wet ? 0x334155 : 0x64748b);
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = wet ? 0.85 : 1.15;
      this.dirLight.color.setHex(0xfffbeb);
      this.dirLight.intensity = wet ? 1.0 : 1.65;
      this.dirLight.position.set(this.camX + 260, 560, this.camZ + 220);
    } else if (timeOfDay === "sunset") {
      this.scene.background = new THREE.Color(0x2a1829);
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x1e1b4b);
      this.hemiLight.intensity = 0.95;
      this.dirLight.color.setHex(0xf97316);
      this.dirLight.intensity = 1.55;
      this.dirLight.position.set(this.camX + 460, 320, this.camZ + 260);
    } else {
      this.scene.background = new THREE.Color(0x070a14);
      this.hemiLight.color.setHex(0x38bdf8);
      this.hemiLight.groundColor.setHex(0x090d16);
      this.hemiLight.intensity = 0.55;
      this.dirLight.color.setHex(0x93c5fd);
      this.dirLight.intensity = 0.68;
      this.dirLight.position.set(this.camX + 200, 520, this.camZ + 180);
    }
    this.dirLight.target.position.set(this.camX, 0, this.camZ);

    // Building emissive window intensity scales with time of day
    const emIntensity = timeOfDay === "night" ? 1.15 : timeOfDay === "sunset" ? 0.6 : 0.08;
    for (const m of this.buildingMatCache) {
      const std = m as THREE.MeshStandardMaterial;
      if (std.emissiveMap) std.emissiveIntensity = emIntensity;
    }

    // Clipping zone flash & boost pad pulse
    for (const [id, entry] of this.clipZoneMeshes.entries()) {
      const flashing = (this.clipFlashUntil.get(id) ?? 0) > nowMs;
      (entry.mesh.material as THREE.MeshBasicMaterial).color.setHex(flashing ? 0xffffff : entry.baseColor);
    }
    const pulse = 0.8 + 0.5 * Math.sin(nowMs * 0.008);
    for (const pad of this.boostPadMeshes) {
      (pad.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
    }
  }

  private projectWorldToScreen(wx: number, wy: number, wz: number): { x: number; y: number } {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height
    };
  }

  render(
    _ctxUnused: CanvasRenderingContext2D | null,
    width: number,
    height: number,
    _track: RaceTrack,
    cars: CarState[],
    player: CarState,
    remotePeers: RemotePeerState[],
    theme: ThemePalette,
    dt: number,
    nowMs: number,
    weather: WeatherKind,
    timeOfDay: TimeOfDay
  ): void {
    if (width !== this.width || height !== this.height) {
      this.resize(width, height);
    }

    // Sync car 3D visuals
    const activeIds = new Set(cars.map((c) => c.id));
    for (const [id, vis] of this.carVisuals.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(vis.root);
        this.carVisuals.delete(id);
      }
    }

    for (const car of cars) {
      const vis = this.getOrCreateCarVisual(car);
      vis.root.position.set(car.x, 0.5, car.y);
      vis.root.rotation.y = -car.angle;
      vis.bodyGroup.rotation.x = car.bodyRoll * 0.14;
      vis.bodyGroup.rotation.z = car.bodyPitch * 0.08;
      vis.frontWheels[0].rotation.y = -car.steerAngle;
      vis.frontWheels[1].rotation.y = -car.steerAngle;
      (vis.spoiler.material as THREE.MeshStandardMaterial).color.set(TIER_COLORS[car.miniTurboTier]);
      vis.tailMat.color.setHex(car.drifting || car.wallGrindTimer > 0 ? 0xff2222 : 0x7f1d1d);

      const showFlame = car.boosting;
      vis.flameL.visible = showFlame;
      vis.flameR.visible = showFlame;
      if (showFlame) {
        const fScale = 0.8 + Math.random() * 0.7 + (car.nitroBurstTimer > 0 ? 0.65 : 0);
        vis.flameL.scale.set(fScale, 1, 1);
        vis.flameR.scale.set(fScale, 1, 1);
        const fCol =
          car.nitroBurstTimer > 0
            ? 0x22d3ee
            : car.overboosting
              ? 0xfacc15
              : car.miniTurboTimer > 0
                ? 0xd946ef
                : 0x38bdf8;
        (vis.flameL.material as THREE.MeshBasicMaterial).color.setHex(fCol);
      }

      const nightHeadlights = timeOfDay === "night" || timeOfDay === "sunset" || weather === "fog";
      vis.headLightCone.visible = nightHeadlights;
      vis.spotLight.intensity = timeOfDay === "night" ? 2.4 : timeOfDay === "sunset" ? 0.9 : 0;
    }

    // Sync remote peer 3D ghosts
    const peerIds = new Set(remotePeers.map((p) => p.sender));
    for (const [id, mesh] of this.peerMeshes.entries()) {
      if (!peerIds.has(id)) {
        this.scene.remove(mesh);
        this.peerMeshes.delete(id);
      }
    }
    for (const peer of remotePeers) {
      let g = this.peerMeshes.get(peer.sender);
      if (!g) {
        g = new THREE.Group();
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(42, 9, 20),
          new THREE.MeshStandardMaterial({ color: peer.color, transparent: true, opacity: 0.75 })
        );
        m.position.y = 6;
        g.add(m);
        this.scene.add(g);
        this.peerMeshes.set(peer.sender, g);
      }
      g.position.set(peer.x, 0.5, peer.y);
      g.rotation.y = -peer.angle;
    }

    // Update GTA 3D Perspective Camera
    const speed = Math.hypot(player.vx, player.vy);
    const targetCamX = player.x + player.vx * 0.22;
    const targetCamZ = player.y + player.vy * 0.22;
    const followRate = 1 - Math.exp(-8 * dt);
    this.camX += (targetCamX - this.camX) * followRate;
    this.camZ += (targetCamZ - this.camZ) * followRate;

    const speedNorm = Math.min(1, speed / 760);
    const targetHeight =
      340 + speedNorm * 115 + player.driftIntensity * 22 + (player.boosting ? 20 : 0) - this.turboPunch;
    this.camHeight += (targetHeight - this.camHeight) * (1 - Math.exp(-5.5 * dt));

    const driftShake = player.driftIntensity > 0.45 ? (player.driftIntensity - 0.45) * 3.2 : 0;
    const totalShake = this.shakeImpulse + driftShake;
    const shakeX =
      totalShake > 0.05
        ? (Math.sin(this.shakeTime * 53) * 0.6 + Math.cos(this.shakeTime * 89) * 0.4) * totalShake
        : 0;
    const shakeZ =
      totalShake > 0.05
        ? (Math.cos(this.shakeTime * 61) * 0.6 + Math.sin(this.shakeTime * 97) * 0.4) * totalShake
        : 0;

    // Slight +56 Z camera tilt shows full vertical 3D building facades rising right beside the sidewalk!
    this.camera.position.set(this.camX + shakeX, this.camHeight, this.camZ + 62 + shakeZ);
    this.camera.lookAt(this.camX + shakeX, 0, this.camZ + shakeZ);

    this.applyEnvironmentLighting(weather, timeOfDay, nowMs);
    this.webglRenderer.render(this.scene, this.camera);

    // 2D Overlay pass: particles, diegetic ring, callouts, weather, speedlines, minimap
    const ctx = this.overlayCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Puddle splashes
    for (const sp of this.splashes) {
      const p = this.projectWorldToScreen(sp.x, 1, sp.z);
      ctx.strokeStyle = `rgba(186, 230, 253, ${(sp.life / sp.maxLife) * 0.42})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sp.r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Smoke puffs
    for (const s of this.smoke) {
      const p = this.projectWorldToScreen(s.x, s.y, s.z);
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.radius * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Shockwave rings
    for (const sw of this.shockwaves) {
      const p = this.projectWorldToScreen(sw.x, 2, sw.z);
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sw.radius * 1.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Sparks
    for (const sp of this.sparks) {
      const p = this.projectWorldToScreen(sp.x, sp.y, sp.z);
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - sp.vx * 0.036, p.y - sp.vz * 0.036);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Rival / peer nameplates
    for (const car of cars) {
      if (car.isPlayer) continue;
      const p = this.projectWorldToScreen(car.x, 18, car.y - 18);
      ctx.save();
      ctx.font = "700 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      ctx.fillRect(p.x - 32, p.y - 11, 64, 15);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(car.name.slice(0, 11), p.x, p.y);
      ctx.restore();
    }
    for (const peer of remotePeers) {
      const p = this.projectWorldToScreen(peer.x, 18, peer.y - 18);
      ctx.save();
      ctx.font = "700 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(peer.sender.slice(0, 12), p.x, p.y);
      ctx.restore();
    }

    // Diegetic charge & combo ring around player
    this.drawPlayerDiegeticArc(ctx, player);

    // Floating callouts
    for (const c of this.callouts) {
      const p = this.projectWorldToScreen(c.x, c.y, c.z);
      const prog = 1 - c.life / c.maxLife;
      const pop = prog < 0.16 ? 0.65 + (prog / 0.16) * 0.55 : 1.2 - prog * 0.2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life * 2.2);
      ctx.translate(p.x, p.y);
      ctx.scale(c.scale * pop, c.scale * pop);
      ctx.font = "900 18px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(10,12,18,0.88)";
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }

    this.drawWeatherOverlay(ctx, this.width, this.height, weather);

    if (player.boosting || speed > 580) {
      const lineCol =
        player.nitroBurstTimer > 0
          ? "#22d3ee"
          : player.overboosting
            ? "#facc15"
            : player.miniTurboTimer > 0
              ? "#d946ef"
              : theme.accent;
      this.drawSpeedlines(ctx, this.width, this.height, lineCol);
    }

    this.drawMinimap(ctx, this.width, this.height, _track, cars, theme);
  }

  private drawPlayerDiegeticArc(ctx: CanvasRenderingContext2D, player: CarState): void {
    if (player.driftCharge <= 0.05 && player.comboGraceTimer <= 0) return;
    const sp = this.projectWorldToScreen(player.x, 4, player.y);

    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (player.driftCharge > 0.05) {
      const chargeFrac = Math.min(1, player.driftCharge / 2.95);
      const col = TIER_COLORS[player.miniTurboTier];
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
      ctx.beginPath();
      ctx.arc(0, 0, 44, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 44, Math.PI * 0.65, Math.PI * (0.65 + 0.7 * chargeFrac));
      ctx.stroke();
    }

    if (player.comboGraceTimer > 0 && player.activeDrift > 0) {
      const graceFrac = Math.min(1, player.comboGraceTimer / 2.25);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, 44, -Math.PI * 0.35, -Math.PI * 0.35 + Math.PI * 0.7 * graceFrac);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weather: WeatherKind
  ): void {
    if (weather === "fog") {
      ctx.save();
      for (const f of this.fogPuffs) {
        const fx = f.x * width;
        const fy = f.y * height;
        const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, f.r);
        g.addColorStop(0, `rgba(215, 225, 238, ${f.alpha})`);
        g.addColorStop(1, "rgba(215, 225, 238, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (weather === "rain" || weather === "storm") {
      const count = weather === "storm" ? this.rainDrops.length : Math.floor(this.rainDrops.length * 0.65);
      ctx.save();
      ctx.strokeStyle = weather === "storm" ? "rgba(186, 230, 253, 0.38)" : "rgba(186, 230, 253, 0.26)";
      ctx.lineWidth = weather === "storm" ? 1.7 : 1.25;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const r = this.rainDrops[i]!;
        const x = r.x * width;
        const y = r.y * height;
        ctx.moveTo(x, y);
        ctx.lineTo(x - r.len * 0.32, y + r.len);
      }
      ctx.stroke();

      if (this.lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${this.lightningAlpha * 0.55})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }
  }

  private drawSpeedlines(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rMin = Math.min(width, height) * 0.36;
    const rMax = Math.hypot(cx, cy);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const r0 = rMin + Math.random() * 80;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    track: RaceTrack,
    cars: CarState[],
    theme: ThemePalette
  ): void {
    const mapSize = 136;
    const pad = 16;
    const mx = width - mapSize - pad;
    const my = height - mapSize - pad;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of track.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const scale = (mapSize - 24) / span;
    const offX = mx + 12 + (mapSize - 24 - (maxX - minX) * scale) * 0.5;
    const offY = my + 12 + (mapSize - 24 - (maxY - minY) * scale) * 0.5;

    ctx.save();
    ctx.fillStyle = theme.mode === "dark" ? "rgba(18, 18, 24, 0.78)" : "rgba(255, 255, 255, 0.82)";
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mapSize, mapSize, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = theme.muted;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < track.points.length; i++) {
      const p = track.points[i]!;
      const px = offX + (p.x - minX) * scale;
      const py = offY + (p.y - minY) * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (const c of cars) {
      const cx = offX + (c.x - minX) * scale;
      const cy = offY + (c.y - minY) * scale;
      ctx.fillStyle = c.isPlayer ? theme.accent : c.color;
      ctx.beginPath();
      ctx.arc(cx, cy, c.isPlayer ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
