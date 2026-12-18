import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import * as SkeletonUtils from './vendor/SkeletonUtils.js';

// =========================================================================
// NEO VICE 2099 — CO-OP Platform Edition (100% GameRules.md Compliant)
// Offline Three.js · Real 3D Human Models & 21 PBR Textures · EN/FR/DE
// Theme Sync · Encrypted CO-OP Saves · Centralized Lobbies · Session AI Chat
// =========================================================================

const COOP = window.COOP;

// --- EN / FR / DE Localization (Strict 3-language CO-OP spec) ---
const I18N = {
  en: {
    controls: '[WASD] Move/Drive · [E] Car · [1-6] Guns · [R] Reload · [I] Inventory · [T] NPC Chat · [Y] City Chat · [B] Lobby · [L] Lighting · [P] City Menu',
    startSub: 'CYBERPUNK OPEN-WORLD ACTION & DRIVING · 3D MODELS & PBR TEXTURES',
    enterCity: 'ENTER THE CITY',
    lobbiesBtn: 'CO-OP LOBBIES',
    features:
      '<b>Animated 3D Models &amp; 21 PBR Textures</b> · <b>Cyberpunk Metropolis</b> (Flying EVs, Holograms, Day/Night, Rain)<br/>' +
      '<b>6-Weapon Arsenal &amp; Black Market [I]</b> · <b>Heavy Car Physics &amp; Police Chases</b> · <b>AI Street Chat [T]/[Y]</b> · <b>Encrypted CO-OP Saves</b>',
    loadingModels: 'Loading 3D models & PBR textures...',
    loadedModel: (ok, total) => `Loaded ${ok}/${total} 3D models...`,
    readyStatus: (ok) => `Ready! ${ok} animated 3D models + 21 PBR textures loaded.`,
    playerLabel: (name) => `Agent: ${name}`,
    scoreLabel: (s) => `Score: ${s}`,
    lobbySolo: 'Lobby: Solo',
    lobbyTag: (id) => `Lobby: ${id}`,
    chatBtn: 'Chat [Y]',
    cityMenuBtn: 'City Menu [P]',
    maxtacAlert: 'MAXTAC DEPLOYED — LETHAL FORCE AUTHORIZED',
    nitro: 'NITRO',
    chassis: 'CHASSIS',
    afterburner: 'AFTERBURNER!',
    heavyDrift: 'HEAVY DRIFT!',
    weapons: ['Unarmed', '9mm Pistol', 'Micro SMG', 'Combat Shotgun', 'M4 Carbine', 'RPG-7 Launcher'],
    hotbar: ['1: Fists', '2: 9mm', '3: SMG', '4: Shotgun', '5: M4', '6: RPG-7'],
    items: {
      medkit: { name: 'Medkit', desc: '+50 Health' },
      armor: { name: 'Kevlar Plate', desc: '+50 Armor' },
      ammo: { name: 'Ammo Pack', desc: 'Refill bullets & shells' },
      rpg: { name: 'RPG Rockets (x3)', desc: '+3 Explosive Rockets' },
      nitro: { name: 'Nitro Canister', desc: '100% Car Nitro' },
    },
    invTitle: 'INVENTORY & AMMU-NATION BLACK MARKET',
    invArsenal: 'ARSENAL (CLICK TO EQUIP)',
    invSupplies: 'SUPPLIES (USE OR BUY)',
    invClose: 'CLOSE INVENTORY [I]',
    equipped: 'EQUIPPED',
    equip: 'EQUIP',
    use: 'USE',
    notEnoughCash: 'NOT ENOUGH EDDIES',
    needCash: (p) => `Need $${p}`,
    cityModalTitle: 'NEO VICE 2099 // CITY CONTROLS',
    cityTodLbl: 'TIME OF DAY & CYBERPUNK LIGHTING',
    todDawn: 'Dawn',
    todNoon: 'Noon',
    todSunset: 'Sunset',
    todNight: 'Midnight',
    resumeBtn: 'RESUME GAME [P]',
    spawnCarBtn: 'SPAWN CYBER SUPERCAR',
    maxtacBtn: 'TRIGGER 5★ MAXTAC RAID',
    cityLobbyBtn: 'OPEN CO-OP LOBBIES [B]',
    leaveBtn: 'LEAVE GAME',
    lightingStyle: 'LIGHTING STYLE',
    todNames: ['Dark Neo-Noir Night', 'Rainy Cyber Dusk', 'Dark Sunset', 'Overcast Day'],
    delivered: 'DELIVERED',
    supercarSpawned: 'Cyber Veloce GT Spawned!',
    enterCar: (name) => `[E] Enter ${name}`,
    stealCar: (name) => `[E] Steal ${name}`,
    talkNpc: (name, persona) => `[T] Talk to ${name} (${persona})`,
    carControlsHint: '[Space] Drift · [Shift] Nitro · [E] Exit',
    wantedLevel: (s) => `WANTED LEVEL ${s}`,
    dispatchWanted: (s, r) => `NCPD DISPATCH: Code 3 (${s}★) — ${r}. Deploying tactical units!`,
    flyingEvInbound: 'NCPD FLYING EV INBOUND',
    flyingEvSub: 'Armed Aerial Patrol Locking Target!',
    maxtacTitle: 'MAXTAC DEPLOYED',
    maxtacSub: 'Threat Level Critical — Elite AV Inbound!',
    maxtacDispatch: 'MAXTAC CONTROL: Dropship Echo-1 descending on coordinates.',
    maxtacGroundTitle: 'MAXTAC SQUAD ON THE GROUND!',
    maxtacGroundSub: '3 Armored Operatives Engaging!',
    flatlinedTitle: 'FLATLINED // WASTED',
    flatlinedSub: 'Trauma Team reviving you in 3 seconds...',
    crewRecruited: 'CREW RECRUITED',
    crewFollowing: (n) => `${n} is following you!`,
    alertedNcpd: (n) => `${n.toUpperCase()} ALERTED NCPD!`,
    gaveEddies: (n) => `${n.toUpperCase()} GAVE EDDIES`,
    assault: 'ASSAULT',
    maxtacDown: 'MAXTAC OPERATIVE NEUTRALIZED!',
    ncpdDown: 'NCPD OFFICER DOWN',
    maxtacEng: 'MAXTAC ENGAGEMENT',
    officerDown: 'OFFICER DOWN',
    crateLoot: 'CRATE LOOT',
    stuntLaunch: 'HEAVY STUNT LAUNCH!',
    gtaCrime: 'GRAND THEFT AUTO',
    stoleCop: 'STOLE NCPD ENFORCER',
    explosives: 'EXPLOSIVES DETONATED',
    evDestroyed: 'FLYING EV DESTROYED!',
    streetDeal: 'STREET DEAL',
    streetDealSub: '+40 HP, +35 Armor & Ammo',
    mugged: (n) => `MUGGED ${n.toUpperCase()}`,
    streetRobbery: 'STREET ROBBERY',
    cyberMassacre: 'CYBERPSYCHO ALERT',
    welcomeSub: 'Cars [E] · Guns [1-6] · Chat [T]/[Y] · City Menu [P]',
    chatNpcTitle: (name, persona) => `STREET CHAT — ${name.toUpperCase()} (${persona})`,
    chatCityTitle: 'NEO VICE CITY CHAT',
    chatPlaceholder: 'Type a message and press Enter or Send...',
    chatSend: 'Send',
    chatClear: 'Clear',
    chatClose: 'Close',
    chatEmpty: 'No messages yet. Say hello or ask for street intel!',
    actGreet: 'Wave / Greet',
    actRecruit: 'Recruit Crew',
    actDance: 'Dance Party!',
    actTrade: 'Street Deal ($100)',
    actRob: 'Rob!',
    lobbyTitle: 'CO-OP LOBBIES',
    lobbyPlaceholder: 'New lobby name...',
    lobbyCreate: 'Create',
    lobbyRefresh: 'Refresh',
    lobbyRename: 'Rename Active',
    lobbyLeave: 'Leave Lobby',
    lobbyJoin: 'Join',
    lobbyActive: (id) => `Active Lobby: ${id}`,
    lobbyNone: 'Not currently in a lobby (Solo mode).',
    lobbyEmpty: 'No active lobbies for Neo Vice 2099 yet. Create one!',
    lobbyClose: 'Close',
    fpsStatus: (fps, hostiles, evs, mt) => `FPS: ${fps} | Hostiles: ${hostiles} | EVs: ${evs} | MaxTac: ${mt ? 'ACTIVE' : 'Standby'}`,
    personas: ['Street Racer', 'Netrunner Hacker', 'Ripperdoc', 'Corpo Exec', 'Club Promoter', 'Courier', 'Black Market Fixer'],
    dancerPersona: 'Street Dancer',
    fallbackReplies: {
      flee: 'MaxTac is inbound! I am not getting flatlined tonight!',
      dance: 'Rain and neon bass — watch these moves!',
      follow: 'I got your six through the dark sector!',
      gift: 'Take my eddies and walk away!',
      cops: 'NCPD! Armed suspect on the boulevard!',
      dealOk: 'Fresh chrome and mags. Stay sharp out there!',
      dealNo: 'No eddies? Come back with $100.',
      ambient: [
        'Keep your head down — NCPD flying EVs are scanning Sector 7.',
        'If you hit 4 stars, MaxTac drops straight from orbit.',
        'That supercar drifts like a beast in the neon rain.',
        'Watch the explosive red barrels near the intersections.',
      ],
    },
  },
  fr: {
    controls: '[WASD] Bouger/Conduire · [E] Voiture · [1-6] Armes · [R] Recharger · [I] Inventaire · [T] Parler PNJ · [Y] Chat · [B] Salon · [L] Lumière · [P] Menu Ville',
    startSub: 'ACTION & CONDUITE CYBERPUNK MONDE OUVERT · MODÈLES 3D & TEXTURES PBR',
    enterCity: 'ENTRER DANS LA VILLE',
    lobbiesBtn: 'SALONS CO-OP',
    features:
      '<b>Modèles 3D animés &amp; 21 textures PBR</b> · <b>Métropole Cyberpunk</b> (Aérodynes, Hologrammes, Jour/Nuit, Pluie)<br/>' +
      '<b>6 Armes &amp; Marché Noir [I]</b> · <b>Conduite &amp; Poursuites Police</b> · <b>Chat IA [T]/[Y]</b> · <b>Sauvegarde CO-OP chiffrée</b>',
    loadingModels: 'Chargement des modèles 3D et textures PBR...',
    loadedModel: (ok, total) => `${ok}/${total} modèles 3D chargés...`,
    readyStatus: (ok) => `Prêt ! ${ok} modèles 3D animés + 21 textures PBR chargés.`,
    playerLabel: (name) => `Agent : ${name}`,
    scoreLabel: (s) => `Score : ${s}`,
    lobbySolo: 'Salon : Solo',
    lobbyTag: (id) => `Salon : ${id}`,
    chatBtn: 'Chat [Y]',
    cityMenuBtn: 'Menu Ville [P]',
    maxtacAlert: 'MAXTAC DÉPLOYÉ — FORCE LÉTALE AUTORISÉE',
    nitro: 'NITRO',
    chassis: 'CHÂSSIS',
    afterburner: 'POSTCOMBUSTION !',
    heavyDrift: 'DRIFT LOURD !',
    weapons: ['Mains nues', 'Pistolet 9mm', 'Micro SMG', 'Fusil à pompe', 'Carabine M4', 'Lance-roquettes RPG-7'],
    hotbar: ['1: Poings', '2: 9mm', '3: SMG', '4: Pompe', '5: M4', '6: RPG-7'],
    items: {
      medkit: { name: 'Trousse de soins', desc: '+50 Santé' },
      armor: { name: 'Plaque Kevlar', desc: '+50 Armure' },
      ammo: { name: 'Pack Munitions', desc: 'Recharge balles & cartouches' },
      rpg: { name: 'Roquettes RPG (x3)', desc: '+3 Roquettes explosives' },
      nitro: { name: 'Bonbonne Nitro', desc: '100% Nitro véhicule' },
    },
    invTitle: 'INVENTAIRE & MARCHÉ NOIR AMMU-NATION',
    invArsenal: 'ARSENAL (CLIQUER POUR ÉQUIPER)',
    invSupplies: 'ÉQUIPEMENT (UTILISER OU ACHETER)',
    invClose: 'FERMER INVENTAIRE [I]',
    equipped: 'ÉQUIPÉ',
    equip: 'ÉQUIPER',
    use: 'UTILISER',
    notEnoughCash: 'PAS ASSEZ DE CRÉDITS',
    needCash: (p) => `Besoin de $${p}`,
    cityModalTitle: 'NEO VICE 2099 // CONTRÔLES VILLE',
    cityTodLbl: 'HEURE & ÉCLAIRAGE CYBERPUNK',
    todDawn: 'Aube',
    todNoon: 'Midi',
    todSunset: 'Crépuscule',
    todNight: 'Minuit',
    resumeBtn: 'REPRENDRE [P]',
    spawnCarBtn: 'FAIRE APPARAÎTRE SUPERCAR',
    maxtacBtn: 'DÉCLENCHER RAID MAXTAC 5★',
    cityLobbyBtn: 'OUVRIR SALONS CO-OP [B]',
    leaveBtn: 'QUITTER LE JEU',
    lightingStyle: 'ÉCLAIRAGE',
    todNames: ['Nuit Néo-Noire', 'Crépuscule Pluvieux', 'Coucher de Soleil', 'Jour Couvert'],
    delivered: 'LIVRÉ',
    supercarSpawned: 'Cyber Veloce GT apparue !',
    enterCar: (name) => `[E] Monter dans ${name}`,
    stealCar: (name) => `[E] Voler ${name}`,
    talkNpc: (name, persona) => `[T] Parler à ${name} (${persona})`,
    carControlsHint: '[Espace] Drift · [Maj] Nitro · [E] Sortir',
    wantedLevel: (s) => `INDICE DE RECHERCHE ${s}`,
    dispatchWanted: (s, r) => `NCPD : Code 3 (${s}★) — ${r}. Déploiement tactique !`,
    flyingEvInbound: 'AÉRODYNE NCPD EN APPROCHE',
    flyingEvSub: 'Patrouille aérienne armée verrouillée !',
    maxtacTitle: 'MAXTAC DÉPLOYÉ',
    maxtacSub: 'Menace critique — Unité d’élite en approche !',
    maxtacDispatch: 'CONTRÔLE MAXTAC : Transport Echo-1 en descente.',
    maxtacGroundTitle: 'ESCOUADE MAXTAC AU SOL !',
    maxtacGroundSub: '3 Agents blindés engagés !',
    flatlinedTitle: 'HORS SERVICE',
    flatlinedSub: 'Réanimation Trauma Team dans 3 secondes...',
    crewRecruited: 'ÉQUIPIER RECRUTÉ',
    crewFollowing: (n) => `${n} vous suit !`,
    alertedNcpd: (n) => `${n.toUpperCase()} A ALERTÉ LA POLICE !`,
    gaveEddies: (n) => `${n.toUpperCase()} VOUS A DONNÉ DES CRÉDITS`,
    assault: 'AGRESSION',
    maxtacDown: 'AGENT MAXTAC NEUTRALISÉ !',
    ncpdDown: 'OFFICIER NCPD À TERRE',
    maxtacEng: 'ENGAGEMENT MAXTAC',
    officerDown: 'OFFICIER À TERRE',
    crateLoot: 'BUTIN DE CAISSE',
    stuntLaunch: 'SAUT ACROBATIQUE !',
    gtaCrime: 'VOL DE VÉHICULE',
    stoleCop: 'VOITURE DE POLICE VOLÉE',
    explosives: 'EXPLOSIFS DÉCLENCHÉS',
    evDestroyed: 'AÉRODYNE DÉTRUIT !',
    streetDeal: 'DEAL DE RUE',
    streetDealSub: '+40 Santé, +35 Armure & Munitions',
    mugged: (n) => `${n.toUpperCase()} BRAQUÉ`,
    streetRobbery: 'BRAQUAGE DE RUE',
    cyberMassacre: 'ALERTE CYBERPSYCHO',
    welcomeSub: 'Voitures [E] · Armes [1-6] · Chat [T]/[Y] · Menu Ville [P]',
    chatNpcTitle: (name, persona) => `CHAT DE RUE — ${name.toUpperCase()} (${persona})`,
    chatCityTitle: 'CHAT NEO VICE',
    chatPlaceholder: 'Écrivez un message et appuyez sur Entrée ou Envoyer...',
    chatSend: 'Envoyer',
    chatClear: 'Effacer',
    chatClose: 'Fermer',
    chatEmpty: 'Aucun message. Dites bonjour ou demandez des infos !',
    actGreet: 'Saluer',
    actRecruit: 'Recruter',
    actDance: 'Danser !',
    actTrade: 'Deal ($100)',
    actRob: 'Braquer !',
    lobbyTitle: 'SALONS CO-OP',
    lobbyPlaceholder: 'Nom du nouveau salon...',
    lobbyCreate: 'Créer',
    lobbyRefresh: 'Actualiser',
    lobbyRename: 'Renommer',
    lobbyLeave: 'Quitter le salon',
    lobbyJoin: 'Rejoindre',
    lobbyActive: (id) => `Salon actif : ${id}`,
    lobbyNone: 'Aucun salon actif (mode Solo).',
    lobbyEmpty: 'Aucun salon Neo Vice 2099 actif. Créez-en un !',
    lobbyClose: 'Fermer',
    fpsStatus: (fps, hostiles, evs, mt) => `FPS : ${fps} | Hostiles : ${hostiles} | EV : ${evs} | MaxTac : ${mt ? 'ACTIF' : 'Veille'}`,
    personas: ['Pilote de rue', 'Netrunner', 'Charcudoc', 'Cadre Corpo', 'Promoteur', 'Coursier', 'Fixer'],
    dancerPersona: 'Danseur de rue',
    fallbackReplies: {
      flee: 'MaxTac arrive ! Je ne reste pas ici ce soir !',
      dance: 'Pluie et basses néon — regarde ces mouvements !',
      follow: 'Je couvre tes arrières dans le secteur !',
      gift: 'Prends mes crédits et laisse-moi partir !',
      cops: 'NCPD ! Suspect armé sur le boulevard !',
      dealOk: 'Matos neuf et chargeurs pleins. Reste prudent !',
      dealNo: 'Pas assez ? Reviens avec $100.',
      ambient: [
        'Baisse la tête — les aérodynes NCPD scannent le Secteur 7.',
        'À 4 étoiles, la MaxTac descend directement du ciel.',
        'Cette supercar glisse comme un monstre sous la pluie.',
        'Attention aux barils rouges explosifs aux carrefours.',
      ],
    },
  },
  de: {
    controls: '[WASD] Bewegen/Fahren · [E] Auto · [1-6] Waffen · [R] Nachladen · [I] Inventar · [T] NPC-Chat · [Y] Chat · [B] Lobby · [L] Licht · [P] Stadtmenü',
    startSub: 'CYBERPUNK OPEN-WORLD ACTION & FAHREN · 3D-MODELLE & PBR-TEXTUREN',
    enterCity: 'STADT BETRETEN',
    lobbiesBtn: 'CO-OP LOBBYS',
    features:
      '<b>Animierte 3D-Modelle &amp; 21 PBR-Texturen</b> · <b>Cyberpunk-Metropole</b> (Flug-EVs, Hologramme, Tag/Nacht, Regen)<br/>' +
      '<b>6 Waffen &amp; Schwarzmarkt [I]</b> · <b>Schwere Fahrphysik &amp; Polizei</b> · <b>KI-Chat [T]/[Y]</b> · <b>Verschlüsselte CO-OP-Saves</b>',
    loadingModels: 'Lade 3D-Modelle & PBR-Texturen...',
    loadedModel: (ok, total) => `${ok}/${total} 3D-Modelle geladen...`,
    readyStatus: (ok) => `Bereit! ${ok} animierte 3D-Modelle + 21 PBR-Texturen geladen.`,
    playerLabel: (name) => `Agent: ${name}`,
    scoreLabel: (s) => `Punkte: ${s}`,
    lobbySolo: 'Lobby: Solo',
    lobbyTag: (id) => `Lobby: ${id}`,
    chatBtn: 'Chat [Y]',
    cityMenuBtn: 'Stadtmenü [P]',
    maxtacAlert: 'MAXTAC EINGESETZT — TÖDLICHE GEWALT FREIGEGEBEN',
    nitro: 'NITRO',
    chassis: 'CHASSIS',
    afterburner: 'NACHBRENNER!',
    heavyDrift: 'DRIFT!',
    weapons: ['Unbewaffnet', '9mm Pistole', 'Micro SMG', 'Schrotflinte', 'M4 Karabiner', 'RPG-7 Werfer'],
    hotbar: ['1: Fäuste', '2: 9mm', '3: SMG', '4: Schrot', '5: M4', '6: RPG-7'],
    items: {
      medkit: { name: 'Medikit', desc: '+50 Gesundheit' },
      armor: { name: 'Kevlar-Platte', desc: '+50 Rüstung' },
      ammo: { name: 'Munitionspaket', desc: 'Kugeln & Patronen auffüllen' },
      rpg: { name: 'RPG-Raketen (x3)', desc: '+3 Sprengraketen' },
      nitro: { name: 'Nitro-Kanister', desc: '100% Auto-Nitro' },
    },
    invTitle: 'INVENTAR & AMMU-NATION SCHWARZMARKT',
    invArsenal: 'ARSENAL (KLICKEN ZUM AUSRÜSTEN)',
    invSupplies: 'VORRÄTE (NUTZEN ODER KAUFEN)',
    invClose: 'INVENTAR SCHLIESSEN [I]',
    equipped: 'AUSGERÜSTET',
    equip: 'AUSRÜSTEN',
    use: 'NUTZEN',
    notEnoughCash: 'NICHT GENUG GELD',
    needCash: (p) => `Benötigt $${p}`,
    cityModalTitle: 'NEO VICE 2099 // STADTOPTIONEN',
    cityTodLbl: 'TAGESZEIT & CYBERPUNK-LICHT',
    todDawn: 'Morgen',
    todNoon: 'Mittag',
    todSunset: 'Abendrot',
    todNight: 'Mitternacht',
    resumeBtn: 'WEITERSPIELEN [P]',
    spawnCarBtn: 'CYBER-SUPERCAR SPAWNEN',
    maxtacBtn: '5★ MAXTAC-ALARM AUSLÖSEN',
    cityLobbyBtn: 'CO-OP LOBBYS ÖFFNEN [B]',
    leaveBtn: 'SPIEL VERLASSEN',
    lightingStyle: 'BELEUCHTUNG',
    todNames: ['Neo-Noir Nacht', 'Regnerische Dämmerung', 'Dunkler Sonnenuntergang', 'Bedeckter Tag'],
    delivered: 'GELIEFERT',
    supercarSpawned: 'Cyber Veloce GT bereit!',
    enterCar: (name) => `[E] Einsteigen: ${name}`,
    stealCar: (name) => `[E] Stehlen: ${name}`,
    talkNpc: (name, persona) => `[T] Sprechen mit ${name} (${persona})`,
    carControlsHint: '[Leertaste] Drift · [Shift] Nitro · [E] Aussteigen',
    wantedLevel: (s) => `FAHNDUNGSSTUFE ${s}`,
    dispatchWanted: (s, r) => `NCPD FUNK: Code 3 (${s}★) — ${r}. Einheiten entsandt!`,
    flyingEvInbound: 'NCPD FLUG-EV IM ANFLUG',
    flyingEvSub: 'Bewaffnete Luftpatrouille im Ziel!',
    maxtacTitle: 'MAXTAC IM EINSATZ',
    maxtacSub: 'Kritische Bedrohung — Elite-AV im Anflug!',
    maxtacDispatch: 'MAXTAC ZENTRALE: Dropship Echo-1 sinkt auf Koordinaten.',
    maxtacGroundTitle: 'MAXTAC-TRUPP AM BODEN!',
    maxtacGroundSub: '3 Gepanzerte Agenten greifen an!',
    flatlinedTitle: 'AUSSER GEFECHT',
    flatlinedSub: 'Trauma Team belebt dich in 3 Sekunden wieder...',
    crewRecruited: 'CREW REKRUTIERT',
    crewFollowing: (n) => `${n} folgt dir!`,
    alertedNcpd: (n) => `${n.toUpperCase()} HAT NCPD ALARMIERT!`,
    gaveEddies: (n) => `${n.toUpperCase()} GAB DIR CREDITS`,
    assault: 'ANGRIFF',
    maxtacDown: 'MAXTAC-AGENT AUSGESCHALTET!',
    ncpdDown: 'NCPD-BEAMTER AM BODEN',
    maxtacEng: 'MAXTAC-GEFECHT',
    officerDown: 'BEAMTER AM BODEN',
    crateLoot: 'KISTEN-BEUTE',
    stuntLaunch: 'STUNT-SPRUNG!',
    gtaCrime: 'AUTODIEBSTAHL',
    stoleCop: 'POLIZEIWAGEN GESTOHLEN',
    explosives: 'SPRENGSTOFF GEZÜNDET',
    evDestroyed: 'FLUG-EV ZERSTÖRT!',
    streetDeal: 'STRASSENDEAL',
    streetDealSub: '+40 HP, +35 Rüstung & Munition',
    mugged: (n) => `${n.toUpperCase()} AUSGERAUBT`,
    streetRobbery: 'STRASSENRAUB',
    cyberMassacre: 'CYBERPSYCHO-ALARM',
    welcomeSub: 'Autos [E] · Waffen [1-6] · Chat [T]/[Y] · Stadtmenü [P]',
    chatNpcTitle: (name, persona) => `STRASSEN-CHAT — ${name.toUpperCase()} (${persona})`,
    chatCityTitle: 'NEO VICE STADT-CHAT',
    chatPlaceholder: 'Nachricht eingeben und Enter oder Senden drücken...',
    chatSend: 'Senden',
    chatClear: 'Leeren',
    chatClose: 'Schließen',
    chatEmpty: 'Noch keine Nachrichten. Sag Hallo oder frag nach Infos!',
    actGreet: 'Grüßen',
    actRecruit: 'Rekrutieren',
    actDance: 'Tanzen!',
    actTrade: 'Deal ($100)',
    actRob: 'Ausrauben!',
    lobbyTitle: 'CO-OP LOBBYS',
    lobbyPlaceholder: 'Neuer Lobby-Name...',
    lobbyCreate: 'Erstellen',
    lobbyRefresh: 'Aktualisieren',
    lobbyRename: 'Umbenennen',
    lobbyLeave: 'Lobby verlassen',
    lobbyJoin: 'Beitreten',
    lobbyActive: (id) => `Aktive Lobby: ${id}`,
    lobbyNone: 'Derzeit in keiner Lobby (Solo-Modus).',
    lobbyEmpty: 'Noch keine Neo Vice 2099 Lobbys aktiv. Erstelle eine!',
    lobbyClose: 'Schließen',
    fpsStatus: (fps, hostiles, evs, mt) => `FPS: ${fps} | Gegner: ${hostiles} | EVs: ${evs} | MaxTac: ${mt ? 'AKTIV' : 'Bereit'}`,
    personas: ['Straßenrennfahrer', 'Netrunner', 'Ripperdoc', 'Konzern-Boss', 'Club-Promoter', 'Kurier', 'Fixer'],
    dancerPersona: 'Straßentänzer',
    fallbackReplies: {
      flee: 'MaxTac ist im Anflug! Ich verschwinde hier!',
      dance: 'Regen und Neon-Bass — sieh dir diese Moves an!',
      follow: 'Ich halte dir im dunklen Sektor den Rücken frei!',
      gift: 'Nimm mein Geld und lass mich in Ruhe!',
      cops: 'NCPD! Bewaffneter Verdächtiger auf dem Boulevard!',
      dealOk: 'Frische Ausrüstung und Munition. Bleib wachsam!',
      dealNo: 'Zu wenig Geld? Komm mit $100 zurück.',
      ambient: [
        'Kopf runter — NCPD Flug-EVs scannen Sektor 7.',
        'Bei 4 Sternen kommt MaxTac direkt aus der Luft.',
        'Dieser Supercar driftet wie ein Biest im Neonregen.',
        'Vorsicht vor den roten Fässern an den Kreuzungen.',
      ],
    },
  },
};

