import type { Language, ZonePhase } from "./types";

const EN_STRINGS = {
  title: "SNAKE.IO",
  bestLength: "Best Length: {val}",
  skinLabel: "Skin",
  playBtn: "Play Arena",
  playAgainBtn: "Play Again",
  lobbiesBtn: "Lobbies",
  settingsBtn: "Arena & Bots",
  sfxOn: "SFX: On",
  sfxOff: "SFX: Off",
  leaveBtn: "Leave",
  lengthLabel: "Length",
  killsLabel: "Kills",
  rankLabel: "Rank",
  leaderboardTitle: "Leaderboard",
  zoneStable: "Circle Stable ({s}s)",
  zoneShrinking: "Circle Shrinking! ({s}s)",
  zoneExpanding: "Circle Expanding ({s}s)",
  zoneWarning: "OUTSIDE DYNAMIC CIRCLE — RETURN TO SAFE ZONE!",
  deathWall: "Crashed outside the arena!",
  deathZone: "Eliminated by the Dynamic Circle!",
  deathSnake: "Eliminated by {name}!",
  controlsHint: "Mouse / WASD to steer • Space / Click to Boost",
  settingsTitle: "Arena & Bot Settings",
  enableBots: "Enable AI Bots",
  botCount: "Bot Count (0–15)",
  botDifficulty: "Bot Difficulty",
  diffEasy: "Easy",
  diffMedium: "Medium",
  diffHard: "Hard",
  statsTitle: "Encrypted CO-OP Stats",
  statsGames: "Games",
  statsBestLen: "Best Length",
  statsKills: "Total Kills",
  statsTampered: "Data reset: tampering detected",
  closeBtn: "Close",
  lobbiesTitle: "CO-OP Lobbies",
  refreshBtn: "Refresh",
  createLobbyBtn: "Create",
  lobbyNamePlaceholder: "New lobby name...",
  renamePlaceholder: "Rename active lobby...",
  renameBtn: "Rename",
  joinBtn: "Join",
  leaveLobbyBtn: "Leave Lobby",
  activeBadge: "Active",
  noLobbies: "No active CO-OP lobbies found.",
  lobbyUnavailable: "CO-OP launcher required for lobby sync.",
  lobbyMembersCount: "{players}/{max} players • Host: {host}",
} as const;

export type I18nKey = keyof typeof EN_STRINGS;

const FR_STRINGS: Record<I18nKey, string> = {
  title: "SNAKE.IO",
  bestLength: "Meilleure Taille : {val}",
  skinLabel: "Apparence",
  playBtn: "Jouer",
  playAgainBtn: "Rejouer",
  lobbiesBtn: "Salons",
  settingsBtn: "Arène & Bots",
  sfxOn: "Son : Oui",
  sfxOff: "Son : Non",
  leaveBtn: "Quitter",
  lengthLabel: "Taille",
  killsLabel: "Éliminations",
  rankLabel: "Rang",
  leaderboardTitle: "Classement",
  zoneStable: "Cercle Stable ({s}s)",
  zoneShrinking: "Cercle Rétrécit ! ({s}s)",
  zoneExpanding: "Cercle S'étend ({s}s)",
  zoneWarning: "HORS DU CERCLE DYNAMIQUE — RENTREZ !",
  deathWall: "Écrasé contre le mur !",
  deathZone: "Éliminé par le Cercle Dynamique !",
  deathSnake: "Éliminé par {name} !",
  controlsHint: "Souris / ZQSD pour diriger • Espace / Clic pour Booster",
  settingsTitle: "Paramètres Arène & Bots",
  enableBots: "Activer les bots IA",
  botCount: "Nombre de bots (0–15)",
  botDifficulty: "Difficulté des bots",
  diffEasy: "Facile",
  diffMedium: "Moyen",
  diffHard: "Difficile",
  statsTitle: "Stats Chiffrées CO-OP",
  statsGames: "Parties",
  statsBestLen: "Record Taille",
  statsKills: "Éliminations",
  statsTampered: "Données réinitialisées : altération détectée",
  closeBtn: "Fermer",
  lobbiesTitle: "Salons CO-OP",
  refreshBtn: "Actualiser",
  createLobbyBtn: "Créer",
  lobbyNamePlaceholder: "Nom du salon...",
  renamePlaceholder: "Renommer le salon actif...",
  renameBtn: "Renommer",
  joinBtn: "Rejoindre",
  leaveLobbyBtn: "Quitter le salon",
  activeBadge: "Actif",
  noLobbies: "Aucun salon CO-OP actif.",
  lobbyUnavailable: "Lanceur CO-OP requis pour les salons.",
  lobbyMembersCount: "{players}/{max} joueurs • Hôte : {host}",
};

