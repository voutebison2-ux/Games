import type { Language, TrackId } from "./types";

const EN_STRINGS = {
  title: "DRIFT ARENA",
  trackHarbor: "Harbor GP",
  trackNeon: "Neon Hairpins",
  trackAlpine: "Alpine Switchback",
  startRaceBtn: "Start Race",
  raceAgainBtn: "Race Again",
  lobbiesBtn: "Lobbies",
  settingsBtn: "Race & Bots",
  sfxOn: "SFX: On",
  sfxOff: "SFX: Off",
  leaveBtn: "Leave",
  controlsHint: "WASD / Arrows: Drive • Space: Handbrake Drift • Shift: Nitro",
  posLabel: "Pos",
  lapLabel: "Lap",
  speedUnit: "km/h",
  nitroLabel: "NITRO",
  driftLabel: "DRIFT",
  comboLabel: "LIVE",
  goLabel: "GO!",
  finishTitle: "RACE COMPLETE",
  podiumPos: "#{pos}",
  scoreLabel: "Final Score: {score}",
  settingsTitle: "Race & AI Rival Settings",
  enableBots: "Enable AI Rivals",
  botCount: "Rival Count (0–5)",
  botDifficulty: "Rival Difficulty",
  diffEasy: "Easy",
  diffMedium: "Medium",
  diffHard: "Hard",
  statsTitle: "Encrypted CO-OP Stats",
  statsRaces: "Races",
  statsWins: "Wins",
  statsBestScore: "Best Score",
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
  title: "DRIFT ARENA",
  trackHarbor: "Grand Prix du Port",
  trackNeon: "Épingles Néon",
  trackAlpine: "Lacets Alpins",
  startRaceBtn: "Lancer la Course",
  raceAgainBtn: "Rejouer",
  lobbiesBtn: "Salons",
  settingsBtn: "Course & Bots",
  sfxOn: "Son : Oui",
  sfxOff: "Son : Non",
  leaveBtn: "Quitter",
  controlsHint: "ZQSD / Flèches : Conduire • Espace : Drift • Maj : Nitro",
  posLabel: "Pos",
  lapLabel: "Tour",
  speedUnit: "km/h",
  nitroLabel: "NITRO",
  driftLabel: "DRIFT",
  comboLabel: "DIRECT",
  goLabel: "PARTEZ !",
  finishTitle: "COURSE TERMINÉE",
  podiumPos: "#{pos}",
  scoreLabel: "Score Final : {score}",
  settingsTitle: "Paramètres Course & Rivaux IA",
  enableBots: "Activer les rivaux IA",
  botCount: "Nombre de rivaux (0–5)",
  botDifficulty: "Difficulté des rivaux",
  diffEasy: "Facile",
  diffMedium: "Moyen",
  diffHard: "Difficile",
  statsTitle: "Stats Chiffrées CO-OP",
  statsRaces: "Courses",
  statsWins: "Victoires",
  statsBestScore: "Meilleur Score",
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
  title: "DRIFT ARENA",
  trackHarbor: "Hafen-GP",
  trackNeon: "Neon-Haarnadeln",
  trackAlpine: "Alpenpass",
  startRaceBtn: "Rennen Starten",
  raceAgainBtn: "Nochmal fahren",
  lobbiesBtn: "Lobbys",
  settingsBtn: "Rennen & Bots",
  sfxOn: "Ton: Ein",
  sfxOff: "Ton: Aus",
  leaveBtn: "Verlassen",
  controlsHint: "WASD / Pfeile: Fahren • Leertaste: Drift • Shift: Nitro",
  posLabel: "Pos",
  lapLabel: "Runde",
  speedUnit: "km/h",
  nitroLabel: "NITRO",
  driftLabel: "DRIFT",
  comboLabel: "LIVE",
  goLabel: "LOS!",
  finishTitle: "RENNEN BEENDET",
  podiumPos: "#{pos}",
  scoreLabel: "Endpunktzahl: {score}",
  settingsTitle: "Renn- & KI-Rivalen-Einstellungen",
  enableBots: "KI-Rivalen aktivieren",
  botCount: "Rivalen-Anzahl (0–5)",
  botDifficulty: "Rivalen-Schwierigkeit",
  diffEasy: "Leicht",
  diffMedium: "Mittel",
  diffHard: "Schwer",
  statsTitle: "Verschlüsselte CO-OP-Stats",
  statsRaces: "Rennen",
  statsWins: "Siege",
  statsBestScore: "Bestwert",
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

export function translateTrack(lang: Language, trackId: TrackId): string {
  const map: Record<TrackId, I18nKey> = {
    harbor: "trackHarbor",
    neon: "trackNeon",
    alpine: "trackAlpine",
  };
  return t(lang, map[trackId]);
}