function getLang() {
  const l = COOP ? COOP.getLanguage() : 'en';
  return I18N[l] ? l : 'en';
}
function t() {
  return I18N[getLang()];
}

function applyTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  if (theme.bg) root.style.setProperty('--coop-bg', theme.bg);
  if (theme.surface) root.style.setProperty('--coop-surface', theme.surface);
  if (theme.card) root.style.setProperty('--coop-card', theme.card);
  if (theme.border) root.style.setProperty('--coop-border', theme.border);
  if (theme.text) root.style.setProperty('--coop-text', theme.text);
  if (theme.muted) root.style.setProperty('--coop-muted', theme.muted);
  if (theme.accent) root.style.setProperty('--coop-accent', theme.accent);
  document.body.classList.toggle('coop-light', theme.mode === 'light');
  document.body.classList.toggle('coop-dark', theme.mode !== 'light');
}

// --- Three.js Renderer & Scene ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090818);
scene.fog = new THREE.FogExp2(0x0c0a20, 0.0038);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.18, 560);
const pmremGen = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.62;

const SHARED = {
  sphereGeo: new THREE.SphereGeometry(1, 6, 5),
  boxGeo: new THREE.BoxGeometry(1, 1, 1),
  ringGeo: new THREE.RingGeometry(0.72, 1.0, 24),
  boltGeo: new THREE.BoxGeometry(0.08, 0.08, 1.1),
  tmpV1: new THREE.Vector3(),
};

// --- Procedural WebAudio Engine ---
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, dur, type = 'sawtooth', vol = 0.12, endFreq = null) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), audioCtx.currentTime + dur);
  g.gain.setValueAtTime(vol, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + dur);
}
function playNoise(dur, vol = 0.22, lowpass = 1200) {
  if (!audioCtx) return;
  const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.4);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const flt = audioCtx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = lowpass;
  const g = audioCtx.createGain(); g.gain.value = vol;
  src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
  src.start();
}
const sfxShot = (heavy) => { playNoise(heavy ? 0.22 : 0.11, heavy ? 0.28 : 0.18, heavy ? 850 : 1800); playTone(heavy ? 115 : 185, 0.12, 'triangle', 0.16, 36); };
const sfxPlasma = () => { playTone(680, 0.11, 'sawtooth', 0.08, 190); };
const sfxCrash = (str = 0.6) => { playNoise(0.28, 0.34 * str, 520); playTone(75, 0.24, 'sawtooth', 0.22 * str, 24); };
const sfxExplosion = () => { playNoise(0.90, 0.44, 380); playTone(82, 0.72, 'sawtooth', 0.28, 18); };
const sfxPickup = () => { playTone(587, 0.09, 'sine', 0.11); setTimeout(() => playTone(880, 0.13, 'sine', 0.11), 85); };
const sfxMaxTacAlarm = () => { playTone(440, 0.32, 'sawtooth', 0.16, 880); setTimeout(() => playTone(880, 0.38, 'sawtooth', 0.16, 320), 340); };

// --- Weapons & Game State ---
const WEAPONS = [
  { id: 'fists', dmg: 25, rate: 0.4, range: 3.5, auto: false, spread: 0, pellets: 1, magSize: 0, reload: 0, kb: 12, inf: true, rocket: false },
  { id: 'pistol', dmg: 36, rate: 0.23, range: 88, auto: false, spread: 0.011, pellets: 1, magSize: 12, reload: 1.0, kb: 15, inf: false, rocket: false },
  { id: 'smg', dmg: 22, rate: 0.085, range: 68, auto: true, spread: 0.034, pellets: 1, magSize: 30, reload: 1.3, kb: 11, inf: false, rocket: false },
  { id: 'shotgun', dmg: 26, rate: 0.68, range: 44, auto: false, spread: 0.072, pellets: 7, magSize: 6, reload: 1.55, kb: 24, inf: false, rocket: false },
  { id: 'rifle', dmg: 34, rate: 0.105, range: 125, auto: true, spread: 0.015, pellets: 1, magSize: 30, reload: 1.45, kb: 16, inf: false, rocket: false },
  { id: 'rpg', dmg: 210, rate: 1.3, range: 155, auto: false, spread: 0.004, pellets: 1, magSize: 1, reload: 1.85, kb: 44, inf: false, rocket: true },
];

const state = {
  started: false, cityMenuOpen: false, chatOpen: false, invOpen: false, lobbyOpen: false, wasted: false,
  cash: 1000, score: 0, bestScore: 0, takedowns: 0,
  hp: 100, maxHp: 100, armor: 75, maxArmor: 100,
  wantedStars: 0, wantedHeat: 0,
  maxTacDeployed: false,
  timeOfDay: 21.6,
  weaponIdx: 1,
  mag: [0, 12, 30, 6, 30, 1],
  reserve: [0, 72, 180, 36, 150, 8],
  reloading: false, reloadT: 0, reloadDur: 1,
  items: {
    medkit: { count: 3, price: 150 },
    armor: { count: 2, price: 200 },
    ammo: { count: 2, price: 180 },
    rpg: { count: 2, price: 300 },
    nitro: { count: 2, price: 120 },
  },
  activeVehicle: null, nearbyVehicle: null, nearbyNpc: null,
  camYaw: 0, camPitch: 0.22, shake: 0, hitFlash: 0,
  modelsLoadedCount: 0,
};

function anyModalOpen() {
  return state.cityMenuOpen || state.chatOpen || state.invOpen || state.lobbyOpen;
}

function getBotSettings() {
  const s = COOP ? COOP.getSettings() : {};
  const enabled = s.bots_enabled !== false;
  const count = Math.max(0, Math.min(8, Number(s.bot_count ?? 3)));
  const diff = s.bot_difficulty || 'medium';
  const mult = diff === 'hard' ? 1.35 : diff === 'easy' ? 0.7 : 1.0;
  return { enabled, count, diff, mult };
}

// --- Encrypted CO-OP Anti-Cheat Persistence (NEVER localStorage) ---
let saveTimer = null;
function scheduleSave() {
  if (!COOP) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const payload = {
      cash: state.cash,
      bestScore: Math.max(state.bestScore, state.score),
      takedowns: state.takedowns,
      reserve: state.reserve.slice(),
      items: {
        medkit: state.items.medkit.count,
        armor: state.items.armor.count,
        ammo: state.items.ammo.count,
        rpg: state.items.rpg.count,
        nitro: state.items.nitro.count,
      },
      timeOfDay: Number(state.timeOfDay.toFixed(2)),
    };
    COOP.data.set('save', payload);
  }, 1500);
}

async function loadSavedProgress() {
  if (!COOP) return;
  const res = await COOP.data.get('save');
  if (!res || !res.ok || res.tampered || !res.data || typeof res.data !== 'object') return;
  const d = res.data;
  if (typeof d.cash === 'number' && Number.isFinite(d.cash)) state.cash = Math.max(0, Math.floor(d.cash));
  if (typeof d.bestScore === 'number' && Number.isFinite(d.bestScore)) state.bestScore = Math.max(0, Math.floor(d.bestScore));
  if (typeof d.takedowns === 'number' && Number.isFinite(d.takedowns)) state.takedowns = Math.max(0, Math.floor(d.takedowns));
  if (Array.isArray(d.reserve) && d.reserve.length === 6) {
    state.reserve = d.reserve.map((n, idx) => Math.max(0, Math.floor(Number(n) || state.reserve[idx])));
  }
  if (d.items && typeof d.items === 'object') {
    for (const k of Object.keys(state.items)) {
      if (typeof d.items[k] === 'number') state.items[k].count = Math.max(0, Math.floor(d.items[k]));
    }
  }
  if (typeof d.timeOfDay === 'number' && d.timeOfDay >= 0 && d.timeOfDay < 24) state.timeOfDay = d.timeOfDay;
  document.getElementById('cash').textContent = `$${state.cash}`;
  document.getElementById('inv-cash').textContent = `$${state.cash}`;
  updateWeaponUI();
  updateDayNight();
}

function addScore(pts) {
  if (pts <= 0) return;
  state.score += Math.floor(pts);
  if (state.score > state.bestScore) state.bestScore = state.score;
  document.getElementById('score-line').textContent = t().scoreLabel(state.score);
  if (COOP) {
    COOP.reportScore(state.score);
    if (COOP.getLobby()) COOP.send({ kind: 'score_update', score: state.score, wanted: state.wantedStars });
  }
  scheduleSave();
}

// --- Session-Isolated CO-OP Chat & AI NPC Client (Rule 9 Compliant) ---
const chatState = {
  channel: 'default',
  lastId: 0,
  messages: [],
  seenIds: new Set(),
  pollTimer: null,
  busy: false,
};

function appendChatMessage(sender, text, isAI = false, id = null) {
  if (id != null) {
    if (chatState.seenIds.has(id)) return;
    chatState.seenIds.add(id);
    if (id > chatState.lastId) chatState.lastId = id;
  }
  // Rule 9.4: AI label MUST strictly be "AI" and render ONLY clean answer text
  const cleanSender = isAI ? 'AI' : String(sender || (COOP ? COOP.getPlayerName() : 'Player'));
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  chatState.messages.push({ sender: cleanSender, text: cleanText, isAI });
  if (chatState.messages.length > 60) chatState.messages.shift();
  renderChatLog();
}

function renderChatLog() {
  const log = document.getElementById('npc-chat-log');
  log.innerHTML = '';
  if (!chatState.messages.length) {
    const empty = document.createElement('div');
    empty.style.color = 'var(--coop-muted)';
    empty.textContent = t().chatEmpty;
    log.appendChild(empty);
    return;
  }
  for (const m of chatState.messages) {
    const row = document.createElement('div');
    row.className = 'chat-msg';
    const sp = document.createElement('span');
    sp.className = 'chat-sender' + (m.isAI ? ' ai-label' : '');
    sp.textContent = `${m.sender}:`;
    const body = document.createElement('span');
    body.textContent = m.text;
    row.appendChild(sp);
    row.appendChild(body);
    log.appendChild(row);
  }
  log.scrollTop = log.scrollHeight;
}

async function pollChatHistory() {
  if (!COOP || !COOP.isInLauncher()) return;
  const res = await COOP.chat.history(chatState.lastId, chatState.channel);
  if (res && res.ok && Array.isArray(res.messages)) {
    for (const m of res.messages) {
      appendChatMessage(m.is_ai ? 'AI' : m.sender, m.text, !!m.is_ai, m.id);
    }
  }
}

function inferNpcAction(userText, replyText, situation) {
  const low = `${userText} ${replyText} ${situation}`.toLowerCase();
  if (/gun|shoot|explode|maxtac|tir|waffe|polizei|flee|fuir|flieh/.test(low)) return 'FLEE';
  if (/dance|party|danse|tanz/.test(low)) return 'DANCE';
  if (/follow|crew|suis|recrut|folg|rekrut/.test(low)) return 'FOLLOW';
  if (/rob|braqu|raub|steal/.test(low)) return Math.random() < 0.55 ? 'GIFT_CASH' : 'CALL_COPS';
  return 'CHEER';
}

