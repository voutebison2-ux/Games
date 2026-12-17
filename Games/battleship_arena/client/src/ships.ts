import type { Orientation, ShipId } from "./types";

const SHIP_LENGTHS: Record<ShipId, number> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
};

function drawHorizontalShipContent(shipId: ShipId, len: number): string {
  const w = len * 48;

  if (shipId === "carrier") {
    // Asymmetric angled flight deck + starboard island superstructure + runway lines
    return `
      <path d="M 10 13 L 78 13 L 96 5 L ${w - 38} 5 L ${w - 10} 11 L ${w - 6} 18 L ${w - 6} 31 L ${w - 14} 37 L 10 37 Q 5 25 10 13 Z"
            fill="#475569" stroke="#cbd5e1" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 14 16 L 80 16 L 98 8 L ${w - 38} 8 L ${w - 14} 14 L ${w - 14} 34 L 14 34 Z"
            fill="#334155"/>
      <line x1="22" y1="24" x2="${w - 22}" y2="16" stroke="#f8fafc" stroke-width="1.6" stroke-dasharray="9 6" opacity="0.9"/>
      <line x1="88" y1="10" x2="${w - 34}" y2="10" stroke="#e2e8f0" stroke-width="1.1" opacity="0.75"/>
      <line x1="22" y1="32" x2="${w - 24}" y2="32" stroke="#e2e8f0" stroke-width="1.1" opacity="0.65"/>
      <circle cx="54" cy="24" r="3" fill="none" stroke="#facc15" stroke-width="1.3"/>
      <circle cx="110" cy="21" r="3" fill="none" stroke="#facc15" stroke-width="1.3"/>
      <circle cx="166" cy="18" r="3" fill="none" stroke="#facc15" stroke-width="1.3"/>
      <rect x="${w * 0.44}" y="31" width="44" height="9" rx="2.5" fill="#64748b" stroke="#e2e8f0" stroke-width="1.1"/>
      <rect x="${w * 0.50}" y="33" width="16" height="4" rx="1" fill="#0f172a"/>
    `;
  }

  if (shipId === "battleship") {
    // Long pointed bow, tapered stern, superfiring triple-gun turrets, central citadel
    return `
      <path d="M 8 18 Q 20 11 46 11 L ${w - 48} 11 Q ${w - 20} 13 ${w - 4} 24 Q ${w - 20} 35 ${w - 48} 37 L 46 37 Q 20 37 8 30 Q 4 24 8 18 Z"
            fill="#475569" stroke="#cbd5e1" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 18 19 L 48 15 L ${w - 46} 15 L ${w - 16} 24 L ${w - 46} 33 L 48 33 L 18 29 Z"
            fill="#334155"/>
      <rect x="74" y="16" width="44" height="16" rx="4" fill="#64748b" stroke="#e2e8f0" stroke-width="1.1"/>
      <rect x="88" y="19" width="16" height="10" rx="2" fill="#1e293b"/>
      <circle cx="32" cy="24" r="6" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="16" y1="22" x2="31" y2="22" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="15" y1="24" x2="31" y2="24" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="16" y1="26" x2="31" y2="26" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="${w - 60}" cy="24" r="6" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="${w - 60}" y1="22" x2="${w - 43}" y2="22" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="${w - 60}" y1="24" x2="${w - 42}" y2="24" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="${w - 60}" y1="26" x2="${w - 43}" y2="26" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="${w - 36}" cy="24" r="5.5" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="${w - 36}" y1="22.5" x2="${w - 20}" y2="22.5" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="${w - 36}" y1="25.5" x2="${w - 20}" y2="25.5" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>
    `;
  }

  if (shipId === "cruiser") {
    // Pointed bow, flat transom stern with crisp white helipad circle, raised midship bridge, twin turrets
    return `
      <path d="M 8 13 L ${w - 42} 12 Q ${w - 16} 14 ${w - 4} 24 Q ${w - 16} 34 ${w - 42} 36 L 8 35 Z"
            fill="#475569" stroke="#cbd5e1" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 12 16 L ${w - 42} 15 L ${w - 14} 24 L ${w - 42} 33 L 12 32 Z"
            fill="#334155"/>
      <circle cx="24" cy="24" r="7.5" fill="none" stroke="#f8fafc" stroke-width="1.3" opacity="0.88"/>
      <line x1="15" y1="24" x2="33" y2="24" stroke="#f8fafc" stroke-width="1" opacity="0.7"/>
      <rect x="${w * 0.42}" y="17" width="32" height="14" rx="3" fill="#64748b" stroke="#e2e8f0" stroke-width="1.1"/>
      <circle cx="${w * 0.53}" cy="24" r="3" fill="#0f172a"/>
      <circle cx="44" cy="24" r="4.8" fill="#94a3b8" stroke="#0f172a" stroke-width="1.1"/>
      <line x1="33" y1="24" x2="44" y2="24" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${w - 30}" cy="24" r="5.2" fill="#94a3b8" stroke="#0f172a" stroke-width="1.1"/>
      <line x1="${w - 30}" y1="22.5" x2="${w - 16}" y2="22.5" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="${w - 30}" y1="25.5" x2="${w - 16}" y2="25.5" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
    `;
  }

  if (shipId === "submarine") {
    // Sleek dark obsidian submarine hull, forward dive planes, conning sail, stern fins & prop
    return `
      <rect x="11" y="9" width="6" height="30" rx="2" fill="#334155" stroke="#94a3b8" stroke-width="1.1"/>
      <rect x="${w - 34}" y="10" width="5" height="28" rx="2" fill="#334155" stroke="#94a3b8" stroke-width="1.1"/>
      <path d="M 10 21 Q 18 16 42 15 L ${w - 30} 15 Q ${w - 6} 16 ${w - 5} 24 Q ${w - 6} 32 ${w - 30} 33 L 42 33 Q 18 32 10 27 L 5 27 L 5 21 Z"
            fill="#1e293b" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round"/>
      <line x1="18" y1="24" x2="${w - 14}" y2="24" stroke="#475569" stroke-width="1.4" stroke-dasharray="6 4"/>
      <rect x="${w * 0.54}" y="18.5" width="24" height="11" rx="5.5" fill="#334155" stroke="#cbd5e1" stroke-width="1.2"/>
      <circle cx="${w * 0.65}" cy="24" r="2.2" fill="#38bdf8"/>
    `;
  }

  // destroyer (length 2): sharp escort hull, forward gun, bridge, stern helipad marking
  return `
    <path d="M 7 15 L ${w - 28} 13 Q ${w - 10} 16 ${w - 4} 24 Q ${w - 10} 32 ${w - 28} 35 L 7 33 Z"
          fill="#475569" stroke="#cbd5e1" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M 11 18 L ${w - 28} 16 L ${w - 11} 24 L ${w - 28} 32 L 11 30 Z"
          fill="#334155"/>
    <circle cx="19" cy="24" r="5" fill="none" stroke="#f8fafc" stroke-width="1.2" opacity="0.85"/>
    <rect x="${w * 0.36}" y="18" width="20" height="12" rx="2.5" fill="#64748b" stroke="#e2e8f0" stroke-width="1"/>
    <circle cx="${w - 21}" cy="24" r="4.5" fill="#94a3b8" stroke="#0f172a" stroke-width="1.1"/>
    <line x1="${w - 21}" y1="24" x2="${w - 10}" y2="24" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
  `;
}

export function renderShipSvg(
  shipId: ShipId,
  orientation: Orientation,
  opts: { sunk?: boolean; ghost?: "ok" | "bad"; mini?: boolean } = {}
): string {
  const len = SHIP_LENGTHS[shipId];
  const w = len * 48;
  const h = 48;
  const inner = drawHorizontalShipContent(shipId, len);

  const classes = ["ship-svg"];
  if (opts.sunk) classes.push("sunk");
  if (opts.ghost === "ok") classes.push("ghost-ok");
  if (opts.ghost === "bad") classes.push("ghost-bad");
  if (opts.mini) classes.push("mini");

  if (orientation === "V") {
    return `
      <svg class="${classes.join(" ")}" viewBox="0 0 ${h} ${w}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g transform="translate(${h}, 0) rotate(90)">
          ${inner}
        </g>
      </svg>
    `;
  }

  return `
    <svg class="${classes.join(" ")}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      ${inner}
    </svg>
  `;
}
