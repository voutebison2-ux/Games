import type { Orientation, ShipId } from "./types";

const SHIP_LENGTHS: Record<ShipId, number> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
};

function drawHorizontalShipContent(shipId: ShipId, len: number): string {
  const w = len * 40;

  if (shipId === "carrier") {
    return `
      <path d="M 8 10 L ${w - 24} 7 L ${w - 6} 13 L ${w - 6} 27 L ${w - 24} 33 L 8 30 Q 3 20 8 10 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.6"/>
      <path d="M 14 12 L ${w - 22} 10 L ${w - 10} 15 L ${w - 10} 25 L ${w - 22} 30 L 14 28 Z" fill="#334155"/>
      <line x1="20" y1="20" x2="${w - 16}" y2="20" stroke="#e2e8f0" stroke-width="1.5" stroke-dasharray="7 6" opacity="0.85"/>
      <line x1="24" y1="13" x2="${w - 30}" y2="12" stroke="#facc15" stroke-width="1" opacity="0.65"/>
      <rect x="${w * 0.56}" y="7" width="32" height="8" rx="2" fill="#64748b" stroke="#cbd5e1" stroke-width="1"/>
      <rect x="${w * 0.62}" y="9" width="12" height="4" rx="1" fill="#0ea5e9" opacity="0.8"/>
      <rect x="24" y="16" width="8" height="3" rx="1" fill="#cbd5e1" opacity="0.7"/>
      <rect x="46" y="21" width="8" height="3" rx="1" fill="#cbd5e1" opacity="0.7"/>
    `;
  }

  if (shipId === "battleship") {
    return `
      <path d="M 7 14 Q 14 8 42 8 L ${w - 30} 9 Q ${w - 10} 14 ${w - 5} 20 Q ${w - 10} 26 ${w - 30} 31 L 42 32 Q 14 32 7 26 Q 4 20 7 14 Z" fill="#475569" stroke="#cbd5e1" stroke-width="1.6"/>
      <path d="M 16 14 L ${w - 32} 13 L ${w - 14} 20 L ${w - 32} 27 L 16 26 Z" fill="#334155"/>
      <rect x="58" y="12" width="44" height="16" rx="4" fill="#64748b" stroke="#94a3b8" stroke-width="1.1"/>
      <rect x="70" y="15" width="16" height="10" rx="2" fill="#1e293b"/>
      <circle cx="34" cy="20" r="6.5" fill="#94a3b8" stroke="#1e293b" stroke-width="1.2"/>
      <line x1="20" y1="18" x2="34" y2="18" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
      <line x1="20" y1="22" x2="34" y2="22" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${w - 36}" cy="20" r="6.5" fill="#94a3b8" stroke="#1e293b" stroke-width="1.2"/>
      <line x1="${w - 36}" y1="18" x2="${w - 18}" y2="18" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
      <line x1="${w - 36}" y1="22" x2="${w - 18}" y2="22" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
    `;
  }

  if (shipId === "cruiser") {
    return `
      <path d="M 6 15 Q 16 9 36 10 L ${w - 22} 11 Q ${w - 8} 15 ${w - 4} 20 Q ${w - 8} 25 ${w - 22} 29 L 36 30 Q 16 31 6 25 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.5"/>
      <rect x="${w * 0.36}" y="13" width="32" height="14" rx="3" fill="#64748b" stroke="#cbd5e1" stroke-width="1"/>
      <circle cx="24" cy="20" r="5" fill="#94a3b8" stroke="#1e293b" stroke-width="1.1"/>
      <line x1="13" y1="20" x2="24" y2="20" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="${w - 24}" cy="20" r="5" fill="#94a3b8" stroke="#1e293b" stroke-width="1.1"/>
      <line x1="${w - 24}" y1="20" x2="${w - 12}" y2="20" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="${w * 0.5}" cy="20" r="3" fill="#38bdf8" opacity="0.8"/>
    `;
  }

  if (shipId === "submarine") {
    return `
      <rect x="6" y="13" width="${w - 12}" height="14" rx="7" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="14" y1="20" x2="${w - 14}" y2="20" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
      <rect x="10" y="9" width="5" height="22" rx="1.5" fill="#475569" stroke="#94a3b8" stroke-width="1"/>
      <rect x="${w * 0.44}" y="15" width="22" height="10" rx="4" fill="#64748b" stroke="#cbd5e1" stroke-width="1.1"/>
      <circle cx="${w * 0.53}" cy="20" r="2.2" fill="#38bdf8"/>
    `;
  }

  // destroyer (length 2)
  return `
    <path d="M 5 15 Q 14 10 26 11 L ${w - 16} 12 Q ${w - 5} 16 ${w - 3} 20 Q ${w - 5} 24 ${w - 16} 28 L 26 29 Q 14 30 5 25 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.5"/>
    <rect x="${w * 0.42}" y="14" width="20" height="12" rx="3" fill="#64748b" stroke="#cbd5e1" stroke-width="1"/>
    <circle cx="${w - 18}" cy="20" r="4.2" fill="#94a3b8" stroke="#1e293b" stroke-width="1"/>
    <line x1="${w - 18}" y1="20" x2="${w - 8}" y2="20" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
  `;
}

export function renderShipSvg(
  shipId: ShipId,
  orientation: Orientation,
  opts: { sunk?: boolean; ghost?: "ok" | "bad"; mini?: boolean } = {}
): string {
  const len = SHIP_LENGTHS[shipId];
  const w = len * 40;
  const h = 40;
  const inner = drawHorizontalShipContent(shipId, len);

  const classes = ["ship-svg"];
  if (opts.sunk) classes.push("sunk");
  if (opts.ghost === "ok") classes.push("ghost-ok");
  if (opts.ghost === "bad") classes.push("ghost-bad");
  if (opts.mini) classes.push("mini");

  if (orientation === "V") {
    return `
      <svg class="${classes.join(" ")}" viewBox="0 0 ${h} ${w}" preserveAspectRatio="none" aria-hidden="true">
        <g transform="translate(${h}, 0) rotate(90)">
          ${inner}
        </g>
      </svg>
    `;
  }

  return `
    <svg class="${classes.join(" ")}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      ${inner}
    </svg>
  `;
}