function fallbackReply(situation, playerText = '') {
  const fb = t().fallbackReplies;
  const low = `${playerText} ${situation}`.toLowerCase();
  if (/gun|shoot|explode|maxtac|tir|waffe/.test(low)) return { action: 'FLEE', reply: fb.flee };
  if (/dance|party|danse|tanz/.test(low)) return { action: 'DANCE', reply: fb.dance };
  if (/follow|crew|suis|folg/.test(low)) return { action: 'FOLLOW', reply: fb.follow };
  if (/money|cash|rob|braqu|raub/.test(low)) {
    return Math.random() < 0.55
      ? { action: 'GIFT_CASH', reply: fb.gift }
      : { action: 'CALL_COPS', reply: fb.cops };
  }
  return { action: 'CHEER', reply: fb.ambient[Math.floor(Math.random() * fb.ambient.length)] };
}

async function askCoopAI(npc, situation, playerText = '', recordUser = true) {
  const lang = getLang();
  const npcLabel = npc ? `${npc.name} (${getPersonaLabel(npc)})` : 'Neo Vice Street Fixer';
  const promptText = playerText || situation;
  const sys = `You roleplay ${npcLabel} in Neo Vice 2099, a neon cyberpunk open-world city. Reply in 1 short punchy sentence (max 18 words) in ${lang}. Output plain dialogue text only with no prefixes or metadata.`;
  const prefix = `[City State: Wanted ${state.wantedStars} stars, Cash $${state.cash}] `;

  if (COOP && COOP.isInLauncher()) {
    const res = await COOP.chat.askAI({
      prompt: promptText,
      model: '0.6B',
      system_prompt: sys,
      prompt_prefix: prefix,
      restrictions: { language: lang, max_tokens: 64, max_chars: 180, temperature: 0.72 },
      channel: chatState.channel,
      record_user: recordUser,
    });
    if (res && res.ok && res.reply) {
      await pollChatHistory();
      const msgId = res.message && res.message.id != null ? res.message.id : null;
      if (msgId == null || !chatState.seenIds.has(msgId)) {
        appendChatMessage('AI', res.reply, true, msgId);
      }
      return { action: inferNpcAction(promptText, res.reply, situation), reply: res.reply };
    }
  }
  // Standalone fallback outside launcher
  if (recordUser && playerText) appendChatMessage(COOP ? COOP.getPlayerName() : 'Player', playerText, false);
  const fb = fallbackReply(situation, playerText);
  appendChatMessage('AI', fb.reply, true);
  return fb;
}

// --- Load Real PBR Textures (uses <img>, zero fetch!) & Bundled Animated 3D GLB Models (zero fetch!) ---
const texLoader = new THREE.TextureLoader();
function loadPBR(prefix, repeat = 1, tint = 0xffffff, metal = 0.08, rough = 0.85) {
  const mk = (url, isColor) => {
    const tx = texLoader.load(url);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(repeat, repeat);
    if (isColor) tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };
  return new THREE.MeshStandardMaterial({
    color: tint,
    map: mk(`./assets/textures/${prefix}_albedo.jpg`, true),
    normalMap: mk(`./assets/textures/${prefix}_normal.jpg`, false),
    roughnessMap: mk(`./assets/textures/${prefix}_roughness.jpg`, false),
    metalness: metal,
    roughness: rough,
  });
}

const gltfLoader = new GLTFLoader();
const loadedAssets = { soldier: null, hvgirl: null, cesium: null, michelle: null };

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function preloadModels() {
  const statusEl = document.getElementById('load-status');
  statusEl.textContent = t().loadingModels;
  const keys = ['soldier', 'hvgirl', 'cesium', 'michelle'];
  let ok = 0;
  await Promise.all(
    keys.map(async (k) => {
      try {
        const mod = await import(`./models/${k}.js`);
        const buf = base64ToArrayBuffer(mod.default);
        await new Promise((resolve) => {
          gltfLoader.parse(
            buf,
            '',
            (gltf) => {
              gltf.scene.traverse((o) => {
                if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
              });
              loadedAssets[k] = gltf;
              ok++;
              state.modelsLoadedCount = ok;
              statusEl.textContent = t().loadedModel(ok, keys.length);
              resolve();
            },
            () => resolve()
          );
        });
      } catch {
        // Fallback procedural geometry if a model fails
      }
    })
  );
  statusEl.textContent = t().readyStatus(ok);
}

// --- Lighting & Weather ---
const sunLight = new THREE.DirectionalLight(0xffb47c, 0.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5; sunLight.shadow.camera.far = 220;
const dCam = 72;
sunLight.shadow.camera.left = -dCam; sunLight.shadow.camera.right = dCam;
sunLight.shadow.camera.top = dCam; sunLight.shadow.camera.bottom = -dCam;
scene.add(sunLight); scene.add(sunLight.target);

const moonLight = new THREE.DirectionalLight(0x6ea8ff, 1.05);
scene.add(moonLight);
const hemiLight = new THREE.HemisphereLight(0x3a4d8c, 0x1a122e, 0.85);
scene.add(hemiLight);
const ambientFill = new THREE.AmbientLight(0x4a5582, 0.42);
scene.add(ambientFill);

const carHeadlight = new THREE.SpotLight(0xdff6ff, 0, 75, Math.PI * 0.27, 0.48, 1.2);
scene.add(carHeadlight); scene.add(carHeadlight.target);
const blastLight = new THREE.PointLight(0xff7a20, 0, 38);
scene.add(blastLight);
let blastLightT = 0;
const sirenLight = new THREE.PointLight(0xff1424, 0, 28);
scene.add(sirenLight);

// Starfield Dome
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(700 * 3);
for (let i = 0; i < 700; i++) {
  const th = Math.random() * Math.PI * 2, ph = Math.acos(0.14 + Math.random() * 0.86);
  starPos[i * 3] = Math.sin(ph) * Math.cos(th) * 380;
  starPos[i * 3 + 1] = Math.cos(ph) * 380;
  starPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 380;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xc8e4ff, size: 1.6, transparent: true, opacity: 0.9 });
scene.add(new THREE.Points(starGeo, starMat));

// Pooled Falling Rain
const RAIN_COUNT = 700;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainOffsets = new Float32Array(RAIN_COUNT * 3);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainOffsets[i * 3] = (Math.random() - 0.5) * 65;
  rainOffsets[i * 3 + 1] = Math.random() * 32;
  rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 65;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0x70c8ff, transparent: true, opacity: 0.36 });
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
rainLines.frustumCulled = false;
scene.add(rainLines);

function updateRain(dt, center) {
  const posAttr = rainGeo.attributes.position;
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainOffsets[i * 3 + 1] -= 34 * dt;
    if (rainOffsets[i * 3 + 1] < 0) {
      rainOffsets[i * 3] = (Math.random() - 0.5) * 65;
      rainOffsets[i * 3 + 1] = 26 + Math.random() * 10;
      rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    const x = center.x + rainOffsets[i * 3], y = rainOffsets[i * 3 + 1], z = center.z + rainOffsets[i * 3 + 2];
    const k = i * 6;
    rainPositions[k] = x; rainPositions[k + 1] = y; rainPositions[k + 2] = z;
    rainPositions[k + 3] = x - 0.14; rainPositions[k + 4] = y - 1.35; rainPositions[k + 5] = z;
  }
  posAttr.needsUpdate = true;
}

// --- Pooled VFX System ---
const PUFF_POOL_SIZE = 96;
const puffPool = [];
for (let i = 0; i < PUFF_POOL_SIZE; i++) {
  const m = new THREE.Mesh(SHARED.sphereGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  m.visible = false; scene.add(m);
  puffPool.push({ mesh: m, active: false, vel: new THREE.Vector3(), age: 0, dur: 0.5, baseScale: 0.3, grow: 2.0, grav: 0 });
}
let puffCursor = 0;
function spawnPuff(pos, col, size, dur, upVel = 2.5, grow = 2.1, grav = 0) {
  const fx = puffPool[puffCursor]; puffCursor = (puffCursor + 1) % PUFF_POOL_SIZE;
  fx.active = true; fx.age = 0; fx.dur = dur; fx.baseScale = size; fx.grow = grow; fx.grav = grav;
  fx.vel.set((Math.random() - 0.5) * 3.5, upVel, (Math.random() - 0.5) * 3.5);
  fx.mesh.position.copy(pos); fx.mesh.scale.setScalar(size);
  fx.mesh.material.color.setHex(col); fx.mesh.material.opacity = 0.92; fx.mesh.visible = true;
}
function spawnSparkBurst(pos, col = 0xffc838, count = 6) {
  for (let i = 0; i < count; i++) {
    const fx = puffPool[puffCursor]; puffCursor = (puffCursor + 1) % PUFF_POOL_SIZE;
    fx.active = true; fx.age = 0; fx.dur = 0.22 + Math.random() * 0.18; fx.baseScale = 0.09; fx.grow = 0.4; fx.grav = 18;
    fx.vel.set((Math.random() - 0.5) * 14, 3 + Math.random() * 8, (Math.random() - 0.5) * 14);
    fx.mesh.position.copy(pos); fx.mesh.scale.setScalar(0.09);
    fx.mesh.material.color.setHex(col); fx.mesh.material.opacity = 1.0; fx.mesh.visible = true;
  }
}

const TRACER_POOL_SIZE = 24;
const tracerPool = [];
for (let i = 0; i < TRACER_POOL_SIZE; i++) {
  const m = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshBasicMaterial({ color: 0xffe466, transparent: true, opacity: 0.9 }));
  m.visible = false; scene.add(m);
  tracerPool.push({ mesh: m, active: false, t: 0 });
}
let tracerCursor = 0;
function spawnTracer(from, to, col = 0xffe466) {
  const dist = from.distanceTo(to); if (dist < 0.2) return;
  const tr = tracerPool[tracerCursor]; tracerCursor = (tracerCursor + 1) % TRACER_POOL_SIZE;
  tr.active = true; tr.t = 0.065;
  tr.mesh.material.color.setHex(col); tr.mesh.material.opacity = 0.95;
  tr.mesh.scale.set(0.04, 0.04, Math.min(dist, 44));
  tr.mesh.position.copy(from).lerp(to, 0.5); tr.mesh.lookAt(to); tr.mesh.visible = true;
}

const RING_POOL_SIZE = 10;
const ringPool = [];
for (let i = 0; i < RING_POOL_SIZE; i++) {
  const m = new THREE.Mesh(SHARED.ringGeo, new THREE.MeshBasicMaterial({ color: 0xff8828, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
  ringPool.push({ mesh: m, active: false, age: 0, dur: 0.55, maxR: 16 });
}
let ringCursor = 0;
function spawnShockwave(pos, col = 0xff8828, maxR = 16) {
  const r = ringPool[ringCursor]; ringCursor = (ringCursor + 1) % RING_POOL_SIZE;
  r.active = true; r.age = 0; r.dur = 0.5; r.maxR = maxR;
  r.mesh.position.set(pos.x, Math.max(0.3, pos.y), pos.z);
  r.mesh.material.color.setHex(col); r.mesh.material.opacity = 0.9; r.mesh.scale.setScalar(1); r.mesh.visible = true;
}

const BOLT_POOL_SIZE = 44;
const boltPool = [];
for (let i = 0; i < BOLT_POOL_SIZE; i++) {
  const m = new THREE.Mesh(SHARED.boltGeo, new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
  m.visible = false; scene.add(m);
  boltPool.push({ mesh: m, active: false, vel: new THREE.Vector3(), life: 0, dmg: 8 });
}
let boltCursor = 0;
function fireEnemyBolt(from, targetPos, col = 0xff2a48, dmg = 7, speed = 52, spread = 0.045) {
  const b = boltPool[boltCursor]; boltCursor = (boltCursor + 1) % BOLT_POOL_SIZE;
  const mult = getBotSettings().mult;
  b.active = true; b.life = 2.2; b.dmg = dmg * mult;
  const dir = targetPos.clone().sub(from).normalize();
  dir.x += (Math.random() - 0.5) * spread; dir.y += (Math.random() - 0.5) * spread; dir.z += (Math.random() - 0.5) * spread;
  dir.normalize();
  b.vel.copy(dir).multiplyScalar(speed);
  b.mesh.position.copy(from); b.mesh.lookAt(from.clone().add(dir));
  b.mesh.material.color.setHex(col); b.mesh.visible = true;
  sfxPlasma();
}

// --- Cyberpunk Metropolis Builder ---
const BLOCK = 90, HALF_G = 2, WORLD_LIM = 205;
const buildingBoxes = [];
const roadCoords = [-180, -90, 0, 90, 180];
const windowMats = [];
const ramps = [];
let asphaltMat = null;

function makeWindowTexture(accentHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#070914'; ctx.fillRect(0, 0, 256, 512);
  for (let y = 10; y < 502; y += 22) {
    for (let x = 8; x < 248; x += 22) {
      const r = Math.random();
      if (r < 0.44) {
        ctx.fillStyle = r < 0.16 ? accentHex : (r < 0.30 ? '#ffbb4e' : '#58e4ff');
        ctx.fillRect(x, y, 14, 12);
      } else { ctx.fillStyle = '#0f1526'; ctx.fillRect(x, y, 14, 12); }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHoloTexture(label, colA, colB) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 192);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = 'rgba(5, 7, 18, 0.58)'; ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = g; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = g; ctx.font = '900 52px Segoe UI, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, 256, 114);
  for (let y = 0; y < 192; y += 6) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, y, 512, 2); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}

function makeCyberPayphone(metalMat, neonMat) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(SHARED.boxGeo, metalMat); frame.scale.set(1.1, 2.3, 1.1); frame.position.y = 1.15; g.add(frame);
  const screen = new THREE.Mesh(SHARED.boxGeo, neonMat); screen.scale.set(0.75, 0.9, 0.08); screen.position.set(0, 1.4, 0.56); g.add(screen);
  const roof = new THREE.Mesh(SHARED.boxGeo, neonMat); roof.scale.set(1.25, 0.14, 1.25); roof.position.y = 2.34; g.add(roof);
  return g;
}

function buildCyberpunkCity() {
  asphaltMat = loadPBR('asphalt', 46, 0x5c6678, 0.35, 0.24);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_LIM * 2, WORLD_LIM * 2), asphaltMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x061b34, metalness: 0.65, roughness: 0.14 }));
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.6; scene.add(ocean);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xeeb824 });
  for (const rc of roadCoords) {
    const l1 = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 380), lineMat); l1.rotation.x = -Math.PI / 2; l1.position.set(rc, 0.03, 0); scene.add(l1);
    const l2 = new THREE.Mesh(new THREE.PlaneGeometry(380, 0.32), lineMat); l2.rotation.x = -Math.PI / 2; l2.position.set(0, 0.032, rc); scene.add(l2);
  }

  const sidewalkMat = loadPBR('sidewalk', 10, 0x707b8e, 0.12, 0.55);
  const grassMat = loadPBR('grass', 8, 0x428c56, 0.02, 0.85);
  const metalMat = loadPBR('metal', 2, 0x303848, 0.78, 0.35);
  const concretePBR = loadPBR('building_concrete', 2, 0x3b465c, 0.25, 0.55);
  const brickPBR = loadPBR('building_brick', 2, 0x4c3a48, 0.18, 0.62);

  const neonColors = [0xff1878, 0x00f0ff, 0xffbe18, 0x9b2eff, 0x16ff7c];
  const neonHex = ['#ff1878', '#00f0ff', '#ffbe18', '#9b2eff', '#16ff7c'];
  const neonMats = neonColors.map(c => new THREE.MeshBasicMaterial({ color: c }));
  const holoTexts = ['NEO VICE 2099', 'MAXTAC SECTOR', 'KAIRO CORP', 'SYNTH-CHROME', 'CYBER DRIFT', 'AMMU-TECH'];

  for (let i = 0; i < 5; i++) {
    const wTex = makeWindowTexture(neonHex[i]);
    windowMats.push(new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x222c40 : 0x2d243b,
      map: i % 2 === 0 ? concretePBR.map : brickPBR.map,
      normalMap: i % 2 === 0 ? concretePBR.normalMap : brickPBR.normalMap,
      emissive: 0xffffff, emissiveMap: wTex, emissiveIntensity: 1.55,
      roughness: 0.38, metalness: 0.48,
    }));
  }

  let seed = 42;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let bx = -HALF_G; bx < HALF_G; bx++) {
    for (let bz = -HALF_G; bz < HALF_G; bz++) {
      const cx = (bx + 0.5) * BLOCK, cz = (bz + 0.5) * BLOCK;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(72, 0.25, 72), sidewalkMat);
      slab.position.set(cx, 0.12, cz); slab.receiveShadow = true; scene.add(slab);

      if (bx === 0 && bz === 0) {
        const park = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), grassMat);
        park.rotation.x = -Math.PI / 2; park.position.set(cx, 0.28, cz); scene.add(park);
        const fnt = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.0, 1.2, 14), metalMat);
        fnt.position.set(cx, 0.8, cz); scene.add(fnt);
        const holo = new THREE.Mesh(new THREE.ConeGeometry(2.8, 9, 8), new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true }));
        holo.position.set(cx, 5.6, cz); scene.add(holo);
        continue;
      }

      for (const [ox, oz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
        const w = 20 + rng() * 8, d = 20 + rng() * 8, h = 42 + rng() * 84;
        const x = cx + ox, z = cz + oz;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), windowMats[Math.floor(rng() * windowMats.length)]);
        mesh.position.set(x, h * 0.5, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
        buildingBoxes.push({ minX: x - w * 0.5 - 0.6, maxX: x + w * 0.5 + 0.6, minZ: z - d * 0.5 - 0.6, maxZ: z + d * 0.5 + 0.6, h });

        const nm = neonMats[Math.floor(rng() * neonMats.length)];
        const crown = new THREE.Mesh(SHARED.boxGeo, nm);
        crown.scale.set(w + 0.6, 0.9, d + 0.6); crown.position.set(x, h - 0.5, z); scene.add(crown);

        if (h > 68 && rng() < 0.58) {
          const ci = Math.floor(rng() * neonHex.length);
          const ht = makeHoloTexture(holoTexts[Math.floor(rng() * holoTexts.length)], neonHex[ci], neonHex[(ci + 1) % neonHex.length]);
          const hp = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.8), new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
          hp.position.set(x, h * 0.62, z + d * 0.5 + 1.4); scene.add(hp);
        }
      }
    }
  }

  for (const zArch of [-135, -45, 45, 135]) {
    const nm = neonMats[Math.abs(zArch) % neonMats.length];
    for (const sx of [-10, 10]) {
      const p = new THREE.Mesh(SHARED.boxGeo, metalMat); p.scale.set(0.6, 11, 0.6); p.position.set(sx, 5.5, zArch); scene.add(p);
    }
    const bar = new THREE.Mesh(SHARED.boxGeo, nm); bar.scale.set(21, 0.85, 0.85); bar.position.set(0, 11, zArch); scene.add(bar);
    const ht = makeHoloTexture(zArch > 0 ? 'SECTOR 7 PLAZA' : 'NIGHT DISTRICT', '#00f0ff', '#ff1878');
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.3), new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
    hp.position.set(0, 8.9, zArch); scene.add(hp);
    const booth = makeCyberPayphone(metalMat, nm);
    booth.position.set(11.2, 0.25, zArch + 3.5); booth.rotation.y = -Math.PI / 2; scene.add(booth);
  }
  for (const [bx, by, bz, sw, sd] of [[0, 22, -45, 32, 6], [0, 28, 135, 32, 6], [90, 24, 45, 32, 6], [-90, 24, -45, 32, 6]]) {
    const br = new THREE.Mesh(SHARED.boxGeo, metalMat); br.scale.set(sw, 3, sd); br.position.set(bx, by, bz); scene.add(br);
    const gl = new THREE.Mesh(SHARED.boxGeo, neonMats[1]); gl.scale.set(sw + 0.3, 0.4, sd + 0.3); gl.position.set(bx, by - 1.5, bz); scene.add(gl);
  }

  const rampMat = loadPBR('metal', 1, 0xff6e14, 0.55, 0.35);
  for (const [rx, rz, ry] of [[0, 32, 0], [90, -32, Math.PI], [-90, 62, 0], [42, 90, Math.PI / 2]]) {
    const rg = new THREE.Group(); rg.position.set(rx, 0, rz); rg.rotation.y = ry;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 11.5), rampMat); deck.position.set(0, 1.35, 0); deck.rotation.x = -0.27; rg.add(deck);
    for (const s of [-3.1, 3.1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 11.5), neonMats[2]); r.position.set(s, 1.55, 0); r.rotation.x = -0.27; rg.add(r);
    }
    scene.add(rg); ramps.push({ x: rx, z: rz, yaw: ry });
  }
}

