var Cl=Object.defineProperty;var Pl=(i,t,e)=>t in i?Cl(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var tt=(i,t,e)=>Pl(i,typeof t!="symbol"?t+"":t,e);(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function e(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(s){if(s.ep)return;s.ep=!0;const r=e(s);fetch(s.href,r)}})();class Ll{constructor(){tt(this,"ctx",null);tt(this,"masterGain",null);tt(this,"engineOscA",null);tt(this,"engineOscB",null);tt(this,"engineFilter",null);tt(this,"engineGain",null);tt(this,"turboOsc",null);tt(this,"turboGain",null);tt(this,"screechFilterA",null);tt(this,"screechFilterB",null);tt(this,"screechGain",null);tt(this,"rumbleFilter",null);tt(this,"rumbleGain",null);tt(this,"weatherFilter",null);tt(this,"weatherGain",null);tt(this,"noiseBuffer",null);tt(this,"flutterNoiseGain",null);tt(this,"prevThrottleHigh",!1);tt(this,"muted",!1);tt(this,"unlocked",!1);tt(this,"initializedNodes",!1);const t=()=>{if(this.unlocked=!0,!this.ctx&&typeof window.AudioContext<"u")try{this.ctx=new window.AudioContext}catch{this.ctx=null}this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume(),this.ctx&&!this.initializedNodes&&this.setupContinuousLayers(this.ctx)};window.addEventListener("pointerdown",t,{once:!0,passive:!0}),window.addEventListener("keydown",t,{once:!0,passive:!0})}setupContinuousLayers(t){this.initializedNodes=!0;const e=t.createGain();e.gain.value=this.muted?0:.72,e.connect(t.destination),this.masterGain=e;const n=t.sampleRate*2,s=t.createBuffer(1,n,t.sampleRate),r=s.getChannelData(0);for(let M=0;M<n;M++)r[M]=Math.random()*2-1;this.noiseBuffer=s;const o=t.createOscillator(),a=t.createOscillator();o.type="sawtooth",a.type="triangle",o.frequency.value=55,a.frequency.value=27.5;const l=t.createWaveShaper(),c=new Float32Array(256);for(let M=0;M<256;M++){const C=M*2/256-1;c[M]=15*C*20*(Math.PI/180)/(Math.PI+12*Math.abs(C))}l.curve=c,l.oversample="2x";const h=t.createBiquadFilter();h.type="lowpass",h.frequency.value=340,h.Q.value=1.6;const d=t.createGain();d.gain.value=0,o.connect(l),a.connect(l),l.connect(h),h.connect(d),d.connect(e),o.start(),a.start(),this.engineOscA=o,this.engineOscB=a,this.engineFilter=h,this.engineGain=d;const u=t.createOscillator();u.type="sine",u.frequency.value=600;const m=t.createGain();m.gain.value=0,u.connect(m),m.connect(e),u.start(),this.turboOsc=u,this.turboGain=m;const x=t.createBufferSource();x.buffer=s,x.loop=!0;const y=t.createBiquadFilter();y.type="bandpass",y.frequency.value=2200,y.Q.value=4.2;const g=t.createGain();g.gain.value=0,x.connect(y),y.connect(g),g.connect(e),x.start(),this.flutterNoiseGain=g;const f=t.createBufferSource();f.buffer=s,f.loop=!0;const T=t.createBiquadFilter();T.type="bandpass",T.frequency.value=1650,T.Q.value=5.5;const b=t.createBiquadFilter();b.type="bandpass",b.frequency.value=3100,b.Q.value=7;const S=t.createGain();S.gain.value=0,f.connect(T),f.connect(b),T.connect(S),b.connect(S),S.connect(e),f.start(),this.screechFilterA=T,this.screechFilterB=b,this.screechGain=S;const L=t.createBufferSource();L.buffer=s,L.loop=!0;const R=t.createBiquadFilter();R.type="lowpass",R.frequency.value=180;const v=t.createGain();v.gain.value=0,L.connect(R),R.connect(v),v.connect(e),L.start(),this.rumbleFilter=R,this.rumbleGain=v;const w=t.createBufferSource();w.buffer=s,w.loop=!0;const _=t.createBiquadFilter();_.type="bandpass",_.frequency.value=2200,_.Q.value=.7;const p=t.createGain();p.gain.value=0,w.connect(_),_.connect(p),p.connect(e),w.start(),this.weatherFilter=_,this.weatherGain=p}isMuted(){return this.muted}setMuted(t){this.muted=t,this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(t?0:.72,this.ctx.currentTime,.03)}silenceContinuous(){var e,n,s,r,o;if(!this.ctx)return;const t=this.ctx.currentTime;(e=this.engineGain)==null||e.gain.setTargetAtTime(0,t,.08),(n=this.turboGain)==null||n.gain.setTargetAtTime(0,t,.06),(s=this.screechGain)==null||s.gain.setTargetAtTime(0,t,.05),(r=this.rumbleGain)==null||r.gain.setTargetAtTime(0,t,.05),(o=this.weatherGain)==null||o.gain.setTargetAtTime(0,t,.08)}updateWeather(t,e){var s,r,o,a,l,c,h;if(this.muted||!this.unlocked||!this.ctx||!this.initializedNodes)return;const n=this.ctx.currentTime;if(!e||t==="clear"){(s=this.weatherGain)==null||s.gain.setTargetAtTime(0,n,.12);return}t==="rain"?((r=this.weatherFilter)==null||r.frequency.setTargetAtTime(2400,n,.1),(o=this.weatherGain)==null||o.gain.setTargetAtTime(.028,n,.15)):t==="storm"?((a=this.weatherFilter)==null||a.frequency.setTargetAtTime(1400,n,.1),(l=this.weatherGain)==null||l.gain.setTargetAtTime(.05,n,.15)):((c=this.weatherFilter)==null||c.frequency.setTargetAtTime(380,n,.1),(h=this.weatherGain)==null||h.gain.setTargetAtTime(.02,n,.15))}playThunder(){if(this.muted||!this.unlocked||!this.ctx||!this.masterGain)return;const t=this.ctx.currentTime;this.tone(this.ctx,76,.16,1.15,"sawtooth",t,28),this.playNoiseBurst(this.ctx,.18,1.25,220,t)}updateFromCar(t,e){var c,h,d,u,m,x,y,g,f,T,b;if(this.muted||!this.unlocked||!this.ctx||!this.initializedNodes)return;const n=this.ctx.currentTime,s=Math.hypot(t.vx,t.vy),r=36+t.rpm/8e3*145+(t.overboosting?18:0);(c=this.engineOscA)==null||c.frequency.setTargetAtTime(r,n,.03),(h=this.engineOscB)==null||h.frequency.setTargetAtTime(r*.502,n,.03),(d=this.engineFilter)==null||d.frequency.setTargetAtTime(260+(e?1450:450)*(t.rpm/8e3)+(t.boosting?750:0)+(t.overboosting?450:0),n,.04),(u=this.engineGain)==null||u.gain.setTargetAtTime(e?.095:.055,n,.05),(m=this.turboOsc)==null||m.frequency.setTargetAtTime(650+t.boostPressure*3100+(t.overboosting?550:0),n,.08),(x=this.turboGain)==null||x.gain.setTargetAtTime(t.boostPressure*.028,n,.08),this.prevThrottleHigh&&!e&&t.boostPressure>.36&&this.triggerTurboFlutter(),this.prevThrottleHigh=e;const o=t.driftIntensity,a=o>.16&&s>130?Math.min(.11,(o-.16)*.13):0;(y=this.screechGain)==null||y.gain.setTargetAtTime(a,n,.03),(g=this.screechFilterA)==null||g.frequency.setTargetAtTime(1400+o*850,n,.04),(f=this.screechFilterB)==null||f.frequency.setTargetAtTime(2800+o*1200,n,.04);const l=t.offRoad&&s>60?.085:t.onCurb&&s>110?.05:0;(T=this.rumbleGain)==null||T.gain.setTargetAtTime(l,n,.03),(b=this.rumbleFilter)==null||b.frequency.setTargetAtTime(t.onCurb?240:150,n,.04)}triggerTurboFlutter(){if(!this.ctx||!this.flutterNoiseGain||this.muted)return;const t=this.ctx.currentTime,e=this.flutterNoiseGain.gain;e.cancelScheduledValues(t),e.setValueAtTime(.08,t);for(let n=1;n<=5;n++){const s=t+n*.042;e.setTargetAtTime(.004,s-.015,.008),e.setTargetAtTime(.075*(1-n*.14),s,.008)}e.setTargetAtTime(0,t+.27,.03)}handleDriftEvent(t){if(!t.isPlayer||this.muted||!this.unlocked||!this.ctx||!this.masterGain)return;const e=this.ctx,n=e.currentTime;if(t.kind==="drift_start")this.tone(e,210,.055,.07,"triangle",n,110);else if(t.kind==="tier_up")this.playTierChime(e,t.tier,n);else if(t.kind==="mini_turbo"){const s=t.tier===3?220:t.tier===2?185:155;this.tone(e,s,.12,.22,"sawtooth",n,s*2.4),this.tone(e,90,.14,.18,"sine",n,45),this.playNoiseBurst(e,.11,.24,1800,n)}else if(t.kind==="nitro_burst")this.tone(e,145,.17,.26,"sine",n,36),this.tone(e,320,.12,.28,"sawtooth",n,1380),this.playNoiseBurst(e,.14,.28,2200,n);else if(t.kind==="nitro_overheat")this.playNoiseBurst(e,.13,.45,2900,n),this.tone(e,260,.08,.22,"sawtooth",n,95);else if(t.kind==="nitro_vent")this.triggerTurboFlutter(),this.tone(e,880,.08,.14,"sine",n,1174.66);else if(t.kind==="nitro_pad")this.tone(e,523.25,.07,.08,"triangle",n),this.tone(e,659.25,.07,.09,"triangle",n+.05),this.tone(e,1046.5,.08,.14,"sine",n+.1);else if(t.kind==="slipstream")this.playNoiseBurst(e,.055,.18,1200,n);else if(t.kind==="combo_link"){const s=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.5,1567.98,1760],r=s[Math.min(s.length-1,Math.max(0,t.combo-2))]??659.25;this.tone(e,r,.08,.14,"triangle",n,r*1.06)}else if(t.kind==="apex_clip"||t.kind==="wall_kiss"){const s=t.kind==="wall_kiss"?987.77:783.99;this.tone(e,s,.08,.11,"sine",n),this.tone(e,s*1.5,.07,.15,"triangle",n+.04)}else t.kind==="backfire"?(this.tone(e,135,.1,.09,"triangle",n,42),this.playNoiseBurst(e,.08,.07,500,n)):t.kind==="wall_crash"?(this.tone(e,95,.15,.16,"sawtooth",n,38),this.playNoiseBurst(e,.1,.14,340,n)):t.kind==="lap"?(this.tone(e,587.33,.08,.11,"triangle",n),this.tone(e,880,.09,.16,"triangle",n+.08)):t.kind==="finish"&&(this.tone(e,523.25,.09,.12,"triangle",n),this.tone(e,659.25,.09,.12,"triangle",n+.09),this.tone(e,783.99,.1,.25,"triangle",n+.18),this.tone(e,1046.5,.1,.34,"sine",n+.28))}playCountdown(t){if(this.muted||!this.unlocked||!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime;t?this.tone(this.ctx,880,.1,.24,"triangle",e,1046.5):this.tone(this.ctx,440,.07,.11,"sine",e)}playTierChime(t,e,n){e===1?this.tone(t,523.25,.075,.12,"triangle",n):e===2?(this.tone(t,659.25,.085,.13,"triangle",n),this.tone(t,783.99,.06,.14,"sine",n+.04)):e===3&&(this.tone(t,783.99,.09,.14,"triangle",n),this.tone(t,1046.5,.09,.2,"sine",n+.04),this.tone(t,1318.5,.065,.22,"sine",n+.08))}tone(t,e,n,s,r,o,a){if(!this.masterGain)return;const l=t.createOscillator(),c=t.createGain();l.type=r,l.frequency.setValueAtTime(e,o),a!==void 0&&l.frequency.exponentialRampToValueAtTime(Math.max(30,a),o+s),c.gain.setValueAtTime(n,o),c.gain.exponentialRampToValueAtTime(1e-4,o+s),l.connect(c),c.connect(this.masterGain),l.start(o),l.stop(o+s+.02)}playNoiseBurst(t,e,n,s,r){if(!this.masterGain||!this.noiseBuffer)return;const o=t.createBufferSource();o.buffer=this.noiseBuffer;const a=t.createBiquadFilter();a.type="bandpass",a.frequency.value=s,a.Q.value=1.4;const l=t.createGain();l.gain.setValueAtTime(e,r),l.gain.exponentialRampToValueAtTime(1e-4,r+n),o.connect(a),a.connect(l),l.connect(this.masterGain),o.start(r),o.stop(r+n+.02)}}const Ee=new Ll,wo={mode:"dark",bg:"#121215",surface:"#2b2b33",card:"#25252b",border:"#34343c",text:"#f4f4f6",muted:"#9898a2",accent:"#0088ff"},Ro={mode:"light",bg:"#ffffff",surface:"#ffffff",card:"#efefef",border:"#dcdce0",text:"#111111",muted:"#77777e",accent:"#0088ff"};function Cs(i){return i==="fr"||i==="de"||i==="en"?i:"en"}function Ps(i){if(i&&typeof i=="object"){const t=i,e=t.mode==="light"?Ro:wo;return{mode:t.mode==="light"?"light":"dark",bg:typeof t.bg=="string"?t.bg:e.bg,surface:typeof t.surface=="string"?t.surface:e.surface,card:typeof t.card=="string"?t.card:e.card,border:typeof t.border=="string"?t.border:e.border,text:typeof t.text=="string"?t.text:e.text,muted:typeof t.muted=="string"?t.muted:e.muted,accent:typeof t.accent=="string"?t.accent:e.accent}}return i==="light"?{...Ro}:{...wo}}function Dl(){const i=new URLSearchParams(window.location.search),t=Cs(i.get("lang")),e=Ps(i.get("theme")==="light"?"light":"dark"),n={player:{name:i.get("player")||"Driver",description:"",image:""},language:t,theme:e,lobby:i.get("lobby")||"",settings:{bots_enabled:!0,bot_count:3,bot_difficulty:"medium"},onReadyCbs:[],onLangCbs:[],onThemeCbs:[],pending:new Map,reqSeq:0,ready:!1};function s(){return{player:n.player,language:n.language,theme:n.theme,lobby:n.lobby,settings:n.settings}}function r(a,l,c){return new Promise(h=>{const d=++n.reqSeq,u=window.setTimeout(()=>{n.pending.has(d)&&(n.pending.delete(d),h({ok:!1}))},4e3);n.pending.set(d,{expectedResType:c,resolve:h,timer:u});try{window.parent.postMessage({type:a,reqId:d,...l},"*")}catch{window.clearTimeout(u),n.pending.delete(d),h({ok:!1})}})}window.addEventListener("message",a=>{const l=a.data;if(!l||typeof l!="object")return;const c=l,h=typeof c.reqId=="number"?c.reqId:0;if(h&&n.pending.has(h)){const u=n.pending.get(h);if(u&&(!u.expectedResType||c.type===u.expectedResType)){window.clearTimeout(u.timer),n.pending.delete(h),u.resolve(c);return}}const d=c.type;if(d==="coop_init"||d==="coop_context_res"){const u=c.player,m=c.account;if(u&&typeof u.name=="string"&&u.name?n.player={name:u.name,description:u.description??"",image:u.image??""}:m&&typeof m.name=="string"&&m.name&&(n.player={name:m.name,description:m.description??"",image:m.image??""}),c.language){const x=Cs(c.language);x!==n.language&&(n.language=x,n.onLangCbs.forEach(y=>y(n.language)))}if(c.theme&&(n.theme=Ps(c.theme),n.onThemeCbs.forEach(x=>x(n.theme))),typeof c.lobby=="string"&&(n.lobby=c.lobby),c.game_settings&&typeof c.game_settings=="object"){const x=c.game_settings;n.settings={bots_enabled:typeof x.bots_enabled=="boolean"?x.bots_enabled:n.settings.bots_enabled,bot_count:typeof x.bot_count=="number"?x.bot_count:n.settings.bot_count,bot_difficulty:x.bot_difficulty==="easy"||x.bot_difficulty==="medium"||x.bot_difficulty==="hard"?x.bot_difficulty:n.settings.bot_difficulty}}if(!n.ready){n.ready=!0;const x=s();n.onReadyCbs.forEach(y=>y(x))}}else d==="coop_lang_change"&&c.language?(n.language=Cs(c.language),n.onLangCbs.forEach(u=>u(n.language))):d==="coop_theme_change"&&c.theme&&(n.theme=Ps(c.theme),n.onThemeCbs.forEach(u=>u(n.theme)))});try{window.parent.postMessage({type:"coop_context"},"*")}catch{}window.setTimeout(()=>{if(!n.ready){n.ready=!0;const a=s();n.onReadyCbs.forEach(l=>l(a))}},150);const o={getPlayerName:()=>n.player.name||"Driver",getPlayer:()=>n.player,getLanguage:()=>n.language,getTheme:()=>n.theme,getLobby:()=>n.lobby,getSettings:()=>n.settings,onReady:a=>{n.ready?a(s()):n.onReadyCbs.push(a)},onLanguageChange:a=>{n.onLangCbs.push(a)},onThemeChange:a=>{n.onThemeCbs.push(a)},reportScore:a=>{try{window.parent.postMessage({type:"coop_score",score:Math.floor(Number(a)||0)},"*")}catch{}},leave:()=>{try{window.parent.postMessage({type:"coop_leave"},"*")}catch{}},send:a=>{try{window.parent.postMessage({type:"coop_send",payload:{lobby:n.lobby,sender:n.player.name,...a}},"*")}catch{}},async pollMessages(){try{const a=await fetch("/api/coop/messages");if(!a.ok)return[];const l=await a.json();return Array.isArray(l.messages)?l.messages:[]}catch{return[]}},data:{get:(a="")=>r("coop_data_get",{key:a},"coop_data_res"),set:(a,l)=>r("coop_data_set",{key:a,value:l},"coop_data_res"),delete:a=>r("coop_data_delete",{key:a},"coop_data_res")},lobby:{list:()=>r("coop_lobby_list",{},"coop_lobby_res"),create:(a,l=6)=>r("coop_lobby_create",{name:a,max:l},"coop_lobby_res"),join:a=>r("coop_lobby_join",{lobby_id:a},"coop_lobby_res"),rename:(a,l)=>r("coop_lobby_rename",{lobby_id:a,name:l},"coop_lobby_res"),leave:a=>r("coop_lobby_leave",{lobby_id:a},"coop_lobby_res")},ai:{models:()=>r("coop_ai_models",{},"coop_ai_res"),chat:({model:a="0.6B",prompt:l,system_prompt:c="",prompt_prefix:h="",history:d=[],restrictions:u={}})=>r("coop_ai_chat",{model:a,prompt:l,system_prompt:c,prompt_prefix:h,history:d,restrictions:u},"coop_ai_res")}};return window.COOP=o,o}const Qt=Dl(),Il={title:"DRIFT ARENA",subtitle:"7 GTA-style 3D circuits, 3-cell nitro & live preview voting",playerLabel:"Driver",modeRace:"Drift Race (3 Laps)",modeDrift:"Drift Attack (90s)",trackLabel:"Circuit",trackDowntown:"Skyline Downtown",trackChinatown:"Neon Chinatown",trackHarbor:"Vice Harbor Docks",trackAirport:"Apex International",trackCanyon:"Redwood Canyon",trackStrip:"Mirage Casino Strip",trackExpressway:"Metro Skyway",weatherClear:"Clear",weatherRain:"Rain",weatherStorm:"Storm",weatherFog:"Fog",timeDay:"Day",timeSunset:"Sunset",timeNight:"Night",carLabel:"Chassis",statSpeed:"Speed",statDrift:"Slide",statControl:"Catch",playBtn:"IGNITION",garageBtn:"Garage",weatherBtn:"Weather",timeBtn:"Time",coachBtn:"Drift Coach (0.6B)",statsBtn:"Records",leaveBtn:"Leave Game",muteBtn:"Mute",unmuteBtn:"Audio On",menuBtn:"Warmup Map",retryBtn:"Run Again",controlsHint:"WASD/Arrows: Drive · Space: Handbrake · Shift: Nitro · E / 2xShift: Burst · R: Reset · M: Audio",voteTitle:"VOTE NEXT 3D CIRCUIT (3 OF 7)",voteSubtitle:"Pick a 3D map preview to vote (all racers vote live)",voteWarmupBadge:"FREE ROAM WARMUP",voteNowBtn:"Launch Voted Map",voteVotes:"votes",voteVoteSingular:"vote",voteLocked:"VOTED",voteStartsIn:"Starts in",hudLap:"LAP",hudPos:"POS",hudTime:"TIME",hudScore:"DRIFT PTS",hudCombo:"LINK",hudNitro:"NITRO",hudHeat:"HEAT",hudGear:"GEAR",hudSpeed:"KM/H",hudTurboCharge:"MINI-TURBO",nitroBurstReady:"E: BURST READY",nitroOverboost:"OVERBOOST",nitroOverheat:"OVERHEAT!",tierNone:"GRIP",tier1:"BLUE",tier2:"AMBER",tier3:"HYPER",calloutApex:"APEX CLIP",calloutWallKiss:"WALL KISS",calloutLink:"LINK",calloutTurbo1:"MINI-TURBO!",calloutTurbo2:"SUPER TURBO!",calloutTurbo3:"HYPER TURBO!",calloutShockwave:"NITRO SHOCKWAVE!",calloutPerfectVent:"PERFECT VENT!",calloutOverheat:"NITRO OVERHEAT!",calloutNitroPad:"BOOST PAD!",calloutSlipstream:"SLIPSTREAM!",calloutLost:"COMBO LOST",calloutLap:"LAP",calloutBestLap:"FASTEST LAP!",countdownGo:"DRIFT!",finishTitleRace:"CHECKERED FLAG",finishTitleDrift:"SESSION COMPLETE",finishPlace:"Placement",finishTime:"Total Time",finishBestLap:"Best Lap",finishDriftScore:"Drift Score",finishBestCombo:"Max Link",finishNewRecord:"NEW PERSONAL RECORD",coachAsking:"Analyzing telemetry...",coachPromptSystem:"You are a concise, energetic motorsport drift engineer giving tactical advice on slip angle, mini-turbo timing, nitro heat venting, wet-weather grip, and clipping zones.",coachPlaceholder:"Ask the Drift Coach about nitro heat, wet grip, or apex lines...",coachSend:"Ask",coachQuick1:"How do I chain combos?",coachQuick2:"Nitro overboost & vent tip?",coachQuick3:"How to drive in rain/storm?",coachAutoFinish:"Give 1 short punchy tip based on my run.",statsTitle:"Encrypted Career Records",statsBestScore:"Best Drift Score",statsBestCombo:"Best Link Combo",statsBestLap:"Best Lap",statsTotalPts:"Total Drift Points",statsRaces:"Races Finished",statsWins:"Race Wins",statsClear:"Reset Stats",close:"Close"},Ul={title:"DRIFT ARENA",subtitle:"7 circuits 3D style GTA, nitro 3 cellules & vote avec aperçu 3D",playerLabel:"Pilote",modeRace:"Course Drift (3 Tours)",modeDrift:"Attaque Drift (90s)",trackLabel:"Circuit",trackDowntown:"Centre-Ville Skyline",trackChinatown:"Chinatown Néon",trackHarbor:"Docks de Vice Harbor",trackAirport:"Aéroport Apex",trackCanyon:"Canyon Redwood",trackStrip:"Boulevard Mirage",trackExpressway:"Viaduc Métro",weatherClear:"Clair",weatherRain:"Pluie",weatherStorm:"Orage",weatherFog:"Brouillard",timeDay:"Jour",timeSunset:"Crépuscule",timeNight:"Nuit",carLabel:"Châssis",statSpeed:"Vitesse",statDrift:"Glisse",statControl:"Reprise",playBtn:"DÉMARRER",garageBtn:"Garage",weatherBtn:"Météo",timeBtn:"Heure",coachBtn:"Coach Drift (0.6B)",statsBtn:"Records",leaveBtn:"Quitter",muteBtn:"Muet",unmuteBtn:"Audio Actif",menuBtn:"Échauffement",retryBtn:"Rejouer",controlsHint:"WASD/Flèches : Conduire · Espace : Frein · Shift : Nitro · E / 2xShift : Impulsion · R : Replacer · M : Audio",voteTitle:"VOTER LE PROCHAIN CIRCUIT 3D (3 SUR 7)",voteSubtitle:"Cliquez un aperçu 3D pour voter (tous les pilotes votent en direct)",voteWarmupBadge:"ÉCHAUFFEMENT LIBRE",voteNowBtn:"Lancer la carte votée",voteVotes:"votes",voteVoteSingular:"vote",voteLocked:"VOTÉ",voteStartsIn:"Départ dans",hudLap:"TOUR",hudPos:"POS",hudTime:"TEMPS",hudScore:"PTS DRIFT",hudCombo:"ENCHAÎNÉ",hudNitro:"NITRO",hudHeat:"CHALEUR",hudGear:"RAPPORT",hudSpeed:"KM/H",hudTurboCharge:"MINI-TURBO",nitroBurstReady:"E : IMPULSION PRÊTE",nitroOverboost:"SURBOOST",nitroOverheat:"SURCHAUFFE !",tierNone:"GRIP",tier1:"BLEU",tier2:"AMBRE",tier3:"HYPER",calloutApex:"FRÔLEMENT CORDE",calloutWallKiss:"FRÔLEMENT MUR",calloutLink:"LIEN",calloutTurbo1:"MINI-TURBO !",calloutTurbo2:"SUPER TURBO !",calloutTurbo3:"HYPER TURBO !",calloutShockwave:"ONDE DE CHOC NITRO !",calloutPerfectVent:"PURGE PARFAITE !",calloutOverheat:"SURCHAUFFE NITRO !",calloutNitroPad:"PLAQUE BOOST !",calloutSlipstream:"ASPIRATION !",calloutLost:"COMBO PERDU",calloutLap:"TOUR",calloutBestLap:"MEILLEUR TOUR !",countdownGo:"GLISSEZ !",finishTitleRace:"DRAPEAU À DAMIER",finishTitleDrift:"SESSION TERMINÉE",finishPlace:"Classement",finishTime:"Temps Total",finishBestLap:"Meilleur Tour",finishDriftScore:"Score de Drift",finishBestCombo:"Enchaînement Max",finishNewRecord:"NOUVEAU RECORD PERSONNEL",coachAsking:"Analyse télémétrique...",coachPromptSystem:"Tu es un ingénieur de course drift concis et énergique qui conseille sur le contre-braquage, le mini-turbo, la chaleur du nitro, la pluie et les zones d'apex.",coachPlaceholder:"Demande au Coach un conseil sur le nitro, la pluie ou l'apex...",coachSend:"Envoyer",coachQuick1:"Comment enchaîner les combos ?",coachQuick2:"Astuce surboost & purge nitro ?",coachQuick3:"Comment piloter sous la pluie ?",coachAutoFinish:"Donne 1 conseil court et percutant selon ma course.",statsTitle:"Records Chiffrés",statsBestScore:"Meilleur Score Drift",statsBestCombo:"Meilleur Enchaînement",statsBestLap:"Meilleur Tour",statsTotalPts:"Total Points Drift",statsRaces:"Courses Terminées",statsWins:"Victoires",statsClear:"Effacer Records",close:"Fermer"},Nl={title:"DRIFT ARENA",subtitle:"7 GTA-artige 3D-Strecken, 3-Zellen-Nitro & Live-Vorschau-Wahl",playerLabel:"Fahrer",modeRace:"Drift-Rennen (3 Runden)",modeDrift:"Drift-Attacke (90s)",trackLabel:"Strecke",trackDowntown:"Skyline-Innenstadt",trackChinatown:"Neon-Chinatown",trackHarbor:"Vice-Harbor-Docks",trackAirport:"Apex-Flughafen",trackCanyon:"Redwood-Canyon",trackStrip:"Mirage-Casino-Strip",trackExpressway:"Metro-Skyway",weatherClear:"Klar",weatherRain:"Regen",weatherStorm:"Sturm",weatherFog:"Nebel",timeDay:"Tag",timeSunset:"Abendrot",timeNight:"Nacht",carLabel:"Chassis",statSpeed:"Tempo",statDrift:"Drift",statControl:"Fang",playBtn:"ZÜNDUNG",garageBtn:"Garage",weatherBtn:"Wetter",timeBtn:"Zeit",coachBtn:"Drift-Coach (0.6B)",statsBtn:"Rekorde",leaveBtn:"Verlassen",muteBtn:"Stumm",unmuteBtn:"Ton An",menuBtn:"Aufwärmen",retryBtn:"Nochmal",controlsHint:"WASD/Pfeile: Fahren · Leertaste: Handbremse · Shift: Nitro · E / 2xShift: Stoß · R: Reset · M: Ton",voteTitle:"NÄCHSTE 3D-STRECKE WÄHLEN (3 AUS 7)",voteSubtitle:"3D-Vorschau anklicken zum Abstimmen (alle Fahrer wählen live)",voteWarmupBadge:"FREIES AUFWÄRMEN",voteNowBtn:"Gewählte Karte starten",voteVotes:"Stimmen",voteVoteSingular:"Stimme",voteLocked:"GEWÄHLT",voteStartsIn:"Start in",hudLap:"RUNDE",hudPos:"POS",hudTime:"ZEIT",hudScore:"DRIFT PKT",hudCombo:"KETTE",hudNitro:"NITRO",hudHeat:"HITZE",hudGear:"GANG",hudSpeed:"KM/H",hudTurboCharge:"MINI-TURBO",nitroBurstReady:"E: SCHUB BEREIT",nitroOverboost:"ÜBERSCHUB",nitroOverheat:"ÜBERHITZT!",tierNone:"GRIFF",tier1:"BLAU",tier2:"AMBER",tier3:"HYPER",calloutApex:"APEX-STREIFER",calloutWallKiss:"MAUER-KUSS",calloutLink:"KETTE",calloutTurbo1:"MINI-TURBO!",calloutTurbo2:"SUPER-TURBO!",calloutTurbo3:"HYPER-TURBO!",calloutShockwave:"NITRO-SCHOCKWELLE!",calloutPerfectVent:"PERFEKTER ABLASS!",calloutOverheat:"NITRO ÜBERHITZT!",calloutNitroPad:"BOOST-FELD!",calloutSlipstream:"WINDSCHATTEN!",calloutLost:"KOMBO VERLOREN",calloutLap:"RUNDE",calloutBestLap:"SCHNELLSTE RUNDE!",countdownGo:"DRIFT!",finishTitleRace:"ZIELFLAGGE",finishTitleDrift:"SESSION BEENDET",finishPlace:"Platzierung",finishTime:"Gesamtzeit",finishBestLap:"Beste Runde",finishDriftScore:"Drift-Punkte",finishBestCombo:"Max. Kette",finishNewRecord:"NEUER PERSÖNLICHER REKORD",coachAsking:"Telemetrie wird analysiert...",coachPromptSystem:"Du bist ein prägnanter, energiegeladener Drift-Renningenieur und gibst Tipps zu Gegenlenken, Mini-Turbo, Nitro-Hitze, Regenhaftung und Clipping-Zonen.",coachPlaceholder:"Frag den Drift-Coach nach Nitro-Hitze, Regen oder Ideallinie...",coachSend:"Fragen",coachQuick1:"Wie verkette ich Kombos?",coachQuick2:"Nitro-Überschub & Ablass-Tipp?",coachQuick3:"Wie fahre ich bei Regen/Sturm?",coachAutoFinish:"Gib 1 kurzen, knackigen Tipp zu meinem Lauf.",statsTitle:"Verschlüsselte Karriere-Rekorde",statsBestScore:"Bester Drift-Score",statsBestCombo:"Beste Kette",statsBestLap:"Beste Runde",statsTotalPts:"Drift-Punkte Gesamt",statsRaces:"Abgeschlossene Rennen",statsWins:"Rennsiege",statsClear:"Daten Zurücksetzen",close:"Schließen"},Fl={en:Il,fr:Ul,de:Nl};function Q(i,t){return Fl[i][t]}const Co=["downtown","chinatown","harbor","airport","canyon","strip","expressway"];function Ol(i){let t=i>>>0;return()=>(t=t*1664525+1013904223>>>0,t/4294967296)}function Bl(i,t,e,n,s){const r=s*s,o=r*s;return{x:.5*(2*t.x+(-i.x+e.x)*s+(2*i.x-5*t.x+4*e.x-n.x)*r+(-i.x+3*t.x-3*e.x+n.x)*o),y:.5*(2*t.y+(-i.y+e.y)*s+(2*i.y-5*t.y+4*e.y-n.y)*r+(-i.y+3*t.y-3*e.y+n.y)*o)}}function kl(i,t){const e=i.length,n=[],s=e*24;for(let u=0;u<s;u++){const m=u/s*e,x=Math.floor(m)%e,y=m-Math.floor(m),g=i[(x-1+e)%e],f=i[x],T=i[(x+1)%e],b=i[(x+2)%e];n.push(Bl(g,f,T,b,y))}const r=[0];let o=0;for(let u=1;u<=n.length;u++){const m=n[u-1],x=n[u%n.length];o+=Math.hypot(x.x-m.x,x.y-m.y),r.push(o)}const a=[];let l=0;for(let u=0;u<t;u++){const m=u/t*o;for(;l<n.length-1&&(r[l+1]??0)<m;)l++;const x=r[l]??0,y=r[l+1]??o,g=y>x?(m-x)/(y-x):0,f=n[l],T=n[(l+1)%n.length];a.push({x:f.x+(T.x-f.x)*g,y:f.y+(T.y-f.y)*g})}const c=[];let h=0;const d=a.length;for(let u=0;u<d;u++){const m=a[(u-1+d)%d],x=a[u],y=a[(u+1)%d];u>0&&(h+=Math.hypot(x.x-m.x,x.y-m.y));const g=y.x-m.x,f=y.y-m.y,T=Math.hypot(g,f)||1,b=g/T,S=f/T,L=-S,R=b,v=x.x-m.x,w=x.y-m.y,_=y.x-x.x,p=y.y-x.y,M=Math.atan2(w,v);let D=Math.atan2(p,_)-M;for(;D>Math.PI;)D-=Math.PI*2;for(;D<-Math.PI;)D+=Math.PI*2;const B=(Math.hypot(v,w)+Math.hypot(_,p))*.5||1,z=D/B;c.push({x:x.x,y:x.y,tx:b,ty:S,nx:L,ny:R,curvature:z,distFromStart:h})}return{points:c,totalLength:o}}function zl(i,t){const e=[],n=i.length,s=.00125;let r=-22;for(let o=8;o<n-8;o++){const a=i[o],l=Math.abs(a.curvature);if(l<s)continue;let c=!0;for(let y=-5;y<=5;y++){if(y===0)continue;const g=i[(o+y+n)%n];if(Math.abs(g.curvature)>l){c=!1;break}}if(!c||o-r<18)continue;const h=a.curvature>=0?1:-1,d=e.length%3===1,u=(o-5+n)%n,m=(o+5+n)%n,x=d?h===1?-1:1:h;e.push({id:`cz_${e.length}`,kind:d?"wall":"apex",startIdx:u,endIdx:m,midIdx:o,side:x,radius:t*.5}),r=o}return e}function Gl(i,t=4){const e=[],n=i.length,s=Math.floor(n/t);for(let r=0;r<t;r++){const o=(Math.floor(s*(r+.45))+16)%n;let a=o,l=1/0;for(let d=-12;d<=12;d++){const u=(o+d+n)%n,m=Math.abs(i[u].curvature);m<l&&(l=m,a=u)}const c=i[a],h=(r%2===0?1:-1)*26;e.push({id:`pad_${r}`,trackIdx:a,x:c.x+c.nx*h,y:c.y+c.ny*h,angle:Math.atan2(c.ty,c.tx),radius:34})}return e}function Oa(i,t,e){let n=1/0;for(let s=0;s<i.length;s++){const r=i[s],o=(t-r.x)*(t-r.x)+(e-r.y)*(e-r.y);o<n&&(n=o)}return Math.sqrt(n)}function Hl(i,t,e,n,s,r,o,a){const l=s*.5,c=r*.5,h=Math.cos(o),d=Math.sin(o),u=[{x:e,y:n},{x:e+l*h-c*d,y:n+l*d+c*h},{x:e-l*h-c*d,y:n-l*d+c*h},{x:e+l*h+c*d,y:n+l*d-c*h},{x:e-l*h+c*d,y:n-l*d-c*h}];for(const x of u)if(Oa(i,x.x,x.y)<a)return!1;const m=Math.hypot(l,c)+16;for(const x of t){const y=Math.hypot(x.w*.5,x.h*.5);if(Math.hypot(e-x.x,n-x.y)<m+y)return!1}return!0}function Vl(i,t,e){const n=[],s=[],r=e*.5+64,a=Ol({downtown:1101,chinatown:2202,harbor:3303,airport:4404,canyon:5505,strip:6606,expressway:7707}[i]),l=t.length,c=[{base:"#2b3344",roof:"#3b455b",accent:"#38bdf8"},{base:"#252c3b",roof:"#353f54",accent:"#f59e0b"},{base:"#313748",roof:"#434c63",accent:"#e879f9"},{base:"#1f2735",roof:"#2d3748",accent:"#22d3ee"}],h=[{base:"#451a22",roof:"#991b1b",accent:"#facc15"},{base:"#1d352e",roof:"#047857",accent:"#fde047"},{base:"#2f2238",roof:"#6d28d9",accent:"#fb7185"}],d=[{base:"#c2410c",roof:"#ea580c",accent:"#fed7aa"},{base:"#0369a1",roof:"#0284c7",accent:"#bae6fd"},{base:"#15803d",roof:"#16a34a",accent:"#bbf7d0"},{base:"#334155",roof:"#475569",accent:"#facc15"}],u=[{base:"#334155",roof:"#475569",accent:"#38bdf8"},{base:"#1e293b",roof:"#3b475c",accent:"#f59e0b"},{base:"#3f4654",roof:"#525c6e",accent:"#e2e8f0"}],m=[{base:"#6e3828",roof:"#8c4a35",accent:"#fb923c"},{base:"#573226",roof:"#754434",accent:"#facc15"}],x=[{base:"#311b47",roof:"#4c2670",accent:"#f43f5e"},{base:"#1e293b",roof:"#334155",accent:"#facc15"},{base:"#163b47",roof:"#1d5466",accent:"#2dd4bf"},{base:"#3b1c2e",roof:"#5c2544",accent:"#e879f9"}],y=[{base:"#1a1829",roof:"#26233b",accent:"#d946ef"},{base:"#161d2e",roof:"#212b45",accent:"#38bdf8"},{base:"#20172b",roof:"#2e203e",accent:"#fb7185"}],g=6,f=e*.5+38;for(let b=0;b<l;b+=g){const S=t[b];for(const L of[-1,1]){if((b+(L>0?3:0))%12!==0&&i!=="strip"&&i!=="canyon")continue;const R=S.x+S.nx*L*f,v=S.y+S.ny*L*f;Oa(t,R,v)<e*.5+26||(i==="canyon"?s.push({x:R,y:v,height:60+a()*30,kind:"tree",color:"#2d5a27"}):i==="strip"?s.push({x:R,y:v,height:68+a()*24,kind:b%12===0?"lamp":"palm",color:b%12===0?"#fde047":"#22c55e"}):i==="expressway"||i==="airport"?s.push({x:R,y:v,height:66,kind:"pylon",color:"#38bdf8"}):s.push({x:R,y:v,height:64,kind:"lamp",color:i==="chinatown"?"#fb7185":"#fef08a"}))}}const T=i==="downtown"||i==="chinatown"||i==="strip"||i==="canyon"?3:4;for(let b=0;b<l;b+=T){const S=t[b],L=Math.atan2(S.ty,S.tx);for(const R of[-1,1]){const v=i==="downtown"||i==="strip"||i==="chinatown"||i==="canyon"?2:1;for(let w=0;w<v;w++){if(a()<(i==="airport"?.42:.2))continue;let _="skyscraper",p=115+a()*110,M=105+a()*105,C=140+a()*200,D,B,z=!1,V=!1,Z=c[Math.floor(a()*c.length)];if(i==="downtown")_="skyscraper",p=115+a()*110,M=105+a()*100,C=135+a()*225,V=!0,C>200&&a()>.3&&(D=52+a()*68),C>275&&a()>.45&&(B=42+a()*48),!D&&a()>.55&&(z=!0);else if(i==="chinatown")_=a()<.7?"pagoda_block":"skyscraper",p=105+a()*95,M=95+a()*90,C=115+a()*155,V=!0,C>175&&(D=42+a()*48),Z=h[Math.floor(a()*h.length)];else if(i==="harbor"){const Ut=a();Ut<.55?(_="container",p=120+a()*55,M=46+a()*18,C=48+Math.floor(a()*3)*28):Ut<.84?(_="warehouse",p=175+a()*90,M=115+a()*55,C=76+a()*40):(_="neon_tower",p=72+a()*28,M=72+a()*28,C=205+a()*85,D=45),Z=d[Math.floor(a()*d.length)]}else i==="airport"?(a()<.28?(_="atc_tower",p=88+a()*32,M=88+a()*32,C=240+a()*110,D=58,B=36):(_="terminal",p=195+a()*105,M=115+a()*60,C=100+a()*75,V=!0),Z=u[Math.floor(a()*u.length)]):i==="canyon"?(_="cliff",p=135+a()*120,M=115+a()*110,C=105+a()*135,C>155&&(D=45+a()*45),Z=m[Math.floor(a()*m.length)]):i==="strip"?(_="casino",p=130+a()*115,M=110+a()*105,C=155+a()*195,V=!0,C>200&&(D=55+a()*65),C>280&&(B=45+a()*40),!D&&a()>.4&&(z=!0),Z=x[Math.floor(a()*x.length)]):(_="neon_tower",p=110+a()*95,M=100+a()*90,C=155+a()*195,C>220&&(D=52+a()*55),Z=y[Math.floor(a()*y.length)]);const W=w===0?4+a()*24:165+a()*85,K=r+Math.max(p,M)*.52+W,nt=S.x+S.nx*R*K+(a()-.5)*18,at=S.y+S.ny*R*K+(a()-.5)*18,yt=i==="canyon"?L+(a()-.5)*.8:L;Hl(t,n,nt,at,p,M,yt,e*.5+60)&&n.push({id:`b_${i}_${n.length}`,x:nt,y:at,w:p,h:M,rot:yt,height:C,tierHeight:D,tier2Height:B,hasHelipad:z,hasStorefront:V,style:_,baseColor:Z.base,roofColor:Z.roof,accentColor:Z.accent,seed:Math.floor(a()*1e5)})}}}return{buildings:n,streetProps:s}}const Wl={downtown:{laps:3,roadWidth:215,roadStyle:"city",samples:300,groundMaterial:"concrete",heightAmplitude:14,heightSeed:17,controlPts:[{x:0,y:0},{x:760,y:0},{x:1320,y:-120},{x:1460,y:-620},{x:1080,y:-1020},{x:520,y:-960},{x:260,y:-620},{x:-180,y:-660},{x:-460,y:-1040},{x:-960,y:-880},{x:-980,y:-320},{x:-580,y:-20}],palette:{asphalt:"#222630",asphaltAlt:"#1c2028",curbA:"#f59e0b",curbB:"#f8fafc",runoff:"#333947",line:"rgba(250, 204, 21, 0.42)",apexGlow:"#38bdf8",wallGlow:"#f59e0b"}},chinatown:{laps:3,roadWidth:196,roadStyle:"city",samples:290,groundMaterial:"urban_dark",heightAmplitude:18,heightSeed:29,controlPts:[{x:0,y:0},{x:640,y:20},{x:1040,y:-260},{x:860,y:-720},{x:1280,y:-980},{x:960,y:-1340},{x:340,y:-1240},{x:40,y:-880},{x:-460,y:-1160},{x:-880,y:-820},{x:-720,y:-320},{x:-480,y:-40}],palette:{asphalt:"#1d1f29",asphaltAlt:"#171822",curbA:"#ef4444",curbB:"#facc15",runoff:"#2d2a36",line:"rgba(250, 204, 21, 0.36)",apexGlow:"#facc15",wallGlow:"#fb7185"}},harbor:{laps:3,roadWidth:230,roadStyle:"dock",samples:300,groundMaterial:"water",heightAmplitude:10,heightSeed:73,controlPts:[{x:0,y:0},{x:720,y:0},{x:1320,y:-220},{x:1460,y:-760},{x:960,y:-1020},{x:460,y:-620},{x:-60,y:-980},{x:-680,y:-940},{x:-940,y:-440},{x:-560,y:-20}],palette:{asphalt:"#202834",asphaltAlt:"#19202b",curbA:"#0ea5e9",curbB:"#f8fafc",runoff:"#293342",line:"rgba(186,230,253,0.34)",apexGlow:"#38bdf8",wallGlow:"#f59e0b"}},airport:{laps:3,roadWidth:242,roadStyle:"runway",samples:310,groundMaterial:"tarmac",heightAmplitude:8,heightSeed:51,controlPts:[{x:0,y:0},{x:1120,y:0},{x:1740,y:-180},{x:1840,y:-740},{x:1180,y:-920},{x:440,y:-860},{x:-240,y:-1160},{x:-1060,y:-980},{x:-1160,y:-380},{x:-680,y:-10}],palette:{asphalt:"#232830",asphaltAlt:"#1d2229",curbA:"#facc15",curbB:"#1e293b",runoff:"#333944",line:"rgba(248, 250, 252, 0.45)",apexGlow:"#38bdf8",wallGlow:"#facc15"}},canyon:{laps:3,roadWidth:205,roadStyle:"touge",samples:280,groundMaterial:"grass",heightAmplitude:72,heightSeed:42,controlPts:[{x:0,y:0},{x:560,y:-40},{x:1020,y:-320},{x:1220,y:-820},{x:740,y:-1120},{x:300,y:-840},{x:-160,y:-1150},{x:-660,y:-960},{x:-860,y:-480},{x:-520,y:-120}],palette:{asphalt:"#222630",asphaltAlt:"#1c2028",curbA:"#ef4444",curbB:"#f8fafc",runoff:"#2f3542",line:"rgba(248,250,252,0.3)",apexGlow:"#f59e0b",wallGlow:"#d946ef"}},strip:{laps:3,roadWidth:225,roadStyle:"city",samples:310,groundMaterial:"sand",heightAmplitude:16,heightSeed:88,controlPts:[{x:0,y:0},{x:960,y:0},{x:1480,y:-260},{x:1420,y:-860},{x:840,y:-1080},{x:240,y:-740},{x:-340,y:-1060},{x:-960,y:-840},{x:-1020,y:-280},{x:-540,y:-10}],palette:{asphalt:"#1f222c",asphaltAlt:"#191c25",curbA:"#f43f5e",curbB:"#facc15",runoff:"#332c28",line:"rgba(250, 204, 21, 0.42)",apexGlow:"#2dd4bf",wallGlow:"#f43f5e"}},expressway:{laps:3,roadWidth:220,roadStyle:"highway",samples:320,groundMaterial:"urban_dark",heightAmplitude:30,heightSeed:99,controlPts:[{x:0,y:0},{x:860,y:0},{x:1520,y:-280},{x:1620,y:-880},{x:1020,y:-1240},{x:320,y:-1160},{x:-340,y:-1240},{x:-980,y:-900},{x:-1040,y:-320},{x:-620,y:-10}],palette:{asphalt:"#1e1f2b",asphaltAlt:"#171822",curbA:"#d946ef",curbB:"#38bdf8",runoff:"#282a3a",line:"rgba(244,114,182,0.34)",apexGlow:"#38bdf8",wallGlow:"#d946ef"}}},Po={};function Ls(i){const t=Po[i];if(t)return t;const e=Wl[i],{points:n,totalLength:s}=kl(e.controlPts,e.samples),r=zl(n,e.roadWidth),o=Gl(n,4),{buildings:a,streetProps:l}=Vl(i,n,e.roadWidth),c={id:i,laps:e.laps,roadWidth:e.roadWidth,roadStyle:e.roadStyle,points:n,totalLength:s,clippingZones:r,palette:e.palette,groundMaterial:e.groundMaterial,buildings:a,streetProps:l,boostPads:o,heightAmplitude:e.heightAmplitude,heightSeed:e.heightSeed};return Po[i]=c,c}function Ui(i,t,e){const n=i.heightSeed,s=i.heightAmplitude;return s<=0?0:(Math.sin(t*.0022+n)*Math.cos(e*.0021-n*.4)*.65+Math.sin((t+e)*.0041+n*1.3)*.35)*s}function Lo(i,t,e,n){const s=i.points,r=s.length;let o=0,a=Number.POSITIVE_INFINITY;if(n!==void 0&&n>=0&&n<r){for(let h=-18;h<=18;h++){const d=(n+h+r)%r,u=s[d],m=t-u.x,x=e-u.y,y=m*m+x*x;y<a&&(a=y,o=d)}if(a<i.roadWidth*i.roadWidth*1.8){const h=s[o],d=(t-h.x)*h.nx+(e-h.y)*h.ny;return{index:o,point:h,dist:Math.sqrt(a),signedOffset:d}}}for(let h=0;h<r;h++){const d=s[h],u=t-d.x,m=e-d.y,x=u*u+m*m;x<a&&(a=x,o=h)}const l=s[o],c=(t-l.x)*l.nx+(e-l.y)*l.ny;return{index:o,point:l,dist:Math.sqrt(a),signedOffset:c}}const Pi={s15:{id:"s15",name:"Silvia S15 Spec-R",color:"#0ea5e9",accent:"#ffffff",accel:680,maxSpeed:590,driftGrip:2.35,yawPower:1,counterAssist:1,statSpeed:84,statDrift:92,statControl:88},ae86:{id:"ae86",name:"Sprinter Trueno 86",color:"#f8fafc",accent:"#111827",accel:650,maxSpeed:565,driftGrip:2.65,yawPower:1.12,counterAssist:1.18,statSpeed:76,statDrift:88,statControl:98},rx7:{id:"rx7",name:"Apex FD3S Rotary",color:"#ef4444",accent:"#facc15",accel:735,maxSpeed:620,driftGrip:2.1,yawPower:1.08,counterAssist:.9,statSpeed:96,statDrift:96,statControl:80}},Do=[{specId:"rx7",color:"#f97316",accent:"#1e293b"},{specId:"s15",color:"#10b981",accent:"#f8fafc"},{specId:"ae86",color:"#a855f7",accent:"#fde047"},{specId:"rx7",color:"#ec4899",accent:"#ffffff"},{specId:"s15",color:"#eab308",accent:"#111827"}];function Se(i,t,e){return Math.max(t,Math.min(e,i))}function ys(i){let t=i;for(;t>Math.PI;)t-=Math.PI*2;for(;t<-Math.PI;)t+=Math.PI*2;return t}function Io(i){const t=Pi[i.specId],e=i.track.points,n=e.length,s=Math.floor(i.gridSlot/2)*3+2,r=(n-s)%n,o=e[r],a=(i.gridSlot%2===0?-1:1)*34;return{id:i.id,name:i.name,isPlayer:i.isPlayer,specId:i.specId,color:i.color??t.color,accent:i.accent??t.accent,x:o.x+o.nx*a,y:o.y+o.ny*a,vx:0,vy:0,angle:Math.atan2(o.ty,o.tx),yawRate:0,steerAngle:0,rpm:1150,gear:1,boostPressure:0,bodyRoll:0,bodyPitch:0,squash:0,slipAngle:0,driftIntensity:0,drifting:!1,driftDir:0,driftCharge:0,miniTurboTier:0,miniTurboTimer:0,nitro:150,nitroHeat:0,nitroOverheated:!1,nitroOverheatTimer:0,nitroBurstTimer:0,overboosting:!1,drafting:!1,padCooldowns:{},elevation:Ui(i.track,o.x+o.nx*a,o.y+o.ny*a),boosting:!1,offRoad:!1,onCurb:!1,activeDrift:0,driftScore:0,combo:1,comboGraceTimer:0,bestCombo:1,lastClipZoneId:null,clipCooldowns:{},wallGrindTimer:0,lap:1,trackIdx:r,furthestCheckpoint:0,totalProgress:-s/n,finished:!1,finishTime:0,lapStartTime:0,bestLapMs:0,aiSpeedScale:i.aiSpeedScale??1,aiLaneOffset:i.aiLaneOffset??0}}function Uo(i){return i>=2.95?3:i>=1.7?2:i>=.72?1:0}function Xl(i,t,e,n,s,r,o="clear",a){const l=Pi[i.specId],c=i.drifting,h=i.driftDir,d=i.gear,u=i.boosting&&!i.nitroOverheated&&i.nitroHeat>12;for(const $ of Object.keys(i.clipCooldowns)){const _t=(i.clipCooldowns[$]??0)-n;_t<=0?delete i.clipCooldowns[$]:i.clipCooldowns[$]=_t}for(const $ of Object.keys(i.padCooldowns)){const _t=(i.padCooldowns[$]??0)-n;_t<=0?delete i.padCooldowns[$]:i.padCooldowns[$]=_t}const m=Math.hypot(i.vx,i.vy);if(i.miniTurboTimer>0&&(i.miniTurboTimer=Math.max(0,i.miniTurboTimer-n)),i.nitroBurstTimer>0&&(i.nitroBurstTimer=Math.max(0,i.nitroBurstTimer-n)),i.nitroOverheated&&(i.nitroOverheatTimer=Math.max(0,i.nitroOverheatTimer-n),i.nitroHeat=Se(i.nitroOverheatTimer/1.45*100,0,100),i.nitroOverheatTimer<=0&&(i.nitroOverheated=!1,i.nitroHeat=35)),t.nitroBurst&&!i.nitroOverheated&&i.nitro>=100&&i.nitroBurstTimer<=0){const $=Math.cos(i.angle),_t=Math.sin(i.angle);i.nitro=Math.max(0,i.nitro-100),i.nitroBurstTimer=.78,i.nitroHeat=Se(i.nitroHeat+20,0,99),i.vx+=$*260,i.vy+=_t*260,i.squash=-.55,s.push({kind:"nitro_burst",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:1,tier:i.miniTurboTier,combo:i.combo})}const x=t.boost&&!i.nitroOverheated&&i.nitro>4;if(x)i.nitro=Math.max(0,i.nitro-n*48),i.nitroHeat=Se(i.nitroHeat+n*38,0,100),i.nitroHeat>=100?(i.nitroOverheated=!0,i.nitroOverheatTimer=1.45,i.overboosting=!1,s.push({kind:"nitro_overheat",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:1,tier:i.miniTurboTier,combo:i.combo})):i.overboosting=i.nitroHeat>=55;else{if(!i.nitroOverheated&&u&&!t.boost&&i.nitroHeat>=75&&i.nitroHeat<99){i.nitroHeat=Math.max(0,i.nitroHeat-42);const $=150*i.combo;i.activeDrift+=$,i.comboGraceTimer=Math.max(i.comboGraceTimer,2),s.push({kind:"nitro_vent",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:$,tier:i.miniTurboTier,combo:i.combo})}i.overboosting=!1,i.nitroOverheated||(i.nitroHeat=Math.max(0,i.nitroHeat-n*34)),i.nitro=Math.min(300,i.nitro+n*7.5)}let y=!1;if(a&&m>190){const $=Math.cos(i.angle),_t=Math.sin(i.angle);for(const St of a){if(St.id===i.id)continue;const ct=St.x-i.x,Pt=St.y-i.y,At=Math.hypot(ct,Pt);if(At<46||At>265)continue;if((ct*$+Pt*_t)/At>.91&&Math.hypot(St.vx,St.vy)>190){y=!0;break}}}y&&!i.drafting&&s.push({kind:"slipstream",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:1,tier:i.miniTurboTier,combo:i.combo}),i.drafting=y,y&&(i.nitro=Math.min(300,i.nitro+n*24));const g=i.miniTurboTimer>0,f=i.nitroBurstTimer>0;i.boosting=x||g||f;const T=i.vx*Math.cos(i.angle)+i.vy*Math.sin(i.angle),b=Se(m/120,0,1),S=T<-28?-1:1;i.steerAngle=t.steer*.48;const L=i.drifting&&i.driftDir!==0&&t.steer!==0&&Math.sign(t.steer)!==i.driftDir,R=(t.handbrake?4.4:3.3)*l.yawPower;let v=t.steer*R*b*S;L&&(v*=.65/l.counterAssist);const w=t.handbrake?14:L?16:11;i.yawRate+=(v-i.yawRate)*Math.min(1,w*n),i.angle=ys(i.angle+i.yawRate*n);const _=Math.cos(i.angle),p=Math.sin(i.angle);let M=i.vx*_+i.vy*p,C=-i.vx*p+i.vy*_;const D=o==="storm"?.78:o==="rain"?.84:1,B=o==="storm"?.86:o==="rain"?.91:1,z=Ui(e,i.x,i.y),V=Ui(e,i.x+_*28,i.y+p*28);i.elevation=z,M-=(V-z)*2.1*n;const Z=(g?340:0)+(f?420:0)+(i.overboosting?130:0),W=(x?l.accel*1.46:l.accel)+Z,K=740*B;let nt=0;t.throttle>0?(nt=t.throttle*W,M+=nt*n):t.throttle<0&&(M>25?(nt=-K,M-=K*n):(nt=t.throttle*340,M+=nt*n)),(g||f)&&t.throttle>=0&&(M+=(f?260:210)*n);const at=m>35?Math.atan2(i.vy,i.vx):i.angle,yt=m>35?ys(i.angle-at):0;i.slipAngle=yt;const Ut=Math.abs(C),q=Math.abs(yt),rt=Se((q-.12)/.72,0,1),ut=Se((Ut-45)/220,0,1);i.driftIntensity=m>130?Math.max(rt,ut):0;const ot=t.handbrake&&m>135&&(Math.abs(t.steer)>.1||Ut>45)||i.driftIntensity>.24&&m>155;if(i.drifting=ot,ot){const $=Math.abs(yt)>.08?yt>0?1:-1:t.steer>=0?1:-1;i.driftDir=$}else i.driftIntensity<.12&&(i.driftDir=0);let bt=8.9*D;t.handbrake?bt=l.driftGrip*.78*D:ot&&(bt=(L?l.driftGrip*1.15:l.driftGrip)*D),C*=Math.exp(-bt*n),L&&t.throttle>0&&(M+=Ut*.42*l.counterAssist*n),ot&&i.boosting&&(M+=115*n);const Wt=Lo(e,i.x,i.y,i.trackIdx),Ct=e.roadWidth*.5;i.onCurb=Math.abs(Wt.dist-Ct)<15,i.offRoad=Wt.dist>Ct+8;const se=i.offRoad?1.75:.36;M*=Math.exp(-se*n);const ne=(f?245:g?145:x?185:0)+(i.overboosting?45:0)+(i.drafting?42:0),Ht=(l.maxSpeed+ne)*i.aiSpeedScale;M=Se(M,-220,Ht);const I=o==="storm"?18*n:0,Ce=o==="storm"?-10*n:0;i.vx=_*M-p*C+I,i.vy=p*M+_*C+Ce,i.x+=i.vx*n,i.y+=i.vy*n;const Vt=Math.max(Math.abs(M),ot?m*1.12:0),kt=Se(Vt/l.maxSpeed,0,1.24),Et=Se(Math.floor(kt*4.5)+1,1,5);Et!==d&&(i.gear=Et,s.push({kind:"gear_shift",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:Et,tier:i.miniTurboTier,combo:i.combo}),Et>d&&i.boostPressure>.45&&s.push({kind:"backfire",carId:i.id,isPlayer:i.isPlayer,x:i.x-_*24,y:i.y-p*24,value:1,tier:i.miniTurboTier,combo:i.combo}));const ee=(i.gear-1)*.2,E=1200+Se((kt-ee)/.24,.12,1)*6800+(ot?650:0);i.rpm+=(E-i.rpm)*Math.min(1,12*n);const k=t.throttle>.1?Se(kt*.9+(i.boosting?.3:0),0,1):0;i.boostPressure+=(k-i.boostPressure)*Math.min(1,(k>i.boostPressure?3.5:6)*n);const J=Se(C/250+t.steer*.3,-1,1),et=Se(nt/850+(g||f?.38:0),-1,1);if(i.bodyRoll+=(J-i.bodyRoll)*Math.min(1,10*n),i.bodyPitch+=(et-i.bodyPitch)*Math.min(1,10*n),i.squash*=Math.exp(-9*n),ot&&!c)if(i.squash=.35,s.push({kind:"drift_start",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:1,tier:i.miniTurboTier,combo:i.combo}),i.comboGraceTimer>0&&h!==0&&i.driftDir!==0&&i.driftDir!==h){i.combo=Math.min(10,i.combo+1),i.bestCombo=Math.max(i.bestCombo,i.combo),i.comboGraceTimer=2.4;const $=150*i.combo;i.activeDrift+=$,s.push({kind:"combo_link",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:$,tier:i.miniTurboTier,combo:i.combo})}else i.comboGraceTimer>0&&(i.comboGraceTimer=Math.max(i.comboGraceTimer,1.5));if(ot){const $=.55+i.driftIntensity*.9,_t=i.overboosting?1.35:1,St=(m*.34+65)*$*i.combo*_t;i.activeDrift+=St*n,i.comboGraceTimer=2.25,i.nitro=Math.min(300,i.nitro+n*(18+i.driftIntensity*16));const ct=i.boosting?1.45:1;i.driftCharge+=n*(.72+i.driftIntensity*.58)*ct;const Pt=Uo(i.driftCharge);Pt>i.miniTurboTier&&(i.miniTurboTier=Pt,s.push({kind:"tier_up",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:Pt,tier:Pt,combo:i.combo}))}else{if(i.miniTurboTier>0&&i.driftIntensity<.17){const $=i.miniTurboTier,_t=$===3?255:$===2?175:115,St=$===3?1.35:$===2?.9:.55,ct=$*18,Pt=$*180*i.combo;i.vx+=_*_t,i.vy+=p*_t,i.miniTurboTimer=Math.max(i.miniTurboTimer,St),i.nitro=Math.min(300,i.nitro+ct),i.activeDrift+=Pt,i.squash=-.45,i.driftCharge=0,i.miniTurboTier=0,s.push({kind:"mini_turbo",carId:i.id,isPlayer:i.isPlayer,x:i.x-_*22,y:i.y-p*22,value:Pt,tier:$,combo:i.combo})}else i.driftIntensity<.14&&(i.driftCharge=Math.max(0,i.driftCharge-n*1.8));i.comboGraceTimer>0&&(i.comboGraceTimer=Math.max(0,i.comboGraceTimer-n),i.comboGraceTimer===0&&i.activeDrift>0&&(i.driftScore+=Math.round(i.activeDrift),i.activeDrift=0,i.combo=1))}const Y=Lo(e,i.x,i.y,Wt.index),Mt=Ct+54;for(const $ of e.boostPads)i.padCooldowns[$.id]||Math.hypot(i.x-$.x,i.y-$.y)<=$.radius+14&&(i.padCooldowns[$.id]=3.8,i.nitro=Math.min(300,i.nitro+52),i.vx+=_*125,i.vy+=p*125,i.miniTurboTimer=Math.max(i.miniTurboTimer,.36),i.squash=-.35,s.push({kind:"nitro_pad",carId:i.id,isPlayer:i.isPlayer,x:$.x,y:$.y,value:52,tier:i.miniTurboTier,combo:i.combo}));if(ot)for(const $ of e.clippingZones){if(i.clipCooldowns[$.id]||!($.startIdx<=$.endIdx?Y.index>=$.startIdx&&Y.index<=$.endIdx:Y.index>=$.startIdx||Y.index<=$.endIdx))continue;const St=$.side*(Ct-($.kind==="apex"?26:4)),ct=Math.abs(Y.signedOffset-St),Pt=$.kind==="apex"?42:34;if(ct<=Pt){i.clipCooldowns[$.id]=3.2,i.lastClipZoneId=$.id;const At=($.kind==="wall"?400:300)*i.combo;i.activeDrift+=At,i.comboGraceTimer=Math.max(i.comboGraceTimer,2.4),i.driftCharge+=$.kind==="wall"?.55:.42,i.nitro=Math.min(300,i.nitro+($.kind==="wall"?42:32));const $t=Uo(i.driftCharge);$t>i.miniTurboTier&&(i.miniTurboTier=$t,s.push({kind:"tier_up",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:$t,tier:$t,combo:i.combo})),s.push({kind:$.kind==="wall"?"wall_kiss":"apex_clip",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:At,tier:i.miniTurboTier,combo:i.combo})}}if(Y.dist>Mt){const $=i.x-Y.point.x,_t=i.y-Y.point.y,St=Math.hypot($,_t)||1,ct=$/St,Pt=_t/St;i.x=Y.point.x+ct*Mt,i.y=Y.point.y+Pt*Mt;const At=i.vx*ct+i.vy*Pt;At>0&&(i.vx-=ct*At*1.18,i.vy-=Pt*At*1.18,i.vx*=.91,i.vy*=.91,i.wallGrindTimer=.14,i.squash=.3,At>340&&i.activeDrift>0&&(i.activeDrift=0,i.combo=1,i.comboGraceTimer=0,i.driftCharge=0,i.miniTurboTier=0,s.push({kind:"wall_crash",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:Math.round(At),tier:0,combo:1})))}else i.wallGrindTimer=Math.max(0,i.wallGrindTimer-n);const lt=e.points.length,gt=i.trackIdx,zt=Y.index;i.trackIdx=zt;const it=zt/lt;if(it>i.furthestCheckpoint&&it-i.furthestCheckpoint<.35&&(i.furthestCheckpoint=it),gt>lt*.78&&zt<lt*.22&&i.furthestCheckpoint>.65){const $=Math.max(0,r-i.lapStartTime);$>1500&&(i.bestLapMs===0||$<i.bestLapMs)&&(i.bestLapMs=$),i.lapStartTime=r,i.lap+=1,i.furthestCheckpoint=it,s.push({kind:"lap",carId:i.id,isPlayer:i.isPlayer,x:i.x,y:i.y,value:i.lap,tier:i.miniTurboTier,combo:i.combo})}i.totalProgress=i.lap-1+zt/lt}function ql(i){for(let e=0;e<i.length;e++)for(let n=e+1;n<i.length;n++){const s=i[e],r=i[n],o=r.x-s.x,a=r.y-s.y,l=Math.hypot(o,a);if(l>.001&&l<30){const c=o/l,h=a/l,d=(30-l)*.5;s.x-=c*d,s.y-=h*d,r.x+=c*d,r.y+=h*d;const u=r.vx-s.vx,m=r.vy-s.vy,x=u*c+m*h;if(x<0){const y=-x*.55;s.vx-=c*y,s.vy-=h*y,r.vx+=c*y,r.vy+=h*y}}}}function $l(i,t,e,n){const s=t.points,r=s.length,o=Math.hypot(i.vx,i.vy),a=Math.round(Se(o/38,7,19)),l=s[(i.trackIdx+a)%r],c=s[(i.trackIdx+a+9)%r],h=s[(i.trackIdx+10)%r],d=t.roadWidth*.5,u=Math.abs(h.curvature)>Math.abs(l.curvature)?h.curvature:l.curvature,m=Math.abs(u)>.0011?Math.sign(u)*d*.44:i.aiLaneOffset*.45,x=l.x+l.nx*m,y=l.y+l.ny*m,g=Math.atan2(y-i.y,x-i.x),f=ys(g-i.angle),T=Se(f*2.55,-1,1),b=Math.max(Math.abs(l.curvature),Math.abs(c.curvature));let S=e==="hard"?1.13:e==="easy"?.94:1.05;if(e!=="easy"&&n!==void 0&&n-i.totalProgress>.12){const M=Math.min(.5,n-i.totalProgress-.12);S+=M*(e==="hard"?.18:.13)}if(i.aiSpeedScale=S,o<75){const M=s[(i.trackIdx+4)%r],C=Math.atan2(M.y-i.y,M.x-i.x),D=ys(C-i.angle);return{throttle:1,steer:Se(D*2.6,-1,1),handbrake:!1,boost:!1,nitroBurst:!1}}const L=b>.0017&&o>310&&Math.abs(f)>.22,R=b>.0029&&o>510&&Math.abs(f)>.45?.72:1,v=b<.00105&&Math.abs(f)<.2,w=v&&!i.nitroOverheated&&i.nitro>45&&i.nitroHeat<84,_=e==="hard"?105:e==="medium"?145:999,p=v&&!i.nitroOverheated&&i.nitro>=_&&i.nitroBurstTimer<=0;return{throttle:R,steer:T,handbrake:L,boost:w,nitroBurst:p}}/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const eo="174",Yl=0,No=1,Kl=2,Ba=1,ka=2,cn=3,Tn=0,Ue=1,Ke=2,bn=0,ai=1,mr=2,Fo=3,Oo=4,Zl=5,Bn=100,Jl=101,jl=102,Ql=103,tc=104,ec=200,nc=201,ic=202,sc=203,gr=204,_r=205,rc=206,oc=207,ac=208,lc=209,cc=210,hc=211,uc=212,dc=213,fc=214,vr=0,xr=1,yr=2,ui=3,Mr=4,Sr=5,br=6,Er=7,za=0,pc=1,mc=2,En=0,gc=1,_c=2,vc=3,Ga=4,xc=5,yc=6,Mc=7,Ha=300,di=301,fi=302,Tr=303,Ar=304,Ts=306,Ni=1e3,zn=1001,wr=1002,je=1003,Sc=1004,Wi=1005,tn=1006,Ds=1007,Gn=1008,mn=1009,Va=1010,Wa=1011,Fi=1012,no=1013,Hn=1014,dn=1015,Oi=1016,io=1017,so=1018,pi=1020,Xa=35902,qa=1021,$a=1022,Je=1023,Ya=1024,Ka=1025,li=1026,mi=1027,Za=1028,ro=1029,Ja=1030,oo=1031,ao=1033,ps=33776,ms=33777,gs=33778,_s=33779,Rr=35840,Cr=35841,Pr=35842,Lr=35843,Dr=36196,Ir=37492,Ur=37496,Nr=37808,Fr=37809,Or=37810,Br=37811,kr=37812,zr=37813,Gr=37814,Hr=37815,Vr=37816,Wr=37817,Xr=37818,qr=37819,$r=37820,Yr=37821,vs=36492,Kr=36494,Zr=36495,ja=36283,Jr=36284,jr=36285,Qr=36286,bc=3200,Ec=3201,Qa=0,Tc=1,un="",Ie="srgb",gi="srgb-linear",Ms="linear",te="srgb",Xn=7680,Bo=519,Ac=512,wc=513,Rc=514,tl=515,Cc=516,Pc=517,Lc=518,Dc=519,ko=35044,zo="300 es",fn=2e3,Ss=2001;class xi{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){const n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){const n=this._listeners;if(n===void 0)return;const s=n[t];if(s!==void 0){const r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){const e=this._listeners;if(e===void 0)return;const n=e[t.type];if(n!==void 0){t.target=this;const s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}}const ye=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Is=Math.PI/180,bs=180/Math.PI;function Bi(){const i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ye[i&255]+ye[i>>8&255]+ye[i>>16&255]+ye[i>>24&255]+"-"+ye[t&255]+ye[t>>8&255]+"-"+ye[t>>16&15|64]+ye[t>>24&255]+"-"+ye[e&63|128]+ye[e>>8&255]+"-"+ye[e>>16&255]+ye[e>>24&255]+ye[n&255]+ye[n>>8&255]+ye[n>>16&255]+ye[n>>24&255]).toLowerCase()}function Gt(i,t,e){return Math.max(t,Math.min(e,i))}function Ic(i,t){return(i%t+t)%t}function Us(i,t,e){return(1-e)*i+e*t}function Si(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Le(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}class Rt{constructor(t=0,e=0){Rt.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Gt(this.x,t.x,e.x),this.y=Gt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Gt(this.x,t,e),this.y=Gt(this.y,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Gt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Gt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*s+t.x,this.y=r*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ft{constructor(t,e,n,s,r,o,a,l,c){Ft.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c)}set(t,e,n,s,r,o,a,l,c){const h=this.elements;return h[0]=t,h[1]=s,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],d=n[7],u=n[2],m=n[5],x=n[8],y=s[0],g=s[3],f=s[6],T=s[1],b=s[4],S=s[7],L=s[2],R=s[5],v=s[8];return r[0]=o*y+a*T+l*L,r[3]=o*g+a*b+l*R,r[6]=o*f+a*S+l*v,r[1]=c*y+h*T+d*L,r[4]=c*g+h*b+d*R,r[7]=c*f+h*S+d*v,r[2]=u*y+m*T+x*L,r[5]=u*g+m*b+x*R,r[8]=u*f+m*S+x*v,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){const t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],d=h*o-a*c,u=a*l-h*r,m=c*r-o*l,x=e*d+n*u+s*m;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);const y=1/x;return t[0]=d*y,t[1]=(s*c-h*n)*y,t[2]=(a*n-s*o)*y,t[3]=u*y,t[4]=(h*e-s*l)*y,t[5]=(s*r-a*e)*y,t[6]=m*y,t[7]=(n*l-c*e)*y,t[8]=(o*e-n*r)*y,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-s*c,s*l,-s*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Ns.makeScale(t,e)),this}rotate(t){return this.premultiply(Ns.makeRotation(-t)),this}translate(t,e){return this.premultiply(Ns.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Ns=new Ft;function el(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Es(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Uc(){const i=Es("canvas");return i.style.display="block",i}const Go={};function Nn(i){i in Go||(Go[i]=!0,console.warn(i))}function Nc(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function Fc(i){const t=i.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function Oc(i){const t=i.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const Ho=new Ft().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Vo=new Ft().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Bc(){const i={enabled:!0,workingColorSpace:gi,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===te&&(s.r=pn(s.r),s.g=pn(s.g),s.b=pn(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===te&&(s.r=ci(s.r),s.g=ci(s.g),s.b=ci(s.b))),s},fromWorkingColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},toWorkingColorSpace:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===un?Ms:this.spaces[s].transfer},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[gi]:{primaries:t,whitePoint:n,transfer:Ms,toXYZ:Ho,fromXYZ:Vo,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ie},outputColorSpaceConfig:{drawingBufferColorSpace:Ie}},[Ie]:{primaries:t,whitePoint:n,transfer:te,toXYZ:Ho,fromXYZ:Vo,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ie}}}),i}const Kt=Bc();function pn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function ci(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let qn;class kc{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{qn===void 0&&(qn=Es("canvas")),qn.width=t.width,qn.height=t.height;const n=qn.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=qn}return e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=Es("canvas");e.width=t.width,e.height=t.height;const n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);const s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=pn(r[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){const e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(pn(e[n]/255)*255):e[n]=pn(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let zc=0;class lo{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:zc++}),this.uuid=Bi(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Fs(s[o].image)):r.push(Fs(s[o]))}else r=Fs(s);n.url=r}return e||(t.images[this.uuid]=n),n}}function Fs(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?kc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Gc=0;class Re extends xi{constructor(t=Re.DEFAULT_IMAGE,e=Re.DEFAULT_MAPPING,n=zn,s=zn,r=tn,o=Gn,a=Je,l=mn,c=Re.DEFAULT_ANISOTROPY,h=un){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Gc++}),this.uuid=Bi(),this.name="",this.source=new lo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Rt(0,0),this.repeat=new Rt(1,1),this.center=new Rt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ft,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ha)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ni:t.x=t.x-Math.floor(t.x);break;case zn:t.x=t.x<0?0:1;break;case wr:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ni:t.y=t.y-Math.floor(t.y);break;case zn:t.y=t.y<0?0:1;break;case wr:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Re.DEFAULT_IMAGE=null;Re.DEFAULT_MAPPING=Ha;Re.DEFAULT_ANISOTROPY=1;class ce{constructor(t=0,e=0,n=0,s=1){ce.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,n=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r;const l=t.elements,c=l[0],h=l[4],d=l[8],u=l[1],m=l[5],x=l[9],y=l[2],g=l[6],f=l[10];if(Math.abs(h-u)<.01&&Math.abs(d-y)<.01&&Math.abs(x-g)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+y)<.1&&Math.abs(x+g)<.1&&Math.abs(c+m+f-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const b=(c+1)/2,S=(m+1)/2,L=(f+1)/2,R=(h+u)/4,v=(d+y)/4,w=(x+g)/4;return b>S&&b>L?b<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(b),s=R/n,r=v/n):S>L?S<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),n=R/s,r=w/s):L<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(L),n=v/r,s=w/r),this.set(n,s,r,e),this}let T=Math.sqrt((g-x)*(g-x)+(d-y)*(d-y)+(u-h)*(u-h));return Math.abs(T)<.001&&(T=1),this.x=(g-x)/T,this.y=(d-y)/T,this.z=(u-h)/T,this.w=Math.acos((c+m+f-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Gt(this.x,t.x,e.x),this.y=Gt(this.y,t.y,e.y),this.z=Gt(this.z,t.z,e.z),this.w=Gt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Gt(this.x,t,e),this.y=Gt(this.y,t,e),this.z=Gt(this.z,t,e),this.w=Gt(this.w,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Gt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class Hc extends xi{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new ce(0,0,t,e),this.scissorTest=!1,this.viewport=new ce(0,0,t,e);const s={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:tn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const r=new Re(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;const s=Object.assign({},t.textures[e].image);this.textures[e].source=new lo(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Vn extends Hc{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}}class nl extends Re{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=je,this.minFilter=je,this.wrapR=zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Vc extends Re{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=je,this.minFilter=je,this.wrapR=zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class ki{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],d=n[s+3];const u=r[o+0],m=r[o+1],x=r[o+2],y=r[o+3];if(a===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d;return}if(a===1){t[e+0]=u,t[e+1]=m,t[e+2]=x,t[e+3]=y;return}if(d!==y||l!==u||c!==m||h!==x){let g=1-a;const f=l*u+c*m+h*x+d*y,T=f>=0?1:-1,b=1-f*f;if(b>Number.EPSILON){const L=Math.sqrt(b),R=Math.atan2(L,f*T);g=Math.sin(g*R)/L,a=Math.sin(a*R)/L}const S=a*T;if(l=l*g+u*S,c=c*g+m*S,h=h*g+x*S,d=d*g+y*S,g===1-a){const L=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=L,c*=L,h*=L,d*=L}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,s,r,o){const a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],d=r[o],u=r[o+1],m=r[o+2],x=r[o+3];return t[e]=a*x+h*d+l*m-c*u,t[e+1]=l*x+h*u+c*d-a*m,t[e+2]=c*x+h*m+a*u-l*d,t[e+3]=h*x-a*d-l*u-c*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const n=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),d=a(r/2),u=l(n/2),m=l(s/2),x=l(r/2);switch(o){case"XYZ":this._x=u*h*d+c*m*x,this._y=c*m*d-u*h*x,this._z=c*h*x+u*m*d,this._w=c*h*d-u*m*x;break;case"YXZ":this._x=u*h*d+c*m*x,this._y=c*m*d-u*h*x,this._z=c*h*x-u*m*d,this._w=c*h*d+u*m*x;break;case"ZXY":this._x=u*h*d-c*m*x,this._y=c*m*d+u*h*x,this._z=c*h*x+u*m*d,this._w=c*h*d-u*m*x;break;case"ZYX":this._x=u*h*d-c*m*x,this._y=c*m*d+u*h*x,this._z=c*h*x-u*m*d,this._w=c*h*d+u*m*x;break;case"YZX":this._x=u*h*d+c*m*x,this._y=c*m*d+u*h*x,this._z=c*h*x-u*m*d,this._w=c*h*d-u*m*x;break;case"XZY":this._x=u*h*d-c*m*x,this._y=c*m*d-u*h*x,this._z=c*h*x+u*m*d,this._w=c*h*d+u*m*x;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,n=e[0],s=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],d=e[10],u=n+a+d;if(u>0){const m=.5/Math.sqrt(u+1);this._w=.25/m,this._x=(h-l)*m,this._y=(r-c)*m,this._z=(o-s)*m}else if(n>a&&n>d){const m=2*Math.sqrt(1+n-a-d);this._w=(h-l)/m,this._x=.25*m,this._y=(s+o)/m,this._z=(r+c)/m}else if(a>d){const m=2*Math.sqrt(1+a-n-d);this._w=(r-c)/m,this._x=(s+o)/m,this._y=.25*m,this._z=(l+h)/m}else{const m=2*Math.sqrt(1+d-n-a);this._w=(o-s)/m,this._x=(r+c)/m,this._y=(l+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Gt(this.dot(t),-1,1)))}rotateTowards(t,e){const n=this.angleTo(t);if(n===0)return this;const s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const n=t._x,s=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const n=this._x,s=this._y,r=this._z,o=this._w;let a=o*t._w+n*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;const l=1-a*a;if(l<=Number.EPSILON){const m=1-e;return this._w=m*o+e*this._w,this._x=m*n+e*this._x,this._y=m*s+e*this._y,this._z=m*r+e*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,a),d=Math.sin((1-e)*h)/c,u=Math.sin(e*h)/c;return this._w=o*d+this._w*u,this._x=n*d+this._x*u,this._y=s*d+this._y*u,this._z=r*d+this._z*u,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class U{constructor(t=0,e=0,n=0){U.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Wo.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Wo.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,n=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(t){const e=this.x,n=this.y,s=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*s-a*n),h=2*(a*e-r*s),d=2*(r*n-o*e);return this.x=e+l*c+o*d-a*h,this.y=n+l*h+a*c-r*d,this.z=s+l*d+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Gt(this.x,t.x,e.x),this.y=Gt(this.y,t.y,e.y),this.z=Gt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Gt(this.x,t,e),this.y=Gt(this.y,t,e),this.z=Gt(this.z,t,e),this}clampLength(t,e){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Gt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const n=t.x,s=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Os.copy(this).projectOnVector(t),this.sub(Os)}reflect(t){return this.sub(Os.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const n=this.dot(t)/e;return Math.acos(Gt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){const s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Os=new U,Wo=new ki;class zi{constructor(t=new U(1/0,1/0,1/0),e=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(qe.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(qe.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const n=qe.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const n=t.geometry;if(n!==void 0){const r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,qe):qe.fromBufferAttribute(r,o),qe.applyMatrix4(t.matrixWorld),this.expandByPoint(qe);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Xi.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Xi.copy(n.boundingBox)),Xi.applyMatrix4(t.matrixWorld),this.union(Xi)}const s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,qe),qe.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(bi),qi.subVectors(this.max,bi),$n.subVectors(t.a,bi),Yn.subVectors(t.b,bi),Kn.subVectors(t.c,bi),_n.subVectors(Yn,$n),vn.subVectors(Kn,Yn),Cn.subVectors($n,Kn);let e=[0,-_n.z,_n.y,0,-vn.z,vn.y,0,-Cn.z,Cn.y,_n.z,0,-_n.x,vn.z,0,-vn.x,Cn.z,0,-Cn.x,-_n.y,_n.x,0,-vn.y,vn.x,0,-Cn.y,Cn.x,0];return!Bs(e,$n,Yn,Kn,qi)||(e=[1,0,0,0,1,0,0,0,1],!Bs(e,$n,Yn,Kn,qi))?!1:($i.crossVectors(_n,vn),e=[$i.x,$i.y,$i.z],Bs(e,$n,Yn,Kn,qi))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,qe).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(qe).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(sn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),sn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),sn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),sn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),sn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),sn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),sn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),sn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(sn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const sn=[new U,new U,new U,new U,new U,new U,new U,new U],qe=new U,Xi=new zi,$n=new U,Yn=new U,Kn=new U,_n=new U,vn=new U,Cn=new U,bi=new U,qi=new U,$i=new U,Pn=new U;function Bs(i,t,e,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Pn.fromArray(i,r);const a=s.x*Math.abs(Pn.x)+s.y*Math.abs(Pn.y)+s.z*Math.abs(Pn.z),l=t.dot(Pn),c=e.dot(Pn),h=n.dot(Pn);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}const Wc=new zi,Ei=new U,ks=new U;class co{constructor(t=new U,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const n=this.center;e!==void 0?n.copy(e):Wc.setFromPoints(t).getCenter(n);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ei.subVectors(t,this.center);const e=Ei.lengthSq();if(e>this.radius*this.radius){const n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Ei,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ks.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ei.copy(t.center).add(ks)),this.expandByPoint(Ei.copy(t.center).sub(ks))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const rn=new U,zs=new U,Yi=new U,xn=new U,Gs=new U,Ki=new U,Hs=new U;class Xc{constructor(t=new U,e=new U(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,rn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=rn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(rn.copy(this.origin).addScaledVector(this.direction,e),rn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){zs.copy(t).add(e).multiplyScalar(.5),Yi.copy(e).sub(t).normalize(),xn.copy(this.origin).sub(zs);const r=t.distanceTo(e)*.5,o=-this.direction.dot(Yi),a=xn.dot(this.direction),l=-xn.dot(Yi),c=xn.lengthSq(),h=Math.abs(1-o*o);let d,u,m,x;if(h>0)if(d=o*l-a,u=o*a-l,x=r*h,d>=0)if(u>=-x)if(u<=x){const y=1/h;d*=y,u*=y,m=d*(d+o*u+2*a)+u*(o*d+u+2*l)+c}else u=r,d=Math.max(0,-(o*u+a)),m=-d*d+u*(u+2*l)+c;else u=-r,d=Math.max(0,-(o*u+a)),m=-d*d+u*(u+2*l)+c;else u<=-x?(d=Math.max(0,-(-o*r+a)),u=d>0?-r:Math.min(Math.max(-r,-l),r),m=-d*d+u*(u+2*l)+c):u<=x?(d=0,u=Math.min(Math.max(-r,-l),r),m=u*(u+2*l)+c):(d=Math.max(0,-(o*r+a)),u=d>0?r:Math.min(Math.max(-r,-l),r),m=-d*d+u*(u+2*l)+c);else u=o>0?-r:r,d=Math.max(0,-(o*u+a)),m=-d*d+u*(u+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(zs).addScaledVector(Yi,u),m}intersectSphere(t,e){rn.subVectors(t.center,this.origin);const n=rn.dot(this.direction),s=rn.dot(rn)-n*n,r=t.radius*t.radius;if(s>r)return null;const o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){const n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,o,a,l;const c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return c>=0?(n=(t.min.x-u.x)*c,s=(t.max.x-u.x)*c):(n=(t.max.x-u.x)*c,s=(t.min.x-u.x)*c),h>=0?(r=(t.min.y-u.y)*h,o=(t.max.y-u.y)*h):(r=(t.max.y-u.y)*h,o=(t.min.y-u.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),d>=0?(a=(t.min.z-u.z)*d,l=(t.max.z-u.z)*d):(a=(t.max.z-u.z)*d,l=(t.min.z-u.z)*d),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,rn)!==null}intersectTriangle(t,e,n,s,r){Gs.subVectors(e,t),Ki.subVectors(n,t),Hs.crossVectors(Gs,Ki);let o=this.direction.dot(Hs),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;xn.subVectors(this.origin,t);const l=a*this.direction.dot(Ki.crossVectors(xn,Ki));if(l<0)return null;const c=a*this.direction.dot(Gs.cross(xn));if(c<0||l+c>o)return null;const h=-a*xn.dot(Hs);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class oe{constructor(t,e,n,s,r,o,a,l,c,h,d,u,m,x,y,g){oe.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c,h,d,u,m,x,y,g)}set(t,e,n,s,r,o,a,l,c,h,d,u,m,x,y,g){const f=this.elements;return f[0]=t,f[4]=e,f[8]=n,f[12]=s,f[1]=r,f[5]=o,f[9]=a,f[13]=l,f[2]=c,f[6]=h,f[10]=d,f[14]=u,f[3]=m,f[7]=x,f[11]=y,f[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new oe().fromArray(this.elements)}copy(t){const e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){const e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,n=t.elements,s=1/Zn.setFromMatrixColumn(t,0).length(),r=1/Zn.setFromMatrixColumn(t,1).length(),o=1/Zn.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,n=t.x,s=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){const u=o*h,m=o*d,x=a*h,y=a*d;e[0]=l*h,e[4]=-l*d,e[8]=c,e[1]=m+x*c,e[5]=u-y*c,e[9]=-a*l,e[2]=y-u*c,e[6]=x+m*c,e[10]=o*l}else if(t.order==="YXZ"){const u=l*h,m=l*d,x=c*h,y=c*d;e[0]=u+y*a,e[4]=x*a-m,e[8]=o*c,e[1]=o*d,e[5]=o*h,e[9]=-a,e[2]=m*a-x,e[6]=y+u*a,e[10]=o*l}else if(t.order==="ZXY"){const u=l*h,m=l*d,x=c*h,y=c*d;e[0]=u-y*a,e[4]=-o*d,e[8]=x+m*a,e[1]=m+x*a,e[5]=o*h,e[9]=y-u*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){const u=o*h,m=o*d,x=a*h,y=a*d;e[0]=l*h,e[4]=x*c-m,e[8]=u*c+y,e[1]=l*d,e[5]=y*c+u,e[9]=m*c-x,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){const u=o*l,m=o*c,x=a*l,y=a*c;e[0]=l*h,e[4]=y-u*d,e[8]=x*d+m,e[1]=d,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=m*d+x,e[10]=u-y*d}else if(t.order==="XZY"){const u=o*l,m=o*c,x=a*l,y=a*c;e[0]=l*h,e[4]=-d,e[8]=c*h,e[1]=u*d+y,e[5]=o*h,e[9]=m*d-x,e[2]=x*d-m,e[6]=a*h,e[10]=y*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(qc,t,$c)}lookAt(t,e,n){const s=this.elements;return Fe.subVectors(t,e),Fe.lengthSq()===0&&(Fe.z=1),Fe.normalize(),yn.crossVectors(n,Fe),yn.lengthSq()===0&&(Math.abs(n.z)===1?Fe.x+=1e-4:Fe.z+=1e-4,Fe.normalize(),yn.crossVectors(n,Fe)),yn.normalize(),Zi.crossVectors(Fe,yn),s[0]=yn.x,s[4]=Zi.x,s[8]=Fe.x,s[1]=yn.y,s[5]=Zi.y,s[9]=Fe.y,s[2]=yn.z,s[6]=Zi.z,s[10]=Fe.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],d=n[5],u=n[9],m=n[13],x=n[2],y=n[6],g=n[10],f=n[14],T=n[3],b=n[7],S=n[11],L=n[15],R=s[0],v=s[4],w=s[8],_=s[12],p=s[1],M=s[5],C=s[9],D=s[13],B=s[2],z=s[6],V=s[10],Z=s[14],W=s[3],K=s[7],nt=s[11],at=s[15];return r[0]=o*R+a*p+l*B+c*W,r[4]=o*v+a*M+l*z+c*K,r[8]=o*w+a*C+l*V+c*nt,r[12]=o*_+a*D+l*Z+c*at,r[1]=h*R+d*p+u*B+m*W,r[5]=h*v+d*M+u*z+m*K,r[9]=h*w+d*C+u*V+m*nt,r[13]=h*_+d*D+u*Z+m*at,r[2]=x*R+y*p+g*B+f*W,r[6]=x*v+y*M+g*z+f*K,r[10]=x*w+y*C+g*V+f*nt,r[14]=x*_+y*D+g*Z+f*at,r[3]=T*R+b*p+S*B+L*W,r[7]=T*v+b*M+S*z+L*K,r[11]=T*w+b*C+S*V+L*nt,r[15]=T*_+b*D+S*Z+L*at,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],d=t[6],u=t[10],m=t[14],x=t[3],y=t[7],g=t[11],f=t[15];return x*(+r*l*d-s*c*d-r*a*u+n*c*u+s*a*m-n*l*m)+y*(+e*l*m-e*c*u+r*o*u-s*o*m+s*c*h-r*l*h)+g*(+e*c*d-e*a*m-r*o*d+n*o*m+r*a*h-n*c*h)+f*(-s*a*h-e*l*d+e*a*u+s*o*d-n*o*u+n*l*h)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){const s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){const t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],d=t[9],u=t[10],m=t[11],x=t[12],y=t[13],g=t[14],f=t[15],T=d*g*c-y*u*c+y*l*m-a*g*m-d*l*f+a*u*f,b=x*u*c-h*g*c-x*l*m+o*g*m+h*l*f-o*u*f,S=h*y*c-x*d*c+x*a*m-o*y*m-h*a*f+o*d*f,L=x*d*l-h*y*l-x*a*u+o*y*u+h*a*g-o*d*g,R=e*T+n*b+s*S+r*L;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const v=1/R;return t[0]=T*v,t[1]=(y*u*r-d*g*r-y*s*m+n*g*m+d*s*f-n*u*f)*v,t[2]=(a*g*r-y*l*r+y*s*c-n*g*c-a*s*f+n*l*f)*v,t[3]=(d*l*r-a*u*r-d*s*c+n*u*c+a*s*m-n*l*m)*v,t[4]=b*v,t[5]=(h*g*r-x*u*r+x*s*m-e*g*m-h*s*f+e*u*f)*v,t[6]=(x*l*r-o*g*r-x*s*c+e*g*c+o*s*f-e*l*f)*v,t[7]=(o*u*r-h*l*r+h*s*c-e*u*c-o*s*m+e*l*m)*v,t[8]=S*v,t[9]=(x*d*r-h*y*r-x*n*m+e*y*m+h*n*f-e*d*f)*v,t[10]=(o*y*r-x*a*r+x*n*c-e*y*c-o*n*f+e*a*f)*v,t[11]=(h*a*r-o*d*r-h*n*c+e*d*c+o*n*m-e*a*m)*v,t[12]=L*v,t[13]=(h*y*s-x*d*s+x*n*u-e*y*u-h*n*g+e*d*g)*v,t[14]=(x*a*s-o*y*s-x*n*l+e*y*l+o*n*g-e*a*g)*v,t[15]=(o*d*s-h*a*s+h*n*l-e*d*l-o*n*u+e*a*u)*v,this}scale(t){const e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const n=Math.cos(e),s=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,o){return this.set(1,n,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){const s=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,d=a+a,u=r*c,m=r*h,x=r*d,y=o*h,g=o*d,f=a*d,T=l*c,b=l*h,S=l*d,L=n.x,R=n.y,v=n.z;return s[0]=(1-(y+f))*L,s[1]=(m+S)*L,s[2]=(x-b)*L,s[3]=0,s[4]=(m-S)*R,s[5]=(1-(u+f))*R,s[6]=(g+T)*R,s[7]=0,s[8]=(x+b)*v,s[9]=(g-T)*v,s[10]=(1-(u+y))*v,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){const s=this.elements;let r=Zn.set(s[0],s[1],s[2]).length();const o=Zn.set(s[4],s[5],s[6]).length(),a=Zn.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],$e.copy(this);const c=1/r,h=1/o,d=1/a;return $e.elements[0]*=c,$e.elements[1]*=c,$e.elements[2]*=c,$e.elements[4]*=h,$e.elements[5]*=h,$e.elements[6]*=h,$e.elements[8]*=d,$e.elements[9]*=d,$e.elements[10]*=d,e.setFromRotationMatrix($e),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,s,r,o,a=fn){const l=this.elements,c=2*r/(e-t),h=2*r/(n-s),d=(e+t)/(e-t),u=(n+s)/(n-s);let m,x;if(a===fn)m=-(o+r)/(o-r),x=-2*o*r/(o-r);else if(a===Ss)m=-o/(o-r),x=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=h,l[9]=u,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=x,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,r,o,a=fn){const l=this.elements,c=1/(e-t),h=1/(n-s),d=1/(o-r),u=(e+t)*c,m=(n+s)*h;let x,y;if(a===fn)x=(o+r)*d,y=-2*d;else if(a===Ss)x=r*d,y=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-u,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-m,l[2]=0,l[6]=0,l[10]=y,l[14]=-x,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){const e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){const n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}}const Zn=new U,$e=new oe,qc=new U(0,0,0),$c=new U(1,1,1),yn=new U,Zi=new U,Fe=new U,Xo=new oe,qo=new ki;class en{constructor(t=0,e=0,n=0,s=en.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){const s=t.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],d=s[2],u=s[6],m=s[10];switch(e){case"XYZ":this._y=Math.asin(Gt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Gt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,m),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(Gt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Gt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,m),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Gt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,m));break;case"XZY":this._z=Math.asin(-Gt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Xo.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Xo,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return qo.setFromEuler(this),this.setFromQuaternion(qo,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}en.DEFAULT_ORDER="XYZ";class il{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let Yc=0;const $o=new U,Jn=new ki,on=new oe,Ji=new U,Ti=new U,Kc=new U,Zc=new ki,Yo=new U(1,0,0),Ko=new U(0,1,0),Zo=new U(0,0,1),Jo={type:"added"},Jc={type:"removed"},jn={type:"childadded",child:null},Vs={type:"childremoved",child:null};class de extends xi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Yc++}),this.uuid=Bi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=de.DEFAULT_UP.clone();const t=new U,e=new en,n=new ki,s=new U(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new oe},normalMatrix:{value:new Ft}}),this.matrix=new oe,this.matrixWorld=new oe,this.matrixAutoUpdate=de.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=de.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new il,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Jn.setFromAxisAngle(t,e),this.quaternion.multiply(Jn),this}rotateOnWorldAxis(t,e){return Jn.setFromAxisAngle(t,e),this.quaternion.premultiply(Jn),this}rotateX(t){return this.rotateOnAxis(Yo,t)}rotateY(t){return this.rotateOnAxis(Ko,t)}rotateZ(t){return this.rotateOnAxis(Zo,t)}translateOnAxis(t,e){return $o.copy(t).applyQuaternion(this.quaternion),this.position.add($o.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Yo,t)}translateY(t){return this.translateOnAxis(Ko,t)}translateZ(t){return this.translateOnAxis(Zo,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(on.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Ji.copy(t):Ji.set(t,e,n);const s=this.parent;this.updateWorldMatrix(!0,!1),Ti.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?on.lookAt(Ti,Ji,this.up):on.lookAt(Ji,Ti,this.up),this.quaternion.setFromRotationMatrix(on),s&&(on.extractRotation(s.matrixWorld),Jn.setFromRotationMatrix(on),this.quaternion.premultiply(Jn.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Jo),jn.child=t,this.dispatchEvent(jn),jn.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Jc),Vs.child=t,this.dispatchEvent(Vs),Vs.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),on.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),on.multiply(t.parent.matrixWorld)),t.applyMatrix4(on),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Jo),jn.child=t,this.dispatchEvent(jn),jn.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){const o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ti,t,Kc),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ti,Zc,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){const n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const d=l[c];r(t.shapes,d)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];s.animations.push(r(t.animations,l))}}if(e){const a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),d=o(t.shapes),u=o(t.skeletons),m=o(t.animations),x=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),m.length>0&&(n.animations=m),x.length>0&&(n.nodes=x)}return n.object=s,n;function o(a){const l=[];for(const c in a){const h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){const s=t.children[n];this.add(s.clone())}return this}}de.DEFAULT_UP=new U(0,1,0);de.DEFAULT_MATRIX_AUTO_UPDATE=!0;de.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const Ye=new U,an=new U,Ws=new U,ln=new U,Qn=new U,ti=new U,jo=new U,Xs=new U,qs=new U,$s=new U,Ys=new ce,Ks=new ce,Zs=new ce;class Ze{constructor(t=new U,e=new U,n=new U){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Ye.subVectors(t,e),s.cross(Ye);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Ye.subVectors(s,e),an.subVectors(n,e),Ws.subVectors(t,e);const o=Ye.dot(Ye),a=Ye.dot(an),l=Ye.dot(Ws),c=an.dot(an),h=an.dot(Ws),d=o*c-a*a;if(d===0)return r.set(0,0,0),null;const u=1/d,m=(c*l-a*h)*u,x=(o*h-a*l)*u;return r.set(1-m-x,x,m)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,ln)===null?!1:ln.x>=0&&ln.y>=0&&ln.x+ln.y<=1}static getInterpolation(t,e,n,s,r,o,a,l){return this.getBarycoord(t,e,n,s,ln)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ln.x),l.addScaledVector(o,ln.y),l.addScaledVector(a,ln.z),l)}static getInterpolatedAttribute(t,e,n,s,r,o){return Ys.setScalar(0),Ks.setScalar(0),Zs.setScalar(0),Ys.fromBufferAttribute(t,e),Ks.fromBufferAttribute(t,n),Zs.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Ys,r.x),o.addScaledVector(Ks,r.y),o.addScaledVector(Zs,r.z),o}static isFrontFacing(t,e,n,s){return Ye.subVectors(n,e),an.subVectors(t,e),Ye.cross(an).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Ye.subVectors(this.c,this.b),an.subVectors(this.a,this.b),Ye.cross(an).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return Ze.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return Ze.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return Ze.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return Ze.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return Ze.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const n=this.a,s=this.b,r=this.c;let o,a;Qn.subVectors(s,n),ti.subVectors(r,n),Xs.subVectors(t,n);const l=Qn.dot(Xs),c=ti.dot(Xs);if(l<=0&&c<=0)return e.copy(n);qs.subVectors(t,s);const h=Qn.dot(qs),d=ti.dot(qs);if(h>=0&&d<=h)return e.copy(s);const u=l*d-h*c;if(u<=0&&l>=0&&h<=0)return o=l/(l-h),e.copy(n).addScaledVector(Qn,o);$s.subVectors(t,r);const m=Qn.dot($s),x=ti.dot($s);if(x>=0&&m<=x)return e.copy(r);const y=m*c-l*x;if(y<=0&&c>=0&&x<=0)return a=c/(c-x),e.copy(n).addScaledVector(ti,a);const g=h*x-m*d;if(g<=0&&d-h>=0&&m-x>=0)return jo.subVectors(r,s),a=(d-h)/(d-h+(m-x)),e.copy(s).addScaledVector(jo,a);const f=1/(g+y+u);return o=y*f,a=u*f,e.copy(n).addScaledVector(Qn,o).addScaledVector(ti,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const sl={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Mn={h:0,s:0,l:0},ji={h:0,s:0,l:0};function Js(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}class Bt{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){const s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ie){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Kt.toWorkingColorSpace(this,e),this}setRGB(t,e,n,s=Kt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Kt.toWorkingColorSpace(this,s),this}setHSL(t,e,n,s=Kt.workingColorSpace){if(t=Ic(t,1),e=Gt(e,0,1),n=Gt(n,0,1),e===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Js(o,r,t+1/3),this.g=Js(o,r,t),this.b=Js(o,r,t-1/3)}return Kt.toWorkingColorSpace(this,s),this}setStyle(t,e=Ie){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ie){const n=sl[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=pn(t.r),this.g=pn(t.g),this.b=pn(t.b),this}copyLinearToSRGB(t){return this.r=ci(t.r),this.g=ci(t.g),this.b=ci(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ie){return Kt.fromWorkingColorSpace(Me.copy(this),t),Math.round(Gt(Me.r*255,0,255))*65536+Math.round(Gt(Me.g*255,0,255))*256+Math.round(Gt(Me.b*255,0,255))}getHexString(t=Ie){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Kt.workingColorSpace){Kt.fromWorkingColorSpace(Me.copy(this),e);const n=Me.r,s=Me.g,r=Me.b,o=Math.max(n,s,r),a=Math.min(n,s,r);let l,c;const h=(a+o)/2;if(a===o)l=0,c=0;else{const d=o-a;switch(c=h<=.5?d/(o+a):d/(2-o-a),o){case n:l=(s-r)/d+(s<r?6:0);break;case s:l=(r-n)/d+2;break;case r:l=(n-s)/d+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=Kt.workingColorSpace){return Kt.fromWorkingColorSpace(Me.copy(this),e),t.r=Me.r,t.g=Me.g,t.b=Me.b,t}getStyle(t=Ie){Kt.fromWorkingColorSpace(Me.copy(this),t);const e=Me.r,n=Me.g,s=Me.b;return t!==Ie?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(Mn),this.setHSL(Mn.h+t,Mn.s+e,Mn.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Mn),t.getHSL(ji);const n=Us(Mn.h,ji.h,e),s=Us(Mn.s,ji.s,e),r=Us(Mn.l,ji.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Me=new Bt;Bt.NAMES=sl;let jc=0;class Gi extends xi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:jc++}),this.uuid=Bi(),this.name="",this.type="Material",this.blending=ai,this.side=Tn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=gr,this.blendDst=_r,this.blendEquation=Bn,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Bt(0,0,0),this.blendAlpha=0,this.depthFunc=ui,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Bo,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Xn,this.stencilZFail=Xn,this.stencilZPass=Xn,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==ai&&(n.blending=this.blending),this.side!==Tn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==gr&&(n.blendSrc=this.blendSrc),this.blendDst!==_r&&(n.blendDst=this.blendDst),this.blendEquation!==Bn&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==ui&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Bo&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Xn&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Xn&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Xn&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(e){const r=s(t.textures),o=s(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let n=null;if(e!==null){const s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class hn extends Gi{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Bt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new en,this.combine=za,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const ue=new U,Qi=new Rt;let Qc=0;class we{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Qc++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=ko,this.updateRanges=[],this.gpuType=dn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Qi.fromBufferAttribute(this,e),Qi.applyMatrix3(t),this.setXY(e,Qi.x,Qi.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)ue.fromBufferAttribute(this,e),ue.applyMatrix3(t),this.setXYZ(e,ue.x,ue.y,ue.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)ue.fromBufferAttribute(this,e),ue.applyMatrix4(t),this.setXYZ(e,ue.x,ue.y,ue.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)ue.fromBufferAttribute(this,e),ue.applyNormalMatrix(t),this.setXYZ(e,ue.x,ue.y,ue.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)ue.fromBufferAttribute(this,e),ue.transformDirection(t),this.setXYZ(e,ue.x,ue.y,ue.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Si(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Le(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Si(e,this.array)),e}setX(t,e){return this.normalized&&(e=Le(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Si(e,this.array)),e}setY(t,e){return this.normalized&&(e=Le(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Si(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Le(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Si(e,this.array)),e}setW(t,e){return this.normalized&&(e=Le(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Le(e,this.array),n=Le(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=Le(e,this.array),n=Le(n,this.array),s=Le(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=Le(e,this.array),n=Le(n,this.array),s=Le(s,this.array),r=Le(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==ko&&(t.usage=this.usage),t}}class rl extends we{constructor(t,e,n){super(new Uint16Array(t),e,n)}}class ol extends we{constructor(t,e,n){super(new Uint32Array(t),e,n)}}class fe extends we{constructor(t,e,n){super(new Float32Array(t),e,n)}}let th=0;const He=new oe,js=new de,ei=new U,Oe=new zi,Ai=new zi,ge=new U;class ke extends xi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:th++}),this.uuid=Bi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(el(t)?ol:rl)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Ft().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return He.makeRotationFromQuaternion(t),this.applyMatrix4(He),this}rotateX(t){return He.makeRotationX(t),this.applyMatrix4(He),this}rotateY(t){return He.makeRotationY(t),this.applyMatrix4(He),this}rotateZ(t){return He.makeRotationZ(t),this.applyMatrix4(He),this}translate(t,e,n){return He.makeTranslation(t,e,n),this.applyMatrix4(He),this}scale(t,e,n){return He.makeScale(t,e,n),this.applyMatrix4(He),this}lookAt(t){return js.lookAt(t),js.updateMatrix(),this.applyMatrix4(js.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ei).negate(),this.translate(ei.x,ei.y,ei.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const n=[];for(let s=0,r=t.length;s<r;s++){const o=t[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new fe(n,3))}else{const n=Math.min(t.length,e.count);for(let s=0;s<n;s++){const r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new zi);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){const r=e[n];Oe.setFromBufferAttribute(r),this.morphTargetsRelative?(ge.addVectors(this.boundingBox.min,Oe.min),this.boundingBox.expandByPoint(ge),ge.addVectors(this.boundingBox.max,Oe.max),this.boundingBox.expandByPoint(ge)):(this.boundingBox.expandByPoint(Oe.min),this.boundingBox.expandByPoint(Oe.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new co);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(t){const n=this.boundingSphere.center;if(Oe.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){const a=e[r];Ai.setFromBufferAttribute(a),this.morphTargetsRelative?(ge.addVectors(Oe.min,Ai.min),Oe.expandByPoint(ge),ge.addVectors(Oe.max,Ai.max),Oe.expandByPoint(ge)):(Oe.expandByPoint(Ai.min),Oe.expandByPoint(Ai.max))}Oe.getCenter(n);let s=0;for(let r=0,o=t.count;r<o;r++)ge.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(ge));if(e)for(let r=0,o=e.length;r<o;r++){const a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)ge.fromBufferAttribute(a,c),l&&(ei.fromBufferAttribute(t,c),ge.add(ei)),s=Math.max(s,n.distanceToSquared(ge))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new we(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],l=[];for(let w=0;w<n.count;w++)a[w]=new U,l[w]=new U;const c=new U,h=new U,d=new U,u=new Rt,m=new Rt,x=new Rt,y=new U,g=new U;function f(w,_,p){c.fromBufferAttribute(n,w),h.fromBufferAttribute(n,_),d.fromBufferAttribute(n,p),u.fromBufferAttribute(r,w),m.fromBufferAttribute(r,_),x.fromBufferAttribute(r,p),h.sub(c),d.sub(c),m.sub(u),x.sub(u);const M=1/(m.x*x.y-x.x*m.y);isFinite(M)&&(y.copy(h).multiplyScalar(x.y).addScaledVector(d,-m.y).multiplyScalar(M),g.copy(d).multiplyScalar(m.x).addScaledVector(h,-x.x).multiplyScalar(M),a[w].add(y),a[_].add(y),a[p].add(y),l[w].add(g),l[_].add(g),l[p].add(g))}let T=this.groups;T.length===0&&(T=[{start:0,count:t.count}]);for(let w=0,_=T.length;w<_;++w){const p=T[w],M=p.start,C=p.count;for(let D=M,B=M+C;D<B;D+=3)f(t.getX(D+0),t.getX(D+1),t.getX(D+2))}const b=new U,S=new U,L=new U,R=new U;function v(w){L.fromBufferAttribute(s,w),R.copy(L);const _=a[w];b.copy(_),b.sub(L.multiplyScalar(L.dot(_))).normalize(),S.crossVectors(R,_);const M=S.dot(l[w])<0?-1:1;o.setXYZW(w,b.x,b.y,b.z,M)}for(let w=0,_=T.length;w<_;++w){const p=T[w],M=p.start,C=p.count;for(let D=M,B=M+C;D<B;D+=3)v(t.getX(D+0)),v(t.getX(D+1)),v(t.getX(D+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new we(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,m=n.count;u<m;u++)n.setXYZ(u,0,0,0);const s=new U,r=new U,o=new U,a=new U,l=new U,c=new U,h=new U,d=new U;if(t)for(let u=0,m=t.count;u<m;u+=3){const x=t.getX(u+0),y=t.getX(u+1),g=t.getX(u+2);s.fromBufferAttribute(e,x),r.fromBufferAttribute(e,y),o.fromBufferAttribute(e,g),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),a.fromBufferAttribute(n,x),l.fromBufferAttribute(n,y),c.fromBufferAttribute(n,g),a.add(h),l.add(h),c.add(h),n.setXYZ(x,a.x,a.y,a.z),n.setXYZ(y,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let u=0,m=e.count;u<m;u+=3)s.fromBufferAttribute(e,u+0),r.fromBufferAttribute(e,u+1),o.fromBufferAttribute(e,u+2),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ge.fromBufferAttribute(t,e),ge.normalize(),t.setXYZ(e,ge.x,ge.y,ge.z)}toNonIndexed(){function t(a,l){const c=a.array,h=a.itemSize,d=a.normalized,u=new c.constructor(l.length*h);let m=0,x=0;for(let y=0,g=l.length;y<g;y++){a.isInterleavedBufferAttribute?m=l[y]*a.data.stride+a.offset:m=l[y]*h;for(let f=0;f<h;f++)u[x++]=c[m++]}return new we(u,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new ke,n=this.index.array,s=this.attributes;for(const a in s){const l=s[a],c=t(l,n);e.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let h=0,d=c.length;h<d;h++){const u=c[h],m=t(u,n);l.push(m)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const n=this.attributes;for(const l in n){const c=n[l];t.data.attributes[l]=c.toJSON(t.data)}const s={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let d=0,u=c.length;d<u;d++){const m=c[d];h.push(m.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const n=t.index;n!==null&&this.setIndex(n.clone(e));const s=t.attributes;for(const c in s){const h=s[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],d=r[c];for(let u=0,m=d.length;u<m;u++)h.push(d[u].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const o=t.groups;for(let c=0,h=o.length;c<h;c++){const d=o[c];this.addGroup(d.start,d.count,d.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Qo=new oe,Ln=new Xc,ts=new co,ta=new U,es=new U,ns=new U,is=new U,Qs=new U,ss=new U,ea=new U,rs=new U;class Xt extends de{constructor(t=new ke,e=new hn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){const s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){const n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);const a=this.morphTargetInfluences;if(r&&a){ss.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=a[l],d=r[l];h!==0&&(Qs.fromBufferAttribute(d,t),o?ss.addScaledVector(Qs,h):ss.addScaledVector(Qs.sub(e),h))}e.add(ss)}return e}raycast(t,e){const n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ts.copy(n.boundingSphere),ts.applyMatrix4(r),Ln.copy(t.ray).recast(t.near),!(ts.containsPoint(Ln.origin)===!1&&(Ln.intersectSphere(ts,ta)===null||Ln.origin.distanceToSquared(ta)>(t.far-t.near)**2))&&(Qo.copy(r).invert(),Ln.copy(t.ray).applyMatrix4(Qo),!(n.boundingBox!==null&&Ln.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Ln)))}_computeIntersections(t,e,n){let s;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,u=r.groups,m=r.drawRange;if(a!==null)if(Array.isArray(o))for(let x=0,y=u.length;x<y;x++){const g=u[x],f=o[g.materialIndex],T=Math.max(g.start,m.start),b=Math.min(a.count,Math.min(g.start+g.count,m.start+m.count));for(let S=T,L=b;S<L;S+=3){const R=a.getX(S),v=a.getX(S+1),w=a.getX(S+2);s=os(this,f,t,n,c,h,d,R,v,w),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{const x=Math.max(0,m.start),y=Math.min(a.count,m.start+m.count);for(let g=x,f=y;g<f;g+=3){const T=a.getX(g),b=a.getX(g+1),S=a.getX(g+2);s=os(this,o,t,n,c,h,d,T,b,S),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let x=0,y=u.length;x<y;x++){const g=u[x],f=o[g.materialIndex],T=Math.max(g.start,m.start),b=Math.min(l.count,Math.min(g.start+g.count,m.start+m.count));for(let S=T,L=b;S<L;S+=3){const R=S,v=S+1,w=S+2;s=os(this,f,t,n,c,h,d,R,v,w),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{const x=Math.max(0,m.start),y=Math.min(l.count,m.start+m.count);for(let g=x,f=y;g<f;g+=3){const T=g,b=g+1,S=g+2;s=os(this,o,t,n,c,h,d,T,b,S),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}}function eh(i,t,e,n,s,r,o,a){let l;if(t.side===Ue?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,t.side===Tn,a),l===null)return null;rs.copy(a),rs.applyMatrix4(i.matrixWorld);const c=e.ray.origin.distanceTo(rs);return c<e.near||c>e.far?null:{distance:c,point:rs.clone(),object:i}}function os(i,t,e,n,s,r,o,a,l,c){i.getVertexPosition(a,es),i.getVertexPosition(l,ns),i.getVertexPosition(c,is);const h=eh(i,t,e,n,es,ns,is,ea);if(h){const d=new U;Ze.getBarycoord(ea,es,ns,is,d),s&&(h.uv=Ze.getInterpolatedAttribute(s,a,l,c,d,new Rt)),r&&(h.uv1=Ze.getInterpolatedAttribute(r,a,l,c,d,new Rt)),o&&(h.normal=Ze.getInterpolatedAttribute(o,a,l,c,d,new U),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const u={a,b:l,c,normal:new U,materialIndex:0};Ze.getNormal(es,ns,is,u.normal),h.face=u,h.barycoord=d}return h}class Ae extends ke{constructor(t=1,e=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};const a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],h=[],d=[];let u=0,m=0;x("z","y","x",-1,-1,n,e,t,o,r,0),x("z","y","x",1,-1,n,e,-t,o,r,1),x("x","z","y",1,1,t,n,e,s,o,2),x("x","z","y",1,-1,t,n,-e,s,o,3),x("x","y","z",1,-1,t,e,n,s,r,4),x("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new fe(c,3)),this.setAttribute("normal",new fe(h,3)),this.setAttribute("uv",new fe(d,2));function x(y,g,f,T,b,S,L,R,v,w,_){const p=S/v,M=L/w,C=S/2,D=L/2,B=R/2,z=v+1,V=w+1;let Z=0,W=0;const K=new U;for(let nt=0;nt<V;nt++){const at=nt*M-D;for(let yt=0;yt<z;yt++){const Ut=yt*p-C;K[y]=Ut*T,K[g]=at*b,K[f]=B,c.push(K.x,K.y,K.z),K[y]=0,K[g]=0,K[f]=R>0?1:-1,h.push(K.x,K.y,K.z),d.push(yt/v),d.push(1-nt/w),Z+=1}}for(let nt=0;nt<w;nt++)for(let at=0;at<v;at++){const yt=u+at+z*nt,Ut=u+at+z*(nt+1),q=u+(at+1)+z*(nt+1),rt=u+(at+1)+z*nt;l.push(yt,Ut,rt),l.push(Ut,q,rt),W+=6}a.addGroup(m,W,_),m+=W,u+=Z}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ae(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function _i(i){const t={};for(const e in i){t[e]={};for(const n in i[e]){const s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function Te(i){const t={};for(let e=0;e<i.length;e++){const n=_i(i[e]);for(const s in n)t[s]=n[s]}return t}function nh(i){const t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function al(i){const t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Kt.workingColorSpace}const ih={clone:_i,merge:Te};var sh=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,rh=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class An extends Gi{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=sh,this.fragmentShader=rh,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=_i(t.uniforms),this.uniformsGroups=nh(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const s in this.uniforms){const o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}}class ll extends de{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new oe,this.projectionMatrix=new oe,this.projectionMatrixInverse=new oe,this.coordinateSystem=fn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Sn=new U,na=new Rt,ia=new Rt;class Be extends ll{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=bs*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(Is*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return bs*2*Math.atan(Math.tan(Is*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Sn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Sn.x,Sn.y).multiplyScalar(-t/Sn.z),Sn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Sn.x,Sn.y).multiplyScalar(-t/Sn.z)}getViewSize(t,e){return this.getViewBounds(t,na,ia),e.subVectors(ia,na)}setViewOffset(t,e,n,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(Is*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,e-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const ni=-90,ii=1;class oh extends de{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Be(ni,ii,t,e);s.layers=this.layers,this.add(s);const r=new Be(ni,ii,t,e);r.layers=this.layers,this.add(r);const o=new Be(ni,ii,t,e);o.layers=this.layers,this.add(o);const a=new Be(ni,ii,t,e);a.layers=this.layers,this.add(a);const l=new Be(ni,ii,t,e);l.layers=this.layers,this.add(l);const c=new Be(ni,ii,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[n,s,r,o,a,l]=e;for(const c of e)this.remove(c);if(t===fn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===Ss)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,h]=this.children,d=t.getRenderTarget(),u=t.getActiveCubeFace(),m=t.getActiveMipmapLevel(),x=t.xr.enabled;t.xr.enabled=!1;const y=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,a),t.setRenderTarget(n,3,s),t.render(e,l),t.setRenderTarget(n,4,s),t.render(e,c),n.texture.generateMipmaps=y,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(d,u,m),t.xr.enabled=x,n.texture.needsPMREMUpdate=!0}}class cl extends Re{constructor(t,e,n,s,r,o,a,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:di,super(t,e,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class ah extends Vn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new cl(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:tn}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Ae(5,5,5),r=new An({name:"CubemapFromEquirect",uniforms:_i(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ue,blending:bn});r.uniforms.tEquirect.value=e;const o=new Xt(s,r),a=e.minFilter;return e.minFilter===Gn&&(e.minFilter=tn),new oh(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e,n,s){const r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(r)}}class Ve extends de{constructor(){super(),this.isGroup=!0,this.type="Group"}}const lh={type:"move"};class tr{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ve,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ve,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ve,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(const y of t.hand.values()){const g=e.getJointPose(y,n),f=this._getHandJoint(c,y);g!==null&&(f.matrix.fromArray(g.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=g.radius),f.visible=g!==null}const h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],u=h.position.distanceTo(d.position),m=.02,x=.005;c.inputState.pinching&&u>m+x?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&u<=m-x&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(lh)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const n=new Ve;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}}class ho{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Bt(t),this.density=e}clone(){return new ho(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class ch extends de{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new en,this.environmentIntensity=1,this.environmentRotation=new en,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}const er=new U,hh=new U,uh=new Ft;class Fn{constructor(t=new U(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){const s=er.subVectors(n,e).cross(hh.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const n=t.delta(er),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const n=e||uh.getNormalMatrix(t),s=this.coplanarPoint(er).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Dn=new co,as=new U;class uo{constructor(t=new Fn,e=new Fn,n=new Fn,s=new Fn,r=new Fn,o=new Fn){this.planes=[t,e,n,s,r,o]}set(t,e,n,s,r,o){const a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){const e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=fn){const n=this.planes,s=t.elements,r=s[0],o=s[1],a=s[2],l=s[3],c=s[4],h=s[5],d=s[6],u=s[7],m=s[8],x=s[9],y=s[10],g=s[11],f=s[12],T=s[13],b=s[14],S=s[15];if(n[0].setComponents(l-r,u-c,g-m,S-f).normalize(),n[1].setComponents(l+r,u+c,g+m,S+f).normalize(),n[2].setComponents(l+o,u+h,g+x,S+T).normalize(),n[3].setComponents(l-o,u-h,g-x,S-T).normalize(),n[4].setComponents(l-a,u-d,g-y,S-b).normalize(),e===fn)n[5].setComponents(l+a,u+d,g+y,S+b).normalize();else if(e===Ss)n[5].setComponents(a,d,y,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Dn.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Dn.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Dn)}intersectsSprite(t){return Dn.center.set(0,0,0),Dn.radius=.7071067811865476,Dn.applyMatrix4(t.matrixWorld),this.intersectsSphere(Dn)}intersectsSphere(t){const e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){const e=this.planes;for(let n=0;n<6;n++){const s=e[n];if(as.x=s.normal.x>0?t.max.x:t.min.x,as.y=s.normal.y>0?t.max.y:t.min.y,as.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(as)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class hl extends Re{constructor(t,e,n,s,r,o,a,l,c){super(t,e,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class ul extends Re{constructor(t,e,n,s,r,o,a,l,c,h=li){if(h!==li&&h!==mi)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===li&&(n=Hn),n===void 0&&h===mi&&(n=pi),super(null,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=a!==void 0?a:je,this.minFilter=l!==void 0?l:je,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new lo(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}class gn{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){const n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){const e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){const t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const e=[];let n,s=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(s),e.push(r),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){const n=this.getLengths();let s=0;const r=n.length;let o;e?o=e:o=t*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);const h=n[s],u=n[s+1]-h,m=(o-h)/u;return(s+m)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);const o=this.getPoint(s),a=this.getPoint(r),l=e||(o.isVector2?new Rt:new U);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){const n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){const n=new U,s=[],r=[],o=[],a=new U,l=new oe;for(let m=0;m<=t;m++){const x=m/t;s[m]=this.getTangentAt(x,new U)}r[0]=new U,o[0]=new U;let c=Number.MAX_VALUE;const h=Math.abs(s[0].x),d=Math.abs(s[0].y),u=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),d<=c&&(c=d,n.set(0,1,0)),u<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let m=1;m<=t;m++){if(r[m]=r[m-1].clone(),o[m]=o[m-1].clone(),a.crossVectors(s[m-1],s[m]),a.length()>Number.EPSILON){a.normalize();const x=Math.acos(Gt(s[m-1].dot(s[m]),-1,1));r[m].applyMatrix4(l.makeRotationAxis(a,x))}o[m].crossVectors(s[m],r[m])}if(e===!0){let m=Math.acos(Gt(r[0].dot(r[t]),-1,1));m/=t,s[0].dot(a.crossVectors(r[0],r[t]))>0&&(m=-m);for(let x=1;x<=t;x++)r[x].applyMatrix4(l.makeRotationAxis(s[x],m*x)),o[x].crossVectors(s[x],r[x])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){const t={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}}class dl extends gn{constructor(t=0,e=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new Rt){const n=e,s=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);const a=this.aStartAngle+t*r;let l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),u=l-this.aX,m=c-this.aY;l=u*h-m*d+this.aX,c=u*d+m*h+this.aY}return n.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){const t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}}class dh extends dl{constructor(t,e,n,s,r,o){super(t,e,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function fo(){let i=0,t=0,e=0,n=0;function s(r,o,a,l){i=r,t=a,e=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,d){let u=(o-r)/c-(a-r)/(c+h)+(a-o)/h,m=(a-o)/h-(l-o)/(h+d)+(l-a)/d;u*=h,m*=h,s(o,a,u,m)},calc:function(r){const o=r*r,a=o*r;return i+t*r+e*o+n*a}}}const ls=new U,nr=new fo,ir=new fo,sr=new fo;class fl extends gn{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new U){const n=e,s=this.points,r=s.length,o=(r-(this.closed?0:1))*t;let a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(ls.subVectors(s[0],s[1]).add(s[0]),c=ls);const d=s[a%r],u=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(ls.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=ls),this.curveType==="centripetal"||this.curveType==="chordal"){const m=this.curveType==="chordal"?.5:.25;let x=Math.pow(c.distanceToSquared(d),m),y=Math.pow(d.distanceToSquared(u),m),g=Math.pow(u.distanceToSquared(h),m);y<1e-4&&(y=1),x<1e-4&&(x=y),g<1e-4&&(g=y),nr.initNonuniformCatmullRom(c.x,d.x,u.x,h.x,x,y,g),ir.initNonuniformCatmullRom(c.y,d.y,u.y,h.y,x,y,g),sr.initNonuniformCatmullRom(c.z,d.z,u.z,h.z,x,y,g)}else this.curveType==="catmullrom"&&(nr.initCatmullRom(c.x,d.x,u.x,h.x,this.tension),ir.initCatmullRom(c.y,d.y,u.y,h.y,this.tension),sr.initCatmullRom(c.z,d.z,u.z,h.z,this.tension));return n.set(nr.calc(l),ir.calc(l),sr.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const s=t.points[e];this.points.push(new U().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}}function sa(i,t,e,n,s){const r=(n-t)*.5,o=(s-e)*.5,a=i*i,l=i*a;return(2*e-2*n+r+o)*l+(-3*e+3*n-2*r-o)*a+r*i+e}function fh(i,t){const e=1-i;return e*e*t}function ph(i,t){return 2*(1-i)*i*t}function mh(i,t){return i*i*t}function Li(i,t,e,n){return fh(i,t)+ph(i,e)+mh(i,n)}function gh(i,t){const e=1-i;return e*e*e*t}function _h(i,t){const e=1-i;return 3*e*e*i*t}function vh(i,t){return 3*(1-i)*i*i*t}function xh(i,t){return i*i*i*t}function Di(i,t,e,n,s){return gh(i,t)+_h(i,e)+vh(i,n)+xh(i,s)}class yh extends gn{constructor(t=new Rt,e=new Rt,n=new Rt,s=new Rt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new Rt){const n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Di(t,s.x,r.x,o.x,a.x),Di(t,s.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class Mh extends gn{constructor(t=new U,e=new U,n=new U,s=new U){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new U){const n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Di(t,s.x,r.x,o.x,a.x),Di(t,s.y,r.y,o.y,a.y),Di(t,s.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}}class Sh extends gn{constructor(t=new Rt,e=new Rt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new Rt){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new Rt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class bh extends gn{constructor(t=new U,e=new U){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new U){const n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new U){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Eh extends gn{constructor(t=new Rt,e=new Rt,n=new Rt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new Rt){const n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(Li(t,s.x,r.x,o.x),Li(t,s.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class pl extends gn{constructor(t=new U,e=new U,n=new U){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new U){const n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(Li(t,s.x,r.x,o.x),Li(t,s.y,r.y,o.y),Li(t,s.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){const t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}}class Th extends gn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new Rt){const n=e,s=this.points,r=(s.length-1)*t,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],d=s[o>s.length-3?s.length-1:o+2];return n.set(sa(a,l.x,c.x,h.x,d.x),sa(a,l.y,c.y,h.y,d.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const s=t.points[e];this.points.push(s.clone())}return this}toJSON(){const t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){const s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){const s=t.points[e];this.points.push(new Rt().fromArray(s))}return this}}var Ah=Object.freeze({__proto__:null,ArcCurve:dh,CatmullRomCurve3:fl,CubicBezierCurve:yh,CubicBezierCurve3:Mh,EllipseCurve:dl,LineCurve:Sh,LineCurve3:bh,QuadraticBezierCurve:Eh,QuadraticBezierCurve3:pl,SplineCurve:Th});class hi extends ke{constructor(t=1,e=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};const c=this;s=Math.floor(s),r=Math.floor(r);const h=[],d=[],u=[],m=[];let x=0;const y=[],g=n/2;let f=0;T(),o===!1&&(t>0&&b(!0),e>0&&b(!1)),this.setIndex(h),this.setAttribute("position",new fe(d,3)),this.setAttribute("normal",new fe(u,3)),this.setAttribute("uv",new fe(m,2));function T(){const S=new U,L=new U;let R=0;const v=(e-t)/n;for(let w=0;w<=r;w++){const _=[],p=w/r,M=p*(e-t)+t;for(let C=0;C<=s;C++){const D=C/s,B=D*l+a,z=Math.sin(B),V=Math.cos(B);L.x=M*z,L.y=-p*n+g,L.z=M*V,d.push(L.x,L.y,L.z),S.set(z,v,V).normalize(),u.push(S.x,S.y,S.z),m.push(D,1-p),_.push(x++)}y.push(_)}for(let w=0;w<s;w++)for(let _=0;_<r;_++){const p=y[_][w],M=y[_+1][w],C=y[_+1][w+1],D=y[_][w+1];(t>0||_!==0)&&(h.push(p,M,D),R+=3),(e>0||_!==r-1)&&(h.push(M,C,D),R+=3)}c.addGroup(f,R,0),f+=R}function b(S){const L=x,R=new Rt,v=new U;let w=0;const _=S===!0?t:e,p=S===!0?1:-1;for(let C=1;C<=s;C++)d.push(0,g*p,0),u.push(0,p,0),m.push(.5,.5),x++;const M=x;for(let C=0;C<=s;C++){const B=C/s*l+a,z=Math.cos(B),V=Math.sin(B);v.x=_*V,v.y=g*p,v.z=_*z,d.push(v.x,v.y,v.z),u.push(0,p,0),R.x=z*.5+.5,R.y=V*.5*p+.5,m.push(R.x,R.y),x++}for(let C=0;C<s;C++){const D=L+C,B=M+C;S===!0?h.push(B,B+1,D):h.push(B+1,B,D),w+=3}c.addGroup(f,w,S===!0?1:2),f+=w}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new hi(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Ii extends hi{constructor(t=1,e=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,t,e,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(t){return new Ii(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class po extends ke{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};const r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new fe(r,3)),this.setAttribute("normal",new fe(r.slice(),3)),this.setAttribute("uv",new fe(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(T){const b=new U,S=new U,L=new U;for(let R=0;R<e.length;R+=3)m(e[R+0],b),m(e[R+1],S),m(e[R+2],L),l(b,S,L,T)}function l(T,b,S,L){const R=L+1,v=[];for(let w=0;w<=R;w++){v[w]=[];const _=T.clone().lerp(S,w/R),p=b.clone().lerp(S,w/R),M=R-w;for(let C=0;C<=M;C++)C===0&&w===R?v[w][C]=_:v[w][C]=_.clone().lerp(p,C/M)}for(let w=0;w<R;w++)for(let _=0;_<2*(R-w)-1;_++){const p=Math.floor(_/2);_%2===0?(u(v[w][p+1]),u(v[w+1][p]),u(v[w][p])):(u(v[w][p+1]),u(v[w+1][p+1]),u(v[w+1][p]))}}function c(T){const b=new U;for(let S=0;S<r.length;S+=3)b.x=r[S+0],b.y=r[S+1],b.z=r[S+2],b.normalize().multiplyScalar(T),r[S+0]=b.x,r[S+1]=b.y,r[S+2]=b.z}function h(){const T=new U;for(let b=0;b<r.length;b+=3){T.x=r[b+0],T.y=r[b+1],T.z=r[b+2];const S=g(T)/2/Math.PI+.5,L=f(T)/Math.PI+.5;o.push(S,1-L)}x(),d()}function d(){for(let T=0;T<o.length;T+=6){const b=o[T+0],S=o[T+2],L=o[T+4],R=Math.max(b,S,L),v=Math.min(b,S,L);R>.9&&v<.1&&(b<.2&&(o[T+0]+=1),S<.2&&(o[T+2]+=1),L<.2&&(o[T+4]+=1))}}function u(T){r.push(T.x,T.y,T.z)}function m(T,b){const S=T*3;b.x=t[S+0],b.y=t[S+1],b.z=t[S+2]}function x(){const T=new U,b=new U,S=new U,L=new U,R=new Rt,v=new Rt,w=new Rt;for(let _=0,p=0;_<r.length;_+=9,p+=6){T.set(r[_+0],r[_+1],r[_+2]),b.set(r[_+3],r[_+4],r[_+5]),S.set(r[_+6],r[_+7],r[_+8]),R.set(o[p+0],o[p+1]),v.set(o[p+2],o[p+3]),w.set(o[p+4],o[p+5]),L.copy(T).add(b).add(S).divideScalar(3);const M=g(L);y(R,p+0,T,M),y(v,p+2,b,M),y(w,p+4,S,M)}}function y(T,b,S,L){L<0&&T.x===1&&(o[b]=T.x-1),S.x===0&&S.z===0&&(o[b]=L/2/Math.PI+.5)}function g(T){return Math.atan2(T.z,-T.x)}function f(T){return Math.atan2(-T.y,Math.sqrt(T.x*T.x+T.z*T.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new po(t.vertices,t.indices,t.radius,t.details)}}class mo extends po{constructor(t=1,e=0){const n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new mo(t.radius,t.detail)}}class vi extends ke{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};const r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,d=t/a,u=e/l,m=[],x=[],y=[],g=[];for(let f=0;f<h;f++){const T=f*u-o;for(let b=0;b<c;b++){const S=b*d-r;x.push(S,-T,0),y.push(0,0,1),g.push(b/a),g.push(1-f/l)}}for(let f=0;f<l;f++)for(let T=0;T<a;T++){const b=T+c*f,S=T+c*(f+1),L=T+1+c*(f+1),R=T+1+c*f;m.push(b,S,R),m.push(S,L,R)}this.setIndex(m),this.setAttribute("position",new fe(x,3)),this.setAttribute("normal",new fe(y,3)),this.setAttribute("uv",new fe(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new vi(t.width,t.height,t.widthSegments,t.heightSegments)}}class go extends ke{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));const l=Math.min(o+a,Math.PI);let c=0;const h=[],d=new U,u=new U,m=[],x=[],y=[],g=[];for(let f=0;f<=n;f++){const T=[],b=f/n;let S=0;f===0&&o===0?S=.5/e:f===n&&l===Math.PI&&(S=-.5/e);for(let L=0;L<=e;L++){const R=L/e;d.x=-t*Math.cos(s+R*r)*Math.sin(o+b*a),d.y=t*Math.cos(o+b*a),d.z=t*Math.sin(s+R*r)*Math.sin(o+b*a),x.push(d.x,d.y,d.z),u.copy(d).normalize(),y.push(u.x,u.y,u.z),g.push(R+S,1-b),T.push(c++)}h.push(T)}for(let f=0;f<n;f++)for(let T=0;T<e;T++){const b=h[f][T+1],S=h[f][T],L=h[f+1][T],R=h[f+1][T+1];(f!==0||o>0)&&m.push(b,S,R),(f!==n-1||l<Math.PI)&&m.push(S,L,R)}this.setIndex(m),this.setAttribute("position",new fe(x,3)),this.setAttribute("normal",new fe(y,3)),this.setAttribute("uv",new fe(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new go(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class _o extends ke{constructor(t=new pl(new U(-1,-1,0),new U(-1,1,0),new U(1,1,0)),e=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:s,closed:r};const o=t.computeFrenetFrames(e,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;const a=new U,l=new U,c=new Rt;let h=new U;const d=[],u=[],m=[],x=[];y(),this.setIndex(x),this.setAttribute("position",new fe(d,3)),this.setAttribute("normal",new fe(u,3)),this.setAttribute("uv",new fe(m,2));function y(){for(let b=0;b<e;b++)g(b);g(r===!1?e:0),T(),f()}function g(b){h=t.getPointAt(b/e,h);const S=o.normals[b],L=o.binormals[b];for(let R=0;R<=s;R++){const v=R/s*Math.PI*2,w=Math.sin(v),_=-Math.cos(v);l.x=_*S.x+w*L.x,l.y=_*S.y+w*L.y,l.z=_*S.z+w*L.z,l.normalize(),u.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,d.push(a.x,a.y,a.z)}}function f(){for(let b=1;b<=e;b++)for(let S=1;S<=s;S++){const L=(s+1)*(b-1)+(S-1),R=(s+1)*b+(S-1),v=(s+1)*b+S,w=(s+1)*(b-1)+S;x.push(L,R,w),x.push(R,v,w)}}function T(){for(let b=0;b<=e;b++)for(let S=0;S<=s;S++)c.x=b/e,c.y=S/s,m.push(c.x,c.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){const t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new _o(new Ah[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}}class ve extends Gi{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Bt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Bt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Qa,this.normalScale=new Rt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new en,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class wh extends Gi{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=bc,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class Rh extends Gi{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}class vo extends de{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Bt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}}class Ch extends vo{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(de.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Bt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}}const rr=new oe,ra=new U,oa=new U;class ml{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Rt(512,512),this.map=null,this.mapPass=null,this.matrix=new oe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new uo,this._frameExtents=new Rt(1,1),this._viewportCount=1,this._viewports=[new ce(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera,n=this.matrix;ra.setFromMatrixPosition(t.matrixWorld),e.position.copy(ra),oa.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(oa),e.updateMatrixWorld(),rr.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(rr),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(rr)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}class Ph extends ml{constructor(){super(new Be(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1}updateMatrices(t){const e=this.camera,n=bs*2*t.angle*this.focus,s=this.mapSize.width/this.mapSize.height,r=t.distance||e.far;(n!==e.fov||s!==e.aspect||r!==e.far)&&(e.fov=n,e.aspect=s,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this}}class Lh extends vo{constructor(t,e,n=0,s=Math.PI/3,r=0,o=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(de.DEFAULT_UP),this.updateMatrix(),this.target=new de,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Ph}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}class gl extends ll{constructor(t=-1,e=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=n-t,o=n+t,a=s+e,l=s-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}class Dh extends ml{constructor(){super(new gl(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Ih extends vo{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(de.DEFAULT_UP),this.updateMatrix(),this.target=new de,this.shadow=new Dh}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}class Uh extends Be{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t,this.index=0}}function aa(i,t,e,n){const s=Nh(n);switch(e){case qa:return i*t;case Ya:return i*t;case Ka:return i*t*2;case Za:return i*t/s.components*s.byteLength;case ro:return i*t/s.components*s.byteLength;case Ja:return i*t*2/s.components*s.byteLength;case oo:return i*t*2/s.components*s.byteLength;case $a:return i*t*3/s.components*s.byteLength;case Je:return i*t*4/s.components*s.byteLength;case ao:return i*t*4/s.components*s.byteLength;case ps:case ms:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case gs:case _s:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Cr:case Lr:return Math.max(i,16)*Math.max(t,8)/4;case Rr:case Pr:return Math.max(i,8)*Math.max(t,8)/2;case Dr:case Ir:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Ur:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Nr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Fr:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Or:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Br:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case kr:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case zr:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Gr:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Hr:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Vr:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case Wr:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Xr:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case qr:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case $r:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Yr:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case vs:case Kr:case Zr:return Math.ceil(i/4)*Math.ceil(t/4)*16;case ja:case Jr:return Math.ceil(i/4)*Math.ceil(t/4)*8;case jr:case Qr:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Nh(i){switch(i){case mn:case Va:return{byteLength:1,components:1};case Fi:case Wa:case Oi:return{byteLength:2,components:1};case io:case so:return{byteLength:2,components:4};case Hn:case no:case dn:return{byteLength:4,components:1};case Xa:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:eo}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=eo);/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function _l(){let i=null,t=!1,e=null,n=null;function s(r,o){e(r,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function Fh(i){const t=new WeakMap;function e(a,l){const c=a.array,h=a.usage,d=c.byteLength,u=i.createBuffer();i.bindBuffer(l,u),i.bufferData(l,c,h),a.onUploadCallback();let m;if(c instanceof Float32Array)m=i.FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?m=i.HALF_FLOAT:m=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)m=i.SHORT;else if(c instanceof Uint32Array)m=i.UNSIGNED_INT;else if(c instanceof Int32Array)m=i.INT;else if(c instanceof Int8Array)m=i.BYTE;else if(c instanceof Uint8Array)m=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)m=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:m,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:d}}function n(a,l,c){const h=l.array,d=l.updateRanges;if(i.bindBuffer(c,a),d.length===0)i.bufferSubData(c,0,h);else{d.sort((m,x)=>m.start-x.start);let u=0;for(let m=1;m<d.length;m++){const x=d[u],y=d[m];y.start<=x.start+x.count+1?x.count=Math.max(x.count,y.start+y.count-x.start):(++u,d[u]=y)}d.length=u+1;for(let m=0,x=d.length;m<x;m++){const y=d[m];i.bufferSubData(c,y.start*h.BYTES_PER_ELEMENT,h,y.start,y.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=t.get(a);l&&(i.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var Oh=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Bh=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,kh=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,zh=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Gh=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Hh=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Vh=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Wh=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Xh=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,qh=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,$h=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Yh=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Kh=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Zh=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Jh=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,jh=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Qh=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,tu=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,eu=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,nu=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,iu=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,su=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,ru=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,ou=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,au=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,lu=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,cu=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,hu=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,uu=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,du=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,fu="gl_FragColor = linearToOutputTexel( gl_FragColor );",pu=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,mu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,gu=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,_u=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,vu=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,xu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,yu=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Mu=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Su=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,bu=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Eu=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Tu=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Au=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,wu=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Ru=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Cu=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Pu=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Lu=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Du=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Iu=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Uu=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Nu=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Fu=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Ou=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Bu=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,ku=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,zu=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Gu=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Hu=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Vu=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Wu=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Xu=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,qu=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,$u=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Yu=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ku=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Zu=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Ju=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ju=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Qu=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,td=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,ed=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,nd=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,id=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,sd=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,rd=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,od=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ad=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ld=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,cd=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,hd=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ud=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,dd=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,fd=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,pd=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,md=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,gd=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,_d=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,vd=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,xd=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,yd=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Md=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Sd=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,bd=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Ed=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Td=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Ad=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,wd=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Rd=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Cd=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Pd=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Ld=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Dd=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Id=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ud=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Nd=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Fd=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Od=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Bd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,kd=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Gd=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Hd=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Vd=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Wd=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Xd=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,qd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,$d=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Yd=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Kd=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Zd=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Jd=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,jd=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Qd=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,tf=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,ef=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,nf=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,sf=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,rf=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,of=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,af=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,lf=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,cf=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,hf=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,uf=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,df=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ff=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,pf=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,mf=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,gf=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Ot={alphahash_fragment:Oh,alphahash_pars_fragment:Bh,alphamap_fragment:kh,alphamap_pars_fragment:zh,alphatest_fragment:Gh,alphatest_pars_fragment:Hh,aomap_fragment:Vh,aomap_pars_fragment:Wh,batching_pars_vertex:Xh,batching_vertex:qh,begin_vertex:$h,beginnormal_vertex:Yh,bsdfs:Kh,iridescence_fragment:Zh,bumpmap_pars_fragment:Jh,clipping_planes_fragment:jh,clipping_planes_pars_fragment:Qh,clipping_planes_pars_vertex:tu,clipping_planes_vertex:eu,color_fragment:nu,color_pars_fragment:iu,color_pars_vertex:su,color_vertex:ru,common:ou,cube_uv_reflection_fragment:au,defaultnormal_vertex:lu,displacementmap_pars_vertex:cu,displacementmap_vertex:hu,emissivemap_fragment:uu,emissivemap_pars_fragment:du,colorspace_fragment:fu,colorspace_pars_fragment:pu,envmap_fragment:mu,envmap_common_pars_fragment:gu,envmap_pars_fragment:_u,envmap_pars_vertex:vu,envmap_physical_pars_fragment:Cu,envmap_vertex:xu,fog_vertex:yu,fog_pars_vertex:Mu,fog_fragment:Su,fog_pars_fragment:bu,gradientmap_pars_fragment:Eu,lightmap_pars_fragment:Tu,lights_lambert_fragment:Au,lights_lambert_pars_fragment:wu,lights_pars_begin:Ru,lights_toon_fragment:Pu,lights_toon_pars_fragment:Lu,lights_phong_fragment:Du,lights_phong_pars_fragment:Iu,lights_physical_fragment:Uu,lights_physical_pars_fragment:Nu,lights_fragment_begin:Fu,lights_fragment_maps:Ou,lights_fragment_end:Bu,logdepthbuf_fragment:ku,logdepthbuf_pars_fragment:zu,logdepthbuf_pars_vertex:Gu,logdepthbuf_vertex:Hu,map_fragment:Vu,map_pars_fragment:Wu,map_particle_fragment:Xu,map_particle_pars_fragment:qu,metalnessmap_fragment:$u,metalnessmap_pars_fragment:Yu,morphinstance_vertex:Ku,morphcolor_vertex:Zu,morphnormal_vertex:Ju,morphtarget_pars_vertex:ju,morphtarget_vertex:Qu,normal_fragment_begin:td,normal_fragment_maps:ed,normal_pars_fragment:nd,normal_pars_vertex:id,normal_vertex:sd,normalmap_pars_fragment:rd,clearcoat_normal_fragment_begin:od,clearcoat_normal_fragment_maps:ad,clearcoat_pars_fragment:ld,iridescence_pars_fragment:cd,opaque_fragment:hd,packing:ud,premultiplied_alpha_fragment:dd,project_vertex:fd,dithering_fragment:pd,dithering_pars_fragment:md,roughnessmap_fragment:gd,roughnessmap_pars_fragment:_d,shadowmap_pars_fragment:vd,shadowmap_pars_vertex:xd,shadowmap_vertex:yd,shadowmask_pars_fragment:Md,skinbase_vertex:Sd,skinning_pars_vertex:bd,skinning_vertex:Ed,skinnormal_vertex:Td,specularmap_fragment:Ad,specularmap_pars_fragment:wd,tonemapping_fragment:Rd,tonemapping_pars_fragment:Cd,transmission_fragment:Pd,transmission_pars_fragment:Ld,uv_pars_fragment:Dd,uv_pars_vertex:Id,uv_vertex:Ud,worldpos_vertex:Nd,background_vert:Fd,background_frag:Od,backgroundCube_vert:Bd,backgroundCube_frag:kd,cube_vert:zd,cube_frag:Gd,depth_vert:Hd,depth_frag:Vd,distanceRGBA_vert:Wd,distanceRGBA_frag:Xd,equirect_vert:qd,equirect_frag:$d,linedashed_vert:Yd,linedashed_frag:Kd,meshbasic_vert:Zd,meshbasic_frag:Jd,meshlambert_vert:jd,meshlambert_frag:Qd,meshmatcap_vert:tf,meshmatcap_frag:ef,meshnormal_vert:nf,meshnormal_frag:sf,meshphong_vert:rf,meshphong_frag:of,meshphysical_vert:af,meshphysical_frag:lf,meshtoon_vert:cf,meshtoon_frag:hf,points_vert:uf,points_frag:df,shadow_vert:ff,shadow_frag:pf,sprite_vert:mf,sprite_frag:gf},ht={common:{diffuse:{value:new Bt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ft}},envmap:{envMap:{value:null},envMapRotation:{value:new Ft},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ft}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ft}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ft},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ft},normalScale:{value:new Rt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ft},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ft}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ft}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ft}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Bt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Bt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0},uvTransform:{value:new Ft}},sprite:{diffuse:{value:new Bt(16777215)},opacity:{value:1},center:{value:new Rt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}}},Qe={basic:{uniforms:Te([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.fog]),vertexShader:Ot.meshbasic_vert,fragmentShader:Ot.meshbasic_frag},lambert:{uniforms:Te([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,ht.lights,{emissive:{value:new Bt(0)}}]),vertexShader:Ot.meshlambert_vert,fragmentShader:Ot.meshlambert_frag},phong:{uniforms:Te([ht.common,ht.specularmap,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,ht.lights,{emissive:{value:new Bt(0)},specular:{value:new Bt(1118481)},shininess:{value:30}}]),vertexShader:Ot.meshphong_vert,fragmentShader:Ot.meshphong_frag},standard:{uniforms:Te([ht.common,ht.envmap,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.roughnessmap,ht.metalnessmap,ht.fog,ht.lights,{emissive:{value:new Bt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ot.meshphysical_vert,fragmentShader:Ot.meshphysical_frag},toon:{uniforms:Te([ht.common,ht.aomap,ht.lightmap,ht.emissivemap,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.gradientmap,ht.fog,ht.lights,{emissive:{value:new Bt(0)}}]),vertexShader:Ot.meshtoon_vert,fragmentShader:Ot.meshtoon_frag},matcap:{uniforms:Te([ht.common,ht.bumpmap,ht.normalmap,ht.displacementmap,ht.fog,{matcap:{value:null}}]),vertexShader:Ot.meshmatcap_vert,fragmentShader:Ot.meshmatcap_frag},points:{uniforms:Te([ht.points,ht.fog]),vertexShader:Ot.points_vert,fragmentShader:Ot.points_frag},dashed:{uniforms:Te([ht.common,ht.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ot.linedashed_vert,fragmentShader:Ot.linedashed_frag},depth:{uniforms:Te([ht.common,ht.displacementmap]),vertexShader:Ot.depth_vert,fragmentShader:Ot.depth_frag},normal:{uniforms:Te([ht.common,ht.bumpmap,ht.normalmap,ht.displacementmap,{opacity:{value:1}}]),vertexShader:Ot.meshnormal_vert,fragmentShader:Ot.meshnormal_frag},sprite:{uniforms:Te([ht.sprite,ht.fog]),vertexShader:Ot.sprite_vert,fragmentShader:Ot.sprite_frag},background:{uniforms:{uvTransform:{value:new Ft},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ot.background_vert,fragmentShader:Ot.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ft}},vertexShader:Ot.backgroundCube_vert,fragmentShader:Ot.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ot.cube_vert,fragmentShader:Ot.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ot.equirect_vert,fragmentShader:Ot.equirect_frag},distanceRGBA:{uniforms:Te([ht.common,ht.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ot.distanceRGBA_vert,fragmentShader:Ot.distanceRGBA_frag},shadow:{uniforms:Te([ht.lights,ht.fog,{color:{value:new Bt(0)},opacity:{value:1}}]),vertexShader:Ot.shadow_vert,fragmentShader:Ot.shadow_frag}};Qe.physical={uniforms:Te([Qe.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ft},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ft},clearcoatNormalScale:{value:new Rt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ft},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ft},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ft},sheen:{value:0},sheenColor:{value:new Bt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ft},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ft},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ft},transmissionSamplerSize:{value:new Rt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ft},attenuationDistance:{value:0},attenuationColor:{value:new Bt(0)},specularColor:{value:new Bt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ft},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ft},anisotropyVector:{value:new Rt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ft}}]),vertexShader:Ot.meshphysical_vert,fragmentShader:Ot.meshphysical_frag};const cs={r:0,b:0,g:0},In=new en,_f=new oe;function vf(i,t,e,n,s,r,o){const a=new Bt(0);let l=r===!0?0:1,c,h,d=null,u=0,m=null;function x(b){let S=b.isScene===!0?b.background:null;return S&&S.isTexture&&(S=(b.backgroundBlurriness>0?e:t).get(S)),S}function y(b){let S=!1;const L=x(b);L===null?f(a,l):L&&L.isColor&&(f(L,1),S=!0);const R=i.xr.getEnvironmentBlendMode();R==="additive"?n.buffers.color.setClear(0,0,0,1,o):R==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||S)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(b,S){const L=x(S);L&&(L.isCubeTexture||L.mapping===Ts)?(h===void 0&&(h=new Xt(new Ae(1,1,1),new An({name:"BackgroundCubeMaterial",uniforms:_i(Qe.backgroundCube.uniforms),vertexShader:Qe.backgroundCube.vertexShader,fragmentShader:Qe.backgroundCube.fragmentShader,side:Ue,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(R,v,w){this.matrixWorld.copyPosition(w.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),In.copy(S.backgroundRotation),In.x*=-1,In.y*=-1,In.z*=-1,L.isCubeTexture&&L.isRenderTargetTexture===!1&&(In.y*=-1,In.z*=-1),h.material.uniforms.envMap.value=L,h.material.uniforms.flipEnvMap.value=L.isCubeTexture&&L.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=S.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(_f.makeRotationFromEuler(In)),h.material.toneMapped=Kt.getTransfer(L.colorSpace)!==te,(d!==L||u!==L.version||m!==i.toneMapping)&&(h.material.needsUpdate=!0,d=L,u=L.version,m=i.toneMapping),h.layers.enableAll(),b.unshift(h,h.geometry,h.material,0,0,null)):L&&L.isTexture&&(c===void 0&&(c=new Xt(new vi(2,2),new An({name:"BackgroundMaterial",uniforms:_i(Qe.background.uniforms),vertexShader:Qe.background.vertexShader,fragmentShader:Qe.background.fragmentShader,side:Tn,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=L,c.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,c.material.toneMapped=Kt.getTransfer(L.colorSpace)!==te,L.matrixAutoUpdate===!0&&L.updateMatrix(),c.material.uniforms.uvTransform.value.copy(L.matrix),(d!==L||u!==L.version||m!==i.toneMapping)&&(c.material.needsUpdate=!0,d=L,u=L.version,m=i.toneMapping),c.layers.enableAll(),b.unshift(c,c.geometry,c.material,0,0,null))}function f(b,S){b.getRGB(cs,al(i)),n.buffers.color.setClear(cs.r,cs.g,cs.b,S,o)}function T(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(b,S=1){a.set(b),l=S,f(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(b){l=b,f(a,l)},render:y,addToRenderList:g,dispose:T}}function xf(i,t){const e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=u(null);let r=s,o=!1;function a(p,M,C,D,B){let z=!1;const V=d(D,C,M);r!==V&&(r=V,c(r.object)),z=m(p,D,C,B),z&&x(p,D,C,B),B!==null&&t.update(B,i.ELEMENT_ARRAY_BUFFER),(z||o)&&(o=!1,S(p,M,C,D),B!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function l(){return i.createVertexArray()}function c(p){return i.bindVertexArray(p)}function h(p){return i.deleteVertexArray(p)}function d(p,M,C){const D=C.wireframe===!0;let B=n[p.id];B===void 0&&(B={},n[p.id]=B);let z=B[M.id];z===void 0&&(z={},B[M.id]=z);let V=z[D];return V===void 0&&(V=u(l()),z[D]=V),V}function u(p){const M=[],C=[],D=[];for(let B=0;B<e;B++)M[B]=0,C[B]=0,D[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:M,enabledAttributes:C,attributeDivisors:D,object:p,attributes:{},index:null}}function m(p,M,C,D){const B=r.attributes,z=M.attributes;let V=0;const Z=C.getAttributes();for(const W in Z)if(Z[W].location>=0){const nt=B[W];let at=z[W];if(at===void 0&&(W==="instanceMatrix"&&p.instanceMatrix&&(at=p.instanceMatrix),W==="instanceColor"&&p.instanceColor&&(at=p.instanceColor)),nt===void 0||nt.attribute!==at||at&&nt.data!==at.data)return!0;V++}return r.attributesNum!==V||r.index!==D}function x(p,M,C,D){const B={},z=M.attributes;let V=0;const Z=C.getAttributes();for(const W in Z)if(Z[W].location>=0){let nt=z[W];nt===void 0&&(W==="instanceMatrix"&&p.instanceMatrix&&(nt=p.instanceMatrix),W==="instanceColor"&&p.instanceColor&&(nt=p.instanceColor));const at={};at.attribute=nt,nt&&nt.data&&(at.data=nt.data),B[W]=at,V++}r.attributes=B,r.attributesNum=V,r.index=D}function y(){const p=r.newAttributes;for(let M=0,C=p.length;M<C;M++)p[M]=0}function g(p){f(p,0)}function f(p,M){const C=r.newAttributes,D=r.enabledAttributes,B=r.attributeDivisors;C[p]=1,D[p]===0&&(i.enableVertexAttribArray(p),D[p]=1),B[p]!==M&&(i.vertexAttribDivisor(p,M),B[p]=M)}function T(){const p=r.newAttributes,M=r.enabledAttributes;for(let C=0,D=M.length;C<D;C++)M[C]!==p[C]&&(i.disableVertexAttribArray(C),M[C]=0)}function b(p,M,C,D,B,z,V){V===!0?i.vertexAttribIPointer(p,M,C,B,z):i.vertexAttribPointer(p,M,C,D,B,z)}function S(p,M,C,D){y();const B=D.attributes,z=C.getAttributes(),V=M.defaultAttributeValues;for(const Z in z){const W=z[Z];if(W.location>=0){let K=B[Z];if(K===void 0&&(Z==="instanceMatrix"&&p.instanceMatrix&&(K=p.instanceMatrix),Z==="instanceColor"&&p.instanceColor&&(K=p.instanceColor)),K!==void 0){const nt=K.normalized,at=K.itemSize,yt=t.get(K);if(yt===void 0)continue;const Ut=yt.buffer,q=yt.type,rt=yt.bytesPerElement,ut=q===i.INT||q===i.UNSIGNED_INT||K.gpuType===no;if(K.isInterleavedBufferAttribute){const ot=K.data,bt=ot.stride,Wt=K.offset;if(ot.isInstancedInterleavedBuffer){for(let Ct=0;Ct<W.locationSize;Ct++)f(W.location+Ct,ot.meshPerAttribute);p.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let Ct=0;Ct<W.locationSize;Ct++)g(W.location+Ct);i.bindBuffer(i.ARRAY_BUFFER,Ut);for(let Ct=0;Ct<W.locationSize;Ct++)b(W.location+Ct,at/W.locationSize,q,nt,bt*rt,(Wt+at/W.locationSize*Ct)*rt,ut)}else{if(K.isInstancedBufferAttribute){for(let ot=0;ot<W.locationSize;ot++)f(W.location+ot,K.meshPerAttribute);p.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=K.meshPerAttribute*K.count)}else for(let ot=0;ot<W.locationSize;ot++)g(W.location+ot);i.bindBuffer(i.ARRAY_BUFFER,Ut);for(let ot=0;ot<W.locationSize;ot++)b(W.location+ot,at/W.locationSize,q,nt,at*rt,at/W.locationSize*ot*rt,ut)}}else if(V!==void 0){const nt=V[Z];if(nt!==void 0)switch(nt.length){case 2:i.vertexAttrib2fv(W.location,nt);break;case 3:i.vertexAttrib3fv(W.location,nt);break;case 4:i.vertexAttrib4fv(W.location,nt);break;default:i.vertexAttrib1fv(W.location,nt)}}}}T()}function L(){w();for(const p in n){const M=n[p];for(const C in M){const D=M[C];for(const B in D)h(D[B].object),delete D[B];delete M[C]}delete n[p]}}function R(p){if(n[p.id]===void 0)return;const M=n[p.id];for(const C in M){const D=M[C];for(const B in D)h(D[B].object),delete D[B];delete M[C]}delete n[p.id]}function v(p){for(const M in n){const C=n[M];if(C[p.id]===void 0)continue;const D=C[p.id];for(const B in D)h(D[B].object),delete D[B];delete C[p.id]}}function w(){_(),o=!0,r!==s&&(r=s,c(r.object))}function _(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:w,resetDefaultState:_,dispose:L,releaseStatesOfGeometry:R,releaseStatesOfProgram:v,initAttributes:y,enableAttribute:g,disableUnusedAttributes:T}}function yf(i,t,e){let n;function s(c){n=c}function r(c,h){i.drawArrays(n,c,h),e.update(h,n,1)}function o(c,h,d){d!==0&&(i.drawArraysInstanced(n,c,h,d),e.update(h,n,d))}function a(c,h,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,d);let m=0;for(let x=0;x<d;x++)m+=h[x];e.update(m,n,1)}function l(c,h,d,u){if(d===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let x=0;x<c.length;x++)o(c[x],h[x],u[x]);else{m.multiDrawArraysInstancedWEBGL(n,c,0,h,0,u,0,d);let x=0;for(let y=0;y<d;y++)x+=h[y]*u[y];e.update(x,n,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function Mf(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){const v=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(v){return!(v!==Je&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(v){const w=v===Oi&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(v!==mn&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&v!==dn&&!w)}function l(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const d=e.logarithmicDepthBuffer===!0,u=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),m=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),y=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),f=i.getParameter(i.MAX_VERTEX_ATTRIBS),T=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),b=i.getParameter(i.MAX_VARYING_VECTORS),S=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),L=x>0,R=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reverseDepthBuffer:u,maxTextures:m,maxVertexTextures:x,maxTextureSize:y,maxCubemapSize:g,maxAttributes:f,maxVertexUniforms:T,maxVaryings:b,maxFragmentUniforms:S,vertexTextures:L,maxSamples:R}}function Sf(i){const t=this;let e=null,n=0,s=!1,r=!1;const o=new Fn,a=new Ft,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){const m=d.length!==0||u||n!==0||s;return s=u,n=d.length,m},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,u){e=h(d,u,0)},this.setState=function(d,u,m){const x=d.clippingPlanes,y=d.clipIntersection,g=d.clipShadows,f=i.get(d);if(!s||x===null||x.length===0||r&&!g)r?h(null):c();else{const T=r?0:n,b=T*4;let S=f.clippingState||null;l.value=S,S=h(x,u,b,m);for(let L=0;L!==b;++L)S[L]=e[L];f.clippingState=S,this.numIntersection=y?this.numPlanes:0,this.numPlanes+=T}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(d,u,m,x){const y=d!==null?d.length:0;let g=null;if(y!==0){if(g=l.value,x!==!0||g===null){const f=m+y*4,T=u.matrixWorldInverse;a.getNormalMatrix(T),(g===null||g.length<f)&&(g=new Float32Array(f));for(let b=0,S=m;b!==y;++b,S+=4)o.copy(d[b]).applyMatrix4(T,a),o.normal.toArray(g,S),g[S+3]=o.constant}l.value=g,l.needsUpdate=!0}return t.numPlanes=y,t.numIntersection=0,g}}function bf(i){let t=new WeakMap;function e(o,a){return a===Tr?o.mapping=di:a===Ar&&(o.mapping=fi),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===Tr||a===Ar)if(t.has(o)){const l=t.get(o).texture;return e(l,o.mapping)}else{const l=o.image;if(l&&l.height>0){const c=new ah(l.height);return c.fromEquirectangularTexture(i,o),t.set(o,c),o.addEventListener("dispose",s),e(c.texture,o.mapping)}else return null}}return o}function s(o){const a=o.target;a.removeEventListener("dispose",s);const l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}const oi=4,la=[.125,.215,.35,.446,.526,.582],kn=20,or=new gl,ca=new Bt;let ar=null,lr=0,cr=0,hr=!1;const On=(1+Math.sqrt(5))/2,si=1/On,ha=[new U(-On,si,0),new U(On,si,0),new U(-si,0,On),new U(si,0,On),new U(0,On,-si),new U(0,On,si),new U(-1,1,-1),new U(1,1,-1),new U(-1,1,1),new U(1,1,1)],Ef=new U;class ua{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,r={}){const{size:o=256,position:a=Ef}=r;ar=this._renderer.getRenderTarget(),lr=this._renderer.getActiveCubeFace(),cr=this._renderer.getActiveMipmapLevel(),hr=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);const l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(t,n,s,l,a),e>0&&this._blur(l,0,0,e),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=pa(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=fa(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(ar,lr,cr),this._renderer.xr.enabled=hr,t.scissorTest=!1,hs(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===di||t.mapping===fi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),ar=this._renderer.getRenderTarget(),lr=this._renderer.getActiveCubeFace(),cr=this._renderer.getActiveMipmapLevel(),hr=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:tn,minFilter:tn,generateMipmaps:!1,type:Oi,format:Je,colorSpace:gi,depthBuffer:!1},s=da(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=da(t,e,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Tf(r)),this._blurMaterial=Af(r,t,e)}return s}_compileMaterial(t){const e=new Xt(this._lodPlanes[0],t);this._renderer.compile(e,or)}_sceneToCubeUV(t,e,n,s,r){const l=new Be(90,1,e,n),c=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],d=this._renderer,u=d.autoClear,m=d.toneMapping;d.getClearColor(ca),d.toneMapping=En,d.autoClear=!1;const x=new hn({name:"PMREM.Background",side:Ue,depthWrite:!1,depthTest:!1}),y=new Xt(new Ae,x);let g=!1;const f=t.background;f?f.isColor&&(x.color.copy(f),t.background=null,g=!0):(x.color.copy(ca),g=!0);for(let T=0;T<6;T++){const b=T%3;b===0?(l.up.set(0,c[T],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+h[T],r.y,r.z)):b===1?(l.up.set(0,0,c[T]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+h[T],r.z)):(l.up.set(0,c[T],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+h[T]));const S=this._cubeSize;hs(s,b*S,T>2?S:0,S,S),d.setRenderTarget(s),g&&d.render(y,l),d.render(t,l)}y.geometry.dispose(),y.material.dispose(),d.toneMapping=m,d.autoClear=u,t.background=f}_textureToCubeUV(t,e){const n=this._renderer,s=t.mapping===di||t.mapping===fi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=pa()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=fa());const r=s?this._cubemapMaterial:this._equirectMaterial,o=new Xt(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;const l=this._cubeSize;hs(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(o,or)}_applyPMREM(t){const e=this._renderer,n=e.autoClear;e.autoClear=!1;const s=this._lodPlanes.length;for(let r=1;r<s;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=ha[(s-r-1)%ha.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,s,r){const o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",r),this._halfBlur(o,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,o,a){const l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,d=new Xt(this._lodPlanes[s],c),u=c.uniforms,m=this._sizeLods[n]-1,x=isFinite(r)?Math.PI/(2*m):2*Math.PI/(2*kn-1),y=r/x,g=isFinite(r)?1+Math.floor(h*y):kn;g>kn&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${kn}`);const f=[];let T=0;for(let v=0;v<kn;++v){const w=v/y,_=Math.exp(-w*w/2);f.push(_),v===0?T+=_:v<g&&(T+=2*_)}for(let v=0;v<f.length;v++)f[v]=f[v]/T;u.envMap.value=t.texture,u.samples.value=g,u.weights.value=f,u.latitudinal.value=o==="latitudinal",a&&(u.poleAxis.value=a);const{_lodMax:b}=this;u.dTheta.value=x,u.mipInt.value=b-n;const S=this._sizeLods[s],L=3*S*(s>b-oi?s-b+oi:0),R=4*(this._cubeSize-S);hs(e,L,R,3*S,2*S),l.setRenderTarget(e),l.render(d,or)}}function Tf(i){const t=[],e=[],n=[];let s=i;const r=i-oi+1+la.length;for(let o=0;o<r;o++){const a=Math.pow(2,s);e.push(a);let l=1/a;o>i-oi?l=la[o-i+oi-1]:o===0&&(l=0),n.push(l);const c=1/(a-2),h=-c,d=1+c,u=[h,h,d,h,d,d,h,h,d,d,h,d],m=6,x=6,y=3,g=2,f=1,T=new Float32Array(y*x*m),b=new Float32Array(g*x*m),S=new Float32Array(f*x*m);for(let R=0;R<m;R++){const v=R%3*2/3-1,w=R>2?0:-1,_=[v,w,0,v+2/3,w,0,v+2/3,w+1,0,v,w,0,v+2/3,w+1,0,v,w+1,0];T.set(_,y*x*R),b.set(u,g*x*R);const p=[R,R,R,R,R,R];S.set(p,f*x*R)}const L=new ke;L.setAttribute("position",new we(T,y)),L.setAttribute("uv",new we(b,g)),L.setAttribute("faceIndex",new we(S,f)),t.push(L),s>oi&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function da(i,t,e){const n=new Vn(i,t,e);return n.texture.mapping=Ts,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function hs(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function Af(i,t,e){const n=new Float32Array(kn),s=new U(0,1,0);return new An({name:"SphericalGaussianBlur",defines:{n:kn,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:xo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:bn,depthTest:!1,depthWrite:!1})}function fa(){return new An({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:xo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:bn,depthTest:!1,depthWrite:!1})}function pa(){return new An({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:xo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:bn,depthTest:!1,depthWrite:!1})}function xo(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function wf(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){const l=a.mapping,c=l===Tr||l===Ar,h=l===di||l===fi;if(c||h){let d=t.get(a);const u=d!==void 0?d.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==u)return e===null&&(e=new ua(i)),d=c?e.fromEquirectangular(a,d):e.fromCubemap(a,d),d.texture.pmremVersion=a.pmremVersion,t.set(a,d),d.texture;if(d!==void 0)return d.texture;{const m=a.image;return c&&m&&m.height>0||h&&m&&s(m)?(e===null&&(e=new ua(i)),d=c?e.fromEquirectangular(a):e.fromCubemap(a),d.texture.pmremVersion=a.pmremVersion,t.set(a,d),a.addEventListener("dispose",r),d.texture):null}}}return a}function s(a){let l=0;const c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){const l=a.target;l.removeEventListener("dispose",r);const c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function Rf(i){const t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){const s=e(n);return s===null&&Nn("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function Cf(i,t,e,n){const s={},r=new WeakMap;function o(d){const u=d.target;u.index!==null&&t.remove(u.index);for(const x in u.attributes)t.remove(u.attributes[x]);u.removeEventListener("dispose",o),delete s[u.id];const m=r.get(u);m&&(t.remove(m),r.delete(u)),n.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,e.memory.geometries--}function a(d,u){return s[u.id]===!0||(u.addEventListener("dispose",o),s[u.id]=!0,e.memory.geometries++),u}function l(d){const u=d.attributes;for(const m in u)t.update(u[m],i.ARRAY_BUFFER)}function c(d){const u=[],m=d.index,x=d.attributes.position;let y=0;if(m!==null){const T=m.array;y=m.version;for(let b=0,S=T.length;b<S;b+=3){const L=T[b+0],R=T[b+1],v=T[b+2];u.push(L,R,R,v,v,L)}}else if(x!==void 0){const T=x.array;y=x.version;for(let b=0,S=T.length/3-1;b<S;b+=3){const L=b+0,R=b+1,v=b+2;u.push(L,R,R,v,v,L)}}else return;const g=new(el(u)?ol:rl)(u,1);g.version=y;const f=r.get(d);f&&t.remove(f),r.set(d,g)}function h(d){const u=r.get(d);if(u){const m=d.index;m!==null&&u.version<m.version&&c(d)}else c(d);return r.get(d)}return{get:a,update:l,getWireframeAttribute:h}}function Pf(i,t,e){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,m){i.drawElements(n,m,r,u*o),e.update(m,n,1)}function c(u,m,x){x!==0&&(i.drawElementsInstanced(n,m,r,u*o,x),e.update(m,n,x))}function h(u,m,x){if(x===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,m,0,r,u,0,x);let g=0;for(let f=0;f<x;f++)g+=m[f];e.update(g,n,1)}function d(u,m,x,y){if(x===0)return;const g=t.get("WEBGL_multi_draw");if(g===null)for(let f=0;f<u.length;f++)c(u[f]/o,m[f],y[f]);else{g.multiDrawElementsInstancedWEBGL(n,m,0,r,u,0,y,0,x);let f=0;for(let T=0;T<x;T++)f+=m[T]*y[T];e.update(f,n,1)}}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function Lf(i){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(r/3);break;case i.LINES:e.lines+=a*(r/2);break;case i.LINE_STRIP:e.lines+=a*(r-1);break;case i.LINE_LOOP:e.lines+=a*r;break;case i.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function Df(i,t,e){const n=new WeakMap,s=new ce;function r(o,a,l){const c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0;let u=n.get(a);if(u===void 0||u.count!==d){let p=function(){w.dispose(),n.delete(a),a.removeEventListener("dispose",p)};var m=p;u!==void 0&&u.texture.dispose();const x=a.morphAttributes.position!==void 0,y=a.morphAttributes.normal!==void 0,g=a.morphAttributes.color!==void 0,f=a.morphAttributes.position||[],T=a.morphAttributes.normal||[],b=a.morphAttributes.color||[];let S=0;x===!0&&(S=1),y===!0&&(S=2),g===!0&&(S=3);let L=a.attributes.position.count*S,R=1;L>t.maxTextureSize&&(R=Math.ceil(L/t.maxTextureSize),L=t.maxTextureSize);const v=new Float32Array(L*R*4*d),w=new nl(v,L,R,d);w.type=dn,w.needsUpdate=!0;const _=S*4;for(let M=0;M<d;M++){const C=f[M],D=T[M],B=b[M],z=L*R*4*M;for(let V=0;V<C.count;V++){const Z=V*_;x===!0&&(s.fromBufferAttribute(C,V),v[z+Z+0]=s.x,v[z+Z+1]=s.y,v[z+Z+2]=s.z,v[z+Z+3]=0),y===!0&&(s.fromBufferAttribute(D,V),v[z+Z+4]=s.x,v[z+Z+5]=s.y,v[z+Z+6]=s.z,v[z+Z+7]=0),g===!0&&(s.fromBufferAttribute(B,V),v[z+Z+8]=s.x,v[z+Z+9]=s.y,v[z+Z+10]=s.z,v[z+Z+11]=B.itemSize===4?s.w:1)}}u={count:d,texture:w,size:new Rt(L,R)},n.set(a,u),a.addEventListener("dispose",p)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let x=0;for(let g=0;g<c.length;g++)x+=c[g];const y=a.morphTargetsRelative?1:1-x;l.getUniforms().setValue(i,"morphTargetBaseInfluence",y),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",u.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:r}}function If(i,t,e,n){let s=new WeakMap;function r(l){const c=n.render.frame,h=l.geometry,d=t.get(l,h);if(s.get(d)!==c&&(t.update(d),s.set(d,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),s.get(l)!==c&&(e.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,i.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){const u=l.skeleton;s.get(u)!==c&&(u.update(),s.set(u,c))}return d}function o(){s=new WeakMap}function a(l){const c=l.target;c.removeEventListener("dispose",a),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}const vl=new Re,ma=new ul(1,1),xl=new nl,yl=new Vc,Ml=new cl,ga=[],_a=[],va=new Float32Array(16),xa=new Float32Array(9),ya=new Float32Array(4);function yi(i,t,e){const n=i[0];if(n<=0||n>0)return i;const s=t*e;let r=ga[s];if(r===void 0&&(r=new Float32Array(s),ga[s]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(r,a)}return r}function pe(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function me(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function As(i,t){let e=_a[t];e===void 0&&(e=new Int32Array(t),_a[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function Uf(i,t){const e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function Nf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(pe(e,t))return;i.uniform2fv(this.addr,t),me(e,t)}}function Ff(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(pe(e,t))return;i.uniform3fv(this.addr,t),me(e,t)}}function Of(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(pe(e,t))return;i.uniform4fv(this.addr,t),me(e,t)}}function Bf(i,t){const e=this.cache,n=t.elements;if(n===void 0){if(pe(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),me(e,t)}else{if(pe(e,n))return;ya.set(n),i.uniformMatrix2fv(this.addr,!1,ya),me(e,n)}}function kf(i,t){const e=this.cache,n=t.elements;if(n===void 0){if(pe(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),me(e,t)}else{if(pe(e,n))return;xa.set(n),i.uniformMatrix3fv(this.addr,!1,xa),me(e,n)}}function zf(i,t){const e=this.cache,n=t.elements;if(n===void 0){if(pe(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),me(e,t)}else{if(pe(e,n))return;va.set(n),i.uniformMatrix4fv(this.addr,!1,va),me(e,n)}}function Gf(i,t){const e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function Hf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(pe(e,t))return;i.uniform2iv(this.addr,t),me(e,t)}}function Vf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(pe(e,t))return;i.uniform3iv(this.addr,t),me(e,t)}}function Wf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(pe(e,t))return;i.uniform4iv(this.addr,t),me(e,t)}}function Xf(i,t){const e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function qf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(pe(e,t))return;i.uniform2uiv(this.addr,t),me(e,t)}}function $f(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(pe(e,t))return;i.uniform3uiv(this.addr,t),me(e,t)}}function Yf(i,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(pe(e,t))return;i.uniform4uiv(this.addr,t),me(e,t)}}function Kf(i,t,e){const n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(ma.compareFunction=tl,r=ma):r=vl,e.setTexture2D(t||r,s)}function Zf(i,t,e){const n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||yl,s)}function Jf(i,t,e){const n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||Ml,s)}function jf(i,t,e){const n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||xl,s)}function Qf(i){switch(i){case 5126:return Uf;case 35664:return Nf;case 35665:return Ff;case 35666:return Of;case 35674:return Bf;case 35675:return kf;case 35676:return zf;case 5124:case 35670:return Gf;case 35667:case 35671:return Hf;case 35668:case 35672:return Vf;case 35669:case 35673:return Wf;case 5125:return Xf;case 36294:return qf;case 36295:return $f;case 36296:return Yf;case 35678:case 36198:case 36298:case 36306:case 35682:return Kf;case 35679:case 36299:case 36307:return Zf;case 35680:case 36300:case 36308:case 36293:return Jf;case 36289:case 36303:case 36311:case 36292:return jf}}function tp(i,t){i.uniform1fv(this.addr,t)}function ep(i,t){const e=yi(t,this.size,2);i.uniform2fv(this.addr,e)}function np(i,t){const e=yi(t,this.size,3);i.uniform3fv(this.addr,e)}function ip(i,t){const e=yi(t,this.size,4);i.uniform4fv(this.addr,e)}function sp(i,t){const e=yi(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function rp(i,t){const e=yi(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function op(i,t){const e=yi(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function ap(i,t){i.uniform1iv(this.addr,t)}function lp(i,t){i.uniform2iv(this.addr,t)}function cp(i,t){i.uniform3iv(this.addr,t)}function hp(i,t){i.uniform4iv(this.addr,t)}function up(i,t){i.uniform1uiv(this.addr,t)}function dp(i,t){i.uniform2uiv(this.addr,t)}function fp(i,t){i.uniform3uiv(this.addr,t)}function pp(i,t){i.uniform4uiv(this.addr,t)}function mp(i,t,e){const n=this.cache,s=t.length,r=As(e,s);pe(n,r)||(i.uniform1iv(this.addr,r),me(n,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||vl,r[o])}function gp(i,t,e){const n=this.cache,s=t.length,r=As(e,s);pe(n,r)||(i.uniform1iv(this.addr,r),me(n,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||yl,r[o])}function _p(i,t,e){const n=this.cache,s=t.length,r=As(e,s);pe(n,r)||(i.uniform1iv(this.addr,r),me(n,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||Ml,r[o])}function vp(i,t,e){const n=this.cache,s=t.length,r=As(e,s);pe(n,r)||(i.uniform1iv(this.addr,r),me(n,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||xl,r[o])}function xp(i){switch(i){case 5126:return tp;case 35664:return ep;case 35665:return np;case 35666:return ip;case 35674:return sp;case 35675:return rp;case 35676:return op;case 5124:case 35670:return ap;case 35667:case 35671:return lp;case 35668:case 35672:return cp;case 35669:case 35673:return hp;case 5125:return up;case 36294:return dp;case 36295:return fp;case 36296:return pp;case 35678:case 36198:case 36298:case 36306:case 35682:return mp;case 35679:case 36299:case 36307:return gp;case 35680:case 36300:case 36308:case 36293:return _p;case 36289:case 36303:case 36311:case 36292:return vp}}class yp{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Qf(e.type)}}class Mp{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=xp(e.type)}}class Sp{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){const s=this.seq;for(let r=0,o=s.length;r!==o;++r){const a=s[r];a.setValue(t,e[a.id],n)}}}const ur=/(\w+)(\])?(\[|\.)?/g;function Ma(i,t){i.seq.push(t),i.map[t.id]=t}function bp(i,t,e){const n=i.name,s=n.length;for(ur.lastIndex=0;;){const r=ur.exec(n),o=ur.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){Ma(e,c===void 0?new yp(a,i,t):new Mp(a,i,t));break}else{let d=e.map[a];d===void 0&&(d=new Sp(a),Ma(e,d)),e=d}}}class xs{constructor(t,e){this.seq=[],this.map={};const n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){const r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);bp(r,o,this)}}setValue(t,e,n,s){const r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){const s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,o=e.length;r!==o;++r){const a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,s)}}static seqWithValue(t,e){const n=[];for(let s=0,r=t.length;s!==r;++s){const o=t[s];o.id in e&&n.push(o)}return n}}function Sa(i,t,e){const n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}const Ep=37297;let Tp=0;function Ap(i,t){const e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){const a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}const ba=new Ft;function wp(i){Kt._getMatrix(ba,Kt.workingColorSpace,i);const t=`mat3( ${ba.elements.map(e=>e.toFixed(4))} )`;switch(Kt.getTransfer(i)){case Ms:return[t,"LinearTransferOETF"];case te:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Ea(i,t,e){const n=i.getShaderParameter(t,i.COMPILE_STATUS),s=i.getShaderInfoLog(t).trim();if(n&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const o=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+Ap(i.getShaderSource(t),o)}else return s}function Rp(i,t){const e=wp(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function Cp(i,t){let e;switch(t){case gc:e="Linear";break;case _c:e="Reinhard";break;case vc:e="Cineon";break;case Ga:e="ACESFilmic";break;case yc:e="AgX";break;case Mc:e="Neutral";break;case xc:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const us=new U;function Pp(){Kt.getLuminanceCoefficients(us);const i=us.x.toFixed(4),t=us.y.toFixed(4),e=us.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Lp(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ci).join(`
`)}function Dp(i){const t=[];for(const e in i){const n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Ip(i,t){const e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const r=i.getActiveAttrib(t,s),o=r.name;let a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function Ci(i){return i!==""}function Ta(i,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Aa(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const Up=/^[ \t]*#include +<([\w\d./]+)>/gm;function to(i){return i.replace(Up,Fp)}const Np=new Map;function Fp(i,t){let e=Ot[t];if(e===void 0){const n=Np.get(t);if(n!==void 0)e=Ot[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return to(e)}const Op=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function wa(i){return i.replace(Op,Bp)}function Bp(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Ra(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function kp(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Ba?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===ka?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===cn&&(t="SHADOWMAP_TYPE_VSM"),t}function zp(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case di:case fi:t="ENVMAP_TYPE_CUBE";break;case Ts:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Gp(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case fi:t="ENVMAP_MODE_REFRACTION";break}return t}function Hp(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case za:t="ENVMAP_BLENDING_MULTIPLY";break;case pc:t="ENVMAP_BLENDING_MIX";break;case mc:t="ENVMAP_BLENDING_ADD";break}return t}function Vp(i){const t=i.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function Wp(i,t,e,n){const s=i.getContext(),r=e.defines;let o=e.vertexShader,a=e.fragmentShader;const l=kp(e),c=zp(e),h=Gp(e),d=Hp(e),u=Vp(e),m=Lp(e),x=Dp(r),y=s.createProgram();let g,f,T=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x].filter(Ci).join(`
`),g.length>0&&(g+=`
`),f=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x].filter(Ci).join(`
`),f.length>0&&(f+=`
`)):(g=[Ra(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ci).join(`
`),f=[Ra(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,x,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",u?"#define CUBEUV_TEXEL_WIDTH "+u.texelWidth:"",u?"#define CUBEUV_TEXEL_HEIGHT "+u.texelHeight:"",u?"#define CUBEUV_MAX_MIP "+u.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==En?"#define TONE_MAPPING":"",e.toneMapping!==En?Ot.tonemapping_pars_fragment:"",e.toneMapping!==En?Cp("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Ot.colorspace_pars_fragment,Rp("linearToOutputTexel",e.outputColorSpace),Pp(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Ci).join(`
`)),o=to(o),o=Ta(o,e),o=Aa(o,e),a=to(a),a=Ta(a,e),a=Aa(a,e),o=wa(o),a=wa(a),e.isRawShaderMaterial!==!0&&(T=`#version 300 es
`,g=[m,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,f=["#define varying in",e.glslVersion===zo?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===zo?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);const b=T+g+o,S=T+f+a,L=Sa(s,s.VERTEX_SHADER,b),R=Sa(s,s.FRAGMENT_SHADER,S);s.attachShader(y,L),s.attachShader(y,R),e.index0AttributeName!==void 0?s.bindAttribLocation(y,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(y,0,"position"),s.linkProgram(y);function v(M){if(i.debug.checkShaderErrors){const C=s.getProgramInfoLog(y).trim(),D=s.getShaderInfoLog(L).trim(),B=s.getShaderInfoLog(R).trim();let z=!0,V=!0;if(s.getProgramParameter(y,s.LINK_STATUS)===!1)if(z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,y,L,R);else{const Z=Ea(s,L,"vertex"),W=Ea(s,R,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(y,s.VALIDATE_STATUS)+`

Material Name: `+M.name+`
Material Type: `+M.type+`

Program Info Log: `+C+`
`+Z+`
`+W)}else C!==""?console.warn("THREE.WebGLProgram: Program Info Log:",C):(D===""||B==="")&&(V=!1);V&&(M.diagnostics={runnable:z,programLog:C,vertexShader:{log:D,prefix:g},fragmentShader:{log:B,prefix:f}})}s.deleteShader(L),s.deleteShader(R),w=new xs(s,y),_=Ip(s,y)}let w;this.getUniforms=function(){return w===void 0&&v(this),w};let _;this.getAttributes=function(){return _===void 0&&v(this),_};let p=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return p===!1&&(p=s.getProgramParameter(y,Ep)),p},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(y),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Tp++,this.cacheKey=t,this.usedTimes=1,this.program=y,this.vertexShader=L,this.fragmentShader=R,this}let Xp=0;class qp{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){const e=this.shaderCache;let n=e.get(t);return n===void 0&&(n=new $p(t),e.set(t,n)),n}}class $p{constructor(t){this.id=Xp++,this.code=t,this.usedTimes=0}}function Yp(i,t,e,n,s,r,o){const a=new il,l=new qp,c=new Set,h=[],d=s.logarithmicDepthBuffer,u=s.vertexTextures;let m=s.precision;const x={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function y(_){return c.add(_),_===0?"uv":`uv${_}`}function g(_,p,M,C,D){const B=C.fog,z=D.geometry,V=_.isMeshStandardMaterial?C.environment:null,Z=(_.isMeshStandardMaterial?e:t).get(_.envMap||V),W=Z&&Z.mapping===Ts?Z.image.height:null,K=x[_.type];_.precision!==null&&(m=s.getMaxPrecision(_.precision),m!==_.precision&&console.warn("THREE.WebGLProgram.getParameters:",_.precision,"not supported, using",m,"instead."));const nt=z.morphAttributes.position||z.morphAttributes.normal||z.morphAttributes.color,at=nt!==void 0?nt.length:0;let yt=0;z.morphAttributes.position!==void 0&&(yt=1),z.morphAttributes.normal!==void 0&&(yt=2),z.morphAttributes.color!==void 0&&(yt=3);let Ut,q,rt,ut;if(K){const jt=Qe[K];Ut=jt.vertexShader,q=jt.fragmentShader}else Ut=_.vertexShader,q=_.fragmentShader,l.update(_),rt=l.getVertexShaderID(_),ut=l.getFragmentShaderID(_);const ot=i.getRenderTarget(),bt=i.state.buffers.depth.getReversed(),Wt=D.isInstancedMesh===!0,Ct=D.isBatchedMesh===!0,se=!!_.map,ne=!!_.matcap,Ht=!!Z,I=!!_.aoMap,Ce=!!_.lightMap,Vt=!!_.bumpMap,kt=!!_.normalMap,Et=!!_.displacementMap,ee=!!_.emissiveMap,Tt=!!_.metalnessMap,P=!!_.roughnessMap,E=_.anisotropy>0,k=_.clearcoat>0,J=_.dispersion>0,et=_.iridescence>0,Y=_.sheen>0,Mt=_.transmission>0,lt=E&&!!_.anisotropyMap,gt=k&&!!_.clearcoatMap,zt=k&&!!_.clearcoatNormalMap,it=k&&!!_.clearcoatRoughnessMap,$=et&&!!_.iridescenceMap,_t=et&&!!_.iridescenceThicknessMap,St=Y&&!!_.sheenColorMap,ct=Y&&!!_.sheenRoughnessMap,Pt=!!_.specularMap,At=!!_.specularColorMap,$t=!!_.specularIntensityMap,N=Mt&&!!_.transmissionMap,dt=Mt&&!!_.thicknessMap,X=!!_.gradientMap,j=!!_.alphaMap,mt=_.alphaTest>0,pt=!!_.alphaHash,Nt=!!_.extensions;let ae=En;_.toneMapped&&(ot===null||ot.isXRRenderTarget===!0)&&(ae=i.toneMapping);const xe={shaderID:K,shaderType:_.type,shaderName:_.name,vertexShader:Ut,fragmentShader:q,defines:_.defines,customVertexShaderID:rt,customFragmentShaderID:ut,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:m,batching:Ct,batchingColor:Ct&&D._colorsTexture!==null,instancing:Wt,instancingColor:Wt&&D.instanceColor!==null,instancingMorph:Wt&&D.morphTexture!==null,supportsVertexTextures:u,outputColorSpace:ot===null?i.outputColorSpace:ot.isXRRenderTarget===!0?ot.texture.colorSpace:gi,alphaToCoverage:!!_.alphaToCoverage,map:se,matcap:ne,envMap:Ht,envMapMode:Ht&&Z.mapping,envMapCubeUVHeight:W,aoMap:I,lightMap:Ce,bumpMap:Vt,normalMap:kt,displacementMap:u&&Et,emissiveMap:ee,normalMapObjectSpace:kt&&_.normalMapType===Tc,normalMapTangentSpace:kt&&_.normalMapType===Qa,metalnessMap:Tt,roughnessMap:P,anisotropy:E,anisotropyMap:lt,clearcoat:k,clearcoatMap:gt,clearcoatNormalMap:zt,clearcoatRoughnessMap:it,dispersion:J,iridescence:et,iridescenceMap:$,iridescenceThicknessMap:_t,sheen:Y,sheenColorMap:St,sheenRoughnessMap:ct,specularMap:Pt,specularColorMap:At,specularIntensityMap:$t,transmission:Mt,transmissionMap:N,thicknessMap:dt,gradientMap:X,opaque:_.transparent===!1&&_.blending===ai&&_.alphaToCoverage===!1,alphaMap:j,alphaTest:mt,alphaHash:pt,combine:_.combine,mapUv:se&&y(_.map.channel),aoMapUv:I&&y(_.aoMap.channel),lightMapUv:Ce&&y(_.lightMap.channel),bumpMapUv:Vt&&y(_.bumpMap.channel),normalMapUv:kt&&y(_.normalMap.channel),displacementMapUv:Et&&y(_.displacementMap.channel),emissiveMapUv:ee&&y(_.emissiveMap.channel),metalnessMapUv:Tt&&y(_.metalnessMap.channel),roughnessMapUv:P&&y(_.roughnessMap.channel),anisotropyMapUv:lt&&y(_.anisotropyMap.channel),clearcoatMapUv:gt&&y(_.clearcoatMap.channel),clearcoatNormalMapUv:zt&&y(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:it&&y(_.clearcoatRoughnessMap.channel),iridescenceMapUv:$&&y(_.iridescenceMap.channel),iridescenceThicknessMapUv:_t&&y(_.iridescenceThicknessMap.channel),sheenColorMapUv:St&&y(_.sheenColorMap.channel),sheenRoughnessMapUv:ct&&y(_.sheenRoughnessMap.channel),specularMapUv:Pt&&y(_.specularMap.channel),specularColorMapUv:At&&y(_.specularColorMap.channel),specularIntensityMapUv:$t&&y(_.specularIntensityMap.channel),transmissionMapUv:N&&y(_.transmissionMap.channel),thicknessMapUv:dt&&y(_.thicknessMap.channel),alphaMapUv:j&&y(_.alphaMap.channel),vertexTangents:!!z.attributes.tangent&&(kt||E),vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!z.attributes.color&&z.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!z.attributes.uv&&(se||j),fog:!!B,useFog:_.fog===!0,fogExp2:!!B&&B.isFogExp2,flatShading:_.flatShading===!0,sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:bt,skinning:D.isSkinnedMesh===!0,morphTargets:z.morphAttributes.position!==void 0,morphNormals:z.morphAttributes.normal!==void 0,morphColors:z.morphAttributes.color!==void 0,morphTargetsCount:at,morphTextureStride:yt,numDirLights:p.directional.length,numPointLights:p.point.length,numSpotLights:p.spot.length,numSpotLightMaps:p.spotLightMap.length,numRectAreaLights:p.rectArea.length,numHemiLights:p.hemi.length,numDirLightShadows:p.directionalShadowMap.length,numPointLightShadows:p.pointShadowMap.length,numSpotLightShadows:p.spotShadowMap.length,numSpotLightShadowsWithMaps:p.numSpotLightShadowsWithMaps,numLightProbes:p.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:_.dithering,shadowMapEnabled:i.shadowMap.enabled&&M.length>0,shadowMapType:i.shadowMap.type,toneMapping:ae,decodeVideoTexture:se&&_.map.isVideoTexture===!0&&Kt.getTransfer(_.map.colorSpace)===te,decodeVideoTextureEmissive:ee&&_.emissiveMap.isVideoTexture===!0&&Kt.getTransfer(_.emissiveMap.colorSpace)===te,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===Ke,flipSided:_.side===Ue,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:Nt&&_.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Nt&&_.extensions.multiDraw===!0||Ct)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return xe.vertexUv1s=c.has(1),xe.vertexUv2s=c.has(2),xe.vertexUv3s=c.has(3),c.clear(),xe}function f(_){const p=[];if(_.shaderID?p.push(_.shaderID):(p.push(_.customVertexShaderID),p.push(_.customFragmentShaderID)),_.defines!==void 0)for(const M in _.defines)p.push(M),p.push(_.defines[M]);return _.isRawShaderMaterial===!1&&(T(p,_),b(p,_),p.push(i.outputColorSpace)),p.push(_.customProgramCacheKey),p.join()}function T(_,p){_.push(p.precision),_.push(p.outputColorSpace),_.push(p.envMapMode),_.push(p.envMapCubeUVHeight),_.push(p.mapUv),_.push(p.alphaMapUv),_.push(p.lightMapUv),_.push(p.aoMapUv),_.push(p.bumpMapUv),_.push(p.normalMapUv),_.push(p.displacementMapUv),_.push(p.emissiveMapUv),_.push(p.metalnessMapUv),_.push(p.roughnessMapUv),_.push(p.anisotropyMapUv),_.push(p.clearcoatMapUv),_.push(p.clearcoatNormalMapUv),_.push(p.clearcoatRoughnessMapUv),_.push(p.iridescenceMapUv),_.push(p.iridescenceThicknessMapUv),_.push(p.sheenColorMapUv),_.push(p.sheenRoughnessMapUv),_.push(p.specularMapUv),_.push(p.specularColorMapUv),_.push(p.specularIntensityMapUv),_.push(p.transmissionMapUv),_.push(p.thicknessMapUv),_.push(p.combine),_.push(p.fogExp2),_.push(p.sizeAttenuation),_.push(p.morphTargetsCount),_.push(p.morphAttributeCount),_.push(p.numDirLights),_.push(p.numPointLights),_.push(p.numSpotLights),_.push(p.numSpotLightMaps),_.push(p.numHemiLights),_.push(p.numRectAreaLights),_.push(p.numDirLightShadows),_.push(p.numPointLightShadows),_.push(p.numSpotLightShadows),_.push(p.numSpotLightShadowsWithMaps),_.push(p.numLightProbes),_.push(p.shadowMapType),_.push(p.toneMapping),_.push(p.numClippingPlanes),_.push(p.numClipIntersection),_.push(p.depthPacking)}function b(_,p){a.disableAll(),p.supportsVertexTextures&&a.enable(0),p.instancing&&a.enable(1),p.instancingColor&&a.enable(2),p.instancingMorph&&a.enable(3),p.matcap&&a.enable(4),p.envMap&&a.enable(5),p.normalMapObjectSpace&&a.enable(6),p.normalMapTangentSpace&&a.enable(7),p.clearcoat&&a.enable(8),p.iridescence&&a.enable(9),p.alphaTest&&a.enable(10),p.vertexColors&&a.enable(11),p.vertexAlphas&&a.enable(12),p.vertexUv1s&&a.enable(13),p.vertexUv2s&&a.enable(14),p.vertexUv3s&&a.enable(15),p.vertexTangents&&a.enable(16),p.anisotropy&&a.enable(17),p.alphaHash&&a.enable(18),p.batching&&a.enable(19),p.dispersion&&a.enable(20),p.batchingColor&&a.enable(21),_.push(a.mask),a.disableAll(),p.fog&&a.enable(0),p.useFog&&a.enable(1),p.flatShading&&a.enable(2),p.logarithmicDepthBuffer&&a.enable(3),p.reverseDepthBuffer&&a.enable(4),p.skinning&&a.enable(5),p.morphTargets&&a.enable(6),p.morphNormals&&a.enable(7),p.morphColors&&a.enable(8),p.premultipliedAlpha&&a.enable(9),p.shadowMapEnabled&&a.enable(10),p.doubleSided&&a.enable(11),p.flipSided&&a.enable(12),p.useDepthPacking&&a.enable(13),p.dithering&&a.enable(14),p.transmission&&a.enable(15),p.sheen&&a.enable(16),p.opaque&&a.enable(17),p.pointsUvs&&a.enable(18),p.decodeVideoTexture&&a.enable(19),p.decodeVideoTextureEmissive&&a.enable(20),p.alphaToCoverage&&a.enable(21),_.push(a.mask)}function S(_){const p=x[_.type];let M;if(p){const C=Qe[p];M=ih.clone(C.uniforms)}else M=_.uniforms;return M}function L(_,p){let M;for(let C=0,D=h.length;C<D;C++){const B=h[C];if(B.cacheKey===p){M=B,++M.usedTimes;break}}return M===void 0&&(M=new Wp(i,p,_,r),h.push(M)),M}function R(_){if(--_.usedTimes===0){const p=h.indexOf(_);h[p]=h[h.length-1],h.pop(),_.destroy()}}function v(_){l.remove(_)}function w(){l.dispose()}return{getParameters:g,getProgramCacheKey:f,getUniforms:S,acquireProgram:L,releaseProgram:R,releaseShaderCache:v,programs:h,dispose:w}}function Kp(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Zp(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Ca(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Pa(){const i=[];let t=0;const e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function o(d,u,m,x,y,g){let f=i[t];return f===void 0?(f={id:d.id,object:d,geometry:u,material:m,groupOrder:x,renderOrder:d.renderOrder,z:y,group:g},i[t]=f):(f.id=d.id,f.object=d,f.geometry=u,f.material=m,f.groupOrder=x,f.renderOrder=d.renderOrder,f.z=y,f.group=g),t++,f}function a(d,u,m,x,y,g){const f=o(d,u,m,x,y,g);m.transmission>0?n.push(f):m.transparent===!0?s.push(f):e.push(f)}function l(d,u,m,x,y,g){const f=o(d,u,m,x,y,g);m.transmission>0?n.unshift(f):m.transparent===!0?s.unshift(f):e.unshift(f)}function c(d,u){e.length>1&&e.sort(d||Zp),n.length>1&&n.sort(u||Ca),s.length>1&&s.sort(u||Ca)}function h(){for(let d=t,u=i.length;d<u;d++){const m=i[d];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:a,unshift:l,finish:h,sort:c}}function Jp(){let i=new WeakMap;function t(n,s){const r=i.get(n);let o;return r===void 0?(o=new Pa,i.set(n,[o])):s>=r.length?(o=new Pa,r.push(o)):o=r[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function jp(){const i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new U,color:new Bt};break;case"SpotLight":e={position:new U,direction:new U,color:new Bt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new U,color:new Bt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new U,skyColor:new Bt,groundColor:new Bt};break;case"RectAreaLight":e={color:new Bt,position:new U,halfWidth:new U,halfHeight:new U};break}return i[t.id]=e,e}}}function Qp(){const i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Rt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Rt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Rt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}let tm=0;function em(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function nm(i){const t=new jp,e=Qp(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new U);const s=new U,r=new oe,o=new oe;function a(c){let h=0,d=0,u=0;for(let _=0;_<9;_++)n.probe[_].set(0,0,0);let m=0,x=0,y=0,g=0,f=0,T=0,b=0,S=0,L=0,R=0,v=0;c.sort(em);for(let _=0,p=c.length;_<p;_++){const M=c[_],C=M.color,D=M.intensity,B=M.distance,z=M.shadow&&M.shadow.map?M.shadow.map.texture:null;if(M.isAmbientLight)h+=C.r*D,d+=C.g*D,u+=C.b*D;else if(M.isLightProbe){for(let V=0;V<9;V++)n.probe[V].addScaledVector(M.sh.coefficients[V],D);v++}else if(M.isDirectionalLight){const V=t.get(M);if(V.color.copy(M.color).multiplyScalar(M.intensity),M.castShadow){const Z=M.shadow,W=e.get(M);W.shadowIntensity=Z.intensity,W.shadowBias=Z.bias,W.shadowNormalBias=Z.normalBias,W.shadowRadius=Z.radius,W.shadowMapSize=Z.mapSize,n.directionalShadow[m]=W,n.directionalShadowMap[m]=z,n.directionalShadowMatrix[m]=M.shadow.matrix,T++}n.directional[m]=V,m++}else if(M.isSpotLight){const V=t.get(M);V.position.setFromMatrixPosition(M.matrixWorld),V.color.copy(C).multiplyScalar(D),V.distance=B,V.coneCos=Math.cos(M.angle),V.penumbraCos=Math.cos(M.angle*(1-M.penumbra)),V.decay=M.decay,n.spot[y]=V;const Z=M.shadow;if(M.map&&(n.spotLightMap[L]=M.map,L++,Z.updateMatrices(M),M.castShadow&&R++),n.spotLightMatrix[y]=Z.matrix,M.castShadow){const W=e.get(M);W.shadowIntensity=Z.intensity,W.shadowBias=Z.bias,W.shadowNormalBias=Z.normalBias,W.shadowRadius=Z.radius,W.shadowMapSize=Z.mapSize,n.spotShadow[y]=W,n.spotShadowMap[y]=z,S++}y++}else if(M.isRectAreaLight){const V=t.get(M);V.color.copy(C).multiplyScalar(D),V.halfWidth.set(M.width*.5,0,0),V.halfHeight.set(0,M.height*.5,0),n.rectArea[g]=V,g++}else if(M.isPointLight){const V=t.get(M);if(V.color.copy(M.color).multiplyScalar(M.intensity),V.distance=M.distance,V.decay=M.decay,M.castShadow){const Z=M.shadow,W=e.get(M);W.shadowIntensity=Z.intensity,W.shadowBias=Z.bias,W.shadowNormalBias=Z.normalBias,W.shadowRadius=Z.radius,W.shadowMapSize=Z.mapSize,W.shadowCameraNear=Z.camera.near,W.shadowCameraFar=Z.camera.far,n.pointShadow[x]=W,n.pointShadowMap[x]=z,n.pointShadowMatrix[x]=M.shadow.matrix,b++}n.point[x]=V,x++}else if(M.isHemisphereLight){const V=t.get(M);V.skyColor.copy(M.color).multiplyScalar(D),V.groundColor.copy(M.groundColor).multiplyScalar(D),n.hemi[f]=V,f++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ht.LTC_FLOAT_1,n.rectAreaLTC2=ht.LTC_FLOAT_2):(n.rectAreaLTC1=ht.LTC_HALF_1,n.rectAreaLTC2=ht.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;const w=n.hash;(w.directionalLength!==m||w.pointLength!==x||w.spotLength!==y||w.rectAreaLength!==g||w.hemiLength!==f||w.numDirectionalShadows!==T||w.numPointShadows!==b||w.numSpotShadows!==S||w.numSpotMaps!==L||w.numLightProbes!==v)&&(n.directional.length=m,n.spot.length=y,n.rectArea.length=g,n.point.length=x,n.hemi.length=f,n.directionalShadow.length=T,n.directionalShadowMap.length=T,n.pointShadow.length=b,n.pointShadowMap.length=b,n.spotShadow.length=S,n.spotShadowMap.length=S,n.directionalShadowMatrix.length=T,n.pointShadowMatrix.length=b,n.spotLightMatrix.length=S+L-R,n.spotLightMap.length=L,n.numSpotLightShadowsWithMaps=R,n.numLightProbes=v,w.directionalLength=m,w.pointLength=x,w.spotLength=y,w.rectAreaLength=g,w.hemiLength=f,w.numDirectionalShadows=T,w.numPointShadows=b,w.numSpotShadows=S,w.numSpotMaps=L,w.numLightProbes=v,n.version=tm++)}function l(c,h){let d=0,u=0,m=0,x=0,y=0;const g=h.matrixWorldInverse;for(let f=0,T=c.length;f<T;f++){const b=c[f];if(b.isDirectionalLight){const S=n.directional[d];S.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(g),d++}else if(b.isSpotLight){const S=n.spot[m];S.position.setFromMatrixPosition(b.matrixWorld),S.position.applyMatrix4(g),S.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(g),m++}else if(b.isRectAreaLight){const S=n.rectArea[x];S.position.setFromMatrixPosition(b.matrixWorld),S.position.applyMatrix4(g),o.identity(),r.copy(b.matrixWorld),r.premultiply(g),o.extractRotation(r),S.halfWidth.set(b.width*.5,0,0),S.halfHeight.set(0,b.height*.5,0),S.halfWidth.applyMatrix4(o),S.halfHeight.applyMatrix4(o),x++}else if(b.isPointLight){const S=n.point[u];S.position.setFromMatrixPosition(b.matrixWorld),S.position.applyMatrix4(g),u++}else if(b.isHemisphereLight){const S=n.hemi[y];S.direction.setFromMatrixPosition(b.matrixWorld),S.direction.transformDirection(g),y++}}}return{setup:a,setupView:l,state:n}}function La(i){const t=new nm(i),e=[],n=[];function s(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function l(h){t.setupView(e,h)}const c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function im(i){let t=new WeakMap;function e(s,r=0){const o=t.get(s);let a;return o===void 0?(a=new La(i),t.set(s,[a])):r>=o.length?(a=new La(i),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}const sm=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,rm=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function om(i,t,e){let n=new uo;const s=new Rt,r=new Rt,o=new ce,a=new wh({depthPacking:Ec}),l=new Rh,c={},h=e.maxTextureSize,d={[Tn]:Ue,[Ue]:Tn,[Ke]:Ke},u=new An({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Rt},radius:{value:4}},vertexShader:sm,fragmentShader:rm}),m=u.clone();m.defines.HORIZONTAL_PASS=1;const x=new ke;x.setAttribute("position",new we(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const y=new Xt(x,u),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Ba;let f=this.type;this.render=function(R,v,w){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||R.length===0)return;const _=i.getRenderTarget(),p=i.getActiveCubeFace(),M=i.getActiveMipmapLevel(),C=i.state;C.setBlending(bn),C.buffers.color.setClear(1,1,1,1),C.buffers.depth.setTest(!0),C.setScissorTest(!1);const D=f!==cn&&this.type===cn,B=f===cn&&this.type!==cn;for(let z=0,V=R.length;z<V;z++){const Z=R[z],W=Z.shadow;if(W===void 0){console.warn("THREE.WebGLShadowMap:",Z,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;s.copy(W.mapSize);const K=W.getFrameExtents();if(s.multiply(K),r.copy(W.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/K.x),s.x=r.x*K.x,W.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/K.y),s.y=r.y*K.y,W.mapSize.y=r.y)),W.map===null||D===!0||B===!0){const at=this.type!==cn?{minFilter:je,magFilter:je}:{};W.map!==null&&W.map.dispose(),W.map=new Vn(s.x,s.y,at),W.map.texture.name=Z.name+".shadowMap",W.camera.updateProjectionMatrix()}i.setRenderTarget(W.map),i.clear();const nt=W.getViewportCount();for(let at=0;at<nt;at++){const yt=W.getViewport(at);o.set(r.x*yt.x,r.y*yt.y,r.x*yt.z,r.y*yt.w),C.viewport(o),W.updateMatrices(Z,at),n=W.getFrustum(),S(v,w,W.camera,Z,this.type)}W.isPointLightShadow!==!0&&this.type===cn&&T(W,w),W.needsUpdate=!1}f=this.type,g.needsUpdate=!1,i.setRenderTarget(_,p,M)};function T(R,v){const w=t.update(y);u.defines.VSM_SAMPLES!==R.blurSamples&&(u.defines.VSM_SAMPLES=R.blurSamples,m.defines.VSM_SAMPLES=R.blurSamples,u.needsUpdate=!0,m.needsUpdate=!0),R.mapPass===null&&(R.mapPass=new Vn(s.x,s.y)),u.uniforms.shadow_pass.value=R.map.texture,u.uniforms.resolution.value=R.mapSize,u.uniforms.radius.value=R.radius,i.setRenderTarget(R.mapPass),i.clear(),i.renderBufferDirect(v,null,w,u,y,null),m.uniforms.shadow_pass.value=R.mapPass.texture,m.uniforms.resolution.value=R.mapSize,m.uniforms.radius.value=R.radius,i.setRenderTarget(R.map),i.clear(),i.renderBufferDirect(v,null,w,m,y,null)}function b(R,v,w,_){let p=null;const M=w.isPointLight===!0?R.customDistanceMaterial:R.customDepthMaterial;if(M!==void 0)p=M;else if(p=w.isPointLight===!0?l:a,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0){const C=p.uuid,D=v.uuid;let B=c[C];B===void 0&&(B={},c[C]=B);let z=B[D];z===void 0&&(z=p.clone(),B[D]=z,v.addEventListener("dispose",L)),p=z}if(p.visible=v.visible,p.wireframe=v.wireframe,_===cn?p.side=v.shadowSide!==null?v.shadowSide:v.side:p.side=v.shadowSide!==null?v.shadowSide:d[v.side],p.alphaMap=v.alphaMap,p.alphaTest=v.alphaTest,p.map=v.map,p.clipShadows=v.clipShadows,p.clippingPlanes=v.clippingPlanes,p.clipIntersection=v.clipIntersection,p.displacementMap=v.displacementMap,p.displacementScale=v.displacementScale,p.displacementBias=v.displacementBias,p.wireframeLinewidth=v.wireframeLinewidth,p.linewidth=v.linewidth,w.isPointLight===!0&&p.isMeshDistanceMaterial===!0){const C=i.properties.get(p);C.light=w}return p}function S(R,v,w,_,p){if(R.visible===!1)return;if(R.layers.test(v.layers)&&(R.isMesh||R.isLine||R.isPoints)&&(R.castShadow||R.receiveShadow&&p===cn)&&(!R.frustumCulled||n.intersectsObject(R))){R.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,R.matrixWorld);const D=t.update(R),B=R.material;if(Array.isArray(B)){const z=D.groups;for(let V=0,Z=z.length;V<Z;V++){const W=z[V],K=B[W.materialIndex];if(K&&K.visible){const nt=b(R,K,_,p);R.onBeforeShadow(i,R,v,w,D,nt,W),i.renderBufferDirect(w,null,D,nt,R,W),R.onAfterShadow(i,R,v,w,D,nt,W)}}}else if(B.visible){const z=b(R,B,_,p);R.onBeforeShadow(i,R,v,w,D,z,null),i.renderBufferDirect(w,null,D,z,R,null),R.onAfterShadow(i,R,v,w,D,z,null)}}const C=R.children;for(let D=0,B=C.length;D<B;D++)S(C[D],v,w,_,p)}function L(R){R.target.removeEventListener("dispose",L);for(const w in c){const _=c[w],p=R.target.uuid;p in _&&(_[p].dispose(),delete _[p])}}}const am={[vr]:xr,[yr]:br,[Mr]:Er,[ui]:Sr,[xr]:vr,[br]:yr,[Er]:Mr,[Sr]:ui};function lm(i,t){function e(){let N=!1;const dt=new ce;let X=null;const j=new ce(0,0,0,0);return{setMask:function(mt){X!==mt&&!N&&(i.colorMask(mt,mt,mt,mt),X=mt)},setLocked:function(mt){N=mt},setClear:function(mt,pt,Nt,ae,xe){xe===!0&&(mt*=ae,pt*=ae,Nt*=ae),dt.set(mt,pt,Nt,ae),j.equals(dt)===!1&&(i.clearColor(mt,pt,Nt,ae),j.copy(dt))},reset:function(){N=!1,X=null,j.set(-1,0,0,0)}}}function n(){let N=!1,dt=!1,X=null,j=null,mt=null;return{setReversed:function(pt){if(dt!==pt){const Nt=t.get("EXT_clip_control");dt?Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.ZERO_TO_ONE_EXT):Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.NEGATIVE_ONE_TO_ONE_EXT);const ae=mt;mt=null,this.setClear(ae)}dt=pt},getReversed:function(){return dt},setTest:function(pt){pt?ot(i.DEPTH_TEST):bt(i.DEPTH_TEST)},setMask:function(pt){X!==pt&&!N&&(i.depthMask(pt),X=pt)},setFunc:function(pt){if(dt&&(pt=am[pt]),j!==pt){switch(pt){case vr:i.depthFunc(i.NEVER);break;case xr:i.depthFunc(i.ALWAYS);break;case yr:i.depthFunc(i.LESS);break;case ui:i.depthFunc(i.LEQUAL);break;case Mr:i.depthFunc(i.EQUAL);break;case Sr:i.depthFunc(i.GEQUAL);break;case br:i.depthFunc(i.GREATER);break;case Er:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}j=pt}},setLocked:function(pt){N=pt},setClear:function(pt){mt!==pt&&(dt&&(pt=1-pt),i.clearDepth(pt),mt=pt)},reset:function(){N=!1,X=null,j=null,mt=null,dt=!1}}}function s(){let N=!1,dt=null,X=null,j=null,mt=null,pt=null,Nt=null,ae=null,xe=null;return{setTest:function(jt){N||(jt?ot(i.STENCIL_TEST):bt(i.STENCIL_TEST))},setMask:function(jt){dt!==jt&&!N&&(i.stencilMask(jt),dt=jt)},setFunc:function(jt,We,nn){(X!==jt||j!==We||mt!==nn)&&(i.stencilFunc(jt,We,nn),X=jt,j=We,mt=nn)},setOp:function(jt,We,nn){(pt!==jt||Nt!==We||ae!==nn)&&(i.stencilOp(jt,We,nn),pt=jt,Nt=We,ae=nn)},setLocked:function(jt){N=jt},setClear:function(jt){xe!==jt&&(i.clearStencil(jt),xe=jt)},reset:function(){N=!1,dt=null,X=null,j=null,mt=null,pt=null,Nt=null,ae=null,xe=null}}}const r=new e,o=new n,a=new s,l=new WeakMap,c=new WeakMap;let h={},d={},u=new WeakMap,m=[],x=null,y=!1,g=null,f=null,T=null,b=null,S=null,L=null,R=null,v=new Bt(0,0,0),w=0,_=!1,p=null,M=null,C=null,D=null,B=null;const z=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let V=!1,Z=0;const W=i.getParameter(i.VERSION);W.indexOf("WebGL")!==-1?(Z=parseFloat(/^WebGL (\d)/.exec(W)[1]),V=Z>=1):W.indexOf("OpenGL ES")!==-1&&(Z=parseFloat(/^OpenGL ES (\d)/.exec(W)[1]),V=Z>=2);let K=null,nt={};const at=i.getParameter(i.SCISSOR_BOX),yt=i.getParameter(i.VIEWPORT),Ut=new ce().fromArray(at),q=new ce().fromArray(yt);function rt(N,dt,X,j){const mt=new Uint8Array(4),pt=i.createTexture();i.bindTexture(N,pt),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Nt=0;Nt<X;Nt++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(dt,0,i.RGBA,1,1,j,0,i.RGBA,i.UNSIGNED_BYTE,mt):i.texImage2D(dt+Nt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,mt);return pt}const ut={};ut[i.TEXTURE_2D]=rt(i.TEXTURE_2D,i.TEXTURE_2D,1),ut[i.TEXTURE_CUBE_MAP]=rt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),ut[i.TEXTURE_2D_ARRAY]=rt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),ut[i.TEXTURE_3D]=rt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),ot(i.DEPTH_TEST),o.setFunc(ui),Vt(!1),kt(No),ot(i.CULL_FACE),I(bn);function ot(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function bt(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function Wt(N,dt){return d[N]!==dt?(i.bindFramebuffer(N,dt),d[N]=dt,N===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=dt),N===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=dt),!0):!1}function Ct(N,dt){let X=m,j=!1;if(N){X=u.get(dt),X===void 0&&(X=[],u.set(dt,X));const mt=N.textures;if(X.length!==mt.length||X[0]!==i.COLOR_ATTACHMENT0){for(let pt=0,Nt=mt.length;pt<Nt;pt++)X[pt]=i.COLOR_ATTACHMENT0+pt;X.length=mt.length,j=!0}}else X[0]!==i.BACK&&(X[0]=i.BACK,j=!0);j&&i.drawBuffers(X)}function se(N){return x!==N?(i.useProgram(N),x=N,!0):!1}const ne={[Bn]:i.FUNC_ADD,[Jl]:i.FUNC_SUBTRACT,[jl]:i.FUNC_REVERSE_SUBTRACT};ne[Ql]=i.MIN,ne[tc]=i.MAX;const Ht={[ec]:i.ZERO,[nc]:i.ONE,[ic]:i.SRC_COLOR,[gr]:i.SRC_ALPHA,[cc]:i.SRC_ALPHA_SATURATE,[ac]:i.DST_COLOR,[rc]:i.DST_ALPHA,[sc]:i.ONE_MINUS_SRC_COLOR,[_r]:i.ONE_MINUS_SRC_ALPHA,[lc]:i.ONE_MINUS_DST_COLOR,[oc]:i.ONE_MINUS_DST_ALPHA,[hc]:i.CONSTANT_COLOR,[uc]:i.ONE_MINUS_CONSTANT_COLOR,[dc]:i.CONSTANT_ALPHA,[fc]:i.ONE_MINUS_CONSTANT_ALPHA};function I(N,dt,X,j,mt,pt,Nt,ae,xe,jt){if(N===bn){y===!0&&(bt(i.BLEND),y=!1);return}if(y===!1&&(ot(i.BLEND),y=!0),N!==Zl){if(N!==g||jt!==_){if((f!==Bn||S!==Bn)&&(i.blendEquation(i.FUNC_ADD),f=Bn,S=Bn),jt)switch(N){case ai:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case mr:i.blendFunc(i.ONE,i.ONE);break;case Fo:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Oo:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}else switch(N){case ai:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case mr:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case Fo:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Oo:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}T=null,b=null,L=null,R=null,v.set(0,0,0),w=0,g=N,_=jt}return}mt=mt||dt,pt=pt||X,Nt=Nt||j,(dt!==f||mt!==S)&&(i.blendEquationSeparate(ne[dt],ne[mt]),f=dt,S=mt),(X!==T||j!==b||pt!==L||Nt!==R)&&(i.blendFuncSeparate(Ht[X],Ht[j],Ht[pt],Ht[Nt]),T=X,b=j,L=pt,R=Nt),(ae.equals(v)===!1||xe!==w)&&(i.blendColor(ae.r,ae.g,ae.b,xe),v.copy(ae),w=xe),g=N,_=!1}function Ce(N,dt){N.side===Ke?bt(i.CULL_FACE):ot(i.CULL_FACE);let X=N.side===Ue;dt&&(X=!X),Vt(X),N.blending===ai&&N.transparent===!1?I(bn):I(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);const j=N.stencilWrite;a.setTest(j),j&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),ee(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?ot(i.SAMPLE_ALPHA_TO_COVERAGE):bt(i.SAMPLE_ALPHA_TO_COVERAGE)}function Vt(N){p!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),p=N)}function kt(N){N!==Yl?(ot(i.CULL_FACE),N!==M&&(N===No?i.cullFace(i.BACK):N===Kl?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):bt(i.CULL_FACE),M=N}function Et(N){N!==C&&(V&&i.lineWidth(N),C=N)}function ee(N,dt,X){N?(ot(i.POLYGON_OFFSET_FILL),(D!==dt||B!==X)&&(i.polygonOffset(dt,X),D=dt,B=X)):bt(i.POLYGON_OFFSET_FILL)}function Tt(N){N?ot(i.SCISSOR_TEST):bt(i.SCISSOR_TEST)}function P(N){N===void 0&&(N=i.TEXTURE0+z-1),K!==N&&(i.activeTexture(N),K=N)}function E(N,dt,X){X===void 0&&(K===null?X=i.TEXTURE0+z-1:X=K);let j=nt[X];j===void 0&&(j={type:void 0,texture:void 0},nt[X]=j),(j.type!==N||j.texture!==dt)&&(K!==X&&(i.activeTexture(X),K=X),i.bindTexture(N,dt||ut[N]),j.type=N,j.texture=dt)}function k(){const N=nt[K];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function J(){try{i.compressedTexImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function et(){try{i.compressedTexImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Y(){try{i.texSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Mt(){try{i.texSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function lt(){try{i.compressedTexSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function gt(){try{i.compressedTexSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function zt(){try{i.texStorage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function it(){try{i.texStorage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function $(){try{i.texImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function _t(){try{i.texImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function St(N){Ut.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),Ut.copy(N))}function ct(N){q.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),q.copy(N))}function Pt(N,dt){let X=c.get(dt);X===void 0&&(X=new WeakMap,c.set(dt,X));let j=X.get(N);j===void 0&&(j=i.getUniformBlockIndex(dt,N.name),X.set(N,j))}function At(N,dt){const j=c.get(dt).get(N);l.get(dt)!==j&&(i.uniformBlockBinding(dt,j,N.__bindingPointIndex),l.set(dt,j))}function $t(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},K=null,nt={},d={},u=new WeakMap,m=[],x=null,y=!1,g=null,f=null,T=null,b=null,S=null,L=null,R=null,v=new Bt(0,0,0),w=0,_=!1,p=null,M=null,C=null,D=null,B=null,Ut.set(0,0,i.canvas.width,i.canvas.height),q.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:ot,disable:bt,bindFramebuffer:Wt,drawBuffers:Ct,useProgram:se,setBlending:I,setMaterial:Ce,setFlipSided:Vt,setCullFace:kt,setLineWidth:Et,setPolygonOffset:ee,setScissorTest:Tt,activeTexture:P,bindTexture:E,unbindTexture:k,compressedTexImage2D:J,compressedTexImage3D:et,texImage2D:$,texImage3D:_t,updateUBOMapping:Pt,uniformBlockBinding:At,texStorage2D:zt,texStorage3D:it,texSubImage2D:Y,texSubImage3D:Mt,compressedTexSubImage2D:lt,compressedTexSubImage3D:gt,scissor:St,viewport:ct,reset:$t}}function cm(i,t,e,n,s,r,o){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Rt,h=new WeakMap;let d;const u=new WeakMap;let m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function x(P,E){return m?new OffscreenCanvas(P,E):Es("canvas")}function y(P,E,k){let J=1;const et=Tt(P);if((et.width>k||et.height>k)&&(J=k/Math.max(et.width,et.height)),J<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){const Y=Math.floor(J*et.width),Mt=Math.floor(J*et.height);d===void 0&&(d=x(Y,Mt));const lt=E?x(Y,Mt):d;return lt.width=Y,lt.height=Mt,lt.getContext("2d").drawImage(P,0,0,Y,Mt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+et.width+"x"+et.height+") to ("+Y+"x"+Mt+")."),lt}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+et.width+"x"+et.height+")."),P;return P}function g(P){return P.generateMipmaps}function f(P){i.generateMipmap(P)}function T(P){return P.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?i.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function b(P,E,k,J,et=!1){if(P!==null){if(i[P]!==void 0)return i[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let Y=E;if(E===i.RED&&(k===i.FLOAT&&(Y=i.R32F),k===i.HALF_FLOAT&&(Y=i.R16F),k===i.UNSIGNED_BYTE&&(Y=i.R8)),E===i.RED_INTEGER&&(k===i.UNSIGNED_BYTE&&(Y=i.R8UI),k===i.UNSIGNED_SHORT&&(Y=i.R16UI),k===i.UNSIGNED_INT&&(Y=i.R32UI),k===i.BYTE&&(Y=i.R8I),k===i.SHORT&&(Y=i.R16I),k===i.INT&&(Y=i.R32I)),E===i.RG&&(k===i.FLOAT&&(Y=i.RG32F),k===i.HALF_FLOAT&&(Y=i.RG16F),k===i.UNSIGNED_BYTE&&(Y=i.RG8)),E===i.RG_INTEGER&&(k===i.UNSIGNED_BYTE&&(Y=i.RG8UI),k===i.UNSIGNED_SHORT&&(Y=i.RG16UI),k===i.UNSIGNED_INT&&(Y=i.RG32UI),k===i.BYTE&&(Y=i.RG8I),k===i.SHORT&&(Y=i.RG16I),k===i.INT&&(Y=i.RG32I)),E===i.RGB_INTEGER&&(k===i.UNSIGNED_BYTE&&(Y=i.RGB8UI),k===i.UNSIGNED_SHORT&&(Y=i.RGB16UI),k===i.UNSIGNED_INT&&(Y=i.RGB32UI),k===i.BYTE&&(Y=i.RGB8I),k===i.SHORT&&(Y=i.RGB16I),k===i.INT&&(Y=i.RGB32I)),E===i.RGBA_INTEGER&&(k===i.UNSIGNED_BYTE&&(Y=i.RGBA8UI),k===i.UNSIGNED_SHORT&&(Y=i.RGBA16UI),k===i.UNSIGNED_INT&&(Y=i.RGBA32UI),k===i.BYTE&&(Y=i.RGBA8I),k===i.SHORT&&(Y=i.RGBA16I),k===i.INT&&(Y=i.RGBA32I)),E===i.RGB&&k===i.UNSIGNED_INT_5_9_9_9_REV&&(Y=i.RGB9_E5),E===i.RGBA){const Mt=et?Ms:Kt.getTransfer(J);k===i.FLOAT&&(Y=i.RGBA32F),k===i.HALF_FLOAT&&(Y=i.RGBA16F),k===i.UNSIGNED_BYTE&&(Y=Mt===te?i.SRGB8_ALPHA8:i.RGBA8),k===i.UNSIGNED_SHORT_4_4_4_4&&(Y=i.RGBA4),k===i.UNSIGNED_SHORT_5_5_5_1&&(Y=i.RGB5_A1)}return(Y===i.R16F||Y===i.R32F||Y===i.RG16F||Y===i.RG32F||Y===i.RGBA16F||Y===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Y}function S(P,E){let k;return P?E===null||E===Hn||E===pi?k=i.DEPTH24_STENCIL8:E===dn?k=i.DEPTH32F_STENCIL8:E===Fi&&(k=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===Hn||E===pi?k=i.DEPTH_COMPONENT24:E===dn?k=i.DEPTH_COMPONENT32F:E===Fi&&(k=i.DEPTH_COMPONENT16),k}function L(P,E){return g(P)===!0||P.isFramebufferTexture&&P.minFilter!==je&&P.minFilter!==tn?Math.log2(Math.max(E.width,E.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?E.mipmaps.length:1}function R(P){const E=P.target;E.removeEventListener("dispose",R),w(E),E.isVideoTexture&&h.delete(E)}function v(P){const E=P.target;E.removeEventListener("dispose",v),p(E)}function w(P){const E=n.get(P);if(E.__webglInit===void 0)return;const k=P.source,J=u.get(k);if(J){const et=J[E.__cacheKey];et.usedTimes--,et.usedTimes===0&&_(P),Object.keys(J).length===0&&u.delete(k)}n.remove(P)}function _(P){const E=n.get(P);i.deleteTexture(E.__webglTexture);const k=P.source,J=u.get(k);delete J[E.__cacheKey],o.memory.textures--}function p(P){const E=n.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),n.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(E.__webglFramebuffer[J]))for(let et=0;et<E.__webglFramebuffer[J].length;et++)i.deleteFramebuffer(E.__webglFramebuffer[J][et]);else i.deleteFramebuffer(E.__webglFramebuffer[J]);E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer[J])}else{if(Array.isArray(E.__webglFramebuffer))for(let J=0;J<E.__webglFramebuffer.length;J++)i.deleteFramebuffer(E.__webglFramebuffer[J]);else i.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&i.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let J=0;J<E.__webglColorRenderbuffer.length;J++)E.__webglColorRenderbuffer[J]&&i.deleteRenderbuffer(E.__webglColorRenderbuffer[J]);E.__webglDepthRenderbuffer&&i.deleteRenderbuffer(E.__webglDepthRenderbuffer)}const k=P.textures;for(let J=0,et=k.length;J<et;J++){const Y=n.get(k[J]);Y.__webglTexture&&(i.deleteTexture(Y.__webglTexture),o.memory.textures--),n.remove(k[J])}n.remove(P)}let M=0;function C(){M=0}function D(){const P=M;return P>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+s.maxTextures),M+=1,P}function B(P){const E=[];return E.push(P.wrapS),E.push(P.wrapT),E.push(P.wrapR||0),E.push(P.magFilter),E.push(P.minFilter),E.push(P.anisotropy),E.push(P.internalFormat),E.push(P.format),E.push(P.type),E.push(P.generateMipmaps),E.push(P.premultiplyAlpha),E.push(P.flipY),E.push(P.unpackAlignment),E.push(P.colorSpace),E.join()}function z(P,E){const k=n.get(P);if(P.isVideoTexture&&Et(P),P.isRenderTargetTexture===!1&&P.version>0&&k.__version!==P.version){const J=P.image;if(J===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(J.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{q(k,P,E);return}}e.bindTexture(i.TEXTURE_2D,k.__webglTexture,i.TEXTURE0+E)}function V(P,E){const k=n.get(P);if(P.version>0&&k.__version!==P.version){q(k,P,E);return}e.bindTexture(i.TEXTURE_2D_ARRAY,k.__webglTexture,i.TEXTURE0+E)}function Z(P,E){const k=n.get(P);if(P.version>0&&k.__version!==P.version){q(k,P,E);return}e.bindTexture(i.TEXTURE_3D,k.__webglTexture,i.TEXTURE0+E)}function W(P,E){const k=n.get(P);if(P.version>0&&k.__version!==P.version){rt(k,P,E);return}e.bindTexture(i.TEXTURE_CUBE_MAP,k.__webglTexture,i.TEXTURE0+E)}const K={[Ni]:i.REPEAT,[zn]:i.CLAMP_TO_EDGE,[wr]:i.MIRRORED_REPEAT},nt={[je]:i.NEAREST,[Sc]:i.NEAREST_MIPMAP_NEAREST,[Wi]:i.NEAREST_MIPMAP_LINEAR,[tn]:i.LINEAR,[Ds]:i.LINEAR_MIPMAP_NEAREST,[Gn]:i.LINEAR_MIPMAP_LINEAR},at={[Ac]:i.NEVER,[Dc]:i.ALWAYS,[wc]:i.LESS,[tl]:i.LEQUAL,[Rc]:i.EQUAL,[Lc]:i.GEQUAL,[Cc]:i.GREATER,[Pc]:i.NOTEQUAL};function yt(P,E){if(E.type===dn&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===tn||E.magFilter===Ds||E.magFilter===Wi||E.magFilter===Gn||E.minFilter===tn||E.minFilter===Ds||E.minFilter===Wi||E.minFilter===Gn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(P,i.TEXTURE_WRAP_S,K[E.wrapS]),i.texParameteri(P,i.TEXTURE_WRAP_T,K[E.wrapT]),(P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY)&&i.texParameteri(P,i.TEXTURE_WRAP_R,K[E.wrapR]),i.texParameteri(P,i.TEXTURE_MAG_FILTER,nt[E.magFilter]),i.texParameteri(P,i.TEXTURE_MIN_FILTER,nt[E.minFilter]),E.compareFunction&&(i.texParameteri(P,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(P,i.TEXTURE_COMPARE_FUNC,at[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===je||E.minFilter!==Wi&&E.minFilter!==Gn||E.type===dn&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||n.get(E).__currentAnisotropy){const k=t.get("EXT_texture_filter_anisotropic");i.texParameterf(P,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,s.getMaxAnisotropy())),n.get(E).__currentAnisotropy=E.anisotropy}}}function Ut(P,E){let k=!1;P.__webglInit===void 0&&(P.__webglInit=!0,E.addEventListener("dispose",R));const J=E.source;let et=u.get(J);et===void 0&&(et={},u.set(J,et));const Y=B(E);if(Y!==P.__cacheKey){et[Y]===void 0&&(et[Y]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,k=!0),et[Y].usedTimes++;const Mt=et[P.__cacheKey];Mt!==void 0&&(et[P.__cacheKey].usedTimes--,Mt.usedTimes===0&&_(E)),P.__cacheKey=Y,P.__webglTexture=et[Y].texture}return k}function q(P,E,k){let J=i.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(J=i.TEXTURE_2D_ARRAY),E.isData3DTexture&&(J=i.TEXTURE_3D);const et=Ut(P,E),Y=E.source;e.bindTexture(J,P.__webglTexture,i.TEXTURE0+k);const Mt=n.get(Y);if(Y.version!==Mt.__version||et===!0){e.activeTexture(i.TEXTURE0+k);const lt=Kt.getPrimaries(Kt.workingColorSpace),gt=E.colorSpace===un?null:Kt.getPrimaries(E.colorSpace),zt=E.colorSpace===un||lt===gt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,zt);let it=y(E.image,!1,s.maxTextureSize);it=ee(E,it);const $=r.convert(E.format,E.colorSpace),_t=r.convert(E.type);let St=b(E.internalFormat,$,_t,E.colorSpace,E.isVideoTexture);yt(J,E);let ct;const Pt=E.mipmaps,At=E.isVideoTexture!==!0,$t=Mt.__version===void 0||et===!0,N=Y.dataReady,dt=L(E,it);if(E.isDepthTexture)St=S(E.format===mi,E.type),$t&&(At?e.texStorage2D(i.TEXTURE_2D,1,St,it.width,it.height):e.texImage2D(i.TEXTURE_2D,0,St,it.width,it.height,0,$,_t,null));else if(E.isDataTexture)if(Pt.length>0){At&&$t&&e.texStorage2D(i.TEXTURE_2D,dt,St,Pt[0].width,Pt[0].height);for(let X=0,j=Pt.length;X<j;X++)ct=Pt[X],At?N&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,ct.width,ct.height,$,_t,ct.data):e.texImage2D(i.TEXTURE_2D,X,St,ct.width,ct.height,0,$,_t,ct.data);E.generateMipmaps=!1}else At?($t&&e.texStorage2D(i.TEXTURE_2D,dt,St,it.width,it.height),N&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,it.width,it.height,$,_t,it.data)):e.texImage2D(i.TEXTURE_2D,0,St,it.width,it.height,0,$,_t,it.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){At&&$t&&e.texStorage3D(i.TEXTURE_2D_ARRAY,dt,St,Pt[0].width,Pt[0].height,it.depth);for(let X=0,j=Pt.length;X<j;X++)if(ct=Pt[X],E.format!==Je)if($!==null)if(At){if(N)if(E.layerUpdates.size>0){const mt=aa(ct.width,ct.height,E.format,E.type);for(const pt of E.layerUpdates){const Nt=ct.data.subarray(pt*mt/ct.data.BYTES_PER_ELEMENT,(pt+1)*mt/ct.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,pt,ct.width,ct.height,1,$,Nt)}E.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,0,ct.width,ct.height,it.depth,$,ct.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,X,St,ct.width,ct.height,it.depth,0,ct.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else At?N&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,0,ct.width,ct.height,it.depth,$,_t,ct.data):e.texImage3D(i.TEXTURE_2D_ARRAY,X,St,ct.width,ct.height,it.depth,0,$,_t,ct.data)}else{At&&$t&&e.texStorage2D(i.TEXTURE_2D,dt,St,Pt[0].width,Pt[0].height);for(let X=0,j=Pt.length;X<j;X++)ct=Pt[X],E.format!==Je?$!==null?At?N&&e.compressedTexSubImage2D(i.TEXTURE_2D,X,0,0,ct.width,ct.height,$,ct.data):e.compressedTexImage2D(i.TEXTURE_2D,X,St,ct.width,ct.height,0,ct.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):At?N&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,ct.width,ct.height,$,_t,ct.data):e.texImage2D(i.TEXTURE_2D,X,St,ct.width,ct.height,0,$,_t,ct.data)}else if(E.isDataArrayTexture)if(At){if($t&&e.texStorage3D(i.TEXTURE_2D_ARRAY,dt,St,it.width,it.height,it.depth),N)if(E.layerUpdates.size>0){const X=aa(it.width,it.height,E.format,E.type);for(const j of E.layerUpdates){const mt=it.data.subarray(j*X/it.data.BYTES_PER_ELEMENT,(j+1)*X/it.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,j,it.width,it.height,1,$,_t,mt)}E.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,it.width,it.height,it.depth,$,_t,it.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,St,it.width,it.height,it.depth,0,$,_t,it.data);else if(E.isData3DTexture)At?($t&&e.texStorage3D(i.TEXTURE_3D,dt,St,it.width,it.height,it.depth),N&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,it.width,it.height,it.depth,$,_t,it.data)):e.texImage3D(i.TEXTURE_3D,0,St,it.width,it.height,it.depth,0,$,_t,it.data);else if(E.isFramebufferTexture){if($t)if(At)e.texStorage2D(i.TEXTURE_2D,dt,St,it.width,it.height);else{let X=it.width,j=it.height;for(let mt=0;mt<dt;mt++)e.texImage2D(i.TEXTURE_2D,mt,St,X,j,0,$,_t,null),X>>=1,j>>=1}}else if(Pt.length>0){if(At&&$t){const X=Tt(Pt[0]);e.texStorage2D(i.TEXTURE_2D,dt,St,X.width,X.height)}for(let X=0,j=Pt.length;X<j;X++)ct=Pt[X],At?N&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,$,_t,ct):e.texImage2D(i.TEXTURE_2D,X,St,$,_t,ct);E.generateMipmaps=!1}else if(At){if($t){const X=Tt(it);e.texStorage2D(i.TEXTURE_2D,dt,St,X.width,X.height)}N&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,$,_t,it)}else e.texImage2D(i.TEXTURE_2D,0,St,$,_t,it);g(E)&&f(J),Mt.__version=Y.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function rt(P,E,k){if(E.image.length!==6)return;const J=Ut(P,E),et=E.source;e.bindTexture(i.TEXTURE_CUBE_MAP,P.__webglTexture,i.TEXTURE0+k);const Y=n.get(et);if(et.version!==Y.__version||J===!0){e.activeTexture(i.TEXTURE0+k);const Mt=Kt.getPrimaries(Kt.workingColorSpace),lt=E.colorSpace===un?null:Kt.getPrimaries(E.colorSpace),gt=E.colorSpace===un||Mt===lt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,gt);const zt=E.isCompressedTexture||E.image[0].isCompressedTexture,it=E.image[0]&&E.image[0].isDataTexture,$=[];for(let j=0;j<6;j++)!zt&&!it?$[j]=y(E.image[j],!0,s.maxCubemapSize):$[j]=it?E.image[j].image:E.image[j],$[j]=ee(E,$[j]);const _t=$[0],St=r.convert(E.format,E.colorSpace),ct=r.convert(E.type),Pt=b(E.internalFormat,St,ct,E.colorSpace),At=E.isVideoTexture!==!0,$t=Y.__version===void 0||J===!0,N=et.dataReady;let dt=L(E,_t);yt(i.TEXTURE_CUBE_MAP,E);let X;if(zt){At&&$t&&e.texStorage2D(i.TEXTURE_CUBE_MAP,dt,Pt,_t.width,_t.height);for(let j=0;j<6;j++){X=$[j].mipmaps;for(let mt=0;mt<X.length;mt++){const pt=X[mt];E.format!==Je?St!==null?At?N&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt,0,0,pt.width,pt.height,St,pt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt,Pt,pt.width,pt.height,0,pt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):At?N&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt,0,0,pt.width,pt.height,St,ct,pt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt,Pt,pt.width,pt.height,0,St,ct,pt.data)}}}else{if(X=E.mipmaps,At&&$t){X.length>0&&dt++;const j=Tt($[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,dt,Pt,j.width,j.height)}for(let j=0;j<6;j++)if(it){At?N&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,$[j].width,$[j].height,St,ct,$[j].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Pt,$[j].width,$[j].height,0,St,ct,$[j].data);for(let mt=0;mt<X.length;mt++){const Nt=X[mt].image[j].image;At?N&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt+1,0,0,Nt.width,Nt.height,St,ct,Nt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt+1,Pt,Nt.width,Nt.height,0,St,ct,Nt.data)}}else{At?N&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,St,ct,$[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Pt,St,ct,$[j]);for(let mt=0;mt<X.length;mt++){const pt=X[mt];At?N&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt+1,0,0,St,ct,pt.image[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,mt+1,Pt,St,ct,pt.image[j])}}}g(E)&&f(i.TEXTURE_CUBE_MAP),Y.__version=et.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function ut(P,E,k,J,et,Y){const Mt=r.convert(k.format,k.colorSpace),lt=r.convert(k.type),gt=b(k.internalFormat,Mt,lt,k.colorSpace),zt=n.get(E),it=n.get(k);if(it.__renderTarget=E,!zt.__hasExternalTextures){const $=Math.max(1,E.width>>Y),_t=Math.max(1,E.height>>Y);et===i.TEXTURE_3D||et===i.TEXTURE_2D_ARRAY?e.texImage3D(et,Y,gt,$,_t,E.depth,0,Mt,lt,null):e.texImage2D(et,Y,gt,$,_t,0,Mt,lt,null)}e.bindFramebuffer(i.FRAMEBUFFER,P),kt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,J,et,it.__webglTexture,0,Vt(E)):(et===i.TEXTURE_2D||et>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&et<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,J,et,it.__webglTexture,Y),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ot(P,E,k){if(i.bindRenderbuffer(i.RENDERBUFFER,P),E.depthBuffer){const J=E.depthTexture,et=J&&J.isDepthTexture?J.type:null,Y=S(E.stencilBuffer,et),Mt=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=Vt(E);kt(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,lt,Y,E.width,E.height):k?i.renderbufferStorageMultisample(i.RENDERBUFFER,lt,Y,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,Y,E.width,E.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Mt,i.RENDERBUFFER,P)}else{const J=E.textures;for(let et=0;et<J.length;et++){const Y=J[et],Mt=r.convert(Y.format,Y.colorSpace),lt=r.convert(Y.type),gt=b(Y.internalFormat,Mt,lt,Y.colorSpace),zt=Vt(E);k&&kt(E)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,zt,gt,E.width,E.height):kt(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,zt,gt,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,gt,E.width,E.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function bt(P,E){if(E&&E.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,P),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const J=n.get(E.depthTexture);J.__renderTarget=E,(!J.__webglTexture||E.depthTexture.image.width!==E.width||E.depthTexture.image.height!==E.height)&&(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),z(E.depthTexture,0);const et=J.__webglTexture,Y=Vt(E);if(E.depthTexture.format===li)kt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,et,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,et,0);else if(E.depthTexture.format===mi)kt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,et,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,et,0);else throw new Error("Unknown depthTexture format")}function Wt(P){const E=n.get(P),k=P.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==P.depthTexture){const J=P.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),J){const et=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,J.removeEventListener("dispose",et)};J.addEventListener("dispose",et),E.__depthDisposeCallback=et}E.__boundDepthTexture=J}if(P.depthTexture&&!E.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");bt(E.__webglFramebuffer,P)}else if(k){E.__webglDepthbuffer=[];for(let J=0;J<6;J++)if(e.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer[J]),E.__webglDepthbuffer[J]===void 0)E.__webglDepthbuffer[J]=i.createRenderbuffer(),ot(E.__webglDepthbuffer[J],P,!1);else{const et=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Y=E.__webglDepthbuffer[J];i.bindRenderbuffer(i.RENDERBUFFER,Y),i.framebufferRenderbuffer(i.FRAMEBUFFER,et,i.RENDERBUFFER,Y)}}else if(e.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=i.createRenderbuffer(),ot(E.__webglDepthbuffer,P,!1);else{const J=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,et=E.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,et),i.framebufferRenderbuffer(i.FRAMEBUFFER,J,i.RENDERBUFFER,et)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Ct(P,E,k){const J=n.get(P);E!==void 0&&ut(J.__webglFramebuffer,P,P.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),k!==void 0&&Wt(P)}function se(P){const E=P.texture,k=n.get(P),J=n.get(E);P.addEventListener("dispose",v);const et=P.textures,Y=P.isWebGLCubeRenderTarget===!0,Mt=et.length>1;if(Mt||(J.__webglTexture===void 0&&(J.__webglTexture=i.createTexture()),J.__version=E.version,o.memory.textures++),Y){k.__webglFramebuffer=[];for(let lt=0;lt<6;lt++)if(E.mipmaps&&E.mipmaps.length>0){k.__webglFramebuffer[lt]=[];for(let gt=0;gt<E.mipmaps.length;gt++)k.__webglFramebuffer[lt][gt]=i.createFramebuffer()}else k.__webglFramebuffer[lt]=i.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){k.__webglFramebuffer=[];for(let lt=0;lt<E.mipmaps.length;lt++)k.__webglFramebuffer[lt]=i.createFramebuffer()}else k.__webglFramebuffer=i.createFramebuffer();if(Mt)for(let lt=0,gt=et.length;lt<gt;lt++){const zt=n.get(et[lt]);zt.__webglTexture===void 0&&(zt.__webglTexture=i.createTexture(),o.memory.textures++)}if(P.samples>0&&kt(P)===!1){k.__webglMultisampledFramebuffer=i.createFramebuffer(),k.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let lt=0;lt<et.length;lt++){const gt=et[lt];k.__webglColorRenderbuffer[lt]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,k.__webglColorRenderbuffer[lt]);const zt=r.convert(gt.format,gt.colorSpace),it=r.convert(gt.type),$=b(gt.internalFormat,zt,it,gt.colorSpace,P.isXRRenderTarget===!0),_t=Vt(P);i.renderbufferStorageMultisample(i.RENDERBUFFER,_t,$,P.width,P.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+lt,i.RENDERBUFFER,k.__webglColorRenderbuffer[lt])}i.bindRenderbuffer(i.RENDERBUFFER,null),P.depthBuffer&&(k.__webglDepthRenderbuffer=i.createRenderbuffer(),ot(k.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Y){e.bindTexture(i.TEXTURE_CUBE_MAP,J.__webglTexture),yt(i.TEXTURE_CUBE_MAP,E);for(let lt=0;lt<6;lt++)if(E.mipmaps&&E.mipmaps.length>0)for(let gt=0;gt<E.mipmaps.length;gt++)ut(k.__webglFramebuffer[lt][gt],P,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,gt);else ut(k.__webglFramebuffer[lt],P,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,0);g(E)&&f(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Mt){for(let lt=0,gt=et.length;lt<gt;lt++){const zt=et[lt],it=n.get(zt);e.bindTexture(i.TEXTURE_2D,it.__webglTexture),yt(i.TEXTURE_2D,zt),ut(k.__webglFramebuffer,P,zt,i.COLOR_ATTACHMENT0+lt,i.TEXTURE_2D,0),g(zt)&&f(i.TEXTURE_2D)}e.unbindTexture()}else{let lt=i.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(lt=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(lt,J.__webglTexture),yt(lt,E),E.mipmaps&&E.mipmaps.length>0)for(let gt=0;gt<E.mipmaps.length;gt++)ut(k.__webglFramebuffer[gt],P,E,i.COLOR_ATTACHMENT0,lt,gt);else ut(k.__webglFramebuffer,P,E,i.COLOR_ATTACHMENT0,lt,0);g(E)&&f(lt),e.unbindTexture()}P.depthBuffer&&Wt(P)}function ne(P){const E=P.textures;for(let k=0,J=E.length;k<J;k++){const et=E[k];if(g(et)){const Y=T(P),Mt=n.get(et).__webglTexture;e.bindTexture(Y,Mt),f(Y),e.unbindTexture()}}}const Ht=[],I=[];function Ce(P){if(P.samples>0){if(kt(P)===!1){const E=P.textures,k=P.width,J=P.height;let et=i.COLOR_BUFFER_BIT;const Y=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Mt=n.get(P),lt=E.length>1;if(lt)for(let gt=0;gt<E.length;gt++)e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer);for(let gt=0;gt<E.length;gt++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(et|=i.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(et|=i.STENCIL_BUFFER_BIT)),lt){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Mt.__webglColorRenderbuffer[gt]);const zt=n.get(E[gt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,zt,0)}i.blitFramebuffer(0,0,k,J,0,0,k,J,et,i.NEAREST),l===!0&&(Ht.length=0,I.length=0,Ht.push(i.COLOR_ATTACHMENT0+gt),P.depthBuffer&&P.resolveDepthBuffer===!1&&(Ht.push(Y),I.push(Y),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,I)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Ht))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),lt)for(let gt=0;gt<E.length;gt++){e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,Mt.__webglColorRenderbuffer[gt]);const zt=n.get(E[gt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,zt,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&l){const E=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[E])}}}function Vt(P){return Math.min(s.maxSamples,P.samples)}function kt(P){const E=n.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Et(P){const E=o.render.frame;h.get(P)!==E&&(h.set(P,E),P.update())}function ee(P,E){const k=P.colorSpace,J=P.format,et=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||k!==gi&&k!==un&&(Kt.getTransfer(k)===te?(J!==Je||et!==mn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),E}function Tt(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=D,this.resetTextureUnits=C,this.setTexture2D=z,this.setTexture2DArray=V,this.setTexture3D=Z,this.setTextureCube=W,this.rebindTextures=Ct,this.setupRenderTarget=se,this.updateRenderTargetMipmap=ne,this.updateMultisampleRenderTarget=Ce,this.setupDepthRenderbuffer=Wt,this.setupFrameBufferTexture=ut,this.useMultisampledRTT=kt}function hm(i,t){function e(n,s=un){let r;const o=Kt.getTransfer(s);if(n===mn)return i.UNSIGNED_BYTE;if(n===io)return i.UNSIGNED_SHORT_4_4_4_4;if(n===so)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Xa)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Va)return i.BYTE;if(n===Wa)return i.SHORT;if(n===Fi)return i.UNSIGNED_SHORT;if(n===no)return i.INT;if(n===Hn)return i.UNSIGNED_INT;if(n===dn)return i.FLOAT;if(n===Oi)return i.HALF_FLOAT;if(n===qa)return i.ALPHA;if(n===$a)return i.RGB;if(n===Je)return i.RGBA;if(n===Ya)return i.LUMINANCE;if(n===Ka)return i.LUMINANCE_ALPHA;if(n===li)return i.DEPTH_COMPONENT;if(n===mi)return i.DEPTH_STENCIL;if(n===Za)return i.RED;if(n===ro)return i.RED_INTEGER;if(n===Ja)return i.RG;if(n===oo)return i.RG_INTEGER;if(n===ao)return i.RGBA_INTEGER;if(n===ps||n===ms||n===gs||n===_s)if(o===te)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===ps)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===ms)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===gs)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===_s)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===ps)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===ms)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===gs)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===_s)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Rr||n===Cr||n===Pr||n===Lr)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Rr)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Cr)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Pr)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Lr)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Dr||n===Ir||n===Ur)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Dr||n===Ir)return o===te?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Ur)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Nr||n===Fr||n===Or||n===Br||n===kr||n===zr||n===Gr||n===Hr||n===Vr||n===Wr||n===Xr||n===qr||n===$r||n===Yr)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Nr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Fr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Or)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Br)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===kr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===zr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Gr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Hr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Vr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Wr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Xr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===qr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===$r)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Yr)return o===te?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===vs||n===Kr||n===Zr)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===vs)return o===te?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Kr)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Zr)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===ja||n===Jr||n===jr||n===Qr)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===vs)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Jr)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===jr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Qr)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===pi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}const um=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,dm=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class fm{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){const s=new Re,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!==n.depthNear||e.depthFar!==n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,n=new An({vertexShader:um,fragmentShader:dm,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Xt(new vi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class pm extends xi{constructor(t,e){super();const n=this;let s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,d=null,u=null,m=null,x=null;const y=new fm,g=e.getContextAttributes();let f=null,T=null;const b=[],S=[],L=new Rt;let R=null;const v=new Be;v.viewport=new ce;const w=new Be;w.viewport=new ce;const _=[v,w],p=new Uh;let M=null,C=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(q){let rt=b[q];return rt===void 0&&(rt=new tr,b[q]=rt),rt.getTargetRaySpace()},this.getControllerGrip=function(q){let rt=b[q];return rt===void 0&&(rt=new tr,b[q]=rt),rt.getGripSpace()},this.getHand=function(q){let rt=b[q];return rt===void 0&&(rt=new tr,b[q]=rt),rt.getHandSpace()};function D(q){const rt=S.indexOf(q.inputSource);if(rt===-1)return;const ut=b[rt];ut!==void 0&&(ut.update(q.inputSource,q.frame,c||o),ut.dispatchEvent({type:q.type,data:q.inputSource}))}function B(){s.removeEventListener("select",D),s.removeEventListener("selectstart",D),s.removeEventListener("selectend",D),s.removeEventListener("squeeze",D),s.removeEventListener("squeezestart",D),s.removeEventListener("squeezeend",D),s.removeEventListener("end",B),s.removeEventListener("inputsourceschange",z);for(let q=0;q<b.length;q++){const rt=S[q];rt!==null&&(S[q]=null,b[q].disconnect(rt))}M=null,C=null,y.reset(),t.setRenderTarget(f),m=null,u=null,d=null,s=null,T=null,Ut.stop(),n.isPresenting=!1,t.setPixelRatio(R),t.setSize(L.width,L.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(q){r=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(q){a=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(q){c=q},this.getBaseLayer=function(){return u!==null?u:m},this.getBinding=function(){return d},this.getFrame=function(){return x},this.getSession=function(){return s},this.setSession=async function(q){if(s=q,s!==null){if(f=t.getRenderTarget(),s.addEventListener("select",D),s.addEventListener("selectstart",D),s.addEventListener("selectend",D),s.addEventListener("squeeze",D),s.addEventListener("squeezestart",D),s.addEventListener("squeezeend",D),s.addEventListener("end",B),s.addEventListener("inputsourceschange",z),g.xrCompatible!==!0&&await e.makeXRCompatible(),R=t.getPixelRatio(),t.getSize(L),typeof XRWebGLBinding<"u"&&"createProjectionLayer"in XRWebGLBinding.prototype){let ut=null,ot=null,bt=null;g.depth&&(bt=g.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,ut=g.stencil?mi:li,ot=g.stencil?pi:Hn);const Wt={colorFormat:e.RGBA8,depthFormat:bt,scaleFactor:r};d=new XRWebGLBinding(s,e),u=d.createProjectionLayer(Wt),s.updateRenderState({layers:[u]}),t.setPixelRatio(1),t.setSize(u.textureWidth,u.textureHeight,!1),T=new Vn(u.textureWidth,u.textureHeight,{format:Je,type:mn,depthTexture:new ul(u.textureWidth,u.textureHeight,ot,void 0,void 0,void 0,void 0,void 0,void 0,ut),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1})}else{const ut={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:r};m=new XRWebGLLayer(s,e,ut),s.updateRenderState({baseLayer:m}),t.setPixelRatio(1),t.setSize(m.framebufferWidth,m.framebufferHeight,!1),T=new Vn(m.framebufferWidth,m.framebufferHeight,{format:Je,type:mn,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil,resolveDepthBuffer:m.ignoreDepthValues===!1,resolveStencilBuffer:m.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Ut.setContext(s),Ut.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return y.getDepthTexture()};function z(q){for(let rt=0;rt<q.removed.length;rt++){const ut=q.removed[rt],ot=S.indexOf(ut);ot>=0&&(S[ot]=null,b[ot].disconnect(ut))}for(let rt=0;rt<q.added.length;rt++){const ut=q.added[rt];let ot=S.indexOf(ut);if(ot===-1){for(let Wt=0;Wt<b.length;Wt++)if(Wt>=S.length){S.push(ut),ot=Wt;break}else if(S[Wt]===null){S[Wt]=ut,ot=Wt;break}if(ot===-1)break}const bt=b[ot];bt&&bt.connect(ut)}}const V=new U,Z=new U;function W(q,rt,ut){V.setFromMatrixPosition(rt.matrixWorld),Z.setFromMatrixPosition(ut.matrixWorld);const ot=V.distanceTo(Z),bt=rt.projectionMatrix.elements,Wt=ut.projectionMatrix.elements,Ct=bt[14]/(bt[10]-1),se=bt[14]/(bt[10]+1),ne=(bt[9]+1)/bt[5],Ht=(bt[9]-1)/bt[5],I=(bt[8]-1)/bt[0],Ce=(Wt[8]+1)/Wt[0],Vt=Ct*I,kt=Ct*Ce,Et=ot/(-I+Ce),ee=Et*-I;if(rt.matrixWorld.decompose(q.position,q.quaternion,q.scale),q.translateX(ee),q.translateZ(Et),q.matrixWorld.compose(q.position,q.quaternion,q.scale),q.matrixWorldInverse.copy(q.matrixWorld).invert(),bt[10]===-1)q.projectionMatrix.copy(rt.projectionMatrix),q.projectionMatrixInverse.copy(rt.projectionMatrixInverse);else{const Tt=Ct+Et,P=se+Et,E=Vt-ee,k=kt+(ot-ee),J=ne*se/P*Tt,et=Ht*se/P*Tt;q.projectionMatrix.makePerspective(E,k,J,et,Tt,P),q.projectionMatrixInverse.copy(q.projectionMatrix).invert()}}function K(q,rt){rt===null?q.matrixWorld.copy(q.matrix):q.matrixWorld.multiplyMatrices(rt.matrixWorld,q.matrix),q.matrixWorldInverse.copy(q.matrixWorld).invert()}this.updateCamera=function(q){if(s===null)return;let rt=q.near,ut=q.far;y.texture!==null&&(y.depthNear>0&&(rt=y.depthNear),y.depthFar>0&&(ut=y.depthFar)),p.near=w.near=v.near=rt,p.far=w.far=v.far=ut,(M!==p.near||C!==p.far)&&(s.updateRenderState({depthNear:p.near,depthFar:p.far}),M=p.near,C=p.far),v.layers.mask=q.layers.mask|2,w.layers.mask=q.layers.mask|4,p.layers.mask=v.layers.mask|w.layers.mask;const ot=q.parent,bt=p.cameras;K(p,ot);for(let Wt=0;Wt<bt.length;Wt++)K(bt[Wt],ot);bt.length===2?W(p,v,w):p.projectionMatrix.copy(v.projectionMatrix),nt(q,p,ot)};function nt(q,rt,ut){ut===null?q.matrix.copy(rt.matrixWorld):(q.matrix.copy(ut.matrixWorld),q.matrix.invert(),q.matrix.multiply(rt.matrixWorld)),q.matrix.decompose(q.position,q.quaternion,q.scale),q.updateMatrixWorld(!0),q.projectionMatrix.copy(rt.projectionMatrix),q.projectionMatrixInverse.copy(rt.projectionMatrixInverse),q.isPerspectiveCamera&&(q.fov=bs*2*Math.atan(1/q.projectionMatrix.elements[5]),q.zoom=1)}this.getCamera=function(){return p},this.getFoveation=function(){if(!(u===null&&m===null))return l},this.setFoveation=function(q){l=q,u!==null&&(u.fixedFoveation=q),m!==null&&m.fixedFoveation!==void 0&&(m.fixedFoveation=q)},this.hasDepthSensing=function(){return y.texture!==null},this.getDepthSensingMesh=function(){return y.getMesh(p)};let at=null;function yt(q,rt){if(h=rt.getViewerPose(c||o),x=rt,h!==null){const ut=h.views;m!==null&&(t.setRenderTargetFramebuffer(T,m.framebuffer),t.setRenderTarget(T));let ot=!1;ut.length!==p.cameras.length&&(p.cameras.length=0,ot=!0);for(let Ct=0;Ct<ut.length;Ct++){const se=ut[Ct];let ne=null;if(m!==null)ne=m.getViewport(se);else{const I=d.getViewSubImage(u,se);ne=I.viewport,Ct===0&&(t.setRenderTargetTextures(T,I.colorTexture,u.ignoreDepthValues?void 0:I.depthStencilTexture),t.setRenderTarget(T))}let Ht=_[Ct];Ht===void 0&&(Ht=new Be,Ht.layers.enable(Ct),Ht.viewport=new ce,_[Ct]=Ht),Ht.matrix.fromArray(se.transform.matrix),Ht.matrix.decompose(Ht.position,Ht.quaternion,Ht.scale),Ht.projectionMatrix.fromArray(se.projectionMatrix),Ht.projectionMatrixInverse.copy(Ht.projectionMatrix).invert(),Ht.viewport.set(ne.x,ne.y,ne.width,ne.height),Ct===0&&(p.matrix.copy(Ht.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale)),ot===!0&&p.cameras.push(Ht)}const bt=s.enabledFeatures;if(bt&&bt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&d){const Ct=d.getDepthInformation(ut[0]);Ct&&Ct.isValid&&Ct.texture&&y.init(t,Ct,s.renderState)}}for(let ut=0;ut<b.length;ut++){const ot=S[ut],bt=b[ut];ot!==null&&bt!==void 0&&bt.update(ot,rt,c||o)}at&&at(q,rt),rt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:rt}),x=null}const Ut=new _l;Ut.setAnimationLoop(yt),this.setAnimationLoop=function(q){at=q},this.dispose=function(){}}}const Un=new en,mm=new oe;function gm(i,t){function e(g,f){g.matrixAutoUpdate===!0&&g.updateMatrix(),f.value.copy(g.matrix)}function n(g,f){f.color.getRGB(g.fogColor.value,al(i)),f.isFog?(g.fogNear.value=f.near,g.fogFar.value=f.far):f.isFogExp2&&(g.fogDensity.value=f.density)}function s(g,f,T,b,S){f.isMeshBasicMaterial||f.isMeshLambertMaterial?r(g,f):f.isMeshToonMaterial?(r(g,f),d(g,f)):f.isMeshPhongMaterial?(r(g,f),h(g,f)):f.isMeshStandardMaterial?(r(g,f),u(g,f),f.isMeshPhysicalMaterial&&m(g,f,S)):f.isMeshMatcapMaterial?(r(g,f),x(g,f)):f.isMeshDepthMaterial?r(g,f):f.isMeshDistanceMaterial?(r(g,f),y(g,f)):f.isMeshNormalMaterial?r(g,f):f.isLineBasicMaterial?(o(g,f),f.isLineDashedMaterial&&a(g,f)):f.isPointsMaterial?l(g,f,T,b):f.isSpriteMaterial?c(g,f):f.isShadowMaterial?(g.color.value.copy(f.color),g.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(g,f){g.opacity.value=f.opacity,f.color&&g.diffuse.value.copy(f.color),f.emissive&&g.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(g.map.value=f.map,e(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,e(f.alphaMap,g.alphaMapTransform)),f.bumpMap&&(g.bumpMap.value=f.bumpMap,e(f.bumpMap,g.bumpMapTransform),g.bumpScale.value=f.bumpScale,f.side===Ue&&(g.bumpScale.value*=-1)),f.normalMap&&(g.normalMap.value=f.normalMap,e(f.normalMap,g.normalMapTransform),g.normalScale.value.copy(f.normalScale),f.side===Ue&&g.normalScale.value.negate()),f.displacementMap&&(g.displacementMap.value=f.displacementMap,e(f.displacementMap,g.displacementMapTransform),g.displacementScale.value=f.displacementScale,g.displacementBias.value=f.displacementBias),f.emissiveMap&&(g.emissiveMap.value=f.emissiveMap,e(f.emissiveMap,g.emissiveMapTransform)),f.specularMap&&(g.specularMap.value=f.specularMap,e(f.specularMap,g.specularMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest);const T=t.get(f),b=T.envMap,S=T.envMapRotation;b&&(g.envMap.value=b,Un.copy(S),Un.x*=-1,Un.y*=-1,Un.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(Un.y*=-1,Un.z*=-1),g.envMapRotation.value.setFromMatrix4(mm.makeRotationFromEuler(Un)),g.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=f.reflectivity,g.ior.value=f.ior,g.refractionRatio.value=f.refractionRatio),f.lightMap&&(g.lightMap.value=f.lightMap,g.lightMapIntensity.value=f.lightMapIntensity,e(f.lightMap,g.lightMapTransform)),f.aoMap&&(g.aoMap.value=f.aoMap,g.aoMapIntensity.value=f.aoMapIntensity,e(f.aoMap,g.aoMapTransform))}function o(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,f.map&&(g.map.value=f.map,e(f.map,g.mapTransform))}function a(g,f){g.dashSize.value=f.dashSize,g.totalSize.value=f.dashSize+f.gapSize,g.scale.value=f.scale}function l(g,f,T,b){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.size.value=f.size*T,g.scale.value=b*.5,f.map&&(g.map.value=f.map,e(f.map,g.uvTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,e(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function c(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.rotation.value=f.rotation,f.map&&(g.map.value=f.map,e(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,e(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function h(g,f){g.specular.value.copy(f.specular),g.shininess.value=Math.max(f.shininess,1e-4)}function d(g,f){f.gradientMap&&(g.gradientMap.value=f.gradientMap)}function u(g,f){g.metalness.value=f.metalness,f.metalnessMap&&(g.metalnessMap.value=f.metalnessMap,e(f.metalnessMap,g.metalnessMapTransform)),g.roughness.value=f.roughness,f.roughnessMap&&(g.roughnessMap.value=f.roughnessMap,e(f.roughnessMap,g.roughnessMapTransform)),f.envMap&&(g.envMapIntensity.value=f.envMapIntensity)}function m(g,f,T){g.ior.value=f.ior,f.sheen>0&&(g.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),g.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(g.sheenColorMap.value=f.sheenColorMap,e(f.sheenColorMap,g.sheenColorMapTransform)),f.sheenRoughnessMap&&(g.sheenRoughnessMap.value=f.sheenRoughnessMap,e(f.sheenRoughnessMap,g.sheenRoughnessMapTransform))),f.clearcoat>0&&(g.clearcoat.value=f.clearcoat,g.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(g.clearcoatMap.value=f.clearcoatMap,e(f.clearcoatMap,g.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,e(f.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(g.clearcoatNormalMap.value=f.clearcoatNormalMap,e(f.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===Ue&&g.clearcoatNormalScale.value.negate())),f.dispersion>0&&(g.dispersion.value=f.dispersion),f.iridescence>0&&(g.iridescence.value=f.iridescence,g.iridescenceIOR.value=f.iridescenceIOR,g.iridescenceThicknessMinimum.value=f.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=f.iridescenceThicknessRange[1],f.iridescenceMap&&(g.iridescenceMap.value=f.iridescenceMap,e(f.iridescenceMap,g.iridescenceMapTransform)),f.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=f.iridescenceThicknessMap,e(f.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),f.transmission>0&&(g.transmission.value=f.transmission,g.transmissionSamplerMap.value=T.texture,g.transmissionSamplerSize.value.set(T.width,T.height),f.transmissionMap&&(g.transmissionMap.value=f.transmissionMap,e(f.transmissionMap,g.transmissionMapTransform)),g.thickness.value=f.thickness,f.thicknessMap&&(g.thicknessMap.value=f.thicknessMap,e(f.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=f.attenuationDistance,g.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(g.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(g.anisotropyMap.value=f.anisotropyMap,e(f.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=f.specularIntensity,g.specularColor.value.copy(f.specularColor),f.specularColorMap&&(g.specularColorMap.value=f.specularColorMap,e(f.specularColorMap,g.specularColorMapTransform)),f.specularIntensityMap&&(g.specularIntensityMap.value=f.specularIntensityMap,e(f.specularIntensityMap,g.specularIntensityMapTransform))}function x(g,f){f.matcap&&(g.matcap.value=f.matcap)}function y(g,f){const T=t.get(f).light;g.referencePosition.value.setFromMatrixPosition(T.matrixWorld),g.nearDistance.value=T.shadow.camera.near,g.farDistance.value=T.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function _m(i,t,e,n){let s={},r={},o=[];const a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function l(T,b){const S=b.program;n.uniformBlockBinding(T,S)}function c(T,b){let S=s[T.id];S===void 0&&(x(T),S=h(T),s[T.id]=S,T.addEventListener("dispose",g));const L=b.program;n.updateUBOMapping(T,L);const R=t.render.frame;r[T.id]!==R&&(u(T),r[T.id]=R)}function h(T){const b=d();T.__bindingPointIndex=b;const S=i.createBuffer(),L=T.__size,R=T.usage;return i.bindBuffer(i.UNIFORM_BUFFER,S),i.bufferData(i.UNIFORM_BUFFER,L,R),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,b,S),S}function d(){for(let T=0;T<a;T++)if(o.indexOf(T)===-1)return o.push(T),T;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function u(T){const b=s[T.id],S=T.uniforms,L=T.__cache;i.bindBuffer(i.UNIFORM_BUFFER,b);for(let R=0,v=S.length;R<v;R++){const w=Array.isArray(S[R])?S[R]:[S[R]];for(let _=0,p=w.length;_<p;_++){const M=w[_];if(m(M,R,_,L)===!0){const C=M.__offset,D=Array.isArray(M.value)?M.value:[M.value];let B=0;for(let z=0;z<D.length;z++){const V=D[z],Z=y(V);typeof V=="number"||typeof V=="boolean"?(M.__data[0]=V,i.bufferSubData(i.UNIFORM_BUFFER,C+B,M.__data)):V.isMatrix3?(M.__data[0]=V.elements[0],M.__data[1]=V.elements[1],M.__data[2]=V.elements[2],M.__data[3]=0,M.__data[4]=V.elements[3],M.__data[5]=V.elements[4],M.__data[6]=V.elements[5],M.__data[7]=0,M.__data[8]=V.elements[6],M.__data[9]=V.elements[7],M.__data[10]=V.elements[8],M.__data[11]=0):(V.toArray(M.__data,B),B+=Z.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,C,M.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function m(T,b,S,L){const R=T.value,v=b+"_"+S;if(L[v]===void 0)return typeof R=="number"||typeof R=="boolean"?L[v]=R:L[v]=R.clone(),!0;{const w=L[v];if(typeof R=="number"||typeof R=="boolean"){if(w!==R)return L[v]=R,!0}else if(w.equals(R)===!1)return w.copy(R),!0}return!1}function x(T){const b=T.uniforms;let S=0;const L=16;for(let v=0,w=b.length;v<w;v++){const _=Array.isArray(b[v])?b[v]:[b[v]];for(let p=0,M=_.length;p<M;p++){const C=_[p],D=Array.isArray(C.value)?C.value:[C.value];for(let B=0,z=D.length;B<z;B++){const V=D[B],Z=y(V),W=S%L,K=W%Z.boundary,nt=W+K;S+=K,nt!==0&&L-nt<Z.storage&&(S+=L-nt),C.__data=new Float32Array(Z.storage/Float32Array.BYTES_PER_ELEMENT),C.__offset=S,S+=Z.storage}}}const R=S%L;return R>0&&(S+=L-R),T.__size=S,T.__cache={},this}function y(T){const b={boundary:0,storage:0};return typeof T=="number"||typeof T=="boolean"?(b.boundary=4,b.storage=4):T.isVector2?(b.boundary=8,b.storage=8):T.isVector3||T.isColor?(b.boundary=16,b.storage=12):T.isVector4?(b.boundary=16,b.storage=16):T.isMatrix3?(b.boundary=48,b.storage=48):T.isMatrix4?(b.boundary=64,b.storage=64):T.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",T),b}function g(T){const b=T.target;b.removeEventListener("dispose",g);const S=o.indexOf(b.__bindingPointIndex);o.splice(S,1),i.deleteBuffer(s[b.id]),delete s[b.id],delete r[b.id]}function f(){for(const T in s)i.deleteBuffer(s[T]);o=[],s={},r={}}return{bind:l,update:c,dispose:f}}class vm{constructor(t={}){const{canvas:e=Uc(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:u=!1}=t;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=o;const x=new Uint32Array(4),y=new Int32Array(4);let g=null,f=null;const T=[],b=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Ie,this.toneMapping=En,this.toneMappingExposure=1;const S=this;let L=!1,R=0,v=0,w=null,_=-1,p=null;const M=new ce,C=new ce;let D=null;const B=new Bt(0);let z=0,V=e.width,Z=e.height,W=1,K=null,nt=null;const at=new ce(0,0,V,Z),yt=new ce(0,0,V,Z);let Ut=!1;const q=new uo;let rt=!1,ut=!1;this.transmissionResolutionScale=1;const ot=new oe,bt=new oe,Wt=new U,Ct=new ce,se={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ne=!1;function Ht(){return w===null?W:1}let I=n;function Ce(A,F){return e.getContext(A,F)}try{const A={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${eo}`),e.addEventListener("webglcontextlost",j,!1),e.addEventListener("webglcontextrestored",mt,!1),e.addEventListener("webglcontextcreationerror",pt,!1),I===null){const F="webgl2";if(I=Ce(F,A),I===null)throw Ce(F)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(A){throw console.error("THREE.WebGLRenderer: "+A.message),A}let Vt,kt,Et,ee,Tt,P,E,k,J,et,Y,Mt,lt,gt,zt,it,$,_t,St,ct,Pt,At,$t,N;function dt(){Vt=new Rf(I),Vt.init(),At=new hm(I,Vt),kt=new Mf(I,Vt,t,At),Et=new lm(I,Vt),kt.reverseDepthBuffer&&u&&Et.buffers.depth.setReversed(!0),ee=new Lf(I),Tt=new Kp,P=new cm(I,Vt,Et,Tt,kt,At,ee),E=new bf(S),k=new wf(S),J=new Fh(I),$t=new xf(I,J),et=new Cf(I,J,ee,$t),Y=new If(I,et,J,ee),St=new Df(I,kt,P),it=new Sf(Tt),Mt=new Yp(S,E,k,Vt,kt,$t,it),lt=new gm(S,Tt),gt=new Jp,zt=new im(Vt),_t=new vf(S,E,k,Et,Y,m,l),$=new om(S,Y,kt),N=new _m(I,ee,kt,Et),ct=new yf(I,Vt,ee),Pt=new Pf(I,Vt,ee),ee.programs=Mt.programs,S.capabilities=kt,S.extensions=Vt,S.properties=Tt,S.renderLists=gt,S.shadowMap=$,S.state=Et,S.info=ee}dt();const X=new pm(S,I);this.xr=X,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){const A=Vt.get("WEBGL_lose_context");A&&A.loseContext()},this.forceContextRestore=function(){const A=Vt.get("WEBGL_lose_context");A&&A.restoreContext()},this.getPixelRatio=function(){return W},this.setPixelRatio=function(A){A!==void 0&&(W=A,this.setSize(V,Z,!1))},this.getSize=function(A){return A.set(V,Z)},this.setSize=function(A,F,G=!0){if(X.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}V=A,Z=F,e.width=Math.floor(A*W),e.height=Math.floor(F*W),G===!0&&(e.style.width=A+"px",e.style.height=F+"px"),this.setViewport(0,0,A,F)},this.getDrawingBufferSize=function(A){return A.set(V*W,Z*W).floor()},this.setDrawingBufferSize=function(A,F,G){V=A,Z=F,W=G,e.width=Math.floor(A*G),e.height=Math.floor(F*G),this.setViewport(0,0,A,F)},this.getCurrentViewport=function(A){return A.copy(M)},this.getViewport=function(A){return A.copy(at)},this.setViewport=function(A,F,G,H){A.isVector4?at.set(A.x,A.y,A.z,A.w):at.set(A,F,G,H),Et.viewport(M.copy(at).multiplyScalar(W).round())},this.getScissor=function(A){return A.copy(yt)},this.setScissor=function(A,F,G,H){A.isVector4?yt.set(A.x,A.y,A.z,A.w):yt.set(A,F,G,H),Et.scissor(C.copy(yt).multiplyScalar(W).round())},this.getScissorTest=function(){return Ut},this.setScissorTest=function(A){Et.setScissorTest(Ut=A)},this.setOpaqueSort=function(A){K=A},this.setTransparentSort=function(A){nt=A},this.getClearColor=function(A){return A.copy(_t.getClearColor())},this.setClearColor=function(){_t.setClearColor(...arguments)},this.getClearAlpha=function(){return _t.getClearAlpha()},this.setClearAlpha=function(){_t.setClearAlpha(...arguments)},this.clear=function(A=!0,F=!0,G=!0){let H=0;if(A){let O=!1;if(w!==null){const st=w.texture.format;O=st===ao||st===oo||st===ro}if(O){const st=w.texture.type,ft=st===mn||st===Hn||st===Fi||st===pi||st===io||st===so,vt=_t.getClearColor(),xt=_t.getClearAlpha(),Dt=vt.r,It=vt.g,wt=vt.b;ft?(x[0]=Dt,x[1]=It,x[2]=wt,x[3]=xt,I.clearBufferuiv(I.COLOR,0,x)):(y[0]=Dt,y[1]=It,y[2]=wt,y[3]=xt,I.clearBufferiv(I.COLOR,0,y))}else H|=I.COLOR_BUFFER_BIT}F&&(H|=I.DEPTH_BUFFER_BIT),G&&(H|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),I.clear(H)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",j,!1),e.removeEventListener("webglcontextrestored",mt,!1),e.removeEventListener("webglcontextcreationerror",pt,!1),_t.dispose(),gt.dispose(),zt.dispose(),Tt.dispose(),E.dispose(),k.dispose(),Y.dispose(),$t.dispose(),N.dispose(),Mt.dispose(),X.dispose(),X.removeEventListener("sessionstart",yo),X.removeEventListener("sessionend",Mo),wn.stop()};function j(A){A.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),L=!0}function mt(){console.log("THREE.WebGLRenderer: Context Restored."),L=!1;const A=ee.autoReset,F=$.enabled,G=$.autoUpdate,H=$.needsUpdate,O=$.type;dt(),ee.autoReset=A,$.enabled=F,$.autoUpdate=G,$.needsUpdate=H,$.type=O}function pt(A){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",A.statusMessage)}function Nt(A){const F=A.target;F.removeEventListener("dispose",Nt),ae(F)}function ae(A){xe(A),Tt.remove(A)}function xe(A){const F=Tt.get(A).programs;F!==void 0&&(F.forEach(function(G){Mt.releaseProgram(G)}),A.isShaderMaterial&&Mt.releaseShaderCache(A))}this.renderBufferDirect=function(A,F,G,H,O,st){F===null&&(F=se);const ft=O.isMesh&&O.matrixWorld.determinant()<0,vt=bl(A,F,G,H,O);Et.setMaterial(H,ft);let xt=G.index,Dt=1;if(H.wireframe===!0){if(xt=et.getWireframeAttribute(G),xt===void 0)return;Dt=2}const It=G.drawRange,wt=G.attributes.position;let qt=It.start*Dt,Zt=(It.start+It.count)*Dt;st!==null&&(qt=Math.max(qt,st.start*Dt),Zt=Math.min(Zt,(st.start+st.count)*Dt)),xt!==null?(qt=Math.max(qt,0),Zt=Math.min(Zt,xt.count)):wt!=null&&(qt=Math.max(qt,0),Zt=Math.min(Zt,wt.count));const he=Zt-qt;if(he<0||he===1/0)return;$t.setup(O,H,vt,G,xt);let le,Yt=ct;if(xt!==null&&(le=J.get(xt),Yt=Pt,Yt.setIndex(le)),O.isMesh)H.wireframe===!0?(Et.setLineWidth(H.wireframeLinewidth*Ht()),Yt.setMode(I.LINES)):Yt.setMode(I.TRIANGLES);else if(O.isLine){let Lt=H.linewidth;Lt===void 0&&(Lt=1),Et.setLineWidth(Lt*Ht()),O.isLineSegments?Yt.setMode(I.LINES):O.isLineLoop?Yt.setMode(I.LINE_LOOP):Yt.setMode(I.LINE_STRIP)}else O.isPoints?Yt.setMode(I.POINTS):O.isSprite&&Yt.setMode(I.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)Nn("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Yt.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Vt.get("WEBGL_multi_draw"))Yt.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const Lt=O._multiDrawStarts,_e=O._multiDrawCounts,Jt=O._multiDrawCount,Xe=xt?J.get(xt).bytesPerElement:1,Wn=Tt.get(H).currentProgram.getUniforms();for(let Ne=0;Ne<Jt;Ne++)Wn.setValue(I,"_gl_DrawID",Ne),Yt.render(Lt[Ne]/Xe,_e[Ne])}else if(O.isInstancedMesh)Yt.renderInstances(qt,he,O.count);else if(G.isInstancedBufferGeometry){const Lt=G._maxInstanceCount!==void 0?G._maxInstanceCount:1/0,_e=Math.min(G.instanceCount,Lt);Yt.renderInstances(qt,he,_e)}else Yt.render(qt,he)};function jt(A,F,G){A.transparent===!0&&A.side===Ke&&A.forceSinglePass===!1?(A.side=Ue,A.needsUpdate=!0,Vi(A,F,G),A.side=Tn,A.needsUpdate=!0,Vi(A,F,G),A.side=Ke):Vi(A,F,G)}this.compile=function(A,F,G=null){G===null&&(G=A),f=zt.get(G),f.init(F),b.push(f),G.traverseVisible(function(O){O.isLight&&O.layers.test(F.layers)&&(f.pushLight(O),O.castShadow&&f.pushShadow(O))}),A!==G&&A.traverseVisible(function(O){O.isLight&&O.layers.test(F.layers)&&(f.pushLight(O),O.castShadow&&f.pushShadow(O))}),f.setupLights();const H=new Set;return A.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const st=O.material;if(st)if(Array.isArray(st))for(let ft=0;ft<st.length;ft++){const vt=st[ft];jt(vt,G,O),H.add(vt)}else jt(st,G,O),H.add(st)}),f=b.pop(),H},this.compileAsync=function(A,F,G=null){const H=this.compile(A,F,G);return new Promise(O=>{function st(){if(H.forEach(function(ft){Tt.get(ft).currentProgram.isReady()&&H.delete(ft)}),H.size===0){O(A);return}setTimeout(st,10)}Vt.get("KHR_parallel_shader_compile")!==null?st():setTimeout(st,10)})};let We=null;function nn(A){We&&We(A)}function yo(){wn.stop()}function Mo(){wn.start()}const wn=new _l;wn.setAnimationLoop(nn),typeof self<"u"&&wn.setContext(self),this.setAnimationLoop=function(A){We=A,X.setAnimationLoop(A),A===null?wn.stop():wn.start()},X.addEventListener("sessionstart",yo),X.addEventListener("sessionend",Mo),this.render=function(A,F){if(F!==void 0&&F.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(L===!0)return;if(A.matrixWorldAutoUpdate===!0&&A.updateMatrixWorld(),F.parent===null&&F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),X.enabled===!0&&X.isPresenting===!0&&(X.cameraAutoUpdate===!0&&X.updateCamera(F),F=X.getCamera()),A.isScene===!0&&A.onBeforeRender(S,A,F,w),f=zt.get(A,b.length),f.init(F),b.push(f),bt.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),q.setFromProjectionMatrix(bt),ut=this.localClippingEnabled,rt=it.init(this.clippingPlanes,ut),g=gt.get(A,T.length),g.init(),T.push(g),X.enabled===!0&&X.isPresenting===!0){const st=S.xr.getDepthSensingMesh();st!==null&&ws(st,F,-1/0,S.sortObjects)}ws(A,F,0,S.sortObjects),g.finish(),S.sortObjects===!0&&g.sort(K,nt),ne=X.enabled===!1||X.isPresenting===!1||X.hasDepthSensing()===!1,ne&&_t.addToRenderList(g,A),this.info.render.frame++,rt===!0&&it.beginShadows();const G=f.state.shadowsArray;$.render(G,A,F),rt===!0&&it.endShadows(),this.info.autoReset===!0&&this.info.reset();const H=g.opaque,O=g.transmissive;if(f.setupLights(),F.isArrayCamera){const st=F.cameras;if(O.length>0)for(let ft=0,vt=st.length;ft<vt;ft++){const xt=st[ft];bo(H,O,A,xt)}ne&&_t.render(A);for(let ft=0,vt=st.length;ft<vt;ft++){const xt=st[ft];So(g,A,xt,xt.viewport)}}else O.length>0&&bo(H,O,A,F),ne&&_t.render(A),So(g,A,F);w!==null&&v===0&&(P.updateMultisampleRenderTarget(w),P.updateRenderTargetMipmap(w)),A.isScene===!0&&A.onAfterRender(S,A,F),$t.resetDefaultState(),_=-1,p=null,b.pop(),b.length>0?(f=b[b.length-1],rt===!0&&it.setGlobalState(S.clippingPlanes,f.state.camera)):f=null,T.pop(),T.length>0?g=T[T.length-1]:g=null};function ws(A,F,G,H){if(A.visible===!1)return;if(A.layers.test(F.layers)){if(A.isGroup)G=A.renderOrder;else if(A.isLOD)A.autoUpdate===!0&&A.update(F);else if(A.isLight)f.pushLight(A),A.castShadow&&f.pushShadow(A);else if(A.isSprite){if(!A.frustumCulled||q.intersectsSprite(A)){H&&Ct.setFromMatrixPosition(A.matrixWorld).applyMatrix4(bt);const ft=Y.update(A),vt=A.material;vt.visible&&g.push(A,ft,vt,G,Ct.z,null)}}else if((A.isMesh||A.isLine||A.isPoints)&&(!A.frustumCulled||q.intersectsObject(A))){const ft=Y.update(A),vt=A.material;if(H&&(A.boundingSphere!==void 0?(A.boundingSphere===null&&A.computeBoundingSphere(),Ct.copy(A.boundingSphere.center)):(ft.boundingSphere===null&&ft.computeBoundingSphere(),Ct.copy(ft.boundingSphere.center)),Ct.applyMatrix4(A.matrixWorld).applyMatrix4(bt)),Array.isArray(vt)){const xt=ft.groups;for(let Dt=0,It=xt.length;Dt<It;Dt++){const wt=xt[Dt],qt=vt[wt.materialIndex];qt&&qt.visible&&g.push(A,ft,qt,G,Ct.z,wt)}}else vt.visible&&g.push(A,ft,vt,G,Ct.z,null)}}const st=A.children;for(let ft=0,vt=st.length;ft<vt;ft++)ws(st[ft],F,G,H)}function So(A,F,G,H){const O=A.opaque,st=A.transmissive,ft=A.transparent;f.setupLightsView(G),rt===!0&&it.setGlobalState(S.clippingPlanes,G),H&&Et.viewport(M.copy(H)),O.length>0&&Hi(O,F,G),st.length>0&&Hi(st,F,G),ft.length>0&&Hi(ft,F,G),Et.buffers.depth.setTest(!0),Et.buffers.depth.setMask(!0),Et.buffers.color.setMask(!0),Et.setPolygonOffset(!1)}function bo(A,F,G,H){if((G.isScene===!0?G.overrideMaterial:null)!==null)return;f.state.transmissionRenderTarget[H.id]===void 0&&(f.state.transmissionRenderTarget[H.id]=new Vn(1,1,{generateMipmaps:!0,type:Vt.has("EXT_color_buffer_half_float")||Vt.has("EXT_color_buffer_float")?Oi:mn,minFilter:Gn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Kt.workingColorSpace}));const st=f.state.transmissionRenderTarget[H.id],ft=H.viewport||M;st.setSize(ft.z*S.transmissionResolutionScale,ft.w*S.transmissionResolutionScale);const vt=S.getRenderTarget();S.setRenderTarget(st),S.getClearColor(B),z=S.getClearAlpha(),z<1&&S.setClearColor(16777215,.5),S.clear(),ne&&_t.render(G);const xt=S.toneMapping;S.toneMapping=En;const Dt=H.viewport;if(H.viewport!==void 0&&(H.viewport=void 0),f.setupLightsView(H),rt===!0&&it.setGlobalState(S.clippingPlanes,H),Hi(A,G,H),P.updateMultisampleRenderTarget(st),P.updateRenderTargetMipmap(st),Vt.has("WEBGL_multisampled_render_to_texture")===!1){let It=!1;for(let wt=0,qt=F.length;wt<qt;wt++){const Zt=F[wt],he=Zt.object,le=Zt.geometry,Yt=Zt.material,Lt=Zt.group;if(Yt.side===Ke&&he.layers.test(H.layers)){const _e=Yt.side;Yt.side=Ue,Yt.needsUpdate=!0,Eo(he,G,H,le,Yt,Lt),Yt.side=_e,Yt.needsUpdate=!0,It=!0}}It===!0&&(P.updateMultisampleRenderTarget(st),P.updateRenderTargetMipmap(st))}S.setRenderTarget(vt),S.setClearColor(B,z),Dt!==void 0&&(H.viewport=Dt),S.toneMapping=xt}function Hi(A,F,G){const H=F.isScene===!0?F.overrideMaterial:null;for(let O=0,st=A.length;O<st;O++){const ft=A[O],vt=ft.object,xt=ft.geometry,Dt=H===null?ft.material:H,It=ft.group;vt.layers.test(G.layers)&&Eo(vt,F,G,xt,Dt,It)}}function Eo(A,F,G,H,O,st){A.onBeforeRender(S,F,G,H,O,st),A.modelViewMatrix.multiplyMatrices(G.matrixWorldInverse,A.matrixWorld),A.normalMatrix.getNormalMatrix(A.modelViewMatrix),O.onBeforeRender(S,F,G,H,A,st),O.transparent===!0&&O.side===Ke&&O.forceSinglePass===!1?(O.side=Ue,O.needsUpdate=!0,S.renderBufferDirect(G,F,H,O,A,st),O.side=Tn,O.needsUpdate=!0,S.renderBufferDirect(G,F,H,O,A,st),O.side=Ke):S.renderBufferDirect(G,F,H,O,A,st),A.onAfterRender(S,F,G,H,O,st)}function Vi(A,F,G){F.isScene!==!0&&(F=se);const H=Tt.get(A),O=f.state.lights,st=f.state.shadowsArray,ft=O.state.version,vt=Mt.getParameters(A,O.state,st,F,G),xt=Mt.getProgramCacheKey(vt);let Dt=H.programs;H.environment=A.isMeshStandardMaterial?F.environment:null,H.fog=F.fog,H.envMap=(A.isMeshStandardMaterial?k:E).get(A.envMap||H.environment),H.envMapRotation=H.environment!==null&&A.envMap===null?F.environmentRotation:A.envMapRotation,Dt===void 0&&(A.addEventListener("dispose",Nt),Dt=new Map,H.programs=Dt);let It=Dt.get(xt);if(It!==void 0){if(H.currentProgram===It&&H.lightsStateVersion===ft)return Ao(A,vt),It}else vt.uniforms=Mt.getUniforms(A),A.onBeforeCompile(vt,S),It=Mt.acquireProgram(vt,xt),Dt.set(xt,It),H.uniforms=vt.uniforms;const wt=H.uniforms;return(!A.isShaderMaterial&&!A.isRawShaderMaterial||A.clipping===!0)&&(wt.clippingPlanes=it.uniform),Ao(A,vt),H.needsLights=Tl(A),H.lightsStateVersion=ft,H.needsLights&&(wt.ambientLightColor.value=O.state.ambient,wt.lightProbe.value=O.state.probe,wt.directionalLights.value=O.state.directional,wt.directionalLightShadows.value=O.state.directionalShadow,wt.spotLights.value=O.state.spot,wt.spotLightShadows.value=O.state.spotShadow,wt.rectAreaLights.value=O.state.rectArea,wt.ltc_1.value=O.state.rectAreaLTC1,wt.ltc_2.value=O.state.rectAreaLTC2,wt.pointLights.value=O.state.point,wt.pointLightShadows.value=O.state.pointShadow,wt.hemisphereLights.value=O.state.hemi,wt.directionalShadowMap.value=O.state.directionalShadowMap,wt.directionalShadowMatrix.value=O.state.directionalShadowMatrix,wt.spotShadowMap.value=O.state.spotShadowMap,wt.spotLightMatrix.value=O.state.spotLightMatrix,wt.spotLightMap.value=O.state.spotLightMap,wt.pointShadowMap.value=O.state.pointShadowMap,wt.pointShadowMatrix.value=O.state.pointShadowMatrix),H.currentProgram=It,H.uniformsList=null,It}function To(A){if(A.uniformsList===null){const F=A.currentProgram.getUniforms();A.uniformsList=xs.seqWithValue(F.seq,A.uniforms)}return A.uniformsList}function Ao(A,F){const G=Tt.get(A);G.outputColorSpace=F.outputColorSpace,G.batching=F.batching,G.batchingColor=F.batchingColor,G.instancing=F.instancing,G.instancingColor=F.instancingColor,G.instancingMorph=F.instancingMorph,G.skinning=F.skinning,G.morphTargets=F.morphTargets,G.morphNormals=F.morphNormals,G.morphColors=F.morphColors,G.morphTargetsCount=F.morphTargetsCount,G.numClippingPlanes=F.numClippingPlanes,G.numIntersection=F.numClipIntersection,G.vertexAlphas=F.vertexAlphas,G.vertexTangents=F.vertexTangents,G.toneMapping=F.toneMapping}function bl(A,F,G,H,O){F.isScene!==!0&&(F=se),P.resetTextureUnits();const st=F.fog,ft=H.isMeshStandardMaterial?F.environment:null,vt=w===null?S.outputColorSpace:w.isXRRenderTarget===!0?w.texture.colorSpace:gi,xt=(H.isMeshStandardMaterial?k:E).get(H.envMap||ft),Dt=H.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,It=!!G.attributes.tangent&&(!!H.normalMap||H.anisotropy>0),wt=!!G.morphAttributes.position,qt=!!G.morphAttributes.normal,Zt=!!G.morphAttributes.color;let he=En;H.toneMapped&&(w===null||w.isXRRenderTarget===!0)&&(he=S.toneMapping);const le=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,Yt=le!==void 0?le.length:0,Lt=Tt.get(H),_e=f.state.lights;if(rt===!0&&(ut===!0||A!==p)){const be=A===p&&H.id===_;it.setState(H,A,be)}let Jt=!1;H.version===Lt.__version?(Lt.needsLights&&Lt.lightsStateVersion!==_e.state.version||Lt.outputColorSpace!==vt||O.isBatchedMesh&&Lt.batching===!1||!O.isBatchedMesh&&Lt.batching===!0||O.isBatchedMesh&&Lt.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&Lt.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&Lt.instancing===!1||!O.isInstancedMesh&&Lt.instancing===!0||O.isSkinnedMesh&&Lt.skinning===!1||!O.isSkinnedMesh&&Lt.skinning===!0||O.isInstancedMesh&&Lt.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&Lt.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&Lt.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&Lt.instancingMorph===!1&&O.morphTexture!==null||Lt.envMap!==xt||H.fog===!0&&Lt.fog!==st||Lt.numClippingPlanes!==void 0&&(Lt.numClippingPlanes!==it.numPlanes||Lt.numIntersection!==it.numIntersection)||Lt.vertexAlphas!==Dt||Lt.vertexTangents!==It||Lt.morphTargets!==wt||Lt.morphNormals!==qt||Lt.morphColors!==Zt||Lt.toneMapping!==he||Lt.morphTargetsCount!==Yt)&&(Jt=!0):(Jt=!0,Lt.__version=H.version);let Xe=Lt.currentProgram;Jt===!0&&(Xe=Vi(H,F,O));let Wn=!1,Ne=!1,Mi=!1;const ie=Xe.getUniforms(),ze=Lt.uniforms;if(Et.useProgram(Xe.program)&&(Wn=!0,Ne=!0,Mi=!0),H.id!==_&&(_=H.id,Ne=!0),Wn||p!==A){Et.buffers.depth.getReversed()?(ot.copy(A.projectionMatrix),Fc(ot),Oc(ot),ie.setValue(I,"projectionMatrix",ot)):ie.setValue(I,"projectionMatrix",A.projectionMatrix),ie.setValue(I,"viewMatrix",A.matrixWorldInverse);const Pe=ie.map.cameraPosition;Pe!==void 0&&Pe.setValue(I,Wt.setFromMatrixPosition(A.matrixWorld)),kt.logarithmicDepthBuffer&&ie.setValue(I,"logDepthBufFC",2/(Math.log(A.far+1)/Math.LN2)),(H.isMeshPhongMaterial||H.isMeshToonMaterial||H.isMeshLambertMaterial||H.isMeshBasicMaterial||H.isMeshStandardMaterial||H.isShaderMaterial)&&ie.setValue(I,"isOrthographic",A.isOrthographicCamera===!0),p!==A&&(p=A,Ne=!0,Mi=!0)}if(O.isSkinnedMesh){ie.setOptional(I,O,"bindMatrix"),ie.setOptional(I,O,"bindMatrixInverse");const be=O.skeleton;be&&(be.boneTexture===null&&be.computeBoneTexture(),ie.setValue(I,"boneTexture",be.boneTexture,P))}O.isBatchedMesh&&(ie.setOptional(I,O,"batchingTexture"),ie.setValue(I,"batchingTexture",O._matricesTexture,P),ie.setOptional(I,O,"batchingIdTexture"),ie.setValue(I,"batchingIdTexture",O._indirectTexture,P),ie.setOptional(I,O,"batchingColorTexture"),O._colorsTexture!==null&&ie.setValue(I,"batchingColorTexture",O._colorsTexture,P));const Ge=G.morphAttributes;if((Ge.position!==void 0||Ge.normal!==void 0||Ge.color!==void 0)&&St.update(O,G,Xe),(Ne||Lt.receiveShadow!==O.receiveShadow)&&(Lt.receiveShadow=O.receiveShadow,ie.setValue(I,"receiveShadow",O.receiveShadow)),H.isMeshGouraudMaterial&&H.envMap!==null&&(ze.envMap.value=xt,ze.flipEnvMap.value=xt.isCubeTexture&&xt.isRenderTargetTexture===!1?-1:1),H.isMeshStandardMaterial&&H.envMap===null&&F.environment!==null&&(ze.envMapIntensity.value=F.environmentIntensity),Ne&&(ie.setValue(I,"toneMappingExposure",S.toneMappingExposure),Lt.needsLights&&El(ze,Mi),st&&H.fog===!0&&lt.refreshFogUniforms(ze,st),lt.refreshMaterialUniforms(ze,H,W,Z,f.state.transmissionRenderTarget[A.id]),xs.upload(I,To(Lt),ze,P)),H.isShaderMaterial&&H.uniformsNeedUpdate===!0&&(xs.upload(I,To(Lt),ze,P),H.uniformsNeedUpdate=!1),H.isSpriteMaterial&&ie.setValue(I,"center",O.center),ie.setValue(I,"modelViewMatrix",O.modelViewMatrix),ie.setValue(I,"normalMatrix",O.normalMatrix),ie.setValue(I,"modelMatrix",O.matrixWorld),H.isShaderMaterial||H.isRawShaderMaterial){const be=H.uniformsGroups;for(let Pe=0,Rs=be.length;Pe<Rs;Pe++){const Rn=be[Pe];N.update(Rn,Xe),N.bind(Rn,Xe)}}return Xe}function El(A,F){A.ambientLightColor.needsUpdate=F,A.lightProbe.needsUpdate=F,A.directionalLights.needsUpdate=F,A.directionalLightShadows.needsUpdate=F,A.pointLights.needsUpdate=F,A.pointLightShadows.needsUpdate=F,A.spotLights.needsUpdate=F,A.spotLightShadows.needsUpdate=F,A.rectAreaLights.needsUpdate=F,A.hemisphereLights.needsUpdate=F}function Tl(A){return A.isMeshLambertMaterial||A.isMeshToonMaterial||A.isMeshPhongMaterial||A.isMeshStandardMaterial||A.isShadowMaterial||A.isShaderMaterial&&A.lights===!0}this.getActiveCubeFace=function(){return R},this.getActiveMipmapLevel=function(){return v},this.getRenderTarget=function(){return w},this.setRenderTargetTextures=function(A,F,G){Tt.get(A.texture).__webglTexture=F,Tt.get(A.depthTexture).__webglTexture=G;const H=Tt.get(A);H.__hasExternalTextures=!0,H.__autoAllocateDepthBuffer=G===void 0,H.__autoAllocateDepthBuffer||Vt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),H.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(A,F){const G=Tt.get(A);G.__webglFramebuffer=F,G.__useDefaultFramebuffer=F===void 0};const Al=I.createFramebuffer();this.setRenderTarget=function(A,F=0,G=0){w=A,R=F,v=G;let H=!0,O=null,st=!1,ft=!1;if(A){const xt=Tt.get(A);if(xt.__useDefaultFramebuffer!==void 0)Et.bindFramebuffer(I.FRAMEBUFFER,null),H=!1;else if(xt.__webglFramebuffer===void 0)P.setupRenderTarget(A);else if(xt.__hasExternalTextures)P.rebindTextures(A,Tt.get(A.texture).__webglTexture,Tt.get(A.depthTexture).__webglTexture);else if(A.depthBuffer){const wt=A.depthTexture;if(xt.__boundDepthTexture!==wt){if(wt!==null&&Tt.has(wt)&&(A.width!==wt.image.width||A.height!==wt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");P.setupDepthRenderbuffer(A)}}const Dt=A.texture;(Dt.isData3DTexture||Dt.isDataArrayTexture||Dt.isCompressedArrayTexture)&&(ft=!0);const It=Tt.get(A).__webglFramebuffer;A.isWebGLCubeRenderTarget?(Array.isArray(It[F])?O=It[F][G]:O=It[F],st=!0):A.samples>0&&P.useMultisampledRTT(A)===!1?O=Tt.get(A).__webglMultisampledFramebuffer:Array.isArray(It)?O=It[G]:O=It,M.copy(A.viewport),C.copy(A.scissor),D=A.scissorTest}else M.copy(at).multiplyScalar(W).floor(),C.copy(yt).multiplyScalar(W).floor(),D=Ut;if(G!==0&&(O=Al),Et.bindFramebuffer(I.FRAMEBUFFER,O)&&H&&Et.drawBuffers(A,O),Et.viewport(M),Et.scissor(C),Et.setScissorTest(D),st){const xt=Tt.get(A.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+F,xt.__webglTexture,G)}else if(ft){const xt=Tt.get(A.texture),Dt=F;I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,xt.__webglTexture,G,Dt)}else if(A!==null&&G!==0){const xt=Tt.get(A.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,xt.__webglTexture,G)}_=-1},this.readRenderTargetPixels=function(A,F,G,H,O,st,ft){if(!(A&&A.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let vt=Tt.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt){Et.bindFramebuffer(I.FRAMEBUFFER,vt);try{const xt=A.texture,Dt=xt.format,It=xt.type;if(!kt.textureFormatReadable(Dt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!kt.textureTypeReadable(It)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}F>=0&&F<=A.width-H&&G>=0&&G<=A.height-O&&I.readPixels(F,G,H,O,At.convert(Dt),At.convert(It),st)}finally{const xt=w!==null?Tt.get(w).__webglFramebuffer:null;Et.bindFramebuffer(I.FRAMEBUFFER,xt)}}},this.readRenderTargetPixelsAsync=async function(A,F,G,H,O,st,ft){if(!(A&&A.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let vt=Tt.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt){const xt=A.texture,Dt=xt.format,It=xt.type;if(!kt.textureFormatReadable(Dt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!kt.textureTypeReadable(It))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(F>=0&&F<=A.width-H&&G>=0&&G<=A.height-O){Et.bindFramebuffer(I.FRAMEBUFFER,vt);const wt=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,wt),I.bufferData(I.PIXEL_PACK_BUFFER,st.byteLength,I.STREAM_READ),I.readPixels(F,G,H,O,At.convert(Dt),At.convert(It),0);const qt=w!==null?Tt.get(w).__webglFramebuffer:null;Et.bindFramebuffer(I.FRAMEBUFFER,qt);const Zt=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await Nc(I,Zt,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,wt),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,st),I.deleteBuffer(wt),I.deleteSync(Zt),st}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(A,F=null,G=0){A.isTexture!==!0&&(Nn("WebGLRenderer: copyFramebufferToTexture function signature has changed."),F=arguments[0]||null,A=arguments[1]);const H=Math.pow(2,-G),O=Math.floor(A.image.width*H),st=Math.floor(A.image.height*H),ft=F!==null?F.x:0,vt=F!==null?F.y:0;P.setTexture2D(A,0),I.copyTexSubImage2D(I.TEXTURE_2D,G,0,0,ft,vt,O,st),Et.unbindTexture()};const wl=I.createFramebuffer(),Rl=I.createFramebuffer();this.copyTextureToTexture=function(A,F,G=null,H=null,O=0,st=null){A.isTexture!==!0&&(Nn("WebGLRenderer: copyTextureToTexture function signature has changed."),H=arguments[0]||null,A=arguments[1],F=arguments[2],st=arguments[3]||0,G=null),st===null&&(O!==0?(Nn("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),st=O,O=0):st=0);let ft,vt,xt,Dt,It,wt,qt,Zt,he;const le=A.isCompressedTexture?A.mipmaps[st]:A.image;if(G!==null)ft=G.max.x-G.min.x,vt=G.max.y-G.min.y,xt=G.isBox3?G.max.z-G.min.z:1,Dt=G.min.x,It=G.min.y,wt=G.isBox3?G.min.z:0;else{const Ge=Math.pow(2,-O);ft=Math.floor(le.width*Ge),vt=Math.floor(le.height*Ge),A.isDataArrayTexture?xt=le.depth:A.isData3DTexture?xt=Math.floor(le.depth*Ge):xt=1,Dt=0,It=0,wt=0}H!==null?(qt=H.x,Zt=H.y,he=H.z):(qt=0,Zt=0,he=0);const Yt=At.convert(F.format),Lt=At.convert(F.type);let _e;F.isData3DTexture?(P.setTexture3D(F,0),_e=I.TEXTURE_3D):F.isDataArrayTexture||F.isCompressedArrayTexture?(P.setTexture2DArray(F,0),_e=I.TEXTURE_2D_ARRAY):(P.setTexture2D(F,0),_e=I.TEXTURE_2D),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,F.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,F.unpackAlignment);const Jt=I.getParameter(I.UNPACK_ROW_LENGTH),Xe=I.getParameter(I.UNPACK_IMAGE_HEIGHT),Wn=I.getParameter(I.UNPACK_SKIP_PIXELS),Ne=I.getParameter(I.UNPACK_SKIP_ROWS),Mi=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,le.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,le.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Dt),I.pixelStorei(I.UNPACK_SKIP_ROWS,It),I.pixelStorei(I.UNPACK_SKIP_IMAGES,wt);const ie=A.isDataArrayTexture||A.isData3DTexture,ze=F.isDataArrayTexture||F.isData3DTexture;if(A.isDepthTexture){const Ge=Tt.get(A),be=Tt.get(F),Pe=Tt.get(Ge.__renderTarget),Rs=Tt.get(be.__renderTarget);Et.bindFramebuffer(I.READ_FRAMEBUFFER,Pe.__webglFramebuffer),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,Rs.__webglFramebuffer);for(let Rn=0;Rn<xt;Rn++)ie&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Tt.get(A).__webglTexture,O,wt+Rn),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Tt.get(F).__webglTexture,st,he+Rn)),I.blitFramebuffer(Dt,It,ft,vt,qt,Zt,ft,vt,I.DEPTH_BUFFER_BIT,I.NEAREST);Et.bindFramebuffer(I.READ_FRAMEBUFFER,null),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(O!==0||A.isRenderTargetTexture||Tt.has(A)){const Ge=Tt.get(A),be=Tt.get(F);Et.bindFramebuffer(I.READ_FRAMEBUFFER,wl),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,Rl);for(let Pe=0;Pe<xt;Pe++)ie?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Ge.__webglTexture,O,wt+Pe):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Ge.__webglTexture,O),ze?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,be.__webglTexture,st,he+Pe):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,be.__webglTexture,st),O!==0?I.blitFramebuffer(Dt,It,ft,vt,qt,Zt,ft,vt,I.COLOR_BUFFER_BIT,I.NEAREST):ze?I.copyTexSubImage3D(_e,st,qt,Zt,he+Pe,Dt,It,ft,vt):I.copyTexSubImage2D(_e,st,qt,Zt,Dt,It,ft,vt);Et.bindFramebuffer(I.READ_FRAMEBUFFER,null),Et.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else ze?A.isDataTexture||A.isData3DTexture?I.texSubImage3D(_e,st,qt,Zt,he,ft,vt,xt,Yt,Lt,le.data):F.isCompressedArrayTexture?I.compressedTexSubImage3D(_e,st,qt,Zt,he,ft,vt,xt,Yt,le.data):I.texSubImage3D(_e,st,qt,Zt,he,ft,vt,xt,Yt,Lt,le):A.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,st,qt,Zt,ft,vt,Yt,Lt,le.data):A.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,st,qt,Zt,le.width,le.height,Yt,le.data):I.texSubImage2D(I.TEXTURE_2D,st,qt,Zt,ft,vt,Yt,Lt,le);I.pixelStorei(I.UNPACK_ROW_LENGTH,Jt),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,Xe),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Wn),I.pixelStorei(I.UNPACK_SKIP_ROWS,Ne),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Mi),st===0&&F.generateMipmaps&&I.generateMipmap(_e),Et.unbindTexture()},this.copyTextureToTexture3D=function(A,F,G=null,H=null,O=0){return A.isTexture!==!0&&(Nn("WebGLRenderer: copyTextureToTexture3D function signature has changed."),G=arguments[0]||null,H=arguments[1]||null,A=arguments[2],F=arguments[3],O=arguments[4]||0),Nn('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(A,F,G,H,O)},this.initRenderTarget=function(A){Tt.get(A).__webglFramebuffer===void 0&&P.setupRenderTarget(A)},this.initTexture=function(A){A.isCubeTexture?P.setTextureCube(A,0):A.isData3DTexture?P.setTexture3D(A,0):A.isDataArrayTexture||A.isCompressedArrayTexture?P.setTexture2DArray(A,0):P.setTexture2D(A,0),Et.unbindTexture()},this.resetState=function(){R=0,v=0,w=null,Et.reset(),$t.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return fn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorspace=Kt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Kt._getUnpackColorSpace()}}function De(i){let t=i>>>0;return()=>(t=t*1664525+1013904223>>>0,t/4294967296)}function re(i,t,e,n=!0,s=1,r=1){const o=document.createElement("canvas");o.width=i,o.height=t;const a=o.getContext("2d");if(!a)throw new Error("2D context unavailable");e(a,i,t);const l=new hl(o);return l.wrapS=Ni,l.wrapT=Ni,l.repeat.set(s,r),l.colorSpace=n?Ie:un,l.anisotropy=4,l.needsUpdate=!0,l}function Da(i,t,e,n){const s=De(n?881:771);if(i.fillStyle=n?"#161b24":"#2b303a",i.fillRect(0,0,t,e),i.fillStyle=n?"rgba(10, 14, 20, 0.35)":"rgba(22, 26, 34, 0.3)",i.fillRect(t*.16,0,t*.24,e),i.fillRect(t*.6,0,t*.24,e),n)for(let r=0;r<18;r++){const o=s()*t,a=s()*e,l=18+s()*34,c=i.createRadialGradient(o,a,2,o,a,l);c.addColorStop(0,"rgba(110, 165, 225, 0.22)"),c.addColorStop(1,"rgba(22, 27, 36, 0)"),i.fillStyle=c,i.beginPath(),i.arc(o,a,l,0,Math.PI*2),i.fill()}for(let r=0;r<1800;r++){const o=n?18+Math.floor(s()*24):34+Math.floor(s()*30);i.fillStyle=n&&s()>.9?"rgba(186,230,253,0.22)":`rgb(${o},${o+2},${o+6})`,i.fillRect(s()*t,s()*e,1.5,1.5)}i.fillStyle="rgba(241, 245, 249, 0.72)",i.fillRect(t*.03,0,t*.018,e),i.fillRect(t*.952,0,t*.018,e),i.fillStyle="#facc15",i.fillRect(t*.488,e*.08,t*.024,e*.34),i.fillRect(t*.488,e*.58,t*.024,e*.34)}function xm(i,t,e){const n=De(1997);i.fillStyle="#8a5a2b",i.fillRect(0,0,t,e);const s=8,r=16;for(let h=0;h<e;h+=s){const d=Math.floor(h/s)%2*(r*.5);for(let u=-r;u<t+r;u+=r){const m=.84+n()*.3,x=Math.min(255,Math.round(145*m)),y=Math.min(255,Math.round(92*m)),g=Math.min(255,Math.round(42*m));i.fillStyle=`rgb(${x},${y},${g})`,i.fillRect(u+d+1,h+1,r-2,s-2)}}const o=4,a=4,l=t/o,c=e/a;for(let h=0;h<a;h++){i.fillStyle="rgba(24, 16, 10, 0.55)",i.fillRect(0,h*c,t,5),i.fillStyle="#d6b88d",i.fillRect(0,h*c+5,t,3);for(let d=0;d<o;d++){const u=d*l+9,m=h*c+12,x=l-18,y=c-20;i.fillStyle="#181d26",i.fillRect(u-2,m-2,x+4,y+4);const g=i.createLinearGradient(u,m,u+x,m+y);g.addColorStop(0,"#1e3a4c"),g.addColorStop(.5,"#67e8f9"),g.addColorStop(.85,"#0f293a"),g.addColorStop(1,"#38bdf8"),i.fillStyle=g,i.fillRect(u,m,x,y),i.fillStyle="#11161f",i.fillRect(u+x*.5-1.5,m,3,y),i.fillRect(u,m+y*.45-1.5,x,3),i.fillStyle="#e2c89c",i.fillRect(u-3,m+y+1,x+6,3)}}}function ym(){const i=re(256,256,(v,w,_)=>Da(v,w,_,!1),!0,1,1),t=re(256,256,(v,w,_)=>Da(v,w,_,!0),!0,1,1),e=re(256,256,(v,w,_)=>{const p=De(303);v.fillStyle="#9da39a",v.fillRect(0,0,w,_);const M=w/4;for(let C=0;C<4;C++)for(let D=0;D<4;D++){const B=148+Math.floor(p()*18);v.fillStyle=`rgb(${B},${B+2},${B-6})`,v.fillRect(C*M+2,D*M+2,M-4,M-4)}v.strokeStyle="rgba(42, 46, 44, 0.55)",v.lineWidth=3;for(let C=0;C<=4;C++)v.beginPath(),v.moveTo(C*M,0),v.lineTo(C*M,_),v.moveTo(0,C*M),v.lineTo(w,C*M),v.stroke();for(let C=0;C<600;C++)v.fillStyle=p()>.5?"rgba(255,255,255,0.08)":"rgba(0,0,0,0.08)",v.fillRect(p()*w,p()*_,2,2)},!0,1,1),n=re(256,256,(v,w,_)=>{const p=De(404);v.fillStyle="#3f3b38",v.fillRect(0,0,w,_);for(let M=0;M<1400;M++){const C=42+Math.floor(p()*58);v.fillStyle=`rgb(${C+8},${C+4},${C})`,v.fillRect(p()*w,p()*_,2,2)}},!0,1,1),s=re(256,256,(v,w,_)=>{const p=De(505);v.fillStyle="#2b4528",v.fillRect(0,0,w,_);for(let M=0;M<120;M++)v.fillStyle=p()>.5?"rgba(64, 112, 54, 0.28)":"rgba(22, 42, 20, 0.3)",v.beginPath(),v.arc(p()*w,p()*_,10+p()*24,0,Math.PI*2),v.fill();for(let M=0;M<800;M++)v.fillStyle=p()>.5?"rgba(104, 152, 82, 0.24)":"rgba(20, 38, 18, 0.28)",v.fillRect(p()*w,p()*_,2,5)},!0,24,24),r=re(256,256,(v,w,_)=>{const p=De(606);v.fillStyle="#0f2942",v.fillRect(0,0,w,_);for(let M=0;M<70;M++){const C=p()*w,D=p()*_,B=24+p()*44;v.strokeStyle=p()>.3?"rgba(56, 189, 248, 0.18)":"rgba(125, 211, 252, 0.12)",v.lineWidth=2,v.beginPath(),v.moveTo(C,D),v.quadraticCurveTo(C+B*.5,D-4,C+B,D),v.stroke()}},!0,26,26),o=re(256,256,(v,w,_)=>{const p=De(808);v.fillStyle="#7a6347",v.fillRect(0,0,w,_);for(let M=0;M<80;M++)v.fillStyle=p()>.5?"rgba(196, 162, 118, 0.22)":"rgba(92, 74, 52, 0.22)",v.beginPath(),v.arc(p()*w,p()*_,14+p()*26,0,Math.PI*2),v.fill();for(let M=0;M<900;M++)v.fillStyle=p()>.5?"rgba(232, 204, 158, 0.22)":"rgba(76, 58, 40, 0.26)",v.fillRect(p()*w,p()*_,2,2)},!0,24,24),a=re(256,256,(v,w,_)=>{const p=De(909);v.fillStyle="#3b424d",v.fillRect(0,0,w,_),v.strokeStyle="rgba(18, 22, 28, 0.55)",v.lineWidth=2;const M=w/2;for(let C=0;C<=2;C++)v.beginPath(),v.moveTo(C*M,0),v.lineTo(C*M,_),v.moveTo(0,C*M),v.lineTo(w,C*M),v.stroke();for(let C=0;C<800;C++){const D=46+Math.floor(p()*32);v.fillStyle=`rgba(${D},${D+4},${D+10},0.35)`,v.fillRect(p()*w,p()*_,2,2)}},!0,26,26),l=re(256,256,(v,w,_)=>{const p=De(707);v.fillStyle="#181c28",v.fillRect(0,0,w,_),v.strokeStyle="rgba(56, 189, 248, 0.12)",v.lineWidth=1.5;const M=w/4;for(let C=0;C<=4;C++)v.beginPath(),v.moveTo(C*M,0),v.lineTo(C*M,_),v.moveTo(0,C*M),v.lineTo(w,C*M),v.stroke();for(let C=0;C<600;C++){const D=26+Math.floor(p()*22);v.fillStyle=`rgba(${D},${D+4},${D+14},0.45)`,v.fillRect(p()*w,p()*_,2,2)}},!0,28,28),c=re(256,256,(v,w,_)=>{const p=De(1111);v.fillStyle="#525866",v.fillRect(0,0,w,_);const M=w/4;v.strokeStyle="rgba(24, 28, 36, 0.5)",v.lineWidth=2;for(let C=0;C<=4;C++)v.beginPath(),v.moveTo(C*M,0),v.lineTo(C*M,_),v.moveTo(0,C*M),v.lineTo(w,C*M),v.stroke();for(let C=0;C<900;C++){const D=64+Math.floor(p()*36);v.fillStyle=`rgba(${D},${D+3},${D+8},0.35)`,v.fillRect(p()*w,p()*_,2,2)}},!0,26,26),h=re(256,256,xm,!0,1,1),d=re(256,256,(v,w,_)=>{v.fillStyle="#1c2636",v.fillRect(0,0,w,_);const p=4,M=5,C=w/p,D=_/M;for(let B=0;B<M;B++){v.fillStyle="#2b374b",v.fillRect(0,B*D,w,5);for(let z=0;z<p;z++){const V=v.createLinearGradient(z*C,B*D,(z+1)*C,(B+1)*D);V.addColorStop(0,"#1e3a5f"),V.addColorStop(.55,"#38bdf8"),V.addColorStop(1,"#0f172a"),v.fillStyle=V,v.fillRect(z*C+5,B*D+7,C-10,D-11)}}},!0,1,1),u=re(256,256,(v,w,_)=>{v.fillStyle="#5c1722",v.fillRect(0,0,w,_);const p=4,M=4,C=w/p,D=_/M;for(let B=0;B<M;B++){v.fillStyle="#d97706",v.fillRect(0,B*D,w,6);for(let z=0;z<p;z++)v.fillStyle="#111827",v.fillRect(z*C+8,B*D+10,C-16,D-18),v.fillStyle=B===0?"#fb7185":"#fde047",v.fillRect(z*C+12,B*D+14,C-24,D-26)}},!0,1,1),m=re(256,256,(v,w,_)=>{v.fillStyle="#2d1942",v.fillRect(0,0,w,_);const p=4,M=5,C=w/p,D=_/M;for(let B=0;B<M;B++){v.fillStyle="#eab308",v.fillRect(0,B*D,w,4);for(let z=0;z<p;z++)v.fillStyle=z%2===0?"#f43f5e":"#2dd4bf",v.fillRect(z*C+7,B*D+8,C-14,D-14),v.fillStyle="#1e1b4b",v.fillRect(z*C+11,B*D+12,C-22,D-22)}},!0,1,1),x=re(256,256,(v,w,_)=>{v.fillStyle="#b45309",v.fillRect(0,0,w,_);for(let p=0;p<w;p+=16)v.fillStyle="rgba(0,0,0,0.24)",v.fillRect(p,0,6,_),v.fillStyle="rgba(255,255,255,0.12)",v.fillRect(p+6,0,4,_);v.fillStyle="rgba(15, 23, 42, 0.45)",v.fillRect(0,0,w,10),v.fillRect(0,_-10,w,10)},!0,1,1),y=re(256,256,(v,w,_)=>{v.fillStyle="#475569",v.fillRect(0,0,w,_);for(let p=0;p<3;p++){const M=p*(_/3)+12;v.fillStyle="#0ea5e9",v.fillRect(8,M,w-16,_/3-26),v.fillStyle="#94a3b8";for(let C=0;C<w;C+=32)v.fillRect(C,M,4,_/3-26)}},!0,1,1),g=re(256,256,(v,w,_)=>{const p=De(555);v.fillStyle="#6e3828",v.fillRect(0,0,w,_);for(let M=0;M<_;M+=16)v.fillStyle=p()>.5?"rgba(168, 92, 58, 0.45)":"rgba(56, 26, 18, 0.4)",v.fillRect(0,M,w,8+p()*6);for(let M=0;M<600;M++)v.fillStyle="rgba(24, 12, 8, 0.25)",v.fillRect(p()*w,p()*_,3,2)},!0,1,1),f=re(256,256,(v,w,_)=>{const p=De(2026);v.fillStyle="#000000",v.fillRect(0,0,w,_);const M=4,C=4,D=w/M,B=_/C;for(let z=0;z<C;z++)for(let V=0;V<M;V++)p()<.28||(v.fillStyle=p()>.3?"#fde68a":"#7dd3fc",v.fillRect(V*D+12,z*B+15,D-24,B-24))},!0,1,1),T=re(256,256,(v,w,_)=>{const p=De(3030);v.fillStyle="#000000",v.fillRect(0,0,w,_);const M=4,C=5,D=w/M,B=_/C;for(let z=0;z<C;z++)for(let V=0;V<M;V++)p()<.2||(v.fillStyle=(z+V)%2===0?"#e879f9":"#38bdf8",v.fillRect(V*D+11,z*B+12,D-22,B-22))},!0,1,1),b=re(256,256,(v,w,_)=>{v.fillStyle="#000000",v.fillRect(0,0,w,_);const p=4,M=4,C=w/p,D=_/M;for(let B=0;B<M;B++)for(let z=0;z<p;z++)v.fillStyle=B===0?"#fb7185":"#fde047",v.fillRect(z*C+13,B*D+15,C-26,D-28)},!0,1,1),S=re(256,256,(v,w,_)=>{const p=De(901);v.fillStyle="#4b5260",v.fillRect(0,0,w,_),v.strokeStyle="rgba(18, 22, 28, 0.45)",v.lineWidth=6,v.strokeRect(4,4,w-8,_-8),v.fillStyle="#64748b",v.fillRect(42,48,52,40),v.fillRect(156,148,48,44),v.strokeStyle="rgba(15, 23, 42, 0.5)",v.lineWidth=2,v.strokeRect(42,48,52,40),v.strokeRect(156,148,48,44);for(let M=0;M<400;M++)v.fillStyle="rgba(0,0,0,0.08)",v.fillRect(p()*w,p()*_,2,2)},!0,1,1),L=re(256,256,(v,w,_)=>{v.fillStyle="#3f4654",v.fillRect(0,0,w,_),v.strokeStyle="#facc15",v.lineWidth=8,v.beginPath(),v.arc(w/2,_/2,82,0,Math.PI*2),v.stroke(),v.fillStyle="#f8fafc",v.fillRect(w/2-34,_/2-44,16,88),v.fillRect(w/2+18,_/2-44,16,88),v.fillRect(w/2-34,_/2-8,68,16)},!0,1,1),R=re(256,256,(v,w,_)=>{v.fillStyle="#9a3412",v.fillRect(0,0,w,_);for(let p=0;p<w;p+=14)v.fillStyle="rgba(0,0,0,0.22)",v.fillRect(p,0,5,_)},!0,1,1);return{roadDry:i,roadWet:t,sidewalk:e,gravel:n,grass:s,water:r,sand:o,tarmac:a,urbanDark:l,concrete:c,facades:{brick:h,glass:d,chinatown:u,casino:m,container:x,terminal:y,cliff:g},emissives:{windows:f,neon:T,chinatown:b},roofs:{concrete:S,helipad:L,container:R}}}const ri={0:"#94a3b8",1:"#38bdf8",2:"#f59e0b",3:"#d946ef"},Mm={concrete:"#525866",grass:"#2b4528",water:"#0f2942",urban_dark:"#181c28",sand:"#7a6347",tarmac:"#3b424d"};function Ia(i,t){const e=i.replace("#","");if(e.length!==6)return i;const n=Math.max(0,Math.min(255,Math.round(parseInt(e.slice(0,2),16)*t))),s=Math.max(0,Math.min(255,Math.round(parseInt(e.slice(2,4),16)*t))),r=Math.max(0,Math.min(255,Math.round(parseInt(e.slice(4,6),16)*t)));return`rgb(${n},${s},${r})`}function Sm(i,t,e,n,s){const r=e*.5,o=n*.5,a=Math.cos(s),l=Math.sin(s);return[{x:i+(-r*a- -o*l),y:t+(-r*l+-o*a)},{x:i+(r*a- -o*l),y:t+(r*l+-o*a)},{x:i+(r*a-o*l),y:t+(r*l+o*a)},{x:i+(-r*a-o*l),y:t+(-r*l+o*a)}]}function bm(i,t,e,n){const s=i.getContext("2d");if(!s)return;const r=i.width,o=i.height;let a=1/0,l=-1/0,c=1/0,h=-1/0;for(const R of t.points)R.x<a&&(a=R.x),R.x>l&&(l=R.x),R.y<c&&(c=R.y),R.y>h&&(h=R.y);const d=t.roadWidth+240;a-=d,l+=d,c-=d,h+=d;const u=l-a||1,m=h-c||1,x=Math.min(r/u,o/m),y=(a+l)*.5,g=(c+h)*.5,f=(R,v)=>({x:r*.5+(R-y)*x,y:o*.5+(v-g)*x});if(s.fillStyle=Mm[t.groundMaterial],s.fillRect(0,0,r,o),t.heightAmplitude>=25){s.fillStyle="rgba(255, 255, 255, 0.06)";for(let R=0;R<r;R+=22)for(let v=0;v<o;v+=22){const w=y+(R-r*.5)/x,_=g+(v-o*.5)/x;Ui(t,w,_)>12&&(s.beginPath(),s.arc(R,v,14,0,Math.PI*2),s.fill())}}s.save(),s.lineCap="round",s.lineJoin="round",s.beginPath();for(let R=0;R<t.points.length;R++){const v=f(t.points[R].x,t.points[R].y);R===0?s.moveTo(v.x,v.y):s.lineTo(v.x,v.y)}s.closePath(),s.strokeStyle="#9da39a",s.lineWidth=Math.max(7,(t.roadWidth+70)*x),s.stroke(),s.strokeStyle=t.palette.curbA,s.lineWidth=Math.max(5.5,t.roadWidth*x+2.5),s.stroke(),s.strokeStyle=e==="rain"||e==="storm"?"#151a24":"#272c36",s.lineWidth=Math.max(4,t.roadWidth*x),s.stroke(),s.strokeStyle="#facc15",s.lineWidth=1,s.stroke(),s.restore();const T=[...t.buildings].sort((R,v)=>{const w=(R.x-y)*(R.x-y)+(R.y-g)*(R.y-g);return(v.x-y)*(v.x-y)+(v.y-g)*(v.y-g)-w}),b=r*.5,S=o*.5,L=n==="day"?1.15:n==="sunset"?.96:.82;for(const R of T){const v=Sm(R.x,R.y,R.w,R.h,R.rot).map(p=>f(p.x,p.y)),w=1+R.height*.0011,_=v.map(p=>({x:b+(p.x-b)*w,y:S+(p.y-S)*w}));s.fillStyle="rgba(0, 0, 0, 0.3)",s.beginPath(),s.moveTo(v[0].x+2.5,v[0].y+2.5),s.lineTo(v[1].x+2.5,v[1].y+2.5),s.lineTo(v[2].x+2.5,v[2].y+2.5),s.lineTo(v[3].x+2.5,v[3].y+2.5),s.closePath(),s.fill();for(let p=0;p<4;p++){const M=v[p],C=v[(p+1)%4],D=C.y-M.y,B=-(C.x-M.x),z=b-(M.x+C.x)*.5,V=S-(M.y+C.y)*.5;if(D*z+B*V<=0)continue;const Z=_[p],W=_[(p+1)%4];s.fillStyle=Ia(R.style==="skyscraper"?"#8a5a2b":R.baseColor,.85*L),s.beginPath(),s.moveTo(M.x,M.y),s.lineTo(C.x,C.y),s.lineTo(W.x,W.y),s.lineTo(Z.x,Z.y),s.closePath(),s.fill()}s.fillStyle=Ia(R.roofColor,L),s.beginPath(),s.moveTo(_[0].x,_[0].y),s.lineTo(_[1].x,_[1].y),s.lineTo(_[2].x,_[2].y),s.lineTo(_[3].x,_[3].y),s.closePath(),s.fill(),s.strokeStyle=n==="night"||R.style==="neon_tower"||R.style==="casino"?R.accentColor:"rgba(255,255,255,0.22)",s.lineWidth=.8,s.stroke()}if(n==="sunset"){const R=s.createLinearGradient(0,0,r,o);R.addColorStop(0,"rgba(249, 115, 22, 0.2)"),R.addColorStop(1,"rgba(88, 28, 135, 0.24)"),s.fillStyle=R,s.fillRect(0,0,r,o)}else n==="night"&&(s.fillStyle="rgba(8, 12, 30, 0.34)",s.fillRect(0,0,r,o));if(e==="rain"||e==="storm"){s.strokeStyle="rgba(186, 230, 253, 0.44)",s.lineWidth=1,s.beginPath();for(let R=0;R<28;R++){const v=R*41%r,w=R*27%o;s.moveTo(v,w),s.lineTo(v-4,w+11)}s.stroke()}else e==="fog"&&(s.fillStyle="rgba(215, 225, 238, 0.25)",s.fillRect(0,0,r,o))}class Em{constructor(t,e){tt(this,"container");tt(this,"webglRenderer");tt(this,"overlayCanvas");tt(this,"overlayCtx");tt(this,"scene");tt(this,"camera");tt(this,"textures");tt(this,"hemiLight");tt(this,"dirLight");tt(this,"trackGroup");tt(this,"roadMat");tt(this,"buildingMatCache",[]);tt(this,"boostPadMeshes",[]);tt(this,"clipZoneMeshes",new Map);tt(this,"clipFlashUntil",new Map);tt(this,"carVisuals",new Map);tt(this,"peerMeshes",new Map);tt(this,"maxSkids",2400);tt(this,"skidWriteIdx",0);tt(this,"skidMesh");tt(this,"skidPositions");tt(this,"skidColors");tt(this,"prevWheels",new Map);tt(this,"smoke",[]);tt(this,"sparks",[]);tt(this,"callouts",[]);tt(this,"shockwaves",[]);tt(this,"splashes",[]);tt(this,"rainDrops",[]);tt(this,"fogPuffs",[]);tt(this,"camX",0);tt(this,"camZ",0);tt(this,"camHeight",355);tt(this,"shakeTime",0);tt(this,"shakeImpulse",0);tt(this,"turboPunch",0);tt(this,"lightningAlpha",0);tt(this,"nextLightningTimer",5.5);tt(this,"width",1280);tt(this,"height",720);this.container=t,this.webglRenderer=new vm({antialias:!0,powerPreference:"high-performance"}),this.webglRenderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1)),this.webglRenderer.shadowMap.enabled=!0,this.webglRenderer.shadowMap.type=ka,this.webglRenderer.toneMapping=Ga,this.webglRenderer.toneMappingExposure=1.1;const n=this.webglRenderer.domElement;n.style.position="absolute",n.style.inset="0",n.style.width="100%",n.style.height="100%",n.style.zIndex="0",this.container.appendChild(n),this.overlayCanvas=document.createElement("canvas"),this.overlayCanvas.style.position="absolute",this.overlayCanvas.style.inset="0",this.overlayCanvas.style.width="100%",this.overlayCanvas.style.height="100%",this.overlayCanvas.style.pointerEvents="none",this.overlayCanvas.style.zIndex="1",this.container.appendChild(this.overlayCanvas);const s=this.overlayCanvas.getContext("2d");if(!s)throw new Error("Overlay 2D context unavailable");this.overlayCtx=s,this.scene=new ch,this.scene.background=new Bt("#141923"),this.camera=new Be(54,16/9,10,3600),this.hemiLight=new Ch(14412542,1976635,.95),this.scene.add(this.hemiLight),this.dirLight=new Ih(16775149,1.55),this.dirLight.castShadow=!0,this.dirLight.shadow.mapSize.set(2048,2048),this.dirLight.shadow.camera.near=50,this.dirLight.shadow.camera.far=2200;const r=950;this.dirLight.shadow.camera.left=-r,this.dirLight.shadow.camera.right=r,this.dirLight.shadow.camera.top=r,this.dirLight.shadow.camera.bottom=-r,this.scene.add(this.dirLight),this.scene.add(this.dirLight.target),this.textures=ym(),this.trackGroup=new Ve,this.scene.add(this.trackGroup),this.initSkidBuffer(),this.initWeatherPools(),this.resetTrackSurface(e)}resize(t,e){this.width=Math.max(320,t),this.height=Math.max(240,e);const n=Math.min(2,window.devicePixelRatio||1);this.webglRenderer.setPixelRatio(n),this.webglRenderer.setSize(this.width,this.height,!1),this.overlayCanvas.width=Math.floor(this.width*n),this.overlayCanvas.height=Math.floor(this.height*n),this.overlayCtx.setTransform(n,0,0,n,0,0),this.camera.aspect=this.width/this.height,this.camera.updateProjectionMatrix()}initWeatherPools(){this.rainDrops=[];for(let t=0;t<120;t++)this.rainDrops.push({x:Math.random(),y:Math.random(),len:16+Math.random()*20,speed:1.45+Math.random()*.9});this.fogPuffs=[];for(let t=0;t<18;t++)this.fogPuffs.push({x:Math.random(),y:Math.random(),r:140+Math.random()*190,vx:(Math.random()-.5)*.03,alpha:.08+Math.random()*.09})}initSkidBuffer(){const t=this.maxSkids*4,e=this.maxSkids*6;this.skidPositions=new Float32Array(t*3),this.skidColors=new Float32Array(t*3);const n=new Uint32Array(e);for(let o=0;o<this.maxSkids;o++){const a=o*4,l=o*6;n[l]=a,n[l+1]=a+1,n[l+2]=a+2,n[l+3]=a,n[l+4]=a+2,n[l+5]=a+3}const s=new ke;s.setAttribute("position",new we(this.skidPositions,3)),s.setAttribute("color",new we(this.skidColors,3)),s.setIndex(new we(n,1));const r=new hn({vertexColors:!0,transparent:!0,opacity:.62,depthWrite:!1,side:Ke});this.skidMesh=new Xt(s,r),this.skidMesh.frustumCulled=!1,this.scene.add(this.skidMesh)}stampSkidQuad(t,e,n,s,r,o,a,l){const c=n-t,h=s-e,d=Math.hypot(c,h);if(d<.2)return;const u=-h/d*2.3,m=c/d*2.3,x=this.skidWriteIdx*4*3,y=this.skidPositions;y[x]=t-u,y[x+1]=r,y[x+2]=e-m,y[x+3]=t+u,y[x+4]=r,y[x+5]=e+m,y[x+6]=n+u,y[x+7]=r,y[x+8]=s+m,y[x+9]=n-u,y[x+10]=r,y[x+11]=s-m;const g=this.skidColors;for(let b=0;b<4;b++)g[x+b*3]=o,g[x+b*3+1]=a,g[x+b*3+2]=l;this.skidWriteIdx=(this.skidWriteIdx+1)%this.maxSkids;const f=this.skidMesh.geometry.getAttribute("position"),T=this.skidMesh.geometry.getAttribute("color");f.needsUpdate=!0,T.needsUpdate=!0}resetTrackSurface(t){for(;this.trackGroup.children.length>0;){const n=this.trackGroup.children[0];this.trackGroup.remove(n),n.traverse(s=>{const r=s;if(r.geometry&&r.geometry.dispose(),r.material){const o=Array.isArray(r.material)?r.material:[r.material];for(const a of o){const l=a;l.map&&this.buildingMatCache.includes(a)&&l.map.dispose(),l.emissiveMap&&this.buildingMatCache.includes(a)&&l.emissiveMap.dispose(),a.dispose()}}})}this.buildingMatCache=[],this.boostPadMeshes=[],this.clipZoneMeshes.clear(),this.skidPositions.fill(0),this.skidWriteIdx=0,this.skidMesh.geometry.getAttribute("position").needsUpdate=!0,this.prevWheels.clear(),this.smoke=[],this.sparks=[],this.callouts=[],this.shockwaves=[],this.splashes=[],this.clipFlashUntil.clear(),this.shakeImpulse=0,this.turboPunch=0,this.lightningAlpha=0,this.buildTrack3D(t);const e=t.points[0];this.camX=e.x,this.camZ=e.y,this.camHeight=355}buildTrack3D(t){const e=t.points,n=e.length,s=t.roadWidth*.5;let r=1/0,o=-1/0,a=1/0,l=-1/0;for(const K of e)K.x<r&&(r=K.x),K.x>o&&(o=K.x),K.y<a&&(a=K.y),K.y>l&&(l=K.y);const c=1100,h=o-r+c*2,d=l-a+c*2,u=(r+o)*.5,m=(a+l)*.5,x=new vi(h,d,72,72);x.rotateX(-Math.PI/2),x.translate(u,0,m);const y=x.attributes.position;for(let K=0;K<y.count;K++){const nt=y.getX(K),at=y.getZ(K);let yt=1/0;for(let ut=0;ut<n;ut+=3){const ot=e[ut],bt=(nt-ot.x)*(nt-ot.x)+(at-ot.y)*(at-ot.y);bt<yt&&(yt=bt)}const Ut=Math.sqrt(yt),q=Math.max(0,Math.min(1,(Ut-(s+85))/180)),rt=Ui(t,nt,at)*q*.75-(1-q)*1.5;y.setY(K,rt)}x.computeVertexNormals();const g=t.groundMaterial==="concrete"?this.textures.concrete:t.groundMaterial==="grass"?this.textures.grass:t.groundMaterial==="water"?this.textures.water:t.groundMaterial==="sand"?this.textures.sand:t.groundMaterial==="tarmac"?this.textures.tarmac:this.textures.urbanDark,f=new ve({map:g,roughness:t.groundMaterial==="water"?.16:.92,metalness:t.groundMaterial==="water"?.35:.04}),T=new Xt(x,f);T.receiveShadow=!0,this.trackGroup.add(T);const b=this.textures.roadDry.clone();b.needsUpdate=!0,b.repeat.set(1,Math.round(t.totalLength/180)),this.roadMat=new ve({map:b,roughness:.84,metalness:.06}),this.buildingMatCache.push(this.roadMat);const S=this.buildRibbonMesh(t,-s,s,.5,this.roadMat);S.receiveShadow=!0,this.trackGroup.add(S);const L=this.textures.sidewalk.clone();L.needsUpdate=!0,L.repeat.set(2,Math.round(t.totalLength/140));const R=new ve({map:t.roadStyle==="city"?L:this.textures.gravel,roughness:.88,metalness:.04});this.buildingMatCache.push(R);for(const[K,nt]of[[-s-58,-s],[s,s+58]]){const at=this.buildRibbonMesh(t,K,nt,4.2,R);at.receiveShadow=!0,this.trackGroup.add(at)}const v=e[0],w=-Math.atan2(v.ty,v.tx),_=this.makeCheckeredTexture(),p=new Xt(new vi(24,t.roadWidth),new hn({map:_}));p.rotation.x=-Math.PI/2,p.rotation.z=w,p.position.set(v.x,.8,v.y),this.trackGroup.add(p);const M=new Ve;M.position.set(v.x,0,v.y),M.rotation.y=w;const C=new Ae(8,52,8),D=new ve({color:1976635,metalness:.6,roughness:.3});for(const K of[-s-12,s+12]){const nt=new Xt(C,D);nt.position.set(0,26,K),nt.castShadow=!0,M.add(nt)}const B=new Xt(new Ae(10,12,t.roadWidth+32),new ve({color:988970,emissive:165063,emissiveIntensity:.45}));B.position.set(0,50,0),B.castShadow=!0,M.add(B),this.trackGroup.add(M);for(const K of t.clippingZones){const nt=K.kind==="apex",at=nt?16096779:14239471,yt=K.side*(s-(nt?16:-14)),Ut=[];let q=K.startIdx;for(let rt=0;rt<30;rt++){const ut=e[q];if(Ut.push(new U(ut.x+ut.nx*yt,1.3,ut.y+ut.ny*yt)),q===K.endIdx)break;q=(q+1)%n}if(Ut.length>=2){const rt=new fl(Ut),ut=new _o(rt,16,4.2,6,!1),ot=new hn({color:at}),bt=new Xt(ut,ot);this.trackGroup.add(bt),this.clipZoneMeshes.set(K.id,{mesh:bt,baseColor:at})}}for(const K of t.boostPads){const nt=new Ae(44,1.6,32),at=new ve({color:959977,emissive:3718648,emissiveIntensity:1.2,roughness:.2}),yt=new Xt(nt,at);yt.position.set(K.x,1.1,K.y),yt.rotation.y=-K.angle,this.trackGroup.add(yt),this.boostPadMeshes.push(yt)}const z=new hi(2,2.5,58,6),V=new ve({color:4674921,metalness:.6,roughness:.4}),Z=new hi(3.5,5,36,6),W=new ve({color:6045747,roughness:.9});for(const K of t.streetProps)if(K.kind==="tree"||K.kind==="palm"){const nt=new Ve;nt.position.set(K.x,2,K.y);const at=new Xt(Z,W);at.position.y=18,at.castShadow=!0,nt.add(at);const yt=K.kind==="palm"?new Ii(22,18,7):new mo(18,0),Ut=new ve({color:K.color,roughness:.85}),q=new Xt(yt,Ut);q.position.y=42,q.castShadow=!0,nt.add(q),this.trackGroup.add(nt)}else{const nt=new Ve;nt.position.set(K.x,2,K.y);const at=new Xt(z,V);at.position.y=29,at.castShadow=!0,nt.add(at);const yt=new Xt(new go(5,8,8),new hn({color:K.color}));yt.position.y=60,nt.add(yt),this.trackGroup.add(nt)}for(const K of t.buildings)this.addBuildingMesh(K)}makeCheckeredTexture(){const t=document.createElement("canvas");t.width=128,t.height=512;const e=t.getContext("2d"),n=2,s=10,r=t.width/n,o=t.height/s;for(let l=0;l<s;l++)for(let c=0;c<n;c++)e.fillStyle=(l+c)%2===0?"#f8fafc":"#0f172a",e.fillRect(c*r,l*o,r,o);const a=new hl(t);return a.colorSpace=Ie,a}buildRibbonMesh(t,e,n,s,r){const o=t.points,a=o.length,l=new Float32Array((a+1)*2*3),c=new Float32Array((a+1)*2*2),h=[];for(let u=0;u<=a;u++){const m=o[u%a],x=m.x+m.nx*e,y=m.y+m.ny*e,g=m.x+m.nx*n,f=m.y+m.ny*n,T=u*2;l[T*3]=x,l[T*3+1]=s,l[T*3+2]=y,l[(T+1)*3]=g,l[(T+1)*3+1]=s,l[(T+1)*3+2]=f;const b=u/a;if(c[T*2]=0,c[T*2+1]=b,c[(T+1)*2]=1,c[(T+1)*2+1]=b,u<a){const S=T,L=T+1,R=T+2,v=T+3;h.push(S,R,L,L,R,v)}}const d=new ke;return d.setAttribute("position",new we(l,3)),d.setAttribute("uv",new we(c,2)),d.setIndex(h),d.computeVertexNormals(),new Xt(d,r)}addBuildingMesh(t){const e=new Ve;e.position.set(t.x,0,t.y),e.rotation.y=-t.rot;const n=t.style==="skyscraper"?t.seed%3===0?this.textures.facades.glass:this.textures.facades.brick:t.style==="pagoda_block"?this.textures.facades.chinatown:t.style==="casino"?this.textures.facades.casino:t.style==="container"||t.style==="warehouse"?this.textures.facades.container:t.style==="terminal"||t.style==="atc_tower"?this.textures.facades.terminal:t.style==="cliff"?this.textures.facades.cliff:this.textures.facades.glass,s=t.style==="pagoda_block"?this.textures.emissives.chinatown:t.style==="neon_tower"||t.style==="casino"?this.textures.emissives.neon:t.style==="container"||t.style==="cliff"?null:this.textures.emissives.windows,r=(l,c,h,d,u)=>{const m=Math.max(1,Math.round(l/72)),x=Math.max(1,Math.round(h/72)),y=n.clone();y.needsUpdate=!0,y.repeat.set(m,x);let g=null;s&&(g=s.clone(),g.needsUpdate=!0,g.repeat.set(m,x));const f=new ve({map:y,color:t.style==="container"?t.baseColor:16777215,emissive:g?new Bt(16777215):new Bt(0),emissiveMap:g,emissiveIntensity:.35,roughness:t.style==="skyscraper"?.55:.78,metalness:t.style==="container"||t.style==="terminal"?.28:.08}),T=t.style==="container"?this.textures.roofs.container:u&&(t.hasHelipad||t.style==="atc_tower")?this.textures.roofs.helipad:this.textures.roofs.concrete,b=new ve({map:T,color:t.style==="container"||t.style==="cliff"?t.roofColor:16777215,roughness:.85,metalness:.08});this.buildingMatCache.push(f,b);const S=new Ae(l,h,c),L=[f,f,b,f,f,f],R=new Xt(S,L);R.position.y=d+h*.5,R.castShadow=!0,R.receiveShadow=!0,e.add(R)},o=!!(t.tierHeight&&t.tierHeight>10),a=!!(o&&t.tier2Height&&t.tier2Height>10);r(t.w,t.h,t.height,0,!o),o&&t.tierHeight&&(r(t.w*.66,t.h*.66,t.tierHeight,t.height,!a),a&&t.tier2Height&&r(t.w*.4,t.h*.4,t.tier2Height,t.height+t.tierHeight,!0)),this.trackGroup.add(e)}getOrCreateCarVisual(t){const e=this.carVisuals.get(t.id);if(e)return e;const n=new Ve,s=new Ve;n.add(s);const r=new ve({color:t.color,roughness:.25,metalness:.55}),o=new ve({color:t.accent,roughness:.35,metalness:.3}),a=new ve({color:988970,roughness:.12,metalness:.8}),l=new Xt(new Ae(42,7.5,20),r);l.position.y=6,l.castShadow=!0,s.add(l);const c=new Xt(new Ae(42.5,7.8,4.5),o);c.position.y=6.1,s.add(c);const h=new Xt(new Ae(20,6,15.5),a);h.position.set(-2,12,0),h.castShadow=!0,s.add(h);const d=new ve({color:1120295,emissive:0}),u=new Xt(new Ae(4.5,2.5,22),d);u.position.set(-19,12,0),s.add(u);const m=new hn({color:10033947}),x=new Xt(new Ae(1.5,2.4,17),m);x.position.set(-21.2,6.8,0),s.add(x);const y=new Ii(2.6,16,6);y.rotateZ(Math.PI/2);const g=new hn({color:3718648,transparent:!0,opacity:.9}),f=new Xt(y,g),T=new Xt(y,g);f.position.set(-29,4.5,-5),T.position.set(-29,4.5,5),f.visible=!1,T.visible=!1,s.add(f,T);const b=new hi(4.4,4.4,3.2,10);b.rotateX(Math.PI/2);const S=new ve({color:724242,roughness:.9}),L=new Xt(b,S),R=new Xt(b,S),v=new Xt(b,S),w=new Xt(b,S);L.position.set(13,4.4,-10.5),R.position.set(13,4.4,10.5),v.position.set(-13,4.4,-10.5),w.position.set(-13,4.4,10.5),n.add(L,R,v,w);const _=new Ii(42,220,12,1,!0);_.translate(0,-110,0),_.rotateZ(Math.PI/2);const p=new hn({color:16708551,transparent:!0,opacity:.14,depthWrite:!1,blending:mr,side:Ke}),M=new Xt(_,p);M.position.set(20,5,0),M.visible=!1,n.add(M);const C=new Lh(16708551,0,340,.55,.65,1.2);C.position.set(18,9,0);const D=new de;D.position.set(180,0,0),n.add(C,D),C.target=D,this.scene.add(n);const B={root:n,bodyGroup:s,frontWheels:[L,R],spoiler:u,tailMat:m,flameL:f,flameR:T,headLightCone:M,spotLight:C,spotTarget:D};return this.carVisuals.set(t.id,B),B}snapCameraTo(t){this.camX=t.x,this.camZ=t.y}onDriftEvent(t,e,n){if(t.kind==="mini_turbo"&&t.isPlayer){this.turboPunch=Math.min(28,14+t.tier*5),this.shakeImpulse=Math.max(this.shakeImpulse,6+t.tier*3);const s=t.tier===3?"calloutTurbo3":t.tier===2?"calloutTurbo2":"calloutTurbo1";this.addCallout(t.x,22,t.y,Q(e,s),ri[t.tier],1.25),this.spawnSparkBurst(t.x,8,t.y,16+t.tier*8,ri[t.tier])}else t.kind==="nitro_burst"&&t.isPlayer?(this.turboPunch=34,this.shakeImpulse=Math.max(this.shakeImpulse,11),this.addCallout(t.x,26,t.y,Q(e,"calloutShockwave"),"#22d3ee",1.35),this.spawnSparkBurst(t.x,8,t.y,26,"#38bdf8"),this.shockwaves.push({x:t.x,z:t.y,radius:18,maxRadius:190,life:.42,maxLife:.42,color:"#38bdf8"})):t.kind==="nitro_vent"&&t.isPlayer?(this.addCallout(t.x,24,t.y,`${Q(e,"calloutPerfectVent")} +${t.value}`,"#facc15",1.2),this.spawnSparkBurst(t.x,8,t.y,14,"#facc15")):t.kind==="nitro_overheat"&&t.isPlayer?(this.shakeImpulse=Math.max(this.shakeImpulse,7),this.addCallout(t.x,22,t.y,Q(e,"calloutOverheat"),"#ef4444",1.2)):t.kind==="nitro_pad"&&t.isPlayer?(this.turboPunch=18,this.addCallout(t.x,22,t.y,Q(e,"calloutNitroPad"),"#38bdf8",1.18),this.shockwaves.push({x:t.x,z:t.y,radius:14,maxRadius:115,life:.34,maxLife:.34,color:"#22d3ee"})):t.kind==="slipstream"&&t.isPlayer?this.addCallout(t.x,22,t.y,Q(e,"calloutSlipstream"),"#bae6fd",1.05):t.kind==="tier_up"&&t.isPlayer?this.spawnSparkBurst(t.x,8,t.y,10,ri[t.tier]):t.kind==="apex_clip"&&t.isPlayer?(this.addCallout(t.x,24,t.y,`${Q(e,"calloutApex")} +${t.value}`,"#f59e0b",1.15),this.spawnSparkBurst(t.x,8,t.y,14,"#f59e0b")):t.kind==="wall_kiss"&&t.isPlayer?(this.addCallout(t.x,24,t.y,`${Q(e,"calloutWallKiss")} +${t.value}`,"#d946ef",1.25),this.spawnSparkBurst(t.x,8,t.y,20,"#d946ef"),this.shakeImpulse=Math.max(this.shakeImpulse,4.5)):t.kind==="combo_link"&&t.isPlayer?this.addCallout(t.x,28,t.y,`${Q(e,"calloutLink")} x${t.combo}`,"#38bdf8",1.2):t.kind==="wall_crash"&&t.isPlayer?(this.shakeImpulse=Math.max(this.shakeImpulse,14),this.addCallout(t.x,24,t.y,Q(e,"calloutLost"),"#ef4444",1.2),this.spawnSparkBurst(t.x,8,t.y,22,"#fb923c")):t.kind==="backfire"?this.spawnSparkBurst(t.x,6,t.y,7,"#fb923c"):t.kind==="lap"&&t.isPlayer&&this.addCallout(t.x,28,t.y,`${Q(e,"calloutLap")} ${t.value}`,"#22c55e",1.3)}markClipZoneFlash(t,e){this.clipFlashUntil.set(t,e+700)}addCallout(t,e,n,s,r,o=1){this.callouts.push({x:t,y:e,z:n,vy:34,text:s,color:r,life:1.05,maxLife:1.05,scale:o})}spawnSparkBurst(t,e,n,s,r){for(let o=0;o<s;o++){const a=Math.random()*Math.PI*2,l=90+Math.random()*230;this.sparks.push({x:t,y:e,z:n,vx:Math.cos(a)*l,vy:30+Math.random()*80,vz:Math.sin(a)*l,life:.28+Math.random()*.22,maxLife:.5,color:r})}}updateEffects(t,e,n="clear"){this.shakeTime+=e,this.shakeImpulse*=Math.exp(-8*e),this.turboPunch*=Math.exp(-6.5*e),this.lightningAlpha=Math.max(0,this.lightningAlpha-e*2.2);let s=!1;n==="storm"&&(this.nextLightningTimer-=e,this.nextLightningTimer<=0&&(this.nextLightningTimer=4.5+Math.random()*7,this.lightningAlpha=.72,s=!0));const r=n==="rain"||n==="storm";r&&Math.random()<(n==="storm"?.75:.45)&&this.splashes.push({x:this.camX+(Math.random()-.5)*900,z:this.camZ+(Math.random()-.5)*650,r:2,life:.35,maxLife:.35});for(const o of this.rainDrops)o.x-=o.speed*e*.32,o.y+=o.speed*e,o.y>1.05&&(o.y=-.05,o.x=Math.random()),o.x<-.05&&(o.x+=1.1);for(const o of this.fogPuffs)o.x+=o.vx*e,o.x<-.2&&(o.x=1.2),o.x>1.2&&(o.x=-.2);for(const o of t){const a=Math.cos(o.angle),l=Math.sin(o.angle),c=o.x-a*16,h=o.y-l*16,d=c-l*10,u=h+a*10,m=c+l*10,x=h-a*10,y=this.prevWheels.get(o.id);if(y&&(o.driftIntensity>.18||o.offRoad)&&Math.hypot(o.vx,o.vy)>95){const g=o.miniTurboTier>=2,f=o.offRoad?.42:g?o.miniTurboTier===3?.85:.95:.05,T=o.offRoad?.33:g?o.miniTurboTier===3?.25:.62:.06,b=o.offRoad?.24:g?o.miniTurboTier===3?.93:.1:.08;this.stampSkidQuad(y.lx,y.lz,d,u,.9,f,T,b),this.stampSkidQuad(y.rx,y.rz,m,x,.9,f,T,b)}if(this.prevWheels.set(o.id,{lx:d,lz:u,rx:m,rz:x}),(o.driftIntensity>.2||o.offRoad&&Math.hypot(o.vx,o.vy)>120||r&&Math.hypot(o.vx,o.vy)>260)&&Math.random()<.85){const g=o.driftIntensity>.68?2:1;for(let f=0;f<g;f++){const T=f===0?d:m,b=f===0?u:x,S=o.offRoad?"rgba(194, 168, 128, 0.45)":r?"rgba(186, 230, 253, 0.38)":o.miniTurboTier===3?"rgba(226, 214, 248, 0.52)":"rgba(235, 242, 252, 0.46)";this.smoke.push({x:T+(Math.random()-.5)*6,y:4,z:b+(Math.random()-.5)*6,vx:o.vx*.1+(Math.random()-.5)*32,vy:14+Math.random()*14,vz:o.vy*.1+(Math.random()-.5)*32,radius:r&&o.driftIntensity<.2?4:6+o.driftIntensity*6,life:.42+Math.random()*.25,maxLife:.68,color:S})}}if(o.nitroOverheated&&Math.random()<.75&&this.smoke.push({x:c,y:7,z:h,vx:-a*80+(Math.random()-.5)*40,vy:20,vz:-l*80+(Math.random()-.5)*40,radius:8,life:.38,maxLife:.38,color:"rgba(255, 255, 255, 0.62)"}),o.miniTurboTier>=1&&o.drifting&&Math.random()<.65){const g=ri[o.miniTurboTier],f=Math.random()<.5;this.sparks.push({x:f?d:m,y:5,z:f?u:x,vx:-a*(110+Math.random()*90)+(Math.random()-.5)*80,vy:20+Math.random()*45,vz:-l*(110+Math.random()*90)+(Math.random()-.5)*80,life:.22+Math.random()*.14,maxLife:.36,color:g})}o.wallGrindTimer>0&&Math.random()<.9&&this.sparks.push({x:c,y:6,z:h,vx:(Math.random()-.5)*180,vy:28+Math.random()*50,vz:(Math.random()-.5)*180,life:.24,maxLife:.24,color:"#fbbf24"})}for(let o=this.smoke.length-1;o>=0;o--){const a=this.smoke[o];a.x+=a.vx*e,a.y+=a.vy*e,a.z+=a.vz*e,a.radius+=18*e,a.life-=e,a.life<=0&&this.smoke.splice(o,1)}this.smoke.length>260&&this.smoke.splice(0,this.smoke.length-260);for(let o=this.sparks.length-1;o>=0;o--){const a=this.sparks[o];a.x+=a.vx*e,a.y+=a.vy*e,a.z+=a.vz*e,a.vy-=140*e,a.life-=e,a.life<=0&&this.sparks.splice(o,1)}this.sparks.length>240&&this.sparks.splice(0,this.sparks.length-240);for(let o=this.shockwaves.length-1;o>=0;o--){const a=this.shockwaves[o];a.life-=e;const l=1-a.life/a.maxLife;a.radius=16+(a.maxRadius-16)*l,a.life<=0&&this.shockwaves.splice(o,1)}for(let o=this.splashes.length-1;o>=0;o--){const a=this.splashes[o];a.life-=e,a.r+=26*e,a.life<=0&&this.splashes.splice(o,1)}this.splashes.length>70&&this.splashes.splice(0,this.splashes.length-70);for(let o=this.callouts.length-1;o>=0;o--){const a=this.callouts[o];a.y+=a.vy*e,a.vy*=Math.exp(-3*e),a.life-=e,a.life<=0&&this.callouts.splice(o,1)}return s}applyEnvironmentLighting(t,e,n){var a;const s=t==="rain"||t==="storm";if(this.roadMat){const l=s?this.textures.roadWet:this.textures.roadDry;if(this.roadMat.map!==l){const c=(a=this.roadMat.map)==null?void 0:a.repeat.clone(),h=l.clone();c&&h.repeat.copy(c),h.needsUpdate=!0,this.roadMat.map=h,this.roadMat.needsUpdate=!0}this.roadMat.roughness=s?.2:.85,this.roadMat.metalness=s?.35:.05}t==="fog"?this.scene.fog=new ho(e==="night"?1120295:9741240,.00145):this.scene.fog=null,e==="day"?(this.scene.background=new Bt(s?3359061:6583435),this.hemiLight.color.setHex(14742270),this.hemiLight.groundColor.setHex(3359061),this.hemiLight.intensity=s?.85:1.15,this.dirLight.color.setHex(16776171),this.dirLight.intensity=s?1:1.65,this.dirLight.position.set(this.camX+260,560,this.camZ+220)):e==="sunset"?(this.scene.background=new Bt(2758697),this.hemiLight.color.setHex(16628340),this.hemiLight.groundColor.setHex(1973067),this.hemiLight.intensity=.95,this.dirLight.color.setHex(16347926),this.dirLight.intensity=1.55,this.dirLight.position.set(this.camX+460,320,this.camZ+260)):(this.scene.background=new Bt(461332),this.hemiLight.color.setHex(3718648),this.hemiLight.groundColor.setHex(593174),this.hemiLight.intensity=.55,this.dirLight.color.setHex(9684477),this.dirLight.intensity=.68,this.dirLight.position.set(this.camX+200,520,this.camZ+180)),this.dirLight.target.position.set(this.camX,0,this.camZ);const r=e==="night"?1.15:e==="sunset"?.6:.08;for(const l of this.buildingMatCache){const c=l;c.emissiveMap&&(c.emissiveIntensity=r)}for(const[l,c]of this.clipZoneMeshes.entries()){const h=(this.clipFlashUntil.get(l)??0)>n;c.mesh.material.color.setHex(h?16777215:c.baseColor)}const o=.8+.5*Math.sin(n*.008);for(const l of this.boostPadMeshes)l.material.emissiveIntensity=o}projectWorldToScreen(t,e,n){const s=new U(t,e,n).project(this.camera);return{x:(s.x*.5+.5)*this.width,y:(-s.y*.5+.5)*this.height}}render(t,e,n,s,r,o,a,l,c,h,d,u){(e!==this.width||n!==this.height)&&this.resize(e,n);const m=new Set(r.map(p=>p.id));for(const[p,M]of this.carVisuals.entries())m.has(p)||(this.scene.remove(M.root),this.carVisuals.delete(p));for(const p of r){const M=this.getOrCreateCarVisual(p);M.root.position.set(p.x,.5,p.y),M.root.rotation.y=-p.angle,M.bodyGroup.rotation.x=p.bodyRoll*.14,M.bodyGroup.rotation.z=p.bodyPitch*.08,M.frontWheels[0].rotation.y=-p.steerAngle,M.frontWheels[1].rotation.y=-p.steerAngle,M.spoiler.material.color.set(ri[p.miniTurboTier]),M.tailMat.color.setHex(p.drifting||p.wallGrindTimer>0?16720418:8330525);const C=p.boosting;if(M.flameL.visible=C,M.flameR.visible=C,C){const B=.8+Math.random()*.7+(p.nitroBurstTimer>0?.65:0);M.flameL.scale.set(B,1,1),M.flameR.scale.set(B,1,1);const z=p.nitroBurstTimer>0?2282478:p.overboosting?16436245:p.miniTurboTimer>0?14239471:3718648;M.flameL.material.color.setHex(z)}const D=u==="night"||u==="sunset"||d==="fog";M.headLightCone.visible=D,M.spotLight.intensity=u==="night"?2.4:u==="sunset"?.9:0}const x=new Set(a.map(p=>p.sender));for(const[p,M]of this.peerMeshes.entries())x.has(p)||(this.scene.remove(M),this.peerMeshes.delete(p));for(const p of a){let M=this.peerMeshes.get(p.sender);if(!M){M=new Ve;const C=new Xt(new Ae(42,9,20),new ve({color:p.color,transparent:!0,opacity:.75}));C.position.y=6,M.add(C),this.scene.add(M),this.peerMeshes.set(p.sender,M)}M.position.set(p.x,.5,p.y),M.rotation.y=-p.angle}const y=Math.hypot(o.vx,o.vy),g=o.x+o.vx*.22,f=o.y+o.vy*.22,T=1-Math.exp(-8*c);this.camX+=(g-this.camX)*T,this.camZ+=(f-this.camZ)*T;const S=340+Math.min(1,y/760)*115+o.driftIntensity*22+(o.boosting?20:0)-this.turboPunch;this.camHeight+=(S-this.camHeight)*(1-Math.exp(-5.5*c));const L=o.driftIntensity>.45?(o.driftIntensity-.45)*3.2:0,R=this.shakeImpulse+L,v=R>.05?(Math.sin(this.shakeTime*53)*.6+Math.cos(this.shakeTime*89)*.4)*R:0,w=R>.05?(Math.cos(this.shakeTime*61)*.6+Math.sin(this.shakeTime*97)*.4)*R:0;this.camera.position.set(this.camX+v,this.camHeight,this.camZ+62+w),this.camera.lookAt(this.camX+v,0,this.camZ+w),this.applyEnvironmentLighting(d,u,h),this.webglRenderer.render(this.scene,this.camera);const _=this.overlayCtx;_.clearRect(0,0,this.width,this.height);for(const p of this.splashes){const M=this.projectWorldToScreen(p.x,1,p.z);_.strokeStyle=`rgba(186, 230, 253, ${p.life/p.maxLife*.42})`,_.lineWidth=1.6,_.beginPath(),_.arc(M.x,M.y,p.r*.9,0,Math.PI*2),_.stroke()}for(const p of this.smoke){const M=this.projectWorldToScreen(p.x,p.y,p.z);_.globalAlpha=Math.max(0,p.life/p.maxLife),_.fillStyle=p.color,_.beginPath(),_.arc(M.x,M.y,p.radius*1.15,0,Math.PI*2),_.fill()}_.globalAlpha=1;for(const p of this.shockwaves){const M=this.projectWorldToScreen(p.x,2,p.z);_.globalAlpha=Math.max(0,p.life/p.maxLife),_.strokeStyle=p.color,_.lineWidth=4,_.beginPath(),_.arc(M.x,M.y,p.radius*1.25,0,Math.PI*2),_.stroke()}_.globalAlpha=1;for(const p of this.sparks){const M=this.projectWorldToScreen(p.x,p.y,p.z);_.globalAlpha=Math.max(0,p.life/p.maxLife),_.strokeStyle=p.color,_.lineWidth=2.4,_.beginPath(),_.moveTo(M.x,M.y),_.lineTo(M.x-p.vx*.036,M.y-p.vz*.036),_.stroke()}_.globalAlpha=1;for(const p of r){if(p.isPlayer)continue;const M=this.projectWorldToScreen(p.x,18,p.y-18);_.save(),_.font="700 11px system-ui, -apple-system, sans-serif",_.textAlign="center",_.fillStyle="rgba(15,23,42,0.78)",_.fillRect(M.x-32,M.y-11,64,15),_.fillStyle="#f8fafc",_.fillText(p.name.slice(0,11),M.x,M.y),_.restore()}for(const p of a){const M=this.projectWorldToScreen(p.x,18,p.y-18);_.save(),_.font="700 11px system-ui, -apple-system, sans-serif",_.textAlign="center",_.fillStyle="#38bdf8",_.fillText(p.sender.slice(0,12),M.x,M.y),_.restore()}this.drawPlayerDiegeticArc(_,o);for(const p of this.callouts){const M=this.projectWorldToScreen(p.x,p.y,p.z),C=1-p.life/p.maxLife,D=C<.16?.65+C/.16*.55:1.2-C*.2;_.save(),_.globalAlpha=Math.min(1,p.life*2.2),_.translate(M.x,M.y),_.scale(p.scale*D,p.scale*D),_.font="900 18px system-ui, -apple-system, sans-serif",_.textAlign="center",_.lineWidth=4,_.strokeStyle="rgba(10,12,18,0.88)",_.strokeText(p.text,0,0),_.fillStyle=p.color,_.fillText(p.text,0,0),_.restore()}if(this.drawWeatherOverlay(_,this.width,this.height,d),o.boosting||y>580){const p=o.nitroBurstTimer>0?"#22d3ee":o.overboosting?"#facc15":o.miniTurboTimer>0?"#d946ef":l.accent;this.drawSpeedlines(_,this.width,this.height,p)}this.drawMinimap(_,this.width,this.height,s,r,l)}drawPlayerDiegeticArc(t,e){if(e.driftCharge<=.05&&e.comboGraceTimer<=0)return;const n=this.projectWorldToScreen(e.x,4,e.y);if(t.save(),t.translate(n.x,n.y),e.driftCharge>.05){const s=Math.min(1,e.driftCharge/2.95),r=ri[e.miniTurboTier];t.lineWidth=4.5,t.strokeStyle="rgba(15, 23, 42, 0.55)",t.beginPath(),t.arc(0,0,44,Math.PI*.65,Math.PI*1.35),t.stroke(),t.strokeStyle=r,t.beginPath(),t.arc(0,0,44,Math.PI*.65,Math.PI*(.65+.7*s)),t.stroke()}if(e.comboGraceTimer>0&&e.activeDrift>0){const s=Math.min(1,e.comboGraceTimer/2.25);t.lineWidth=4,t.strokeStyle="#38bdf8",t.beginPath(),t.arc(0,0,44,-Math.PI*.35,-Math.PI*.35+Math.PI*.7*s),t.stroke()}t.restore()}drawWeatherOverlay(t,e,n,s){if(s==="fog"){t.save();for(const r of this.fogPuffs){const o=r.x*e,a=r.y*n,l=t.createRadialGradient(o,a,10,o,a,r.r);l.addColorStop(0,`rgba(215, 225, 238, ${r.alpha})`),l.addColorStop(1,"rgba(215, 225, 238, 0)"),t.fillStyle=l,t.beginPath(),t.arc(o,a,r.r,0,Math.PI*2),t.fill()}t.restore();return}if(s==="rain"||s==="storm"){const r=s==="storm"?this.rainDrops.length:Math.floor(this.rainDrops.length*.65);t.save(),t.strokeStyle=s==="storm"?"rgba(186, 230, 253, 0.38)":"rgba(186, 230, 253, 0.26)",t.lineWidth=s==="storm"?1.7:1.25,t.beginPath();for(let o=0;o<r;o++){const a=this.rainDrops[o],l=a.x*e,c=a.y*n;t.moveTo(l,c),t.lineTo(l-a.len*.32,c+a.len)}t.stroke(),this.lightningAlpha>.01&&(t.fillStyle=`rgba(224, 242, 254, ${this.lightningAlpha*.55})`,t.fillRect(0,0,e,n)),t.restore()}}drawSpeedlines(t,e,n,s){t.save(),t.strokeStyle=s,t.globalAlpha=.22,t.lineWidth=2;const r=e*.5,o=n*.5,a=Math.min(e,n)*.36,l=Math.hypot(r,o);for(let c=0;c<20;c++){const h=c/20*Math.PI*2+(Math.random()-.5)*.08,d=a+Math.random()*80;t.beginPath(),t.moveTo(r+Math.cos(h)*d,o+Math.sin(h)*d),t.lineTo(r+Math.cos(h)*l,o+Math.sin(h)*l),t.stroke()}t.restore()}drawMinimap(t,e,n,s,r,o){const c=e-136-16,h=n-136-16;let d=1/0,u=-1/0,m=1/0,x=-1/0;for(const b of s.points)b.x<d&&(d=b.x),b.x>u&&(u=b.x),b.y<m&&(m=b.y),b.y>x&&(x=b.y);const g=112/(Math.max(u-d,x-m)||1),f=c+12+(112-(u-d)*g)*.5,T=h+12+(112-(x-m)*g)*.5;t.save(),t.fillStyle=o.mode==="dark"?"rgba(18, 18, 24, 0.78)":"rgba(255, 255, 255, 0.82)",t.strokeStyle=o.border,t.lineWidth=1,t.beginPath(),t.roundRect(c,h,136,136,12),t.fill(),t.stroke(),t.strokeStyle=o.muted,t.lineWidth=4,t.beginPath();for(let b=0;b<s.points.length;b++){const S=s.points[b],L=f+(S.x-d)*g,R=T+(S.y-m)*g;b===0?t.moveTo(L,R):t.lineTo(L,R)}t.closePath(),t.stroke();for(const b of r){const S=f+(b.x-d)*g,L=T+(b.y-m)*g;t.fillStyle=b.isPlayer?o.accent:b.color,t.beginPath(),t.arc(S,L,b.isPlayer?4.5:3,0,Math.PI*2),t.fill()}t.restore()}}const ds=1/120,Ua=9e4,dr=18,Tm=12,wi=["clear","rain","storm","fog"],Ri=["day","sunset","night"],Na={bestDriftScore:0,bestCombo:1,bestLapMs:0,totalDriftPoints:0,racesCompleted:0,racesWon:0,selectedCar:"s15",selectedTrack:"downtown",selectedMode:"race"};function fs(i){const t=Math.max(0,Math.floor(i)),e=Math.floor(t/6e4),n=Math.floor(t%6e4/1e3),s=Math.floor(t%1e3/100);return`${e}:${n.toString().padStart(2,"0")}.${s}`}function Fa(i){return i==="downtown"?"trackDowntown":i==="chinatown"?"trackChinatown":i==="harbor"?"trackHarbor":i==="airport"?"trackAirport":i==="canyon"?"trackCanyon":i==="strip"?"trackStrip":"trackExpressway"}function fr(i){return i==="rain"?"weatherRain":i==="storm"?"weatherStorm":i==="fog"?"weatherFog":"weatherClear"}function pr(i){return i==="sunset"?"timeSunset":i==="night"?"timeNight":"timeDay"}class Am{constructor(t){tt(this,"root");tt(this,"viewport");tt(this,"lang",Qt.getLanguage());tt(this,"theme",Qt.getTheme());tt(this,"stats",{...Na});tt(this,"mode","race");tt(this,"trackId","downtown");tt(this,"weather","clear");tt(this,"timeOfDay","sunset");tt(this,"carId","s15");tt(this,"track",Ls("downtown"));tt(this,"phase","warmup");tt(this,"modal","none");tt(this,"cars",[]);tt(this,"player");tt(this,"renderer");tt(this,"keys",new Set);tt(this,"lastShiftTapMs",0);tt(this,"pendingNitroBurst",!1);tt(this,"lastRafMs",0);tt(this,"accumulator",0);tt(this,"countdownTimer",0);tt(this,"lastCountdownInt",4);tt(this,"raceElapsedMs",0);tt(this,"voteRoundId",1);tt(this,"voteOptions",[]);tt(this,"votesByVoter",new Map);tt(this,"voteTimer",dr);tt(this,"aiVoteSchedule",[]);tt(this,"lastVoteUiTick",-1);tt(this,"remotePeers",new Map);tt(this,"lastNetSendMs",0);tt(this,"lastNetPollMs",0);tt(this,"coachText","");tt(this,"coachLoading",!1);tt(this,"finishNewRecord",!1);tt(this,"finishPlacement",1);tt(this,"hudEl");tt(this,"finishEl");tt(this,"modalEl");this.root=t,this.viewport=document.createElement("div"),this.viewport.style.position="absolute",this.viewport.style.inset="0",this.root.appendChild(this.viewport),this.renderer=new Em(this.viewport,this.track),this.buildOverlayContainers(),this.applyTheme(this.theme),this.setupGrid(!0),this.startVoteRound(dr),this.bindInputs(),this.handleResize(),window.addEventListener("resize",()=>this.handleResize()),Qt.onReady(()=>{this.lang=Qt.getLanguage(),this.theme=Qt.getTheme(),this.applyTheme(this.theme),this.loadPersistedStats(),this.renderOverlays()}),Qt.onLanguageChange(e=>{this.lang=e,this.renderOverlays()}),Qt.onThemeChange(e=>{this.theme=e,this.applyTheme(e)}),this.renderOverlays(),this.lastRafMs=performance.now(),requestAnimationFrame(e=>this.frame(e))}async loadPersistedStats(){const t=await Qt.data.get("stats");if(t.ok&&t.data&&typeof t.data=="object"&&!t.tampered){const e=t.data;this.stats={bestDriftScore:typeof e.bestDriftScore=="number"?e.bestDriftScore:0,bestCombo:typeof e.bestCombo=="number"?e.bestCombo:1,bestLapMs:typeof e.bestLapMs=="number"?e.bestLapMs:0,totalDriftPoints:typeof e.totalDriftPoints=="number"?e.totalDriftPoints:0,racesCompleted:typeof e.racesCompleted=="number"?e.racesCompleted:0,racesWon:typeof e.racesWon=="number"?e.racesWon:0,selectedCar:e.selectedCar&&e.selectedCar in Pi?e.selectedCar:"s15",selectedTrack:e.selectedTrack&&Co.includes(e.selectedTrack)?e.selectedTrack:"downtown",selectedMode:e.selectedMode==="drift"?"drift":"race"},this.carId=this.stats.selectedCar,this.mode=this.stats.selectedMode,this.renderOverlays()}}saveStats(){this.stats.selectedCar=this.carId,this.stats.selectedTrack=this.trackId,this.stats.selectedMode=this.mode,Qt.data.set("stats",this.stats)}applyTheme(t){const e=document.documentElement.style;e.setProperty("--bg",t.bg),e.setProperty("--surface",t.surface),e.setProperty("--card",t.card),e.setProperty("--border",t.border),e.setProperty("--text",t.text),e.setProperty("--muted",t.muted),e.setProperty("--accent",t.accent)}handleResize(){const t=Math.max(320,this.root.clientWidth),e=Math.max(240,this.root.clientHeight);this.renderer.resize(t,e)}bindInputs(){window.addEventListener("keydown",t=>{var r;if(t.key==="Escape"||t.key==="Tab")return;const e=(r=document.activeElement)==null?void 0:r.tagName;if(e==="INPUT"||e==="TEXTAREA")return;const n=t.code,s=this.keys.has(n);if(this.keys.add(n),n==="KeyE"&&!t.repeat)this.pendingNitroBurst=!0;else if((n==="ShiftLeft"||n==="ShiftRight")&&!s&&!t.repeat){const o=performance.now();o-this.lastShiftTapMs<270&&(this.pendingNitroBurst=!0),this.lastShiftTapMs=o}else n==="KeyM"&&!t.repeat?(Ee.setMuted(!Ee.isMuted()),this.renderHudControls()):n==="KeyR"&&!t.repeat&&(this.phase==="racing"||this.phase==="warmup")&&this.resetPlayerToCenterline()}),window.addEventListener("keyup",t=>{this.keys.delete(t.code)}),window.addEventListener("blur",()=>{this.keys.clear()})}resetPlayerToCenterline(){const t=this.track.points[this.player.trackIdx]??this.track.points[0];this.player.x=t.x,this.player.y=t.y,this.player.vx=0,this.player.vy=0,this.player.yawRate=0,this.player.angle=Math.atan2(t.ty,t.tx),this.player.activeDrift=0,this.player.combo=1,this.player.driftCharge=0,this.player.miniTurboTier=0}setupGrid(t){this.track=Ls(this.trackId);const e=Qt.getSettings(),n=[],s=Qt.getPlayerName(),r=Io({id:"player",name:s,isPlayer:!0,specId:this.carId,track:this.track,gridSlot:0});if(n.push(r),this.mode==="race"&&e.bots_enabled){const o=Math.max(0,Math.min(5,e.bot_count));for(let a=0;a<o;a++){const l=Do[a%Do.length],c=Io({id:`bot_${a}`,name:`AI-${a+1}`,isPlayer:!1,specId:l.specId,color:l.color,accent:l.accent,track:this.track,gridSlot:a+1,aiLaneOffset:(a%3-1)*32});n.push(c)}}this.cars=n,this.player=r,t&&(this.renderer.resetTrackSurface(this.track),this.renderer.snapCameraTo(this.player))}startVoteRound(t){this.voteRoundId+=1,this.votesByVoter.clear(),this.voteTimer=t,this.lastVoteUiTick=Math.ceil(t);const n=[...Co.filter(a=>a!==this.trackId)].sort(()=>Math.random()-.5),s=[n[0],n[1],n[2]];this.voteOptions=s.map((a,l)=>({index:l,trackId:a,weather:wi[Math.floor(Math.random()*wi.length)],timeOfDay:Ri[Math.floor(Math.random()*Ri.length)]})),this.aiVoteSchedule=[];const r=Qt.getSettings(),o=r.bots_enabled?Math.max(1,Math.min(5,r.bot_count)):0;for(let a=0;a<o;a++)this.aiVoteSchedule.push({voter:`AI-${a+1}`,atRemaining:Math.max(1.4,t-(1.4+a*1.8+Math.random())),choice:Math.floor(Math.random()*3),cast:!1})}castPlayerVote(t){const e=Qt.getPlayerName();this.votesByVoter.set(e,t),Qt.getLobby()&&Qt.send({kind:"map_vote",roundId:this.voteRoundId,optionIdx:t}),this.updateVoteCountsInPlace()}getVoteCounts(){const t=[0,0,0];for(const e of this.votesByVoter.values())(e===0||e===1||e===2)&&(t[e]+=1);return t}launchWinningVotedMap(){const t=this.getVoteCounts();let e=0,n=-1;for(let r=0;r<3;r++){const o=t[r]??0;o>n&&(n=o,e=r)}const s=this.voteOptions[e]??this.voteOptions[0];s&&(this.trackId=s.trackId,this.weather=s.weather,this.timeOfDay=s.timeOfDay),this.startSession()}startSession(){this.modal="none",this.setupGrid(!0),this.raceElapsedMs=0,this.countdownTimer=2.6,this.lastCountdownInt=4,this.phase="countdown",this.finishNewRecord=!1,this.saveStats(),this.renderOverlays()}returnToWarmup(){this.phase="warmup",this.setupGrid(!0),this.startVoteRound(dr),this.renderOverlays()}getPlayerInput(){const t=this.keys.has("KeyW")||this.keys.has("ArrowUp"),e=this.keys.has("KeyS")||this.keys.has("ArrowDown"),n=this.keys.has("KeyA")||this.keys.has("ArrowLeft"),s=this.keys.has("KeyD")||this.keys.has("ArrowRight"),r=this.keys.has("Space"),o=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight"),a=this.pendingNitroBurst;return this.pendingNitroBurst=!1,{throttle:(t?1:0)-(e?1:0),steer:(s?1:0)-(n?1:0),handbrake:r,boost:o,nitroBurst:a}}stepVoteTimer(t){if(this.modal!=="none")return;this.voteTimer=Math.max(0,this.voteTimer-t);let e=!1;for(const s of this.aiVoteSchedule)!s.cast&&this.voteTimer<=s.atRemaining&&(s.cast=!0,this.votesByVoter.set(s.voter,s.choice),e=!0);e&&this.updateVoteCountsInPlace();const n=Math.ceil(this.voteTimer);if(n!==this.lastVoteUiTick){this.lastVoteUiTick=n;const s=this.root.querySelector("[data-vote-timer]");s&&(s.textContent=`${Q(this.lang,"voteStartsIn")} ${n}s`)}this.voteTimer<=0&&this.launchWinningVotedMap()}frame(t){const e=(t-this.lastRafMs)/1e3;this.lastRafMs=t;const n=Math.min(.05,Math.max(.001,e));if(this.phase==="countdown"){this.countdownTimer-=n;const o=Math.ceil(this.countdownTimer);o!==this.lastCountdownInt&&o>=1&&o<=3&&(this.lastCountdownInt=o,Ee.playCountdown(!1)),this.countdownTimer<=0&&(this.phase="racing",Ee.playCountdown(!0),this.renderOverlays()),this.updateCountdownBanner()}if(this.phase==="racing"||this.phase==="warmup"){this.accumulator+=n;const o=[],a=this.getPlayerInput(),l=Qt.getSettings().bot_difficulty;for(;this.accumulator>=ds;){this.phase==="racing"&&(this.raceElapsedMs+=ds*1e3);for(const h of this.cars){const d=h.isPlayer?a:$l(h,this.track,l,this.player.totalProgress);Xl(h,d,this.track,ds,o,this.raceElapsedMs,this.weather,this.cars)}ql(this.cars),this.accumulator-=ds}for(const h of o)Ee.handleDriftEvent(h),this.renderer.onDriftEvent(h,this.lang,t),(h.kind==="apex_clip"||h.kind==="wall_kiss")&&this.player.lastClipZoneId&&this.renderer.markClipZoneFlash(this.player.lastClipZoneId,t);Ee.updateFromCar(this.player,a.throttle>0),Ee.updateWeather(this.weather,!0),this.renderer.updateEffects(this.cars,n,this.weather)&&Ee.playThunder(),this.phase==="warmup"?this.stepVoteTimer(n):this.phase==="racing"&&(this.mode==="race"&&this.player.lap>this.track.laps&&!this.player.finished?this.finishRun(t):this.mode==="drift"&&this.raceElapsedMs>=Ua&&this.finishRun(t)),this.syncMultiplayer(t),this.updateHud()}else this.phase==="finished"&&(Ee.updateWeather(this.weather,!1),this.renderer.updateEffects(this.cars,n,this.weather),this.stepVoteTimer(n),this.syncMultiplayer(t));const s=Math.max(320,this.root.clientWidth),r=Math.max(240,this.root.clientHeight);this.renderer.render(null,s,r,this.track,this.cars,this.player,Array.from(this.remotePeers.values()),this.theme,n,t,this.weather,this.timeOfDay),requestAnimationFrame(o=>this.frame(o))}finishRun(t){this.player.finished=!0,this.player.finishTime=this.raceElapsedMs,this.player.activeDrift>0&&(this.player.driftScore+=Math.round(this.player.activeDrift),this.player.activeDrift=0),Ee.silenceContinuous(),Ee.handleDriftEvent({kind:"finish",carId:this.player.id,isPlayer:!0,x:this.player.x,y:this.player.y,value:this.player.driftScore,tier:0,combo:this.player.bestCombo});const e=[...this.cars].sort((s,r)=>r.totalProgress-s.totalProgress);this.finishPlacement=e.findIndex(s=>s.id===this.player.id)+1;const n=this.player.driftScore+(this.mode==="race"?Math.max(0,7-this.finishPlacement)*500:0);this.finishNewRecord=n>this.stats.bestDriftScore,this.stats.bestDriftScore=Math.max(this.stats.bestDriftScore,n),this.stats.bestCombo=Math.max(this.stats.bestCombo,this.player.bestCombo),this.player.bestLapMs>0&&(this.stats.bestLapMs===0||this.player.bestLapMs<this.stats.bestLapMs)&&(this.stats.bestLapMs=this.player.bestLapMs),this.stats.totalDriftPoints+=this.player.driftScore,this.stats.racesCompleted+=1,this.mode==="race"&&this.finishPlacement===1&&(this.stats.racesWon+=1),Qt.reportScore(n),this.saveStats(),this.phase="finished",this.startVoteRound(Tm),this.renderOverlays(),this.askCoach(Q(this.lang,"coachAutoFinish"),!0)}syncMultiplayer(t){Qt.getLobby()&&(t-this.lastNetSendMs>70&&(this.lastNetSendMs=t,Qt.send({kind:"pose",x:Math.round(this.player.x),y:Math.round(this.player.y),vx:Math.round(this.player.vx),vy:Math.round(this.player.vy),angle:Number(this.player.angle.toFixed(3)),drifting:this.player.drifting,driftIntensity:Number(this.player.driftIntensity.toFixed(2)),miniTurboTier:this.player.miniTurboTier,color:this.player.color,accent:this.player.accent,lap:this.player.lap,driftScore:Math.round(this.player.driftScore+this.player.activeDrift)})),t-this.lastNetPollMs>180&&(this.lastNetPollMs=t,Qt.pollMessages().then(n=>{const s=Qt.getPlayerName();for(const r of n){const o=typeof r.sender=="string"?r.sender:"";if(!(!o||o===s)){if(r.kind==="map_vote"&&r.roundId===this.voteRoundId&&typeof r.optionIdx=="number"){this.votesByVoter.set(o,r.optionIdx),this.updateVoteCountsInPlace();continue}r.kind==="pose"&&(typeof r.x!="number"||typeof r.y!="number"||this.remotePeers.set(o,{sender:o,x:r.x,y:r.y,vx:typeof r.vx=="number"?r.vx:0,vy:typeof r.vy=="number"?r.vy:0,angle:typeof r.angle=="number"?r.angle:0,drifting:!!r.drifting,driftIntensity:typeof r.driftIntensity=="number"?r.driftIntensity:0,miniTurboTier:typeof r.miniTurboTier=="number"?r.miniTurboTier:0,color:typeof r.color=="string"?r.color:"#38bdf8",accent:typeof r.accent=="string"?r.accent:"#ffffff",lap:typeof r.lap=="number"?r.lap:1,driftScore:typeof r.driftScore=="number"?r.driftScore:0,updatedAt:t}))}}for(const[r,o]of this.remotePeers.entries())t-o.updatedAt>4e3&&this.remotePeers.delete(r)})))}async askCoach(t,e=!1){var r;if(!t.trim()||this.coachLoading)return;this.coachLoading=!0,this.coachText=Q(this.lang,"coachAsking"),(this.modal==="coach"||this.phase==="finished")&&this.renderOverlays();const n=`[Mode:${this.mode} Track:${this.trackId} Weather:${this.weather} Time:${this.timeOfDay} Car:${this.carId} DriftScore:${Math.round(this.player.driftScore)} BestCombo:x${this.player.bestCombo}] `,s=await Qt.ai.chat({model:"0.6B",system_prompt:Q(this.lang,"coachPromptSystem"),prompt_prefix:n,prompt:t,restrictions:{language:this.lang,max_tokens:e?80:140,max_chars:e?220:380,temperature:.7}});this.coachLoading=!1,this.coachText=((r=s.reply)==null?void 0:r.trim())||"Hold Shift into the Overboost heat zone, then tap E for Shockwave Burst!",this.renderOverlays()}buildOverlayContainers(){this.hudEl=document.createElement("div"),this.hudEl.className="hud-layer",this.finishEl=document.createElement("div"),this.finishEl.className="overlay hidden",this.modalEl=document.createElement("div"),this.modalEl.className="overlay hidden",this.root.appendChild(this.hudEl),this.root.appendChild(this.finishEl),this.root.appendChild(this.modalEl)}renderOverlays(){this.hudEl.classList.toggle("hidden",this.phase==="finished"),this.finishEl.classList.toggle("hidden",this.phase!=="finished"),this.modalEl.classList.toggle("hidden",this.modal==="none"),(this.phase==="warmup"||this.phase==="racing"||this.phase==="countdown")&&this.renderHudShell(),this.phase==="finished"&&this.renderFinish(),this.modal!=="none"&&this.renderModal()}renderVoteCardsHtml(){const t=this.lang,e=this.votesByVoter.get(Qt.getPlayerName()),n=this.getVoteCounts();return`
      <div class="vote-grid">
        ${this.voteOptions.map(s=>{const r=e===s.index,o=n[s.index]??0,a=o===1?Q(t,"voteVoteSingular"):Q(t,"voteVotes");return`
            <button type="button" class="vote-card ${r?"selected":""}" data-vote-opt="${s.index}">
              <canvas class="vote-preview" width="240" height="108" data-preview-opt="${s.index}"></canvas>
              <strong style="font-size:12px;">${Q(t,Fa(s.trackId))}</strong>
              <div class="vote-meta">
                <span class="vote-tag">${Q(t,fr(s.weather))}</span>
                <span class="vote-tag">${Q(t,pr(s.timeOfDay))}</span>
              </div>
              <div class="vote-count-row">
                <span class="vote-count-pill" data-vote-count="${s.index}">${o} ${a}</span>
                <span data-vote-status="${s.index}" style="color:var(--accent);">${r?Q(t,"voteLocked"):""}</span>
              </div>
            </button>`}).join("")}
      </div>
    `}mountVoteCards(){const t=this.root.querySelector("[data-vote-cards]");t&&(t.innerHTML=this.renderVoteCardsHtml(),t.querySelectorAll("[data-preview-opt]").forEach(e=>{const n=Number(e.dataset.previewOpt??0),s=this.voteOptions[n];s&&bm(e,Ls(s.trackId),s.weather,s.timeOfDay)}),t.querySelectorAll("[data-vote-opt]").forEach(e=>{e.onclick=()=>{const n=Number(e.dataset.voteOpt??0);this.castPlayerVote(n)}}))}updateVoteCountsInPlace(){const t=this.lang,e=this.votesByVoter.get(Qt.getPlayerName()),n=this.getVoteCounts();for(const s of this.voteOptions){const r=this.root.querySelector(`[data-vote-opt="${s.index}"]`),o=this.root.querySelector(`[data-vote-count="${s.index}"]`),a=this.root.querySelector(`[data-vote-status="${s.index}"]`),l=n[s.index]??0,c=l===1?Q(t,"voteVoteSingular"):Q(t,"voteVotes");r&&r.classList.toggle("selected",e===s.index),o&&(o.textContent=`${l} ${c}`),a&&(a.textContent=e===s.index?Q(t,"voteLocked"):"")}}renderHudShell(){var n;const t=this.lang,e=this.phase==="warmup";this.hudEl.innerHTML=`
      <div class="hud-top-left">
        ${e?`<div class="hud-pill">
                <span class="hud-label">${Q(t,"voteWarmupBadge")}</span>
                <span class="hud-val" style="font-size:14px;">${Q(t,Fa(this.trackId))}</span>
                <span class="hud-label">${Q(t,fr(this.weather))} · ${Q(t,pr(this.timeOfDay))}</span>
               </div>`:`<div class="hud-pill" id="hud-lap-pill">
                <span class="hud-label">${Q(t,"hudLap")}</span>
                <span class="hud-val" id="hud-lap-val">1 / ${this.track.laps}</span>
               </div>
               <div class="hud-pill" id="hud-pos-pill">
                <span class="hud-label">${Q(t,"hudPos")}</span>
                <span class="hud-val" id="hud-pos-val">1 / ${this.cars.length}</span>
               </div>
               <div class="hud-pill">
                <span class="hud-label">${Q(t,"hudTime")}</span>
                <span class="hud-val" id="hud-time-val">0:00.0</span>
               </div>`}
      </div>

      <div class="hud-top-center">
        ${e?`<div class="warmup-vote-dock">
                <div class="vote-header">
                  <strong>${Q(t,"voteTitle")}</strong>
                  <span style="color:var(--muted);" data-vote-timer>${Q(t,"voteStartsIn")} ${Math.ceil(this.voteTimer)}s</span>
                </div>
                <div data-vote-cards></div>
                <div class="action-row">
                  <span style="font-size:11px;color:var(--muted);">${Q(t,"voteSubtitle")}</span>
                  <button type="button" class="primary" id="warmup-launch-btn">${Q(t,"voteNowBtn")}</button>
                </div>
               </div>`:`<div class="drift-score-box">
                <div style="display:flex;flex-direction:column;">
                  <span class="hud-label">${Q(t,"hudScore")}</span>
                  <span class="hud-val" id="hud-drift-total">0</span>
                </div>
                <div style="display:flex;flex-direction:column;">
                  <span class="hud-label">${Q(t,"hudCombo")}</span>
                  <span class="hud-val" id="hud-drift-active">+0</span>
                </div>
                <span class="combo-badge" id="hud-combo-badge">x1</span>
               </div>
               <div class="turbo-bar-wrap">
                <span>${Q(t,"hudTurboCharge")}</span>
                <div class="turbo-track"><div class="turbo-fill" id="hud-turbo-fill"></div></div>
                <span id="hud-turbo-tier">${Q(t,"tierNone")}</span>
               </div>`}
      </div>

      <div class="hud-top-right">
        ${e?`<button type="button" id="hud-btn-weather">${Q(t,"weatherBtn")}: ${Q(t,fr(this.weather))}</button>
               <button type="button" id="hud-btn-time">${Q(t,"timeBtn")}: ${Q(t,pr(this.timeOfDay))}</button>
               <button type="button" id="hud-btn-garage">${Q(t,"garageBtn")}</button>
               <button type="button" id="hud-btn-coach">${Q(t,"coachBtn")}</button>
               <button type="button" id="hud-btn-stats">${Q(t,"statsBtn")}</button>`:`<button type="button" id="hud-btn-menu">${Q(t,"menuBtn")}</button>`}
        <button type="button" id="hud-btn-mute">${Ee.isMuted()?Q(t,"unmuteBtn"):Q(t,"muteBtn")}</button>
        <button type="button" class="danger" id="hud-btn-leave">${Q(t,"leaveBtn")}</button>
      </div>

      <div class="hud-bottom-left">
        <div class="hud-pill">
          <div class="gauge-row">
            <div>
              <span class="hud-label">${Q(t,"hudSpeed")}</span>
              <div class="hud-val" id="hud-speed-val">0</div>
            </div>
            <div style="text-align:right;">
              <span class="hud-label">${Q(t,"hudGear")}</span>
              <div class="hud-val" id="hud-gear-val">1</div>
            </div>
          </div>
          <div class="heat-row" style="margin-top:4px;">
            <span class="hud-label">${Q(t,"hudNitro")}</span>
            <span class="nitro-status" id="hud-nitro-status">${Q(t,"nitroBurstReady")}</span>
          </div>
          <div class="nitro-cells">
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c0"></div></div>
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c1"></div></div>
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c2"></div></div>
          </div>
          <div class="heat-row">
            <span class="hud-label">${Q(t,"hudHeat")}</span>
            <div class="heat-track"><div class="heat-fill" id="hud-heat-fill"></div></div>
          </div>
        </div>
      </div>

      ${e?`<div class="hud-bottom-center">${Q(t,"controlsHint")}</div>`:""}

      <div class="countdown-banner ${this.phase==="countdown"?"":"hidden"}" id="hud-countdown">3</div>
    `,e&&(this.mountVoteCards(),(n=this.hudEl.querySelector("#warmup-launch-btn"))==null||n.addEventListener("click",()=>{this.launchWinningVotedMap()})),this.renderHudControls(),this.updateHud()}renderHudControls(){const t=this.hudEl.querySelector("#hud-btn-mute");t&&(t.textContent=Ee.isMuted()?Q(this.lang,"unmuteBtn"):Q(this.lang,"muteBtn"),t.onclick=()=>{Ee.setMuted(!Ee.isMuted()),this.renderHudControls()});const e=this.hudEl.querySelector("#hud-btn-leave");e&&(e.onclick=()=>Qt.leave());const n=this.hudEl.querySelector("#hud-btn-menu");n&&(n.onclick=()=>this.returnToWarmup());const s=this.hudEl.querySelector("#hud-btn-weather");s&&(s.onclick=()=>{const c=(wi.indexOf(this.weather)+1)%wi.length;this.weather=wi[c],this.renderHudShell()});const r=this.hudEl.querySelector("#hud-btn-time");r&&(r.onclick=()=>{const c=(Ri.indexOf(this.timeOfDay)+1)%Ri.length;this.timeOfDay=Ri[c],this.renderHudShell()});const o=this.hudEl.querySelector("#hud-btn-garage");o&&(o.onclick=()=>{this.modal="garage",this.renderOverlays()});const a=this.hudEl.querySelector("#hud-btn-coach");a&&(a.onclick=()=>{this.modal="coach",this.renderOverlays()});const l=this.hudEl.querySelector("#hud-btn-stats");l&&(l.onclick=()=>{this.modal="stats",this.renderOverlays()})}updateCountdownBanner(){const t=this.hudEl.querySelector("#hud-countdown");if(!t)return;t.classList.toggle("hidden",this.phase!=="countdown");const e=Math.ceil(this.countdownTimer);t.textContent=e>=1?String(e):Q(this.lang,"countdownGo")}updateHud(){const t=this.player,e=this.hudEl.querySelector("#hud-lap-pill"),n=this.hudEl.querySelector("#hud-pos-pill");e&&e.classList.toggle("hidden",this.mode==="drift"),n&&n.classList.toggle("hidden",this.mode==="drift"||this.cars.length<=1);const s=this.hudEl.querySelector("#hud-lap-val");s&&(s.textContent=`${Math.min(this.track.laps,t.lap)} / ${this.track.laps}`);const r=this.hudEl.querySelector("#hud-pos-val");if(r){const f=[...this.cars].sort((T,b)=>b.totalProgress-T.totalProgress).findIndex(T=>T.id===t.id)+1;r.textContent=`${f} / ${this.cars.length}`}const o=this.hudEl.querySelector("#hud-time-val");if(o){const g=this.mode==="drift"?Math.max(0,Ua-this.raceElapsedMs):this.raceElapsedMs;o.textContent=fs(g)}const a=this.hudEl.querySelector("#hud-drift-total");a&&(a.textContent=Math.round(t.driftScore).toLocaleString());const l=this.hudEl.querySelector("#hud-drift-active");l&&(l.textContent=`+${Math.round(t.activeDrift).toLocaleString()}`);const c=this.hudEl.querySelector("#hud-combo-badge");c&&(c.textContent=`x${t.combo}`,c.classList.toggle("active",t.drifting&&t.combo>1));const h=this.hudEl.querySelector("#hud-turbo-fill"),d=this.hudEl.querySelector("#hud-turbo-tier");if(h&&d){const g=Math.min(100,t.driftCharge/2.95*100);h.style.width=`${g.toFixed(1)}%`;const f=t.miniTurboTier===3?"#d946ef":t.miniTurboTier===2?"#f59e0b":t.miniTurboTier===1?"#38bdf8":"#64748b";h.style.background=f;const T=t.miniTurboTier===3?"tier3":t.miniTurboTier===2?"tier2":t.miniTurboTier===1?"tier1":"tierNone";d.textContent=Q(this.lang,T),d.style.color=f}const u=this.hudEl.querySelector("#hud-speed-val");u&&(u.textContent=String(Math.round(Math.hypot(t.vx,t.vy)*.36)));const m=this.hudEl.querySelector("#hud-gear-val");m&&(m.textContent=String(t.gear));for(let g=0;g<3;g++){const f=this.hudEl.querySelector(`#hud-nitro-c${g}`);if(!f)continue;const T=Math.max(0,Math.min(100,t.nitro-g*100));f.style.width=`${T.toFixed(1)}%`}const x=this.hudEl.querySelector("#hud-heat-fill");x&&(x.style.width=`${Math.round(t.nitroHeat)}%`,x.style.background=t.nitroOverheated?"#ef4444":t.nitroHeat>=55?"#facc15":"#38bdf8");const y=this.hudEl.querySelector("#hud-nitro-status");y&&(y.className="nitro-status",t.nitroOverheated?(y.classList.add("overheat"),y.textContent=Q(this.lang,"nitroOverheat")):t.overboosting?(y.classList.add("overboost"),y.textContent=Q(this.lang,"nitroOverboost")):t.nitro>=100?y.textContent=Q(this.lang,"nitroBurstReady"):y.textContent=`${Math.floor(t.nitro/100)} / 3`)}renderFinish(){const t=this.lang,e=Q(t,this.mode==="race"?"finishTitleRace":"finishTitleDrift");this.finishEl.innerHTML=`
      <div class="panel">
        <div class="panel-header">
          <h2 class="brand-title">${e}</h2>
          ${this.finishNewRecord?`<span class="combo-badge">${Q(t,"finishNewRecord")}</span>`:""}
        </div>

        <div class="list-box" style="max-height:none;">
          ${this.mode==="race"?`<div class="list-item"><span>${Q(t,"finishPlace")}</span><strong>#${this.finishPlacement} / ${this.cars.length}</strong></div>
                 <div class="list-item"><span>${Q(t,"finishTime")}</span><strong>${fs(this.player.finishTime)}</strong></div>
                 <div class="list-item"><span>${Q(t,"finishBestLap")}</span><strong>${this.player.bestLapMs?fs(this.player.bestLapMs):"--"}</strong></div>`:""}
          <div class="list-item"><span>${Q(t,"finishDriftScore")}</span><strong>${Math.round(this.player.driftScore).toLocaleString()}</strong></div>
          <div class="list-item"><span>${Q(t,"finishBestCombo")}</span><strong>x${this.player.bestCombo}</strong></div>
        </div>

        ${this.coachText?`<div class="coach-reply">${this.coachText}</div>`:""}

        <div class="vote-header">
          <strong>${Q(t,"voteTitle")}</strong>
          <span style="color:var(--muted);" data-vote-timer>${Q(t,"voteStartsIn")} ${Math.ceil(this.voteTimer)}s</span>
        </div>
        <div data-vote-cards></div>

        <div class="action-row">
          <div class="action-group">
            <button type="button" class="primary" data-fin="vote-go">${Q(t,"voteNowBtn")}</button>
            <button type="button" data-fin="retry">${Q(t,"retryBtn")}</button>
            <button type="button" data-fin="warmup">${Q(t,"menuBtn")}</button>
          </div>
          <button type="button" class="danger" data-fin="leave">${Q(t,"leaveBtn")}</button>
        </div>
      </div>
    `,this.mountVoteCards(),this.finishEl.querySelector('[data-fin="vote-go"]').onclick=()=>this.launchWinningVotedMap(),this.finishEl.querySelector('[data-fin="retry"]').onclick=()=>this.startSession(),this.finishEl.querySelector('[data-fin="warmup"]').onclick=()=>this.returnToWarmup(),this.finishEl.querySelector('[data-fin="leave"]').onclick=()=>Qt.leave()}renderModal(){var e;const t=this.lang;if(this.modal==="garage"){const n=Qt.getPlayerName(),s=Object.values(Pi);this.modalEl.innerHTML=`
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="brand-title">${Q(t,"garageBtn")} · ${Q(t,"title")}</h2>
            </div>
            <div class="player-badge">
              <span>${Q(t,"playerLabel")}:</span>
              <input type="text" readonly disabled value="${n.replace(/"/g,"&quot;")}" />
            </div>
          </div>

          <div class="seg-row">
            <button type="button" class="choice-card ${this.mode==="race"?"selected":""}" data-mode="race">
              <strong>${Q(t,"modeRace")}</strong>
            </button>
            <button type="button" class="choice-card ${this.mode==="drift"?"selected":""}" data-mode="drift">
              <strong>${Q(t,"modeDrift")}</strong>
            </button>
          </div>

          <div>
            <div class="section-label">${Q(t,"carLabel")}</div>
            <div class="seg-row">
              ${s.map(r=>`
                <button type="button" class="choice-card ${this.carId===r.id?"selected":""}" data-car="${r.id}">
                  <div class="car-swatch" style="background: ${r.color};"></div>
                  <strong>${r.name}</strong>
                  <div class="mini-stat"><span>${Q(t,"statSpeed")}</span><div class="mini-bar"><div style="width:${r.statSpeed}%"></div></div></div>
                  <div class="mini-stat"><span>${Q(t,"statDrift")}</span><div class="mini-bar"><div style="width:${r.statDrift}%"></div></div></div>
                  <div class="mini-stat"><span>${Q(t,"statControl")}</span><div class="mini-bar"><div style="width:${r.statControl}%"></div></div></div>
                </button>`).join("")}
            </div>
          </div>

          <div class="action-row">
            <button type="button" class="primary" data-close="1">${Q(t,"close")}</button>
          </div>
        </div>
      `,this.modalEl.querySelectorAll("[data-mode]").forEach(r=>{r.onclick=()=>{this.mode=r.dataset.mode,this.setupGrid(!1),this.saveStats(),this.renderModal()}}),this.modalEl.querySelectorAll("[data-car]").forEach(r=>{r.onclick=()=>{this.carId=r.dataset.car;const o=Pi[this.carId];this.player.specId=this.carId,this.player.color=o.color,this.player.accent=o.accent,this.saveStats(),this.renderModal()}})}else this.modal==="coach"?(this.modalEl.innerHTML=`
        <div class="modal-panel">
          <div class="panel-header">
            <strong>${Q(t,"coachBtn")}</strong>
            <button type="button" data-close="1">${Q(t,"close")}</button>
          </div>
          <div class="action-group">
            <button type="button" data-q="1">${Q(t,"coachQuick1")}</button>
            <button type="button" data-q="2">${Q(t,"coachQuick2")}</button>
            <button type="button" data-q="3">${Q(t,"coachQuick3")}</button>
          </div>
          <div class="action-group">
            <input class="text-input" id="coach-input" placeholder="${Q(t,"coachPlaceholder")}" />
            <button type="button" class="primary" id="coach-send">${Q(t,"coachSend")}</button>
          </div>
          ${this.coachText?`<div class="coach-reply">${this.coachText}</div>`:""}
        </div>
      `,this.modalEl.querySelector('[data-q="1"]').onclick=()=>void this.askCoach(Q(t,"coachQuick1")),this.modalEl.querySelector('[data-q="2"]').onclick=()=>void this.askCoach(Q(t,"coachQuick2")),this.modalEl.querySelector('[data-q="3"]').onclick=()=>void this.askCoach(Q(t,"coachQuick3")),this.modalEl.querySelector("#coach-send").onclick=()=>{const n=this.modalEl.querySelector("#coach-input");n!=null&&n.value.trim()&&this.askCoach(n.value.trim())}):this.modal==="stats"&&(this.modalEl.innerHTML=`
        <div class="modal-panel">
          <div class="panel-header">
            <strong>${Q(t,"statsTitle")}</strong>
            <button type="button" data-close="1">${Q(t,"close")}</button>
          </div>
          <div class="list-box" style="max-height:none;">
            <div class="list-item"><span>${Q(t,"statsBestScore")}</span><strong>${this.stats.bestDriftScore.toLocaleString()}</strong></div>
            <div class="list-item"><span>${Q(t,"statsBestCombo")}</span><strong>x${this.stats.bestCombo}</strong></div>
            <div class="list-item"><span>${Q(t,"statsBestLap")}</span><strong>${this.stats.bestLapMs?fs(this.stats.bestLapMs):"--"}</strong></div>
            <div class="list-item"><span>${Q(t,"statsTotalPts")}</span><strong>${this.stats.totalDriftPoints.toLocaleString()}</strong></div>
            <div class="list-item"><span>${Q(t,"statsRaces")}</span><strong>${this.stats.racesCompleted}</strong></div>
            <div class="list-item"><span>${Q(t,"statsWins")}</span><strong>${this.stats.racesWon}</strong></div>
          </div>
          <div class="action-row">
            <button type="button" class="danger" id="stats-clear-btn">${Q(t,"statsClear")}</button>
          </div>
        </div>
      `,this.modalEl.querySelector("#stats-clear-btn").onclick=async()=>{this.stats={...Na},await Qt.data.delete("stats"),this.renderModal()});(e=this.modalEl.querySelector("[data-close]"))==null||e.addEventListener("click",()=>{this.modal="none",this.renderOverlays()})}}const Sl=document.getElementById("app");if(!Sl)throw new Error("Root #app element not found");new Am(Sl);