const DE_STRINGS: Record<I18nKey, string> = {
  title: "SNAKE.IO",
  bestLength: "Beste Länge: {val}",
  skinLabel: "Skin",
  playBtn: "Arena Starten",
  playAgainBtn: "Nochmal spielen",
  lobbiesBtn: "Lobbys",
  settingsBtn: "Arena & Bots",
  sfxOn: "Ton: Ein",
  sfxOff: "Ton: Aus",
  leaveBtn: "Verlassen",
  lengthLabel: "Länge",
  killsLabel: "Kills",
  rankLabel: "Rang",
  leaderboardTitle: "Rangliste",
  zoneStable: "Kreis Stabil ({s}s)",
  zoneShrinking: "Kreis Schrumpft! ({s}s)",
  zoneExpanding: "Kreis Wächst ({s}s)",
  zoneWarning: "AUSSERHALB DES KREISES — ZURÜCK IN DIE ZONE!",
  deathWall: "Gegen die Wand geprallt!",
  deathZone: "Vom Dynamischen Kreis eliminiert!",
  deathSnake: "Eliminiert von {name}!",
  controlsHint: "Maus / WASD zum Lenken • Leertaste / Klick für Boost",
  settingsTitle: "Arena- & Bot-Einstellungen",
  enableBots: "KI-Bots aktivieren",
  botCount: "Bot-Anzahl (0–15)",
  botDifficulty: "Bot-Schwierigkeit",
  diffEasy: "Leicht",
  diffMedium: "Mittel",
  diffHard: "Schwer",
  statsTitle: "Verschlüsselte CO-OP-Stats",
  statsGames: "Spiele",
  statsBestLen: "Rekord-Länge",
  statsKills: "Kills Gesamt",
  statsTampered: "Daten zurückgesetzt: Manipulation erkannt",
  closeBtn: "Schließen",
  lobbiesTitle: "CO-OP Lobbys",
  refreshBtn: "Aktualisieren",
  createLobbyBtn: "Erstellen",
  lobbyNamePlaceholder: "Neuer Lobby-Name...",
  renamePlaceholder: "Aktive Lobby umbenennen...",
  renameBtn: "Umbenennen",
  joinBtn: "Beitreten",
  leaveLobbyBtn: "Lobby verlassen",
  activeBadge: "Aktiv",
  noLobbies: "Keine aktiven CO-OP Lobbys.",
  lobbyUnavailable: "CO-OP Launcher für Lobbys erforderlich.",
  lobbyMembersCount: "{players}/{max} Spieler • Host: {host}",
};

const DICTIONARIES: Record<Language, Record<I18nKey, string>> = {
  en: EN_STRINGS,
  fr: FR_STRINGS,
  de: DE_STRINGS,
};

export function normalizeLanguage(raw: unknown): Language {
  if (raw === "fr" || raw === "de" || raw === "en") return raw;
  return "en";
}

export function t(
  lang: Language,
  key: I18nKey,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[lang] ?? EN_STRINGS;
  let template: string = dict[key] ?? EN_STRINGS[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

export function translateZonePhase(lang: Language, phase: ZonePhase, seconds: number): string {
  const key: I18nKey =
    phase === "shrinking"
      ? "zoneShrinking"
      : phase === "expanding"
      ? "zoneExpanding"
      : "zoneStable";
  return t(lang, key, { s: Math.max(0, Math.ceil(seconds)) });
}