// --- Flying EVs / Aerodynes ---
const flyingEVs = [];
const evMetalMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, metalness: 0.82, roughness: 0.24 });
const evMaxTacMat = new THREE.MeshStandardMaterial({ color: 0x0b0f18, metalness: 0.88, roughness: 0.18 });
const evCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
const evPinkMat = new THREE.MeshBasicMaterial({ color: 0xff1e82 });
const evRedMat = new THREE.MeshBasicMaterial({ color: 0xff2230 });
const evBlueMat = new THREE.MeshBasicMaterial({ color: 0x2080ff });

function createFlyingEV(role, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const isMaxTac = role === 'maxtac';
  const isPolice = role === 'police';
  const scale = isMaxTac ? 1.55 : (isPolice ? 1.25 : 1.0);

  const hull = new THREE.Mesh(SHARED.boxGeo, isMaxTac ? evMaxTacMat : evMetalMat);
  hull.scale.set(2.4 * scale, 0.95 * scale, 5.2 * scale); g.add(hull);
  const canopy = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshBasicMaterial({ color: isMaxTac ? 0x00f5ff : (isPolice ? 0x3696ff : 0x223855) }));
  canopy.scale.set(1.7 * scale, 0.45 * scale, 2.2 * scale); canopy.position.set(0, 0.55 * scale, 0.6 * scale); g.add(canopy);

  const thrustMat = isMaxTac ? evCyanMat : (isPolice ? evBlueMat : (Math.random() < 0.5 ? evCyanMat : evPinkMat));
  for (const [tx, tz] of [[-1.4, 1.8], [1.4, 1.8], [-1.4, -1.8], [1.4, -1.8]]) {
    const pod = new THREE.Mesh(SHARED.boxGeo, evMetalMat);
    pod.scale.set(0.65 * scale, 0.55 * scale, 1.1 * scale); pod.position.set(tx * scale, -0.1 * scale, tz * scale); g.add(pod);
    const jet = new THREE.Mesh(SHARED.boxGeo, thrustMat);
    jet.scale.set(0.45 * scale, 0.35 * scale, 0.65 * scale); jet.position.set(tx * scale, -0.48 * scale, tz * scale); g.add(jet);
  }
  if (isPolice || isMaxTac) {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(isMaxTac ? 6.5 : 4.8, 24, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: isMaxTac ? 0x00f5ff : 0x80d4ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.set(0, -12.5, 2.5); beam.rotation.x = -0.18; g.add(beam);
  }
  scene.add(g);
  const ev = {
    role, mesh: g, hp: isMaxTac ? 340 : 140, dead: false,
    axis: Math.random() < 0.5 ? 0 : 1, dir: Math.random() < 0.5 ? 1 : -1,
    speed: isMaxTac ? 34 : (isPolice ? 28 : 22 + Math.random() * 18),
    fireCd: 1.5, dropDone: false, targetY: isMaxTac ? 14 : 19, hoverT: 0,
  };
  flyingEVs.push(ev);
  return ev;
}

function spawnAmbientFlyingEVs() {
  for (let i = 0; i < 16; i++) {
    const axis = i % 2, dir = (i % 4 < 2) ? 1 : -1;
    const lane = ((i % 3) - 1) * 90 + dir * 6;
    const alt = 28 + (i % 4) * 11;
    const along = i * 28 - 190;
    const ev = createFlyingEV('ambient', axis === 0 ? lane : along, alt, axis === 0 ? along : lane);
    ev.axis = axis; ev.dir = dir;
    ev.mesh.rotation.y = axis === 0 ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
}

// --- Tactical Police & MaxTac Ground Squads ---
const tacticalUnits = [];
function spawnTacticalTrooper(type, x, y, z) {
  const grp = new THREE.Group(); grp.position.set(x, y, z);
  const isMaxTac = type === 'maxtac';
  let mixer = null; const actions = {};
  if (loadedAssets.soldier) {
    const m = SkeletonUtils.clone(loadedAssets.soldier.scene);
    normalizeHumanModel(m, isMaxTac ? 1.92 : 1.80, 0);
    m.traverse(o => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        o.material.color.setHex(isMaxTac ? 0x161c28 : 0x1b2c4c);
        o.material.metalness = isMaxTac ? 0.85 : 0.45;
        o.material.roughness = isMaxTac ? 0.25 : 0.55;
      }
    });
    grp.add(m);
    mixer = new THREE.AnimationMixer(m);
    for (const clip of loadedAssets.soldier.animations) actions[clip.name] = mixer.clipAction(clip);
  } else {
    const body = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshStandardMaterial({ color: isMaxTac ? 0x141a26 : 0x1b2c4c, metalness: 0.7 }));
    body.scale.set(0.55, 1.75, 0.35); body.position.y = 0.88; grp.add(body);
  }
  const visor = new THREE.Mesh(SHARED.boxGeo, isMaxTac ? evCyanMat : evBlueMat);
  visor.scale.set(0.28, 0.08, 0.14); visor.position.set(0, isMaxTac ? 1.72 : 1.60, -0.14);
  grp.add(visor);
  scene.add(grp);

  const mult = getBotSettings().mult;
  const unit = {
    type, isMaxTac, mesh: grp, mixer, actions, curAnim: '',
    hp: (isMaxTac ? 150 : 65) * mult, dead: false, fireCd: 0.8 + Math.random() * 0.8,
    speed: isMaxTac ? 7.8 : 5.4, fallVel: 0,
  };
  tacticalUnits.push(unit);
  return unit;
}

function deployMaxTacRaid() {
  if (state.maxTacDeployed) return;
  state.maxTacDeployed = true;
  sfxMaxTacAlarm();
  document.getElementById('maxtac-alert').style.display = 'block';
  showBanner(t().maxtacTitle, t().maxtacSub, '#00f5ff', 4.2);
  const dp = document.getElementById('dispatch');
  dp.textContent = t().maxtacDispatch;
  dp.style.display = 'block'; dispatchTimer = 6.5;

  const p = getPlayerPos();
  createFlyingEV('maxtac', p.x + 65, 52, p.z - 65);
}

// --- Destructible Street Props ---
const props = [];
const woodPBR = loadPBR('wood', 1, 0xc8b49e, 0.05, 0.85);
function spawnProps() {
  const mkProp = (type, x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    if (type === 'barrel') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xcc1c1c, metalness: 0.55, roughness: 0.35 }));
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 12), new THREE.MeshBasicMaterial({ color: 0xffc820 }));
      g.add(body, stripe);
    } else if (type === 'hydrant') {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.95, 10), new THREE.MeshStandardMaterial({ color: 0xd92028, metalness: 0.5, roughness: 0.35 }));
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.18, 10), evMetalMat);
      cap.position.y = 0.48; g.add(post, cap);
    } else {
      const c = new THREE.Mesh(SHARED.boxGeo, woodPBR); c.scale.setScalar(1.15); g.add(c);
    }
    scene.add(g);
    props.push({ type, mesh: g, vel: new THREE.Vector3(), ang: new THREE.Vector3(), hp: type === 'barrel' ? 30 : 40, broken: false, origin: new THREE.Vector3(x, y, z) });
  };
  [[-9, 0.65, 22], [-10.4, 0.65, 22.5], [-9.7, 0.65, 23.7], [14, 0.65, -20], [15.5, 0.65, -20], [-80, 0.65, 78], [80, 0.65, 78]].forEach(p => mkProp('barrel', ...p));
  [[12.5, 0.65, 15], [13.8, 0.65, 15], [13.1, 1.85, 15], [-13, 0.65, -14], [-14.3, 0.65, -14]].forEach(p => mkProp('crate', ...p));
  [[10.5, 0.55, 10.5], [-10.5, 0.55, 10.5], [10.5, 0.55, -10.5], [-10.5, 0.55, -10.5], [100.5, 0.55, 10.5]].forEach(p => mkProp('hydrant', ...p));
}

// --- Multi-Limb Ragdolls ---
const ragdolls = [];
function spawnRagdoll(pos, yaw, impulse, colors) {
  if (ragdolls.length >= 8) { const old = ragdolls.shift(); old.parts.forEach(p => scene.remove(p.mesh)); }
  const defs = [
    [[0, 1.2, 0], [0.46, 0.48, 0.24], colors.shirt],
    [[0, 1.62, 0], [0.28, 0.28, 0.28], colors.skin],
    [[-0.34, 1.18, 0], [0.15, 0.52, 0.15], colors.shirt],
    [[0.34, 1.18, 0], [0.15, 0.52, 0.15], colors.shirt],
    [[-0.14, 0.55, 0], [0.18, 0.66, 0.18], colors.pants],
    [[0.14, 0.55, 0], [0.18, 0.66, 0.18], colors.pants],
  ];
  const parts = defs.map(([off, sz, col], idx) => {
    const m = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }));
    m.scale.set(...sz);
    m.position.set(...off).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(pos);
    m.rotation.y = yaw; scene.add(m);
    const v = impulse.clone().multiplyScalar(idx === 0 ? 1.0 : 0.72 + Math.random() * 0.4);
    v.x += (Math.random() - 0.5) * 4; v.y += 2.5 + Math.random() * 3; v.z += (Math.random() - 0.5) * 4;
    return { mesh: m, vel: v, ang: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10), halfH: sz[1] * 0.5 };
  });
  ragdolls.push({ parts, life: 12.0 });
}

// --- Shockwave Explosions ---
const rockets = [];
function explodeAt(center, radius = 16, force = 26, maxDmg = 160) {
  sfxExplosion();
  addWantedHeat(24, t().explosives);
  state.shake = Math.min(1.0, state.shake + 0.9);
  blastLight.position.copy(center).add(new THREE.Vector3(0, 1.8, 0));
  blastLight.intensity = 55; blastLightT = 0.42;
  spawnShockwave(center, 0xff7820, radius * 1.15);
  spawnSparkBurst(center.clone().add(new THREE.Vector3(0, 1, 0)), 0xffc838, 12);
  for (let i = 0; i < 8; i++) spawnPuff(center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2)), i < 5 ? 0xff5a10 : 0x1a1a22, 0.9 + Math.random() * 1.1, 0.7 + Math.random() * 0.4, 4 + Math.random() * 4);

  for (const n of npcs) {
    if (n.dead) continue;
    const d = n.mesh.position.distanceTo(center);
    if (d < radius) { const f = 1 - d / radius; const dir = n.mesh.position.clone().sub(center).normalize(); dir.y = 0.75; damageNpc(n, maxDmg * f, dir.multiplyScalar(force * f)); }
  }
  for (const u of tacticalUnits) {
    if (u.dead) continue;
    const d = u.mesh.position.distanceTo(center);
    if (d < radius) { const f = 1 - d / radius; const dir = u.mesh.position.clone().sub(center).normalize(); dir.y = 0.75; damageTactical(u, maxDmg * f, dir.multiplyScalar(force * f)); }
  }
  for (const p of props) {
    if (p.broken) continue;
    const d = p.mesh.position.distanceTo(center);
    if (d > 0.2 && d < radius) { const f = 1 - d / radius; const dir = p.mesh.position.clone().sub(center).normalize(); dir.y = 0.65; damageProp(p, maxDmg * f, dir.multiplyScalar(force * f)); }
  }
  for (const c of vehicles) {
    const d = c.mesh.position.distanceTo(center);
    if (d < radius) { const f = 1 - d / radius; c.hp = Math.max(0, c.hp - maxDmg * f * 0.55); c.vel.add(c.mesh.position.clone().sub(center).normalize().multiplyScalar(force * f * 0.35)); c.vel.y += 3.5 * f; }
  }
}

// --- Heavy Grounded Vehicles (Including Sleek Multi-Part Procedural Cyber Supercar!) ---
const vehicles = [];
function createVehicle(type, x, z, yaw, mode = 'parked', paintHex = null) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw;
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);

  const isPolice = type === 'police';
  const col = paintHex ?? (isPolice ? 0x10131c : [0xe01848, 0x08b8e8, 0xe8a414, 0x7c22e8, 0x18c45e, 0xd84c14][Math.floor(Math.random() * 6)]);
  const bodyMat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.82, roughness: 0.18 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x10131c, metalness: 0.8, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x08162a, metalness: 0.92, roughness: 0.08 });
  const wMat = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.85 });

  if (type === 'supercar') {
    const chassis = new THREE.Mesh(SHARED.boxGeo, bodyMat); chassis.scale.set(2.08, 0.46, 4.7); chassis.position.y = 0.54; chassis.castShadow = true; bodyPivot.add(chassis);
    const nose = new THREE.Mesh(SHARED.boxGeo, bodyMat); nose.scale.set(1.92, 0.28, 1.35); nose.position.set(0, 0.48, 1.9); nose.rotation.x = 0.14; bodyPivot.add(nose);
    const cabin = new THREE.Mesh(SHARED.boxGeo, glassMat); cabin.scale.set(1.56, 0.42, 2.0); cabin.position.set(0, 0.95, -0.1); cabin.castShadow = true; bodyPivot.add(cabin);
    const roof = new THREE.Mesh(SHARED.boxGeo, bodyMat); roof.scale.set(1.42, 0.10, 1.25); roof.position.set(0, 1.16, -0.25); bodyPivot.add(roof);
    const wing = new THREE.Mesh(SHARED.boxGeo, darkMat); wing.scale.set(2.05, 0.08, 0.42); wing.position.set(0, 1.08, -2.18); bodyPivot.add(wing);
    for (const sx of [-0.72, 0.72]) {
      const strut = new THREE.Mesh(SHARED.boxGeo, darkMat); strut.scale.set(0.08, 0.34, 0.22); strut.position.set(sx, 0.90, -2.12); bodyPivot.add(strut);
      const trim = new THREE.Mesh(SHARED.boxGeo, evCyanMat); trim.scale.set(0.06, 0.06, 3.6); trim.position.set(sx * 1.46, 0.34, 0); bodyPivot.add(trim);
    }
    const hl = new THREE.Mesh(SHARED.boxGeo, evCyanMat); hl.scale.set(1.86, 0.10, 0.08); hl.position.set(0, 0.56, 2.56); bodyPivot.add(hl);
    const tl = new THREE.Mesh(SHARED.boxGeo, evPinkMat); tl.scale.set(1.94, 0.12, 0.08); tl.position.set(0, 0.66, -2.38); bodyPivot.add(tl);
    const wGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.34, 14);
    for (const [wx, wz] of [[1.04, 1.52], [-1.04, 1.52], [1.04, -1.52], [-1.04, -1.52]]) {
      const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.39, wz); root.add(w);
    }
  } else {
    const sz = type === 'suv' ? [2.15, 0.82, 4.8] : [1.96, 0.62, 4.55];
    const lower = new THREE.Mesh(SHARED.boxGeo, bodyMat); lower.scale.set(...sz); lower.position.y = 0.70; lower.castShadow = true; bodyPivot.add(lower);
    const cab = new THREE.Mesh(SHARED.boxGeo, isPolice ? new THREE.MeshStandardMaterial({ color: 0xe6ecf4, roughness: 0.25 }) : bodyMat);
    cab.scale.set(sz[0] * 0.84, 0.52, sz[2] * 0.48); cab.position.set(0, 1.22, -0.18); cab.castShadow = true; bodyPivot.add(cab);
    const glass = new THREE.Mesh(SHARED.boxGeo, glassMat); glass.scale.set(sz[0] * 0.86, 0.34, sz[2] * 0.45); glass.position.set(0, 1.24, -0.18); bodyPivot.add(glass);
    const hl = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshBasicMaterial({ color: 0xdff8ff })); hl.scale.set(sz[0] * 0.88, 0.13, 0.08); hl.position.set(0, 0.72, sz[2] * 0.5 + 0.02); bodyPivot.add(hl);
    const tl = new THREE.Mesh(SHARED.boxGeo, evRedMat); tl.scale.set(sz[0] * 0.90, 0.13, 0.08); tl.position.set(0, 0.74, -sz[2] * 0.5 - 0.02); bodyPivot.add(tl);
    const wGeo = new THREE.CylinderGeometry(0.40, 0.40, 0.30, 12);
    for (const [wx, wz] of [[sz[0] * 0.5, 1.48], [-sz[0] * 0.5, 1.48], [sz[0] * 0.5, -1.48], [-sz[0] * 0.5, -1.48]]) {
      const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.40, wz); root.add(w);
    }
    if (isPolice) {
      const rBar = new THREE.Mesh(SHARED.boxGeo, evRedMat); rBar.scale.set(0.52, 0.15, 0.24); rBar.position.set(0.32, 1.56, -0.15); bodyPivot.add(rBar);
      const bBar = new THREE.Mesh(SHARED.boxGeo, evBlueMat); bBar.scale.set(0.52, 0.15, 0.24); bBar.position.set(-0.32, 1.56, -0.15); bodyPivot.add(bBar);
    }
  }
  scene.add(root);

  const spec = {
    supercar: { name: 'Cyber Veloce GT (2.1t)', mass: 2.1, maxSpd: 58, accel: 20, brake: 30, turn: 1.85, grip: 5.2 },
    muscle:   { name: 'Armored Quadra V8 (2.5t)', mass: 2.5, maxSpd: 52, accel: 17.5, brake: 26, turn: 1.72, grip: 4.5 },
    sedan:    { name: 'Metro Heavy LX (2.2t)', mass: 2.2, maxSpd: 43, accel: 14, brake: 24, turn: 1.68, grip: 5.0 },
    police:   { name: 'NCPD Enforcer (2.6t)', mass: 2.6, maxSpd: 54, accel: 19, brake: 29, turn: 1.9, grip: 5.4 },
    suv:      { name: 'Militech Titan 4x4 (3.2t)', mass: 3.2, maxSpd: 46, accel: 15, brake: 25, turn: 1.52, grip: 4.8 },
  }[type];

  const v = {
    type, name: spec.name, mass: spec.mass, maxSpd: spec.maxSpd, accel: spec.accel, brake: spec.brake, turn: spec.turn, baseGrip: spec.grip,
    mesh: root, bodyPivot, vel: new THREE.Vector3(), speed: 0, yaw, steerSmooth: 0, roll: 0, pitch: 0,
    mode, hp: 100, nitro: 100, isDrifting: false, isNitro: false, deployedCops: false, shootCd: 1.5,
  };
  vehicles.push(v);
  return v;
}

// --- Human Helper & Player ---
function normalizeHumanModel(model, targetHeight, rotY = 0) {
  model.rotation.y = rotY; model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const h = box.max.y - box.min.y;
  if (h > 0.05) {
    model.scale.multiplyScalar(targetHeight / h); model.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(model);
    model.position.y -= box2.min.y;
  }
}

const player = { mesh: new THREE.Group(), vel: new THREE.Vector3(), yaw: 0, onGround: true, mixer: null, actions: {}, curAnim: '', gunHolder: new THREE.Group(), gunMeshes: [], muzzlePos: new THREE.Vector3(), fireCd: 0 };
function buildPlayer() {
  player.mesh.position.set(0, 0.25, 6);
  if (loadedAssets.soldier) {
    const model = SkeletonUtils.clone(loadedAssets.soldier.scene);
    normalizeHumanModel(model, 1.82, 0);
    player.mesh.add(model);
    player.mixer = new THREE.AnimationMixer(model);
    for (const clip of loadedAssets.soldier.animations) player.actions[clip.name] = player.mixer.clipAction(clip);
    playPlayerAnim('Idle');
  } else {
    const b = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshStandardMaterial({ color: 0x2299dd }));
    b.scale.set(0.55, 1.75, 0.35); b.position.y = 0.88; player.mesh.add(b);
  }
  player.gunHolder.position.set(0.32, 1.24, -0.38); player.mesh.add(player.gunHolder);
  const gDark = new THREE.MeshStandardMaterial({ color: 0x181b24, metalness: 0.85, roughness: 0.28 });
  const gOlive = new THREE.MeshStandardMaterial({ color: 0x2a3d28, roughness: 0.6 });
  const mkG = (boxes) => {
    const grp = new THREE.Group();
    for (const [s, p, m] of boxes) { const b = new THREE.Mesh(SHARED.boxGeo, m); b.scale.set(...s); b.position.set(...p); grp.add(b); }
    player.gunHolder.add(grp); return grp;
  };
  player.gunMeshes = [
    mkG([]),
    mkG([[[0.07, 0.11, 0.32], [0, 0, -0.12], gDark], [[0.03, 0.03, 0.18], [0, 0.05, -0.16], evCyanMat]]),
    mkG([[[0.09, 0.14, 0.44], [0, 0, -0.14], gDark], [[0.05, 0.22, 0.08], [0, -0.14, -0.12], gDark]]),
    mkG([[[0.09, 0.11, 0.86], [0, 0.02, -0.30], gDark], [[0.11, 0.11, 0.28], [0, -0.04, -0.44], evCyanMat]]),
    mkG([[[0.09, 0.14, 0.84], [0, 0.01, -0.28], gDark], [[0.06, 0.24, 0.09], [0, -0.14, -0.22], gDark], [[0.04, 0.04, 0.5], [0, 0.08, -0.3], evCyanMat]]),
    mkG([[[0.15, 0.15, 1.22], [0, 0.06, -0.24], gOlive], [[0.20, 0.20, 0.30], [0, 0.06, -0.92], gDark]]),
  ];
  scene.add(player.mesh); selectWeapon(1);
}
function playPlayerAnim(name) {
  if (!player.mixer || !player.actions[name] || player.curAnim === name) return;
  if (player.curAnim && player.actions[player.curAnim]) player.actions[player.curAnim].fadeOut(0.16);
  player.actions[name].reset().fadeIn(0.16).play(); player.curAnim = name;
}

// --- Realistic Animated Human NPCs ---
const npcs = [];
const NPC_NAMES = ['Elena', 'Marcus', 'Sasha', 'Rico', 'Maya', 'Dante', 'Chloe', 'Vince', 'Kira', 'Toby', 'Zara', 'Nico', 'Ava', 'Leo', 'Nina', 'Omar'];
function getPersonaLabel(npc) {
  return npc.isDancer ? t().dancerPersona : t().personas[npc.personaIdx % t().personas.length];
}

function spawnPopulation() {
  const bs = getBotSettings();
  const totalNpcs = bs.enabled ? Math.max(8, Math.min(32, 12 + bs.count * 4)) : 6;
  const pool = [
    loadedAssets.hvgirl ? { k: 'hvgirl', g: loadedAssets.hvgirl, rotY: Math.PI, h: 1.70 } : null,
    loadedAssets.soldier ? { k: 'soldier', g: loadedAssets.soldier, rotY: 0, h: 1.82 } : null,
    loadedAssets.cesium ? { k: 'cesium', g: loadedAssets.cesium, rotY: Math.PI, h: 1.78 } : null,
    loadedAssets.michelle ? { k: 'michelle', g: loadedAssets.michelle, rotY: Math.PI, h: 1.70 } : null,
  ].filter(Boolean);
  const outfitTints = [0xffffff, 0xb8d4f0, 0xe8b8cc, 0xc2d8c6, 0xe6cdb2, 0xc8bce8];

  for (let i = 0; i < totalNpcs; i++) {
    const grp = new THREE.Group();
    const rc = roadCoords[Math.floor(Math.random() * roadCoords.length)];
    const side = (Math.random() < 0.5 ? 1 : -1) * (10.5 + Math.random() * 2.5);
    const along = (Math.random() - 0.5) * 300;
    const x = i < 7 ? (side * (i % 2 ? 1 : -1)) : (Math.random() < 0.5 ? rc + side : along);
    const z = i < 7 ? (9 + i * 4.5) : (Math.random() < 0.5 ? along : rc + side);
    grp.position.set(x, 0.25, z);

    let mixer = null; const actions = {}; let defaultClip = null;
    const pick = pool.length ? pool[i % pool.length] : null;
    if (pick) {
      const m = SkeletonUtils.clone(pick.g.scene);
      normalizeHumanModel(m, pick.h + (Math.random() - 0.5) * 0.08, pick.rotY);
      const tint = new THREE.Color(outfitTints[i % outfitTints.length]);
      m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.lerp(tint, 0.22); } });
      grp.add(m);
      mixer = new THREE.AnimationMixer(m);
      for (const clip of pick.g.animations) { const cn = clip.name || 'Walk'; actions[cn] = mixer.clipAction(clip); if (!defaultClip) defaultClip = cn; }
    } else {
      const b = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshStandardMaterial({ color: outfitTints[i % outfitTints.length] }));
      b.scale.set(0.5, 1.7, 0.32); b.position.y = 0.85; grp.add(b);
    }
    scene.add(grp);
    const ang = Math.random() * Math.PI * 2;
    const isDancer = pick && pick.k === 'michelle';
    const npc = {
      name: NPC_NAMES[i % NPC_NAMES.length], personaIdx: i % 7, isDancer,
      mesh: grp, mixer, actions, defaultClip, curAnim: '',
      dir: new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)),
      speed: isDancer ? 0 : (1.7 + Math.random() * 0.8), hp: 45, dead: false,
      aiState: isDancer ? 'DANCE' : 'WANDER', stateT: isDancer ? 9999 : 0, turnT: 2 + Math.random() * 4,
      speech: '', speechT: 0, bubbleEl: null, gifted: false,
      colors: { shirt: [0x2a4e78, 0x782442, 0x2c5c40, 0x4c3068, 0x6a4e2c][i % 5], pants: 0x161c2c, skin: 0xdcb08e },
    };
    playNpcAnim(npc, isDancer ? ['SambaDance', 'Samba'] : ['Walking', 'Walk', defaultClip || 'Idle']);
    npcs.push(npc);
  }
}

function playNpcAnim(npc, names) {
  if (!npc.mixer) return;
  for (const n of names) {
    if (n && npc.actions[n]) {
      if (npc.curAnim !== n) {
        if (npc.curAnim && npc.actions[npc.curAnim]) npc.actions[npc.curAnim].fadeOut(0.18);
        npc.actions[n].reset().fadeIn(0.18).play(); npc.curAnim = n;
      }
      return;
    }
  }
}
function npcSpeak(npc, text, dur = 5.5) {
  npc.speech = text; npc.speechT = dur;
  if (!npc.bubbleEl) { npc.bubbleEl = document.createElement('div'); npc.bubbleEl.className = 'bubble'; document.getElementById('npc-bubbles').appendChild(npc.bubbleEl); }
  // Rule 9.4: label AI replies strictly as AI
  npc.bubbleEl.innerHTML = '';
  const bn = document.createElement('span'); bn.className = 'bname'; bn.textContent = 'AI:';
  const bt = document.createElement('span'); bt.textContent = text;
  npc.bubbleEl.appendChild(bn); npc.bubbleEl.appendChild(bt);
  npc.bubbleEl.style.display = 'block';
}
function applyNpcAction(npc, action, say) {
  if (say && npc) npcSpeak(npc, say, 6.0);
  if (!npc) return;
  const pPos = getPlayerPos();
  if (action === 'FLEE') { npc.aiState = 'FLEE'; npc.stateT = 8; npc.dir.copy(npc.mesh.position).sub(pPos).setY(0).normalize(); }
  else if (action === 'FOLLOW') { npc.aiState = 'FOLLOW'; npc.stateT = 30; showBanner(t().crewRecruited, t().crewFollowing(npc.name), '#28f5b8'); }
  else if (action === 'DANCE') { npc.aiState = 'DANCE'; npc.stateT = 10; }
  else if (action === 'CHEER') { npc.aiState = 'CHEER'; npc.stateT = 5; }
  else if (action === 'CALL_COPS') { npc.aiState = 'FLEE'; npc.stateT = 7; addWantedHeat(28, t().alertedNcpd(npc.name)); }
  else if (action === 'GIFT_CASH') { npc.aiState = 'CHEER'; npc.stateT = 4; if (!npc.gifted) { npc.gifted = true; addCash(60, t().gaveEddies(npc.name)); } }
}

function damageNpc(npc, dmg, impulse) {
  if (npc.dead) return;
  npc.hp -= dmg; npc.aiState = 'FLEE'; npc.stateT = 8;
  if (npc.hp <= 0) {
    npc.dead = true; if (npc.bubbleEl) npc.bubbleEl.remove(); scene.remove(npc.mesh);
    spawnRagdoll(npc.mesh.position, npc.mesh.rotation.y, impulse || new THREE.Vector3(0, 6, 0), npc.colors);
    addCash(30 + Math.floor(Math.random() * 45)); addScore(40); addWantedHeat(26, t().assault);
  }
}
function damageTactical(u, dmg, impulse) {
  if (u.dead) return;
  u.hp -= dmg;
  if (u.hp <= 0) {
    u.dead = true; scene.remove(u.mesh);
    state.takedowns++;
    spawnRagdoll(u.mesh.position, u.mesh.rotation.y, impulse || new THREE.Vector3(0, 7, 0), { shirt: u.isMaxTac ? 0x101822 : 0x1a2c4e, pants: 0x0d1018, skin: 0x00f0ff });
    addCash(u.isMaxTac ? 250 : 90, u.isMaxTac ? t().maxtacDown : t().ncpdDown);
    addScore(u.isMaxTac ? 350 : 120);
    addWantedHeat(u.isMaxTac ? 45 : 32, u.isMaxTac ? t().maxtacEng : t().officerDown);
  }
}
function damageProp(p, dmg, impulse) {
  if (p.broken) return;
  p.vel.add(impulse.clone().multiplyScalar(0.55));
  p.ang.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
  p.hp -= dmg;
  if (p.hp <= 0) {
    p.broken = true;
    if (p.type === 'barrel') { scene.remove(p.mesh); explodeAt(p.mesh.position.clone(), 16, 26, 160); }
    else if (p.type === 'crate') { sfxCrash(0.45); if (Math.random() < 0.45) { addCash(45, t().crateLoot); addScore(35); } spawnSparkBurst(p.mesh.position, 0xa87848, 6); scene.remove(p.mesh); }
    else if (p.type === 'hydrant') {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.14, 6.2, 8), new THREE.MeshBasicMaterial({ color: 0x4ad8ff, transparent: true, opacity: 0.68 }));
      g.position.set(p.origin.x, 3.1, p.origin.z); scene.add(g); setTimeout(() => scene.remove(g), 8000);
      p.vel.y += 12;
    }
  }
}
function damagePlayer(amt) {
  if (state.wasted || amt <= 0) return;
  let rem = amt;
  if (state.armor > 0) { const abs = Math.min(state.armor, rem * 0.7); state.armor -= abs; rem -= abs; }
  state.hp = Math.max(0, state.hp - rem);
  document.getElementById('hp-fill').style.width = `${state.hp}%`;
  document.getElementById('ap-fill').style.width = `${state.armor}%`;
  state.hitFlash = 0.35; state.shake = Math.min(1, state.shake + 0.28);
  if (state.hp <= 0) {
    state.wasted = true; sfxExplosion();
    showBanner(t().flatlinedTitle, t().flatlinedSub, '#ff223a', 3.0);
    setTimeout(() => {
      state.wasted = false; state.hp = 100; state.armor = 50; state.wantedStars = 0; state.wantedHeat = 0; state.maxTacDeployed = false;
      document.getElementById('hp-fill').style.width = '100%'; document.getElementById('ap-fill').style.width = '50%';
      document.getElementById('maxtac-alert').style.display = 'none'; updateStarsUI();
      if (state.activeVehicle) handleVehicleInteract();
      player.mesh.position.set(0, 0.25, 6);
    }, 3100);
  }
}

// --- HUD, Wanted Escalation & Inventory ---
let bannerTimer = 0, dispatchTimer = 0, hitmarkerTimer = 0;
function showBanner(title, sub = '', color = '#ffdf38', dur = 3.0) {
  const b = document.getElementById('banner');
  document.getElementById('banner-title').textContent = title;
  document.getElementById('banner-title').style.color = color;
  document.getElementById('banner-sub').textContent = sub;
  b.style.opacity = '1'; bannerTimer = dur;
}
function addCash(amt, reason = '') {
  state.cash = Math.max(0, state.cash + amt);
  document.getElementById('cash').textContent = `$${state.cash}`;
  document.getElementById('inv-cash').textContent = `$${state.cash}`;
  if (amt > 0) { sfxPickup(); if (reason) showBanner(`+$${amt}`, reason, '#16c768', 2.2); }
  scheduleSave();
}
function addWantedHeat(amt, reason = '') {
  const prev = state.wantedStars;
  state.wantedHeat = Math.min(500, state.wantedHeat + amt);
  const ns = state.wantedHeat >= 290 ? 5 : state.wantedHeat >= 190 ? 4 : state.wantedHeat >= 110 ? 3 : state.wantedHeat >= 50 ? 2 : state.wantedHeat >= 15 ? 1 : 0;
  state.wantedStars = Math.max(state.wantedStars, ns); updateStarsUI();

  const bs = getBotSettings();
  if (state.wantedStars > prev && reason && bs.enabled) {
    const p = getPlayerPos();
    showBanner(t().wantedLevel(state.wantedStars), reason, '#ff3248', 2.6);
    const dp = document.getElementById('dispatch');
    dp.textContent = t().dispatchWanted(state.wantedStars, reason);
    dp.style.display = 'block'; dispatchTimer = 5.2;

    if (vehicles.filter(v => v.mode === 'police').length < Math.min(3, state.wantedStars)) {
      createVehicle('police', p.x + (Math.random() < 0.5 ? 48 : -48), p.z + (Math.random() < 0.5 ? 48 : -48), 0, 'police');
    }
    if (state.wantedStars >= 3 && flyingEVs.filter(e => e.role === 'police' && !e.dead).length < 2) {
      createFlyingEV('police', p.x + 55, 34, p.z + 55);
      showBanner(t().flyingEvInbound, t().flyingEvSub, '#369cff', 2.8);
    }
    if (state.wantedStars >= 4) deployMaxTacRaid();
  }
}
function updateStarsUI() {
  let s = ''; for (let i = 0; i < 5; i++) s += i < state.wantedStars ? '★ ' : '☆ ';
  const el = document.getElementById('stars'); el.textContent = s.trim();
  el.style.color = state.wantedStars >= 4 ? '#00d8ff' : (state.wantedStars > 0 ? '#f5b82e' : 'var(--coop-muted)');
}
function selectWeapon(idx) {
  state.weaponIdx = Math.max(0, Math.min(5, idx));
  state.reloading = false; document.getElementById('reload-wrap').style.display = 'none';
  player.gunMeshes.forEach((m, i) => m.visible = (i === state.weaponIdx));
  document.querySelectorAll('#hotbar .slot').forEach(el => el.classList.toggle('active', Number(el.dataset.w) === state.weaponIdx));
  updateWeaponUI();
}
function updateWeaponUI() {
  const w = WEAPONS[state.weaponIdx];
  const wName = t().weapons[state.weaponIdx];
  document.getElementById('weapon-readout').textContent = w.inf ? `${wName} | ∞` : `${wName} | ${state.mag[state.weaponIdx]} / ${state.reserve[state.weaponIdx]}`;
}
function startReload() {
  const w = WEAPONS[state.weaponIdx];
  if (state.reloading || w.inf || state.mag[state.weaponIdx] >= w.magSize || state.reserve[state.weaponIdx] <= 0) return;
  state.reloading = true; state.reloadDur = w.reload; state.reloadT = w.reload;
  document.getElementById('reload-wrap').style.display = 'block';
}
function refreshInventoryUI() {
  const L = t();
  document.getElementById('inv-cash').textContent = `$${state.cash}`;
  const wb = document.getElementById('inv-weapons'); wb.innerHTML = '';
  WEAPONS.forEach((w, i) => {
    const row = document.createElement('div'); row.className = 'inv-row';
    const ammo = w.inf ? '∞' : `${state.mag[i]} / ${state.reserve[i]}`;
    row.innerHTML = `<span>${i === state.weaponIdx ? '▶ ' : ''}[${i + 1}] <b>${L.weapons[i]}</b></span><span style="color:#f5b82e;font-weight:700;">${ammo}</span>`;
    const btn = document.createElement('button'); btn.className = 'btn'; btn.textContent = i === state.weaponIdx ? L.equipped : L.equip;
    btn.onclick = () => { selectWeapon(i); refreshInventoryUI(); };
    row.appendChild(btn); wb.appendChild(row);
  });
  const ib = document.getElementById('inv-items'); ib.innerHTML = '';
  Object.entries(state.items).forEach(([k, it]) => {
    const info = L.items[k];
    const row = document.createElement('div'); row.className = 'inv-row';
    row.innerHTML = `<span><b>${info.name}</b> (x${it.count})<br><small style="color:var(--coop-muted)">${info.desc}</small></span>`;
    const grp = document.createElement('div'); grp.style.display = 'flex'; grp.style.gap = '4px';
    const u = document.createElement('button'); u.className = 'btn'; u.textContent = L.use; u.disabled = it.count <= 0;
    u.onclick = () => {
      if (it.count <= 0) return;
      if (k === 'medkit') { state.hp = Math.min(state.maxHp, state.hp + 50); document.getElementById('hp-fill').style.width = `${state.hp}%`; }
      else if (k === 'armor') { state.armor = Math.min(state.maxArmor, state.armor + 50); document.getElementById('ap-fill').style.width = `${state.armor}%`; }
      else if (k === 'ammo') { state.reserve[1] += 36; state.reserve[2] += 90; state.reserve[3] += 18; state.reserve[4] += 60; updateWeaponUI(); }
      else if (k === 'rpg') { state.reserve[5] += 3; updateWeaponUI(); }
      else if (k === 'nitro' && state.activeVehicle) state.activeVehicle.nitro = 100;
      it.count--; sfxPickup(); scheduleSave(); refreshInventoryUI();
    };
    const b = document.createElement('button'); b.className = 'btn btn-pink'; b.textContent = `$${it.price}`;
    b.onclick = () => {
      if (state.cash < it.price) { showBanner(L.notEnoughCash, L.needCash(it.price), '#ff4050', 1.6); return; }
      addCash(-it.price); it.count++; sfxPickup(); scheduleSave(); refreshInventoryUI();
    };
    grp.appendChild(u); grp.appendChild(b); row.appendChild(grp); ib.appendChild(row);
  });
}

// --- Centralized CO-OP Lobby UI (Rule 8 Compliant) ---
function updateLobbyBadge() {
  const id = COOP ? COOP.getLobby() : '';
  document.getElementById('lobby-pill').textContent = id ? t().lobbyTag(id) : t().lobbySolo;
}

async function refreshLobbyModal() {
  const L = t();
  const activeId = COOP ? COOP.getLobby() : '';
  document.getElementById('lobby-active-info').textContent = activeId ? L.lobbyActive(activeId) : L.lobbyNone;
  document.getElementById('lobby-rename-btn').style.display = activeId ? 'inline-block' : 'none';
  document.getElementById('lobby-leave-btn').style.display = activeId ? 'inline-block' : 'none';
  const listEl = document.getElementById('lobby-list');
  listEl.innerHTML = '';
  const res = COOP ? await COOP.lobby.list() : { ok: false, lobbies: [] };
  const lobbies = res && Array.isArray(res.lobbies) ? res.lobbies : [];
  if (!lobbies.length) {
    const empty = document.createElement('div');
    empty.style.cssText = 'color:var(--coop-muted);font-size:12.5px;padding:10px;';
    empty.textContent = L.lobbyEmpty;
    listEl.appendChild(empty);
    return;
  }
  for (const lb of lobbies) {
    const row = document.createElement('div');
    row.className = 'lobby-item';
    const info = document.createElement('span');
    const cnt = lb.players ?? (Array.isArray(lb.members) ? lb.members.length : 1);
    info.innerHTML = `<b>${lb.name || lb.id}</b> · ${cnt}/${lb.max || 8}`;
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = lb.id === activeId ? '✓' : L.lobbyJoin;
    btn.disabled = lb.id === activeId;
    btn.onclick = async () => {
      const jr = await COOP.lobby.join(lb.id);
      if (jr && jr.ok) { COOP.setLobbyLocal(lb.id); updateLobbyBadge(); refreshLobbyModal(); }
    };
    row.appendChild(info); row.appendChild(btn); listEl.appendChild(row);
  }
}

function toggleLobbyModal(forceState = null) {
  const next = forceState !== null ? forceState : !state.lobbyOpen;
  if (next) closeAllModals();
  state.lobbyOpen = next;
  document.getElementById('lobby-modal').style.display = next ? 'block' : 'none';
  if (next) {
    if (document.pointerLockElement) document.exitPointerLock();
    refreshLobbyModal();
  } else if (state.started && !anyModalOpen()) {
    try { canvas.requestPointerLock(); } catch {}
  }
}

// --- Full Localization Refresh ---
function applyLanguageUI() {
  const L = t();
  const pName = COOP ? COOP.getPlayerName() : 'Player';
  document.documentElement.lang = getLang();
  document.getElementById('controls-bar').textContent = L.controls;
  document.getElementById('btn-open-chat').textContent = L.chatBtn;
  document.getElementById('btn-open-city').textContent = L.cityMenuBtn;
  document.getElementById('maxtac-alert').textContent = L.maxtacAlert;
  document.getElementById('player-badge').textContent = pName;
  document.getElementById('score-line').textContent = L.scoreLabel(state.score);
  document.getElementById('lbl-nitro').textContent = L.nitro;
  document.getElementById('lbl-chassis').textContent = L.chassis;
  document.querySelectorAll('#hotbar .slot').forEach((el, i) => { el.textContent = L.hotbar[i]; });
  document.getElementById('inv-title').textContent = L.invTitle;
  document.getElementById('inv-arsenal-hdr').textContent = L.invArsenal;
  document.getElementById('inv-supplies-hdr').textContent = L.invSupplies;
  document.getElementById('inv-close').textContent = L.invClose;
  document.getElementById('city-modal-title').textContent = L.cityModalTitle;
  document.getElementById('city-tod-lbl').textContent = L.cityTodLbl;
  document.getElementById('tod-dawn').textContent = L.todDawn;
  document.getElementById('tod-noon').textContent = L.todNoon;
  document.getElementById('tod-sunset').textContent = L.todSunset;
  document.getElementById('tod-night').textContent = L.todNight;
  document.getElementById('btn-resume').textContent = L.resumeBtn;
  document.getElementById('btn-spawn-car').textContent = L.spawnCarBtn;
  document.getElementById('btn-trigger-maxtac').textContent = L.maxtacBtn;
  document.getElementById('btn-city-lobby').textContent = L.cityLobbyBtn;
  document.getElementById('btn-leave-game').textContent = L.leaveBtn;
  document.getElementById('npc-chat-input').placeholder = L.chatPlaceholder;
  document.getElementById('npc-chat-send').textContent = L.chatSend;
  document.getElementById('npc-chat-clear').textContent = L.chatClear;
  document.getElementById('npc-chat-close').textContent = L.chatClose;
  const actMap = { greet: L.actGreet, recruit: L.actRecruit, dance: L.actDance, trade: L.actTrade, rob: L.actRob };
  document.querySelectorAll('#npc-quick-actions [data-act]').forEach(b => { b.textContent = actMap[b.dataset.act]; });
  document.getElementById('lobby-modal-title').textContent = L.lobbyTitle;
  document.getElementById('lobby-name-input').placeholder = L.lobbyPlaceholder;
  document.getElementById('lobby-create-btn').textContent = L.lobbyCreate;
  document.getElementById('lobby-refresh-btn').textContent = L.lobbyRefresh;
  document.getElementById('lobby-rename-btn').textContent = L.lobbyRename;
  document.getElementById('lobby-leave-btn').textContent = L.lobbyLeave;
  document.getElementById('lobby-close').textContent = L.lobbyClose;
  document.getElementById('start-sub').textContent = L.startSub;
  document.getElementById('start-player-pill').textContent = L.playerLabel(pName);
  document.getElementById('start-btn').textContent = L.enterCity;
  document.getElementById('start-lobby-btn').textContent = L.lobbiesBtn;
  document.getElementById('start-features').innerHTML = L.features;
  if (state.modelsLoadedCount > 0) document.getElementById('load-status').textContent = L.readyStatus(state.modelsLoadedCount);
  updateLobbyBadge();
  updateWeaponUI();
  if (state.invOpen) refreshInventoryUI();
  if (state.chatOpen) {
    document.getElementById('npc-chat-title').textContent = chatTargetNpc
      ? L.chatNpcTitle(chatTargetNpc.name, getPersonaLabel(chatTargetNpc))
      : L.chatCityTitle;
    renderChatLog();
  }
  if (state.lobbyOpen) refreshLobbyModal();
}

// --- Modal Management (NEVER hijacks Escape or Tab!) ---
function closeAllModals() {
  state.cityMenuOpen = false;
  state.invOpen = false;
  state.chatOpen = false;
  state.lobbyOpen = false;
  chatTargetNpc = null;
  document.getElementById('city-modal').style.display = 'none';
  document.getElementById('inv-modal').style.display = 'none';
  document.getElementById('npc-chat').style.display = 'none';
  document.getElementById('lobby-modal').style.display = 'none';
  if (chatState.pollTimer) { clearInterval(chatState.pollTimer); chatState.pollTimer = null; }
}

function toggleCityMenu() {
  const next = !state.cityMenuOpen;
  if (next) closeAllModals();
  state.cityMenuOpen = next;
  document.getElementById('city-modal').style.display = next ? 'block' : 'none';
  if (next) { if (document.pointerLockElement) document.exitPointerLock(); }
  else if (state.started) { try { canvas.requestPointerLock(); } catch {} }
}

function toggleInventory() {
  const next = !state.invOpen;
  if (next) closeAllModals();
  state.invOpen = next;
  document.getElementById('inv-modal').style.display = next ? 'block' : 'none';
  if (next) { refreshInventoryUI(); if (document.pointerLockElement) document.exitPointerLock(); }
  else if (state.started) { try { canvas.requestPointerLock(); } catch {} }
}

let chatTargetNpc = null;
function openNpcChat(npc = null) {
  closeAllModals();
  chatTargetNpc = npc;
  state.chatOpen = true;
  const L = t();
  document.getElementById('npc-chat').style.display = 'block';
  document.getElementById('npc-chat-title').textContent = npc
    ? L.chatNpcTitle(npc.name, getPersonaLabel(npc))
    : L.chatCityTitle;
  document.getElementById('npc-quick-actions').style.display = npc ? 'flex' : 'none';
  const inp = document.getElementById('npc-chat-input');
  inp.value = '';
  renderChatLog();
  pollChatHistory();
  chatState.pollTimer = setInterval(pollChatHistory, 2500);
  if (document.pointerLockElement) document.exitPointerLock();
  setTimeout(() => inp.focus(), 40);
}

function closeNpcChat() {
  state.chatOpen = false; chatTargetNpc = null;
  document.getElementById('npc-chat').style.display = 'none';
  if (chatState.pollTimer) { clearInterval(chatState.pollTimer); chatState.pollTimer = null; }
  if (state.started && !anyModalOpen()) { try { canvas.requestPointerLock(); } catch {} }
}

async function submitChatInput() {
  const inp = document.getElementById('npc-chat-input');
  const msg = inp.value.trim();
  if (!msg || chatState.busy) return;
  inp.value = '';
  chatState.busy = true;
  document.getElementById('npc-chat-send').disabled = true;
  const npc = chatTargetNpc;
  try {
    const res = await askCoopAI(npc, 'Player spoke directly in street chat', msg, true);
    if (npc && !npc.dead) applyNpcAction(npc, res.action, res.reply);
  } finally {
    chatState.busy = false;
    document.getElementById('npc-chat-send').disabled = false;
  }
}

document.getElementById('npc-chat-send').onclick = submitChatInput;
document.getElementById('npc-chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); submitChatInput(); }
});
document.getElementById('npc-chat-clear').onclick = async () => {
  if (COOP && COOP.isInLauncher()) await COOP.chat.clear(chatState.channel);
  chatState.messages = []; chatState.seenIds.clear(); chatState.lastId = 0;
  renderChatLog();
};
document.getElementById('npc-chat-close').onclick = closeNpcChat;

document.querySelectorAll('#npc-quick-actions [data-act]').forEach(btn => {
  btn.onclick = async () => {
    const npc = chatTargetNpc, act = btn.dataset.act;
    if (!npc || npc.dead || chatState.busy) return;
    const L = t();
    if (act === 'greet') {
      chatState.busy = true;
      const r = await askCoopAI(npc, 'Player waved hello', L.actGreet, true);
      chatState.busy = false;
      applyNpcAction(npc, 'CHEER', r.reply);
    } else if (act === 'recruit') {
      applyNpcAction(npc, 'FOLLOW', L.fallbackReplies.follow);
      appendChatMessage('AI', L.fallbackReplies.follow, true);
    } else if (act === 'dance') {
      applyNpcAction(npc, 'DANCE', L.fallbackReplies.dance);
      appendChatMessage('AI', L.fallbackReplies.dance, true);
    } else if (act === 'trade') {
      if (state.cash >= 100) {
        addCash(-100);
        state.hp = Math.min(100, state.hp + 40); state.armor = Math.min(100, state.armor + 35);
        state.reserve[1] += 24; state.reserve[3] += 12;
        document.getElementById('hp-fill').style.width = `${state.hp}%`;
        document.getElementById('ap-fill').style.width = `${state.armor}%`;
        updateWeaponUI(); scheduleSave();
        npcSpeak(npc, L.fallbackReplies.dealOk);
        appendChatMessage('AI', L.fallbackReplies.dealOk, true);
        showBanner(L.streetDeal, L.streetDealSub, '#16c768', 2.2);
      } else {
        npcSpeak(npc, L.fallbackReplies.dealNo);
        appendChatMessage('AI', L.fallbackReplies.dealNo, true);
      }
    } else if (act === 'rob') {
      if (!npc.gifted && Math.random() < 0.65) {
        npc.gifted = true;
        addCash(95 + Math.floor(Math.random() * 60), L.mugged(npc.name));
        addScore(65);
        addWantedHeat(22, L.streetRobbery);
        applyNpcAction(npc, 'FLEE', L.fallbackReplies.gift);
        appendChatMessage('AI', L.fallbackReplies.gift, true);
      } else {
        applyNpcAction(npc, 'CALL_COPS', L.fallbackReplies.cops);
        appendChatMessage('AI', L.fallbackReplies.cops, true);
      }
    }
  };
});

// Lobby buttons
document.getElementById('lobby-pill').onclick = () => toggleLobbyModal();
document.getElementById('btn-open-chat').onclick = () => openNpcChat(state.nearbyNpc || null);
document.getElementById('btn-open-city').onclick = () => toggleCityMenu();
document.getElementById('start-lobby-btn').onclick = () => toggleLobbyModal(true);
document.getElementById('btn-city-lobby').onclick = () => toggleLobbyModal(true);
document.getElementById('lobby-close').onclick = () => toggleLobbyModal(false);
document.getElementById('lobby-refresh-btn').onclick = refreshLobbyModal;
document.getElementById('lobby-create-btn').onclick = async () => {
  const inp = document.getElementById('lobby-name-input');
  const name = inp.value.trim() || `${COOP.getPlayerName()}'s Sector`;
  const res = await COOP.lobby.create(name, 8);
  if (res && res.ok && res.lobby && res.lobby.id) {
    COOP.setLobbyLocal(res.lobby.id);
    inp.value = '';
    updateLobbyBadge();
    refreshLobbyModal();
  }
};
document.getElementById('lobby-rename-btn').onclick = async () => {
  const id = COOP.getLobby();
  const inp = document.getElementById('lobby-name-input');
  const name = inp.value.trim();
  if (!id || !name) return;
  const res = await COOP.lobby.rename(id, name);
  if (res && res.ok) { inp.value = ''; refreshLobbyModal(); }
};
document.getElementById('lobby-leave-btn').onclick = async () => {
  const id = COOP.getLobby();
  if (!id) return;
  await COOP.lobby.leave(id);
  COOP.setLobbyLocal('');
  updateLobbyBadge();
  refreshLobbyModal();
};

// City Controls Modal buttons
document.getElementById('inv-close').onclick = toggleInventory;
document.getElementById('btn-resume').onclick = toggleCityMenu;
document.getElementById('btn-leave-game').onclick = () => { if (COOP) COOP.leave(); };
document.getElementById('btn-spawn-car').onclick = () => {
  const p = getPlayerPos();
  createVehicle('supercar', p.x + Math.sin(state.camYaw) * -8, p.z + Math.cos(state.camYaw) * -8, state.camYaw + Math.PI, 'parked', 0x0ef2ff);
  showBanner(t().delivered, t().supercarSpawned, '#28f2ff', 2.0); toggleCityMenu();
};
document.getElementById('btn-trigger-maxtac').onclick = () => {
  toggleCityMenu(); addWantedHeat(320, t().cyberMassacre);
};
document.querySelectorAll('#city-modal [data-tod]').forEach(b => {
  b.onclick = () => { state.timeOfDay = Number(b.dataset.tod); updateDayNight(); scheduleSave(); showBanner(t().lightingStyle, b.textContent, '#00f0ff', 1.8); };
});

// --- Input (Strict Rule 10.6: NEVER stopPropagation or preventDefault on Escape / Tab!) ---
const keys = {}; let mouseDown = false, rightMouse = false;
window.addEventListener('keydown', e => {
  // Always let Escape and Tab propagate freely to CO-OP's menu & leaderboard!
  if (e.key === 'Escape') {
    if (anyModalOpen()) closeAllModals();
    return;
  }
  if (e.key === 'Tab') return;

  const activeTag = document.activeElement && document.activeElement.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

  keys[e.code] = true;
  if (!state.started) return;

  if (e.code === 'KeyP') { toggleCityMenu(); return; }
  if (e.code === 'KeyI') { toggleInventory(); return; }
  if (e.code === 'KeyB') { toggleLobbyModal(); return; }
  if (e.code === 'KeyY') { openNpcChat(state.nearbyNpc || null); return; }
  if (anyModalOpen()) return;

  if (e.code === 'KeyL') {
    const hrs = [21.6, 19.4, 17.2, 12.5];
    const cur = hrs.findIndex(h => Math.abs(state.timeOfDay - h) < 1.3);
    const ni = (cur + 1) % hrs.length;
    state.timeOfDay = hrs[ni]; updateDayNight(); scheduleSave();
    showBanner(t().lightingStyle, t().todNames[ni], '#00f0ff', 1.8); return;
  }
  if (e.code === 'KeyE' || e.code === 'KeyF') handleVehicleInteract();
  if (e.code === 'KeyT' && !state.activeVehicle && state.nearbyNpc) openNpcChat(state.nearbyNpc);
  if (e.code === 'KeyR' && !state.activeVehicle) startReload();
  if (e.code === 'KeyQ') selectWeapon((state.weaponIdx + 1) % 6);
  if (e.code.startsWith('Digit')) { const n = Number(e.code.slice(5)); if (n >= 1 && n <= 6) selectWeapon(n - 1); }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('wheel', e => { if (state.started && !anyModalOpen() && !state.activeVehicle) selectWeapon((state.weaponIdx + (e.deltaY > 0 ? 1 : 5)) % 6); });
canvas.addEventListener('mousedown', e => {
  if (!state.started || anyModalOpen()) return;
  initAudio();
  if (document.pointerLockElement !== canvas) { try { canvas.requestPointerLock(); } catch {} return; }
  if (e.button === 0) { mouseDown = true; if (!state.activeVehicle) tryFireWeapon(); }
  if (e.button === 2) rightMouse = true;
});
window.addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) rightMouse = false; });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== canvas || anyModalOpen()) return;
  state.camYaw -= e.movementX * 0.0026;
  state.camPitch = Math.max(-0.45, Math.min(1.1, state.camPitch + e.movementY * 0.0024));
});

function handleVehicleInteract() {
  if (state.activeVehicle) {
    const v = state.activeVehicle; v.mode = 'parked'; state.activeVehicle = null;
    carHeadlight.intensity = 0;
    player.mesh.visible = true;
    player.mesh.position.copy(v.mesh.position).add(new THREE.Vector3(Math.cos(v.yaw) * 2.5, 0.25, -Math.sin(v.yaw) * 2.5));
    document.getElementById('car-hud').style.display = 'none';
    document.getElementById('hotbar').style.display = 'flex';
  } else if (state.nearbyVehicle) {
    const v = state.nearbyVehicle;
    if (v.mode === 'traffic') addWantedHeat(24, t().gtaCrime);
    if (v.type === 'police') addWantedHeat(65, t().stoleCop);
    v.mode = 'player'; state.activeVehicle = v; player.mesh.visible = false;
    document.getElementById('car-hud').style.display = 'block';
    document.getElementById('hotbar').style.display = 'none';
    document.getElementById('car-name').textContent = v.name.toUpperCase();
    showBanner(v.name.toUpperCase(), t().carControlsHint, '#00f5ff', 2.2);
  }
}

// --- Ballistics ---
function tryFireWeapon() {
  if (player.fireCd > 0 || state.reloading || state.wasted) return;
  const w = WEAPONS[state.weaponIdx];
  if (!w.inf) {
    if (state.mag[state.weaponIdx] <= 0) { startReload(); return; }
    state.mag[state.weaponIdx]--; updateWeaponUI();
    if (state.mag[state.weaponIdx] === 0 && state.reserve[state.weaponIdx] > 0) startReload();
  }
  player.fireCd = w.rate;
  player.gunHolder.getWorldPosition(player.muzzlePos);
  const aimDir = SHARED.tmpV1; camera.getWorldDirection(aimDir);
  player.muzzlePos.addScaledVector(aimDir, 0.45);

  if (!w.inf) {
    sfxShot(state.weaponIdx >= 3);
    blastLight.position.copy(player.muzzlePos); blastLight.intensity = state.weaponIdx >= 3 ? 28 : 16; blastLightT = 0.06;
    state.shake = Math.min(1, state.shake + (state.weaponIdx >= 3 ? 0.36 : 0.12));
    for (const n of npcs) if (!n.dead && n.mesh.position.distanceTo(player.mesh.position) < 34) { n.aiState = 'FLEE'; n.stateT = 7; }
  }

  if (w.rocket) {
    const rm = new THREE.Mesh(SHARED.boxGeo, new THREE.MeshBasicMaterial({ color: 0xff8820 }));
    rm.scale.set(0.14, 0.14, 0.72);
    rm.position.copy(player.muzzlePos).addScaledVector(aimDir, 0.5); rm.lookAt(rm.position.clone().add(aimDir));
    scene.add(rm);
    rockets.push({ mesh: rm, vel: aimDir.clone().multiplyScalar(60), life: 4.0, smokeT: 0 });
    return;
  }

  let hitAny = false, killedAny = false;
  for (let i = 0; i < w.pellets; i++) {
    const dir = aimDir.clone();
    if (w.spread > 0) {
      const sp = rightMouse ? w.spread * 0.55 : w.spread;
      dir.x += (Math.random() - 0.5) * sp * 2; dir.y += (Math.random() - 0.5) * sp * 2; dir.z += (Math.random() - 0.5) * sp * 2;
      dir.normalize();
    }
    let bestDist = w.range, bestPos = camera.position.clone().addScaledVector(dir, w.range);

    for (const u of tacticalUnits) {
      if (u.dead) continue;
      const c = u.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const proj = c.clone().sub(camera.position).dot(dir);
      if (proj > 0 && proj < bestDist && c.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 0.78) {
        bestDist = proj; bestPos = c;
        const wk = u.hp - w.dmg <= 0;
        damageTactical(u, w.dmg, dir.clone().multiplyScalar(w.kb).add(new THREE.Vector3(0, 4.5, 0)));
        hitAny = true; if (wk) killedAny = true;
      }
    }
    for (const ev of flyingEVs) {
      if (ev.dead || ev.role === 'ambient') continue;
      const proj = ev.mesh.position.clone().sub(camera.position).dot(dir);
      if (proj > 0 && proj < bestDist && ev.mesh.position.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 3.6) {
        bestDist = proj; bestPos = ev.mesh.position.clone();
        ev.hp -= w.dmg; hitAny = true;
        spawnSparkBurst(bestPos, 0x00f5ff, 5);
        if (ev.hp <= 0) {
          ev.dead = true; scene.remove(ev.mesh); killedAny = true;
          explodeAt(bestPos, 18, 28, 120);
          addCash(ev.role === 'maxtac' ? 500 : 300, t().evDestroyed);
          addScore(ev.role === 'maxtac' ? 600 : 350);
        }
      }
    }
    for (const n of npcs) {
      if (n.dead) continue;
      const c = n.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const proj = c.clone().sub(camera.position).dot(dir);
      if (proj > 0 && proj < bestDist && c.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 0.72) {
        bestDist = proj; bestPos = c;
        const wk = n.hp - w.dmg <= 0;
        damageNpc(n, w.dmg, dir.clone().multiplyScalar(w.kb).add(new THREE.Vector3(0, 4.5, 0)));
        hitAny = true; if (wk) killedAny = true;
      }
    }
    for (const p of props) {
      if (p.broken) continue;
      const proj = p.mesh.position.clone().sub(camera.position).dot(dir);
      if (proj > 0 && proj < bestDist && p.mesh.position.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 0.9) {
        bestDist = proj; bestPos = p.mesh.position.clone();
        damageProp(p, w.dmg, dir.clone().multiplyScalar(w.kb)); hitAny = true;
      }
    }
    for (const r of ragdolls) {
      for (const pt of r.parts) {
        const proj = pt.mesh.position.clone().sub(camera.position).dot(dir);
        if (proj > 0 && proj < bestDist && pt.mesh.position.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 0.55) {
          bestDist = proj; bestPos = pt.mesh.position.clone(); pt.vel.addScaledVector(dir, w.kb * 0.9); pt.vel.y += 4; hitAny = true;
        }
      }
    }
    for (const v of vehicles) {
      const vc = v.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const proj = vc.clone().sub(camera.position).dot(dir);
      if (proj > 0 && proj < bestDist && vc.distanceTo(camera.position.clone().addScaledVector(dir, proj)) < 1.95) {
        bestDist = proj; bestPos = camera.position.clone().addScaledVector(dir, proj);
        v.hp = Math.max(0, v.hp - w.dmg * 0.6);
        if (v.hp <= 0) { explodeAt(v.mesh.position.clone(), 16, 24, 130); v.hp = 100; }
        hitAny = true;
      }
    }
    if (!w.inf) { spawnTracer(player.muzzlePos, bestPos); spawnSparkBurst(bestPos, 0xffd248, 2); }
  }
  if (hitAny) {
    const hm = document.getElementById('hitmarker');
    hm.style.display = 'block'; hm.style.filter = killedAny ? 'hue-rotate(-55deg) saturate(4)' : 'none';
    hitmarkerTimer = 0.18;
  }
}

function getPlayerPos() { return state.activeVehicle ? state.activeVehicle.mesh.position : player.mesh.position; }
function collidesBuilding(x, z, r = 0.6) {
  for (let i = 0; i < buildingBoxes.length; i++) {
    const b = buildingBoxes[i];
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return true;
  }
  return false;
}

// --- Day/Night Lighting ---
function updateDayNight() {
  const hr = state.timeOfDay;
  const rad = ((hr - 6) / 24) * Math.PI * 2;
  const elev = Math.sin(rad);
  const dayF = Math.max(0, Math.min(1, (elev + 0.12) / 0.55));
  const sunsetF = Math.max(0, Math.min(1, 1 - Math.abs(elev - 0.04) * 3.4));
  const nightF = 1 - dayF;

  sunLight.intensity = dayF * 1.95;
  sunLight.color.setHex(sunsetF > 0.35 ? 0xff7040 : 0xffe8cc);
  moonLight.position.set(-Math.cos(rad) * 110, 95, 60);
  moonLight.intensity = 0.25 + nightF * 0.92;

  hemiLight.intensity = 0.72 + dayF * 0.52;
  hemiLight.color.setHex(nightF > 0.55 ? 0x3b5296 : 0x82b4e8);
  hemiLight.groundColor.setHex(nightF > 0.55 ? 0x1a122e : 0x363e52);
  ambientFill.intensity = 0.38 + dayF * 0.25;
  scene.environmentIntensity = 0.58 + dayF * 0.32;

  const skyNight = new THREE.Color(0x080717), skyDay = new THREE.Color(0x36649c), skySun = new THREE.Color(0x8c2856);
  const bg = skyNight.clone().lerp(skyDay, dayF).lerp(skySun, sunsetF * 0.75);
  scene.background = bg; scene.fog.color.copy(bg);
  scene.fog.density = 0.0020 + nightF * 0.0020;
  starMat.opacity = Math.min(1, nightF * 1.3);
  rainMat.opacity = 0.16 + nightF * 0.26;

  for (const wm of windowMats) wm.emissiveIntensity = 0.35 + nightF * 1.55;
  if (asphaltMat) asphaltMat.roughness = 0.45 - nightF * 0.24;

  const hInt = Math.floor(hr), mInt = Math.floor((hr - hInt) * 60);
  document.getElementById('clock').textContent = `${String(hInt).padStart(2, '0')}:${String(mInt).padStart(2, '0')}`;
}

// --- Minimap Renderer ---
const mmCtx = document.getElementById('minimap').getContext('2d');
function drawMinimap() {
  const W = 188, H = 188, C = 94, scale = C / 120;
  mmCtx.fillStyle = '#060a14'; mmCtx.fillRect(0, 0, W, H);
  const p = getPlayerPos();
  mmCtx.fillStyle = '#182030';
  for (const rc of roadCoords) {
    const rx = C + (rc - p.x) * scale, rz = C + (rc - p.z) * scale;
    mmCtx.fillRect(rx - 6, 0, 12, H); mmCtx.fillRect(0, rz - 6, W, 12);
  }
  mmCtx.fillStyle = '#202d44';
  for (const b of buildingBoxes) {
    const bx = C + (b.minX - p.x) * scale, bz = C + (b.minZ - p.z) * scale;
    mmCtx.fillRect(bx, bz, (b.maxX - b.minX) * scale, (b.maxZ - b.minZ) * scale);
  }
  const flash = Math.floor(performance.now() / 150) % 2 === 0;
  for (const v of vehicles) {
    if (v === state.activeVehicle) continue;
    const vx = C + (v.mesh.position.x - p.x) * scale, vz = C + (v.mesh.position.z - p.z) * scale;
    mmCtx.fillStyle = (v.mode === 'police' && state.wantedStars > 0) ? (flash ? '#ff2030' : '#2488ff') : '#6e829c';
    mmCtx.beginPath(); mmCtx.arc(vx, vz, v.mode === 'police' ? 3.8 : 2.1, 0, Math.PI * 2); mmCtx.fill();
  }
  for (const ev of flyingEVs) {
    if (ev.dead || ev.role === 'ambient') continue;
    const ex = C + (ev.mesh.position.x - p.x) * scale, ez = C + (ev.mesh.position.z - p.z) * scale;
    mmCtx.fillStyle = ev.role === 'maxtac' ? '#00f5ff' : (flash ? '#ff2030' : '#3090ff');
    mmCtx.fillRect(ex - 3.5, ez - 3.5, 7, 7);
  }
  for (const u of tacticalUnits) {
    if (u.dead) continue;
    const ux = C + (u.mesh.position.x - p.x) * scale, uz = C + (u.mesh.position.z - p.z) * scale;
    mmCtx.fillStyle = u.isMaxTac ? '#00f5ff' : '#ff3848';
    mmCtx.beginPath(); mmCtx.arc(ux, uz, 3.0, 0, Math.PI * 2); mmCtx.fill();
  }
  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath(); mmCtx.arc(C, C, 4.0, 0, Math.PI * 2); mmCtx.fill();
}

// --- Main 60 FPS Loop ---
let lastT = performance.now(), fpsFrames = 0, fpsAccum = 0, curFps = 60, frameCount = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  fpsFrames++; fpsAccum += dt; frameCount++;
  if (fpsAccum >= 0.5) {
    curFps = Math.round(fpsFrames / fpsAccum); fpsFrames = 0; fpsAccum = 0;
    const activePolice = tacticalUnits.filter(u => !u.dead).length + flyingEVs.filter(e => !e.dead && e.role !== 'ambient').length;
    document.getElementById('fps-pill').textContent = t().fpsStatus(curFps, activePolice, flyingEVs.filter(e => !e.dead).length, state.maxTacDeployed);
  }
  if (!state.started) { renderer.render(scene, camera); return; }

  if (!state.cityMenuOpen) {
    state.timeOfDay = (state.timeOfDay + dt * 0.025) % 24;
    if (frameCount % 6 === 0) updateDayNight();

    const pPos = getPlayerPos();
    const sunRad = ((state.timeOfDay - 6) / 24) * Math.PI * 2;
    sunLight.target.position.copy(pPos);
    sunLight.position.set(pPos.x + Math.cos(sunRad) * 90, Math.max(24, Math.sin(sunRad) * 90), pPos.z - 45);
    updateRain(dt, pPos);

    if (blastLightT > 0) { blastLightT -= dt; if (blastLightT <= 0) blastLight.intensity = 0; }
    if (state.hitFlash > 0) { state.hitFlash -= dt; document.getElementById('hit-vignette').style.opacity = `${Math.max(0, state.hitFlash * 2.5)}`; }
    state.shake = Math.max(0, state.shake - dt * 2.5);
    player.fireCd = Math.max(0, player.fireCd - dt);

    if (state.reloading) {
      state.reloadT -= dt;
      document.getElementById('reload-fill').style.width = `${Math.min(100, (1 - state.reloadT / state.reloadDur) * 100)}%`;
      if (state.reloadT <= 0) {
        state.reloading = false; document.getElementById('reload-wrap').style.display = 'none';
        const w = WEAPONS[state.weaponIdx], need = w.magSize - state.mag[state.weaponIdx];
        const load = Math.min(need, state.reserve[state.weaponIdx]);
        state.mag[state.weaponIdx] += load; state.reserve[state.weaponIdx] -= load; sfxPickup(); updateWeaponUI();
      }
    }
    if (mouseDown && !state.activeVehicle && !anyModalOpen() && WEAPONS[state.weaponIdx].auto) tryFireWeapon();

    // On-Foot Movement
    if (!state.activeVehicle && !anyModalOpen() && !state.wasted) {
      const fwd = new THREE.Vector3(-Math.sin(state.camYaw), 0, -Math.cos(state.camYaw));
      const right = new THREE.Vector3(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
      const move = new THREE.Vector3();
      if (keys.KeyW || keys.ArrowUp) move.add(fwd);
      if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
      if (keys.KeyD || keys.ArrowRight) move.add(right);
      if (keys.KeyA || keys.ArrowLeft) move.sub(right);
      const sprint = keys.ShiftLeft || keys.ShiftRight;
      const spd = sprint ? 9.8 : 5.4;
      if (move.lengthSq() > 0.01) {
        move.normalize();
        const nx = Math.max(-WORLD_LIM + 4, Math.min(WORLD_LIM - 4, player.mesh.position.x + move.x * spd * dt));
        const nz = Math.max(-WORLD_LIM + 4, Math.min(WORLD_LIM - 4, player.mesh.position.z + move.z * spd * dt));
        if (!collidesBuilding(nx, player.mesh.position.z, 0.5)) player.mesh.position.x = nx;
        if (!collidesBuilding(player.mesh.position.x, nz, 0.5)) player.mesh.position.z = nz;
        player.yaw = Math.atan2(-move.x, -move.z);
        playPlayerAnim(sprint ? 'Run' : 'Walk');
      } else playPlayerAnim('Idle');
      if (rightMouse || player.fireCd > 0) player.yaw = state.camYaw;
      player.mesh.rotation.y = player.yaw;

      if (keys.Space && player.onGround) { player.vel.y = 7.4; player.onGround = false; }
      player.vel.y -= 19.5 * dt; player.mesh.position.y += player.vel.y * dt;
      if (player.mesh.position.y <= 0.25) { player.mesh.position.y = 0.25; player.vel.y = 0; player.onGround = true; }
      if (player.mixer) player.mixer.update(dt);

      state.nearbyVehicle = null; let bdV = 4.9;
      for (const v of vehicles) { const d = v.mesh.position.distanceTo(player.mesh.position); if (d < bdV) { bdV = d; state.nearbyVehicle = v; } }
      state.nearbyNpc = null; let bdN = 5.4;
      for (const n of npcs) { if (n.dead) continue; const d = n.mesh.position.distanceTo(player.mesh.position); if (d < bdN) { bdN = d; state.nearbyNpc = n; } }

      const pr = document.getElementById('prompt');
      if (state.nearbyVehicle) {
        pr.textContent = state.nearbyVehicle.mode === 'parked' ? t().enterCar(state.nearbyVehicle.name) : t().stealCar(state.nearbyVehicle.name);
        pr.style.display = 'block';
      } else if (state.nearbyNpc) {
        pr.textContent = t().talkNpc(state.nearbyNpc.name, getPersonaLabel(state.nearbyNpc));
        pr.style.display = 'block';
      } else pr.style.display = 'none';
      document.getElementById('crosshair').style.display = state.weaponIdx > 0 ? 'block' : 'none';
    } else {
      document.getElementById('prompt').style.display = 'none';
      document.getElementById('crosshair').style.display = 'none';
    }

    // Heavy Vehicles & Police Chases
    let nearestCop = null, nearestCopD = 45;
    for (const v of vehicles) {
      const fwd = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw));
      if (v.mode === 'player' && !anyModalOpen() && !state.wasted) {
        const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        const stRaw = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
        v.steerSmooth += (stRaw - v.steerSmooth) * Math.min(1, dt * 6.5);
        const drift = !!keys.Space;
        const nitro = !!(keys.ShiftLeft || keys.ShiftRight) && thr > 0 && v.nitro > 2;
        v.isDrifting = drift && Math.abs(v.speed) > 10;
        v.isNitro = nitro;

        if (nitro) {
          v.nitro = Math.max(0, v.nitro - dt * 26);
          if (frameCount % 2 === 0) spawnPuff(v.mesh.position.clone().addScaledVector(fwd, -2.4).add(new THREE.Vector3(0, 0.42, 0)), 0x00f0ff, 0.28, 0.22, 0.5, 1.8);
        } else v.nitro = Math.min(100, v.nitro + dt * 10);

        const maxS = v.maxSpd * (nitro ? 1.28 : 1.0);
        if (thr > 0) {
          if (v.speed < -1) v.speed += v.brake * dt;
          else v.speed += thr * v.accel * (nitro ? 1.55 : 1.0) * dt;
        } else if (thr < 0) {
          if (v.speed > 1) v.speed -= v.brake * dt;
          else v.speed += thr * v.accel * 0.65 * dt;
        } else {
          v.speed *= Math.max(0, 1 - dt * 0.95);
        }
        v.speed = Math.max(-16, Math.min(maxS, v.speed));

        const spdFactor = Math.min(1, Math.abs(v.speed) / 8.5);
        const turnRate = v.turn * (drift ? 1.38 : 1.0) * spdFactor;
        v.yaw += v.steerSmooth * turnRate * (v.speed >= 0 ? 1 : -1) * dt;

        const targetVx = Math.sin(v.yaw) * v.speed, targetVz = Math.cos(v.yaw) * v.speed;
        const grip = drift ? 1.65 : v.baseGrip;
        v.vel.x += (targetVx - v.vel.x) * Math.min(1, dt * grip);
        v.vel.z += (targetVz - v.vel.z) * Math.min(1, dt * grip);

        const targetRoll = -v.steerSmooth * Math.min(1, Math.abs(v.speed) / 28) * (drift ? 0.14 : 0.085);
        const targetPitch = (thr > 0 ? -0.055 : (thr < 0 && v.speed > 3 ? 0.08 : 0)) - (nitro ? 0.045 : 0);
        v.roll += (targetRoll - v.roll) * Math.min(1, dt * 6.5);
        v.pitch += (targetPitch - v.pitch) * Math.min(1, dt * 6.5);
        v.bodyPivot.rotation.z = v.roll; v.bodyPivot.rotation.x = v.pitch;

        if (v.isDrifting && frameCount % 2 === 0) {
          const rearPos = v.mesh.position.clone().addScaledVector(fwd, -1.6).add(new THREE.Vector3(0, 0.22, 0));
          spawnPuff(rearPos, 0x9aa4b4, 0.42, 0.5, 1.0, 2.3);
          if (Math.random() < 0.35) spawnSparkBurst(rearPos, 0xffb830, 2);
        }

        carHeadlight.intensity = 62;
        carHeadlight.position.copy(v.mesh.position).addScaledVector(fwd, 2.2).add(new THREE.Vector3(0, 1.0, 0));
        carHeadlight.target.position.copy(v.mesh.position).addScaledVector(fwd, 26).add(new THREE.Vector3(0, 0.2, 0));

        for (const rm of ramps) {
          if (Math.hypot(v.mesh.position.x - rm.x, v.mesh.position.z - rm.z) < 4.5 && Math.abs(v.speed) > 20 && v.mesh.position.y < 1.2) {
            v.vel.y = Math.min(14, Math.abs(v.speed) * 0.28);
            addCash(150, t().stuntLaunch); addScore(180);
          }
        }
        const kmh = Math.round(Math.hypot(v.vel.x, v.vel.z) * 3.6);
        document.getElementById('car-speed').textContent = `${kmh} KM/H`;
        document.getElementById('car-gear').textContent = v.speed < -0.5 ? 'R' : `G${Math.min(5, Math.floor(kmh / 38) + 1)}`;
        document.getElementById('nitro-fill').style.width = `${v.nitro}%`;
        document.getElementById('veh-hp-fill').style.width = `${v.hp}%`;
        document.getElementById('car-badge').textContent = v.isNitro ? t().afterburner : (v.isDrifting ? t().heavyDrift : '');
      } else if (v.mode === 'traffic') {
        v.speed = 12; v.vel.x = Math.sin(v.yaw) * v.speed; v.vel.z = Math.cos(v.yaw) * v.speed;
        if (Math.abs(v.mesh.position.x) > 185 || Math.abs(v.mesh.position.z) > 185) v.yaw += Math.PI;
      } else if (v.mode === 'police' && state.wantedStars > 0) {
        const toP = pPos.clone().sub(v.mesh.position); const distP = toP.length();
        if (distP < nearestCopD) { nearestCopD = distP; nearestCop = v; }
        const wantYaw = Math.atan2(toP.x, toP.z);
        v.yaw += Math.sin(wantYaw - v.yaw) * dt * 2.5;
        if (distP > 17) {
          v.speed = Math.min(32 + state.wantedStars * 4, distP * 1.6);
        } else {
          v.speed *= 0.9;
          if (!v.deployedCops && tacticalUnits.filter(u => !u.dead).length < 7) {
            v.deployedCops = true;
            spawnTacticalTrooper('ncpd', v.mesh.position.x + 2.8, 0.25, v.mesh.position.z);
            spawnTacticalTrooper('ncpd', v.mesh.position.x - 2.8, 0.25, v.mesh.position.z);
          }
          v.shootCd -= dt;
          if (v.shootCd <= 0 && distP < 42) {
            v.shootCd = 1.4;
            fireEnemyBolt(v.mesh.position.clone().add(new THREE.Vector3(0, 1.6, 0)), pPos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff2640, 6, 48, 0.06);
          }
        }
        v.vel.x = Math.sin(v.yaw) * v.speed; v.vel.z = Math.cos(v.yaw) * v.speed;
      } else {
        v.vel.x *= Math.max(0, 1 - dt * 3.2); v.vel.z *= Math.max(0, 1 - dt * 3.2); v.speed = 0;
        v.bodyPivot.rotation.z *= 0.9; v.bodyPivot.rotation.x *= 0.9;
      }

      v.vel.y -= 28 * dt;
      const nx = Math.max(-WORLD_LIM + 5, Math.min(WORLD_LIM - 5, v.mesh.position.x + v.vel.x * dt));
      const nz = Math.max(-WORLD_LIM + 5, Math.min(WORLD_LIM - 5, v.mesh.position.z + v.vel.z * dt));
      if (!collidesBuilding(nx, nz, 1.85)) { v.mesh.position.x = nx; v.mesh.position.z = nz; }
      else {
        const impactSpd = Math.hypot(v.vel.x, v.vel.z);
        if (v.mode === 'player' && impactSpd > 10) {
          sfxCrash(Math.min(1, impactSpd / 28));
          state.shake = Math.min(1, state.shake + impactSpd * 0.018);
          spawnSparkBurst(v.mesh.position.clone().addScaledVector(fwd, 2.2).add(new THREE.Vector3(0, 0.7, 0)), 0xffa828, 8);
          v.hp = Math.max(5, v.hp - impactSpd * 0.35);
        }
        v.vel.x *= -0.3; v.vel.z *= -0.3; v.speed *= -0.3;
        if (v.mode === 'traffic') v.yaw += Math.PI * 0.5;
      }
      v.mesh.position.y = Math.max(0, v.mesh.position.y + v.vel.y * dt);
      if (v.mesh.position.y <= 0) v.vel.y = 0;
      v.mesh.rotation.y = v.yaw;

      const hSpd = Math.hypot(v.vel.x, v.vel.z);
      if (v.mode === 'player' && hSpd > 5.5) {
        const heavyMult = v.mass * 0.55;
        for (const n of npcs) if (!n.dead && n.mesh.position.distanceTo(v.mesh.position) < 2.7) damageNpc(n, 100, v.vel.clone().multiplyScalar(heavyMult).add(new THREE.Vector3(0, 8, 0)));
        for (const u of tacticalUnits) if (!u.dead && u.mesh.position.distanceTo(v.mesh.position) < 2.7) damageTactical(u, 65 * heavyMult, v.vel.clone().multiplyScalar(heavyMult).add(new THREE.Vector3(0, 7, 0)));
        for (const p of props) if (!p.broken && p.mesh.position.distanceTo(v.mesh.position) < 2.5) { sfxCrash(0.4); spawnSparkBurst(p.mesh.position, 0xffaa28, 4); damageProp(p, 55 * heavyMult, v.vel.clone().multiplyScalar(heavyMult).add(new THREE.Vector3(0, 6, 0))); }
      }
    }

    if (nearestCop && state.wantedStars > 0) {
      sirenLight.position.copy(nearestCop.mesh.position).add(new THREE.Vector3(0, 2.2, 0));
      sirenLight.intensity = 24;
      sirenLight.color.setHex(Math.floor(now / 120) % 2 ? 0xff1424 : 0x1874ff);
    } else sirenLight.intensity = 0;

    // Flying EVs
    for (const ev of flyingEVs) {
      if (ev.dead) continue;
      if (ev.role === 'ambient') {
        const d = ev.speed * ev.dir * dt;
        if (ev.axis === 0) { ev.mesh.position.z += d; if (Math.abs(ev.mesh.position.z) > 220) ev.mesh.position.z = -Math.sign(ev.mesh.position.z) * 215; }
        else { ev.mesh.position.x += d; if (Math.abs(ev.mesh.position.x) > 220) ev.mesh.position.x = -Math.sign(ev.mesh.position.x) * 215; }
      } else {
        ev.hoverT += dt;
        const desiredPos = new THREE.Vector3(pPos.x + Math.sin(ev.hoverT * 0.5) * 16, ev.targetY + Math.sin(ev.hoverT * 1.8) * 1.4, pPos.z + Math.cos(ev.hoverT * 0.5) * 16);
        const toD = desiredPos.sub(ev.mesh.position);
        const dist = toD.length();
        if (dist > 1) ev.mesh.position.addScaledVector(toD.normalize(), Math.min(dist, ev.speed * dt));
        ev.mesh.lookAt(pPos.x, ev.mesh.position.y, pPos.z);

        if (ev.role === 'maxtac' && !ev.dropDone && Math.hypot(ev.mesh.position.x - pPos.x, ev.mesh.position.z - pPos.z) < 26) {
          ev.dropDone = true;
          spawnShockwave(new THREE.Vector3(ev.mesh.position.x, 0.4, ev.mesh.position.z), 0x00f5ff, 14);
          for (let k = -1; k <= 1; k++) spawnTacticalTrooper('maxtac', ev.mesh.position.x + k * 3.5, ev.mesh.position.y - 2, ev.mesh.position.z + k * 2.0);
          showBanner(t().maxtacGroundTitle, t().maxtacGroundSub, '#00f5ff', 3.0);
        }
        ev.fireCd -= dt;
        if (ev.fireCd <= 0 && ev.mesh.position.distanceTo(pPos) < 58 && state.wantedStars > 0) {
          ev.fireCd = ev.role === 'maxtac' ? 0.65 : 1.15;
          fireEnemyBolt(ev.mesh.position.clone().add(new THREE.Vector3(0, -1.2, 0)), pPos.clone().add(new THREE.Vector3(0, 1.0, 0)), ev.role === 'maxtac' ? 0x00f5ff : 0xff2848, ev.role === 'maxtac' ? 9 : 6, 56, 0.055);
        }
      }
    }

    // Tactical Troopers
    for (const u of tacticalUnits) {
      if (u.dead) continue;
      if (u.mesh.position.y > 0.25) {
        u.fallVel -= 18 * dt; u.mesh.position.y = Math.max(0.25, u.mesh.position.y + u.fallVel * dt);
        if (u.mesh.position.y <= 0.25) spawnShockwave(u.mesh.position, u.isMaxTac ? 0x00f5ff : 0x3888ff, 4.5);
      }
      const toP = pPos.clone().sub(u.mesh.position); toP.y = 0; const d = toP.length();
      if (d > 0.1) u.mesh.rotation.y = Math.atan2(-toP.x, -toP.z);
      if (d > 14) {
        toP.normalize();
        const nx = u.mesh.position.x + toP.x * u.speed * dt, nz = u.mesh.position.z + toP.z * u.speed * dt;
        if (!collidesBuilding(nx, nz, 0.55)) { u.mesh.position.x = nx; u.mesh.position.z = nz; }
        playNpcAnim(u, ['Run', 'Walk']);
      } else playNpcAnim(u, ['Idle']);
      if (u.mixer) u.mixer.update(dt);

      u.fireCd -= dt;
      if (u.fireCd <= 0 && d < 48 && state.wantedStars > 0) {
        u.fireCd = u.isMaxTac ? 0.42 : 0.95;
        fireEnemyBolt(u.mesh.position.clone().add(new THREE.Vector3(0, 1.35, 0)), pPos.clone().add(new THREE.Vector3(0, 1.0, 0)), u.isMaxTac ? 0x00f5ff : 0xff2848, u.isMaxTac ? 8 : 5, 58, u.isMaxTac ? 0.035 : 0.065);
      }
    }

    // Enemy Plasma Bolts
    for (let i = 0; i < BOLT_POOL_SIZE; i++) {
      const b = boltPool[i]; if (!b.active) continue;
      b.life -= dt; b.mesh.position.addScaledVector(b.vel, dt);
      const hitDist = state.activeVehicle ? 2.1 : 0.95;
      if (b.mesh.position.distanceTo(pPos.clone().add(new THREE.Vector3(0, 1.0, 0))) < hitDist) {
        b.active = false; b.mesh.visible = false;
        spawnSparkBurst(b.mesh.position, 0x00f5ff, 4);
        if (state.activeVehicle) { state.activeVehicle.hp = Math.max(10, state.activeVehicle.hp - b.dmg * 0.4); damagePlayer(b.dmg * 0.35); }
        else damagePlayer(b.dmg);
      } else if (b.life <= 0 || b.mesh.position.y < 0.1 || collidesBuilding(b.mesh.position.x, b.mesh.position.z, 0.3)) {
        b.active = false; b.mesh.visible = false;
        spawnSparkBurst(b.mesh.position, b.mesh.material.color.getHex(), 3);
      }
    }

    // NPCs
    for (const n of npcs) {
      if (n.dead) continue;
      const distP = n.mesh.position.distanceTo(pPos);
      if (n.stateT > 0) { n.stateT -= dt; if (n.stateT <= 0) n.aiState = 'WANDER'; }
      let spd = n.speed;
      if (n.aiState === 'FLEE') { spd = n.speed * 2.5; n.dir.copy(n.mesh.position).sub(pPos).setY(0).normalize(); }
      else if (n.aiState === 'FOLLOW') {
        const toP = pPos.clone().sub(n.mesh.position).setY(0);
        if (toP.length() > 3.5) { n.dir.copy(toP).normalize(); spd = toP.length() > 9 ? n.speed * 2.2 : n.speed * 1.3; } else spd = 0;
      } else if (n.aiState === 'DANCE' || n.aiState === 'CHEER') { n.dir.copy(pPos).sub(n.mesh.position).setY(0).normalize(); spd = 0; }
      else { n.turnT -= dt; if (n.turnT <= 0) { n.turnT = 2.5 + Math.random() * 4.5; n.dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 1.6).normalize(); } }

      const nx = n.mesh.position.x + n.dir.x * spd * dt, nz = n.mesh.position.z + n.dir.z * spd * dt;
      if (!collidesBuilding(nx, nz, 0.55) && Math.abs(nx) < WORLD_LIM - 8 && Math.abs(nz) < WORLD_LIM - 8) { n.mesh.position.x = nx; n.mesh.position.z = nz; }
      else n.dir.negate();
      n.mesh.rotation.y = Math.atan2(-n.dir.x, -n.dir.z);

      if (distP < 88 && n.mixer) {
        if (n.aiState === 'DANCE') playNpcAnim(n, ['SambaDance', 'Samba', 'Idle', n.defaultClip]);
        else if (n.aiState === 'CHEER') playNpcAnim(n, ['Samba', 'SambaDance', 'Idle', n.defaultClip]);
        else if (spd > n.speed * 1.5) playNpcAnim(n, ['Run', 'Walking', 'Walk', n.defaultClip]);
        else if (spd > 0.2) playNpcAnim(n, ['Walking', 'Walk', n.defaultClip]);
        else playNpcAnim(n, ['Idle', n.defaultClip]);
        if (distP < 48 || (frameCount % 2 === 0)) n.mixer.update(distP < 48 ? dt : dt * 2.0);
      }
      if (n.speechT > 0) {
        n.speechT -= dt;
        if (n.speechT <= 0 && n.bubbleEl) n.bubbleEl.style.display = 'none';
        else if (n.bubbleEl && distP < 42) {
          const proj = n.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)).project(camera);
          if (proj.z < 1) { n.bubbleEl.style.display = 'block'; n.bubbleEl.style.left = `${(proj.x * 0.5 + 0.5) * window.innerWidth}px`; n.bubbleEl.style.top = `${(-proj.y * 0.5 + 0.5) * window.innerHeight}px`; }
          else n.bubbleEl.style.display = 'none';
        }
      }
    }

    // Rockets, Props, Ragdolls & Pooled VFX
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.life -= dt; r.smokeT -= dt; r.mesh.position.addScaledVector(r.vel, dt);
      if (r.smokeT <= 0) { r.smokeT = 0.03; spawnPuff(r.mesh.position, 0xff7820, 0.26, 0.3, 1.0); }
      const hitB = collidesBuilding(r.mesh.position.x, r.mesh.position.z, 0.5) || r.mesh.position.y <= 0.3 || r.life <= 0;
      const hitE = tacticalUnits.some(u => !u.dead && u.mesh.position.distanceTo(r.mesh.position) < 1.8) || flyingEVs.some(e => !e.dead && e.role !== 'ambient' && e.mesh.position.distanceTo(r.mesh.position) < 4.2);
      if (hitB || hitE || npcs.some(n => !n.dead && n.mesh.position.distanceTo(r.mesh.position) < 1.5) || vehicles.some(v => v.mesh.position.distanceTo(r.mesh.position) < 2.2)) {
        for (const ev of flyingEVs) if (!ev.dead && ev.role !== 'ambient' && ev.mesh.position.distanceTo(r.mesh.position) < 12) { ev.dead = true; scene.remove(ev.mesh); addCash(400, t().evDestroyed); addScore(450); }
        explodeAt(r.mesh.position.clone(), 18, 30, 200); scene.remove(r.mesh); rockets.splice(i, 1);
      }
    }
    for (const p of props) {
      if (p.broken) continue;
      if (p.vel.lengthSq() > 0.01 || p.mesh.position.y > 0.66) {
        p.vel.y -= 24 * dt; p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.ang.x * dt; p.mesh.rotation.y += p.ang.y * dt;
        if (p.mesh.position.y < 0.6) { p.mesh.position.y = 0.6; p.vel.y *= -0.32; p.vel.x *= 0.78; p.vel.z *= 0.78; p.ang.multiplyScalar(0.75); }
      }
    }
    for (let i = ragdolls.length - 1; i >= 0; i--) {
      const r = ragdolls[i]; r.life -= dt;
      if (r.life <= 0) { r.parts.forEach(pt => scene.remove(pt.mesh)); ragdolls.splice(i, 1); continue; }
      for (const pt of r.parts) {
        pt.vel.y -= 24 * dt; pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.rotation.x += pt.ang.x * dt; pt.mesh.rotation.y += pt.ang.y * dt; pt.mesh.rotation.z += pt.ang.z * dt;
        if (pt.mesh.position.y < pt.halfH) { pt.mesh.position.y = pt.halfH; pt.vel.y *= -0.28; pt.vel.x *= 0.72; pt.vel.z *= 0.72; pt.ang.multiplyScalar(0.7); }
      }
    }
    for (let i = 0; i < PUFF_POOL_SIZE; i++) {
      const fx = puffPool[i]; if (!fx.active) continue;
      fx.age += dt;
      if (fx.age >= fx.dur) { fx.active = false; fx.mesh.visible = false; continue; }
      if (fx.grav) fx.vel.y -= fx.grav * dt;
      fx.mesh.position.addScaledVector(fx.vel, dt);
      const frac = fx.age / fx.dur;
      fx.mesh.scale.setScalar(fx.baseScale * (1 + frac * (fx.grow - 1)));
      fx.mesh.material.opacity = (1 - frac) * 0.9;
    }
    for (let i = 0; i < TRACER_POOL_SIZE; i++) {
      const tr = tracerPool[i]; if (!tr.active) continue;
      tr.t -= dt; if (tr.t <= 0) { tr.active = false; tr.mesh.visible = false; }
    }
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const r = ringPool[i]; if (!r.active) continue;
      r.age += dt; if (r.age >= r.dur) { r.active = false; r.mesh.visible = false; continue; }
      const frac = r.age / r.dur;
      r.mesh.scale.setScalar(1 + frac * r.maxR); r.mesh.material.opacity = (1 - frac) * 0.85;
    }

    // Camera Follow
    if (state.activeVehicle) {
      const v = state.activeVehicle;
      const behind = new THREE.Vector3(-Math.sin(v.yaw) * 8.4, 3.25, -Math.cos(v.yaw) * 8.4);
      camera.position.lerp(v.mesh.position.clone().add(behind), Math.min(1, dt * 7.5));
      camera.lookAt(v.mesh.position.clone().add(new THREE.Vector3(Math.sin(v.yaw) * 5.5, 1.35, Math.cos(v.yaw) * 5.5)));
      camera.fov += ((72 + Math.min(20, Math.abs(v.speed) * 0.36) + (v.isNitro ? 10 : 0)) - camera.fov) * dt * 6;
    } else {
      const dist = rightMouse ? 2.5 : 5.0;
      const pivot = player.mesh.position.clone().add(new THREE.Vector3(Math.cos(state.camYaw) * 0.55, 1.65, -Math.sin(state.camYaw) * 0.55));
      const offset = new THREE.Vector3(Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist, Math.sin(state.camPitch) * dist, Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist);
      camera.position.lerp(pivot.clone().add(offset), Math.min(1, dt * 14));
      camera.lookAt(pivot.clone().sub(offset.clone().multiplyScalar(3)));
      camera.fov += ((rightMouse ? 52 : 72) - camera.fov) * dt * 10;
    }
    if (state.shake > 0.01) { camera.position.x += (Math.random() - 0.5) * state.shake * 0.38; camera.position.y += (Math.random() - 0.5) * state.shake * 0.38; }
    camera.updateProjectionMatrix();

    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) document.getElementById('banner').style.opacity = '0'; }
    if (dispatchTimer > 0) { dispatchTimer -= dt; if (dispatchTimer <= 0) document.getElementById('dispatch').style.display = 'none'; }
    if (hitmarkerTimer > 0) { hitmarkerTimer -= dt; if (hitmarkerTimer <= 0) document.getElementById('hitmarker').style.display = 'none'; }
    if (frameCount % 2 === 0) drawMinimap();
  }
  renderer.render(scene, camera);
}

// --- Boot & CO-OP Lifecycle Hooks ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

applyTheme(COOP ? COOP.getTheme() : null);
applyLanguageUI();

if (COOP) {
  COOP.onThemeChange((th) => applyTheme(th));
  COOP.onLanguageChange(() => applyLanguageUI());
  COOP.onReady(async () => {
    applyTheme(COOP.getTheme());
    applyLanguageUI();
    await loadSavedProgress();
  });
}

preloadModels().then(() => {
  buildCyberpunkCity();
  spawnAmbientFlyingEVs();
  spawnProps();
  buildPlayer();
  spawnPopulation();

  createVehicle('supercar', 6.5, 10, 0, 'parked', 0xe01848);
  createVehicle('muscle', -7.0, 14, Math.PI, 'parked', 0x08b8e8);
  createVehicle('suv', 6.5, -14, 0, 'parked', 0x7c22e8);
  for (let i = 0; i < 10; i++) {
    const rc = roadCoords[i % roadCoords.length], axis = i % 2, dir = i % 4 < 2 ? 1 : -1;
    const tx = axis === 0 ? rc + dir * 4 : (Math.random() - 0.5) * 260, tz = axis === 0 ? (Math.random() - 0.5) * 260 : rc + dir * 4;
    createVehicle(['sedan', 'muscle', 'suv', 'supercar'][i % 4], tx, tz, axis === 0 ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2), 'traffic');
  }
  updateDayNight();
  applyLanguageUI();
});

document.getElementById('start-btn').onclick = () => {
  initAudio();
  state.started = true;
  document.getElementById('start-screen').style.display = 'none';
  try { canvas.requestPointerLock(); } catch {}
  showBanner('NEO VICE 2099', t().welcomeSub, '#00f5ff', 4.5);
};

requestAnimationFrame(animate);
