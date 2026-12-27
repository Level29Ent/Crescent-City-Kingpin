import './ios-compat.ts';
import {createTouchLook,touchZone,analogResponse,MIN_PITCH,MAX_PITCH} from './touch-look.ts';
import {clampDelta,createFrameLoop,createSaveCoalescer,installTouchRecovery} from './frame-safety.ts';
import {movePlayer,resolvePlayer,findVehicleExit,vehicleContact,type VehicleCollider,type StaticWorld} from './vehicle-collision.ts';
import {ADVENTURE_ROUTE,adventureObjective,adventureInteract,tickAdventure,hitConvoy,hurtAdventurePassenger} from './city-adventures.ts';
import {refreshPhone,missionHistory,phonePanel} from './city-phone.ts';
import {squadDecision,flankPoint} from './squad-tactics.ts';
import {businessClosed,witnessRecognizes,localConversation,purchaseBackroomKey} from './city-memory.ts';
import {newActionMotion,startJump,startDodge,tickActionMotion,movementHeading,nextOwnedWeapon} from './action-controls.ts';
import {ACTION_CAMPAIGN,actionStage,actionObjective,retryActionChapter,checkpointAction,tickActionChapter} from './action-campaign.ts';
import {missionGuidance} from './mission-guide.ts';
import {startRaid,raidInterior,raidInstruction,tickRaid,raiseRaidAlarm,ROBBABLE} from './street-heists.ts';
import {createRaceDriver} from './race-driver.ts';
import {addEmpireLife} from './empire-life.ts';
import {nearestContact,worldActivities,contactMapLocations,type ContactPosition} from './world-activities.ts';
import {addWorldContactArt} from './world-contact-art.ts';
import {RACES,OUTFITS,pursuitObjective,pursuitInteract,tickPursuits} from './pursuits.ts';
import {applyLivery,applyWardrobe} from './pursuits-art.ts';
import {newBossPattern,tickBoss,insideBossCone,bossStyle,type BossPattern} from './boss-tactics.ts';
import {captureCheckpoint,invalidateCompletedCheckpoint,retryCheckpoint} from './checkpoints.ts';
import {openingAdvice,encounterGuards,choiceEffects,journalNote} from './depth.ts';
import {newEnemyMind,updateEnemyMind,hurtEnemyMind,acceptSurrender,type EnemyMind} from './enemy-reactions.ts';
import {contactPortrait} from './contact-portrait.ts';
import {inspectNeighborhood} from './field-notes.ts';
import {missionCard,missionProof,ledger,type MissionCard} from './mission-presentation.ts';
import {canonicalKey,keyLabel,NEIGHBORHOODS,palette,damageAngle,missionDelta} from './polish.ts';
import {prepareReplay,replayActive,replayCompleted,replayVerdict,canPersistReplay,type ReplayChoice} from './mission-replay.ts';
import {createMapRoute,drawRoads,drawMapIcon,miniPoint} from './minimap.ts';
import {addNeighborhoodArt} from './neighborhood-art.ts';
import {districtReadyForBoss} from './combat-progress.ts';
import {exitBeforeActivity,vehicleExit} from './interaction-policy.ts';
import {applyLicensePlate} from './vehicle-plates.ts';
import {venturePoint,ventureInteract,tickKingpin,guardsRequired,vehicleRecord,plateLabel,reportTheft,impoundVehicle,useDistraction,canTakedown,injureCompanion,retireVentureActors} from './kingpin.ts';
import {tickAtmosphere} from './city-atmosphere.ts';
import {initialQuality,newFrameBudget,sampleFrame,renderBudget,type Quality} from './performance.ts';
import {createCityNavigator,routeAgent,type RouteAgent} from './city-navigation.ts';
import {createCoverPlanner,coverPhase,type CoverChoice} from './tactics.ts';
import {damagePassenger,updateBoarding,passengerTrafficImpact} from './rescue.ts';
import {newPursuit,tickPursuit,pursuitLabel} from './pursuit.ts';
import {driveStep,impactVehicle,handlingProfile} from './driving.ts';
import {OPERATIONS,operationObjective,operationInteract,tickOperation,localService,businessHours,trained,reputationGain} from './living-city.ts';
import {resetAfterDeath} from './campaign.ts';
import {sphereHit,actorHit,damageFalloff,spreadMultiplier} from './gunplay.ts';
// Crescent City Kingpin: standalone single-player game. Plain three.js, no engine, no server.
import * as THREE from "three";
import { createSkyEnvironment, createFilmGrade } from "./cinematic.ts";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { cityClock, demandIndex, deliveryPay, deliveryBonus, updateReserve } from "./dynamics.ts";
import {
  BUSINESSES, DISTRICTS, DROPS, HQ, PARKED_CARS, SHOP, SPAWN, WEAPONS, BUILDINGS,
  GOAL, MAX_HP, RESPAWN_SECONDS, castWorld, pushOut, walkable, districtAt, type SfxName,
} from "./world.ts";
import { carColors, createCar, createPerson, loadCarModels, type Car, type Person, type PersonKind } from "./actors.ts";
import { createScenery } from "./scenery.ts";
import { createSound } from "./audio.ts";
import { createImpacts } from "./effects.ts";
import { BLOCKS, addHeat, bonus, captureBlock, failMission, newCampaign, offlineProgress, revenuePerMinute, resolveDefense, tickCampaign, unlock } from './campaign.ts';
import { encodeSave, decodeSave } from './persistence.ts';
import { TUTORIAL, advanceTutorial, peakMultiplier, dailyRoute, dailyCheckpoint, milestoneRewards, legacyInheritance } from './legacy.ts';
import { SaveStore } from './persistence.ts';
import { createEmpireUI } from './empire-ui.ts';
import './campaign.css';
import './hud.css';
import { missionSession, INTRO_SHOTS, introShot } from './session.ts';
import { mountJoystick } from './joystick.ts';
import { INTERIORS, nearestEntrance, indoorMove, createInterior, type InteriorDefinition } from './interiors.ts';
import { conditions, VEHICLES, MISSIONS, missionInteract, tickExpansion, inventoryCap, cashCap, furnished } from './expansion.ts';
import { createFestival } from './festival.ts';
import { createMoneyBundle } from './money.ts';
import {approach,atPoint,mapLocations,namedDestination,destinationInterior,type MapLocation} from './navigation.ts';
import {recon,HEISTS,plan} from './expansion.ts';
import {applyBodyStyle} from './car-style.ts';
import {workObjective,workInteract,tickWork} from './lifestyle.ts';
import {STORIES,DISCOVERIES,storyInteract,storyObjective,discover,coverReduction} from './city-stories.ts';
import {inspectSupplies,atSupply,useMedkit} from './building-activities.ts';
import {addEntranceArt} from './entrance-art.ts';
import {createStreetLife} from './street-life.ts';
import { createWeather } from './weather.ts';
import { mountLevel29Hub } from './level29-hub.ts';
import './level29-hub.css';
import './mobile-controls.css';
import './console-ui.css';
import { createHoodArt } from './hood-art.ts';
import { createCityDressing } from './city-dressing.ts';
import { createConsoleUI, type MapPin } from './console-ui.ts';
import { FRONTS, STORY_STEPS, CHAPTERS_STORY, isFront, storyState, currentStory, advanceStory, buyFront, storyInteractAt, tickFronts, collectInteriorCash, acceptFavor, completeFavor, beginEmpireStory, type FrontId } from './empire-story.ts';
import { HOODS } from './hood-layout.ts';
// Reserve the toolbar's actual wrapped height (including the optional parade button).
const toolbar = document.getElementById('toolbar')!;
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--toolbar-height', `${Math.ceil(toolbar.getBoundingClientRect().height)}px`);
}).observe(toolbar);
const hudDetailsToggle = document.getElementById('hudDetailsToggle')!;
const hudDetails = document.getElementById('hudDetails')!;
hudDetailsToggle.onclick = () => {
  hudDetails.hidden = !hudDetails.hidden;
  hudDetailsToggle.setAttribute('aria-expanded', String(!hudDetails.hidden));
};
const store = new SaveStore();
const loaded = await store.load();
const C = loaded?.campaign ?? newCampaign();
if (!loaded) beginEmpireStory(C);
let replayPreparing=false;
let practice:null|{choice:ReplayChoice;challenge:'finish'|'quiet'|'speed';elapsed:number;shots:number;finished:boolean}=null;
const offline = loaded ? offlineProgress(C, Math.max(0, (Date.now() - loaded.savedAt) / 1000)) : null;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dist2 = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

// ───────── renderer ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
$("app").appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 1400);
scene.add(camera);
createSkyEnvironment(renderer, scene);
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const contactShadows = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight, 16);
contactShadows.kernelRadius = 5;
contactShadows.minDistance = .0002;
contactShadows.maxDistance = .012;
composer.addPass(contactShadows);
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.28, 0.55, 1.0);
composer.addPass(bloom);
composer.addPass(createFilmGrade());
composer.addPass(new OutputPass());
const edgeAA = new ShaderPass(FXAAShader);
composer.addPass(edgeAA);
const quality = $<HTMLSelectElement>("quality");
const frameBudget=newFrameBudget();
let savedQuality: string | null = null;
try{savedQuality=localStorage.getItem('cck.quality');}catch{}
quality.value=initialQuality(savedQuality);
let graphics=renderBudget(quality.value as Quality,frameBudget,devicePixelRatio);
function applyGraphics(){
  graphics=renderBudget(quality.value as Quality,frameBudget,devicePixelRatio);
  renderer.setPixelRatio(graphics.pixelRatio);renderer.shadowMap.enabled=graphics.shadows;bloom.enabled=graphics.bloom;contactShadows.enabled=graphics.contactShadows;edgeAA.enabled=graphics.bloom;resize();
}
quality.addEventListener('change',()=>{frameBudget.scale=1;frameBudget.slow=frameBudget.fast=0;try{localStorage.setItem('cck.quality',quality.value);}catch{}applyGraphics();});
let resizeKey='';
const resize = () => {
  const key=[window.innerWidth,window.innerHeight,renderer.getPixelRatio(),graphics.pixelRatio].join(':');
  if(key===resizeKey&&!contextLost)return;
  resizeKey=key;
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  // Contact shadows are deliberately half-resolution and cinematic-only.
  contactShadows.setSize(Math.max(1, Math.round(window.innerWidth * graphics.pixelRatio * .5)), Math.max(1, Math.round(window.innerHeight * graphics.pixelRatio * .5)));
  edgeAA.uniforms.resolution.value.set(1 / (window.innerWidth * graphics.pixelRatio), 1 / (window.innerHeight * graphics.pixelRatio));
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
};
window.addEventListener("resize", applyGraphics);
applyGraphics();

const abort = new AbortController();
const sound = createSound(abort.signal);
sound.configure(C.audio);
const scenery = createScenery(scene);
addNeighborhoodArt(scene);
const hoodArt = createHoodArt(scene);
const cityDressing = createCityDressing(scene);
let consoleUI: ReturnType<typeof createConsoleUI> | null = null;
let empireTurf: FrontId | null = null;
let storyOpeningShown = false;
const lootBag=new THREE.Mesh(new THREE.BoxGeometry(.55,.45,.28),new THREE.MeshStandardMaterial({color:0x443328}));scene.add(lootBag);lootBag.visible=false;
const impacts = createImpacts(scene);
const tireSmoke=createImpacts(scene,true);
let lastCleaned=C.stats.cleaned;
const entranceArt=addEntranceArt(scene);
const worldContactArt=addWorldContactArt(scene,C);
const streetLife=createStreetLife(scene);
const empireLife=addEmpireLife(scene);
const coverStations=[{x:0,z:-115},{x:120,z:175},{x:-180,z:6},{x:60,z:6}];
const npcNavigation=createCityNavigator((x,z)=>!coverStations.some(p=>Math.abs(x-p.x)<2.05&&Math.abs(z-p.z)<1.05));
const coverPlanner=createCoverPlanner(coverStations,npcNavigation.clear);
const coverGeo=new THREE.BoxGeometry(3,1.1,1),coverMat=new THREE.MeshStandardMaterial({color:0x706e51,roughness:1});
for(const p of coverStations){const wall=new THREE.Mesh(coverGeo,coverMat);wall.position.set(p.x,.55,p.z);scene.add(wall);}
const discoveryGeo=new THREE.OctahedronGeometry(.7),discoveryMat=new THREE.MeshStandardMaterial({color:0xf4c268,emissive:0x8c5f14,emissiveIntensity:.6});
const landmarkProps=new THREE.Group();scene.add(landmarkProps);
for(const [i,d] of DISCOVERIES.entries()){
 const panel=new THREE.Mesh(new THREE.BoxGeometry(.3,3.5,5),new THREE.MeshStandardMaterial({color:[0x426c66,0xa64c79,0x767f8b,0x99733d][i],roughness:.8}));panel.position.set(d.x+7,1.75,d.z);landmarkProps.add(panel);
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),new THREE.MeshBasicMaterial({color:0xffd47e}));lamp.position.set(d.x+7,3.8,d.z);landmarkProps.add(lamp);
}
const discoveryMeshes=DISCOVERIES.map(d=>{const mesh=new THREE.Mesh(discoveryGeo,discoveryMat);mesh.position.set(d.x,1.2,d.z+3);scene.add(mesh);return mesh;});
const festival = createFestival(scene);
const weather = createWeather(scene);
const shotLight = new THREE.PointLight(0xffb760,0,8);scene.add(shotLight);

// ───────── game state ─────────
type Foe = {
  kind: PersonKind; person: Person; x: number; z: number; heading: number; hp: number; district: number;
  bossPattern:BossPattern;mind:EnemyMind;animTime:number;nav:RouteAgent;cover:CoverChoice|null;aiTime:number;serial:number;staggerCooldown:number;hitT:number; blockId?: string; mugged?: boolean; cd: number; aggro: boolean; dead: number; wx: number; wz: number; wt: number; flee: number; speed: number;
};
type Vehicle = { plateStamp?:string;plateDispose?:()=>void;key:string;condition:number;gripHeading:number;impactCooldown:number;operation?:boolean;rig: Car; style: number; x: number; z: number; h: number; speed: number; steer: number; garage?: number };

const P = {
  x: SPAWN.x, z: SPAWN.z, heading: SPAWN.heading, hp: MAX_HP, armor: 0, heat: 0,
  weapon: 0, owned: [true, false, false, false, false, false], lastFire: -10, deadT: 0, car: null as Vehicle | null,
  captured: new Set<number>([0]), kills: new Map<number, number>(), bossOut: new Set<number>(),
  job: null as null | { name: string; x: number; z: number; t: number; duration: number; pay: number; priority: boolean }, won: false,
  streak: 0, stamina: { value: 100, exhausted: false }, boost: { value: 100, exhausted: false },
};
const pursuit=newPursuit();
let lastDriven:Vehicle|null=null;
let operationFired=false;
let operationPassenger:Person|null=null;
let passengerNav=routeAgent(0,0);
let passengerVehicle:Vehicle|null=null;
let lastNeighborhood=-1;
let policeReinforcement=0;let gangBackupCooldown=0;let bossWarningUntil=0;
let raidInteractHeld=false;let raceDrivers:ReturnType<typeof createRaceDriver>[]=[];let racingCars:Car[]=[];
let crewVehicle:Vehicle|null=null;let crewBoarding=0;
let adventureDriver:ReturnType<typeof createRaceDriver>|null=null;let adventureCar:Car|null=null;let adventureRider:Person|null=null;let adventureImpact=0;
let taxiRider:Person|null=null;let wardrobeDispose:(()=>void)|null=null;
let choiceAlly:Person|null=null;let choiceAllyKey='';let choiceAllyFire=0;
let crewActor:Person|null=null;let crewActorId='';let crewNav=routeAgent(30,4);let crewFire=0;
let distractionPoint:null|{x:number;z:number}=null;
let noiseThisFrame=false;let theftNotice=0;
let missionCompletionKey:string|null=null;
let watchedMission:null|{card:MissionCard;before:ReturnType<typeof ledger>}=null;
let noticeUntil=0;let neighborhoodUntil=0;let conditionBand=100;
let yaw = SPAWN.heading;
let pitch = -0.15;
let time = 0;
let playing = false;
let introActive = false;
let introElapsed = 0;
let needsCharacter = !loaded;
let missionUnlockUntil = 0;
let shake=0;
let crouched=false;
let storySpawned=false;
let tutorialRival: Foe|null=null;
let tutorialCar: Vehicle|null=null;
let effectClock=0;
let checkpointNotice=0;
let shopOpen = false;
let managing = false;
let inside: null | { room: ReturnType<typeof createInterior>; def: InteriorDefinition; arrival:MapLocation|null; backroom?:boolean; x: number; z: number } = null;
let balcony = false;
let balconyWasPlaying = false;
let pausedForHidden = false;
let resetting = false;
let selectedLocation:MapLocation|null=null;
let previousAuto=false;
let target: null | { x: number; z: number; name: string } = null;
let battle: null | { block: string; defending: boolean } = null;
let roadblock: null | { vehicle: Vehicle; t: number } = null;
const bounded = (v: unknown, fallback: number, low: number, high: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : fallback;
if (loaded) {
  const p = loaded.player;
  P.x = bounded(p.x, SPAWN.x, -238, 238); P.z = bounded(p.z, SPAWN.z, -238, 232);
  if (!walkable(P.x, P.z) || pushOut(P.x, P.z, .5).hit) { P.x = SPAWN.x; P.z = SPAWN.z; }
  P.heading = bounded(p.heading, SPAWN.heading, -Math.PI * 100, Math.PI * 100);
  P.hp = bounded(p.hp, MAX_HP, 1, MAX_HP); P.armor = bounded(p.armor, 0, 0, 50);
  P.owned = WEAPONS.map((_,i) => i === 0 || p.owned?.[i] === true);
  P.weapon = Math.floor(bounded(p.weapon, 0, 0, WEAPONS.length-1)); if (!P.owned[P.weapon]) P.weapon = 0;
  P.captured = new Set([0, ...[1,2,3,4].filter(d => Array.isArray(p.captured) && p.captured.includes(d))]);
  P.bossOut = new Set([1,2,3,4].filter(d => Array.isArray(p.bossOut) && p.bossOut.includes(d)));
  P.streak = Math.floor(bounded(p.streak, 0, 0, 10000));
  if (p.target && typeof p.target.name === 'string') target = { x: bounded(p.target.x, 30, -238, 238), z: bounded(p.target.z, 4, -238, 232), name: p.target.name.slice(0,80) };
  if(target){selectedLocation=namedDestination(target,target.name.replace(/^Entrance: /,''));if(selectedLocation)target={x:selectedLocation.x,z:selectedLocation.z,name:target.name};}
  if (p.battle && BLOCKS.some(b => b.id === p.battle.block)) battle = { block: p.battle.block, defending: p.battle.defending === true };
  // Sessions resume safely on foot; timed deliveries are failed once rather than granting stale payouts.
  if (p.jobActive) { failMission(C); P.streak = 0; }
  yaw = P.heading; time = C.clock;
}
let boosting = false;
const headlights = new THREE.SpotLight(0xc5e8ff, 0, 65, 0.6, 0.5, 1.3);
scene.add(headlights, headlights.target);

let disguiseVisual=C.kingpin.disguise>0;
const playerAppearance=()=>{const outfit=OUTFITS.find(o=>o.id===C.pursuits.wearing);return C.kingpin.disguise>0?{...C.avatar,outfit:3,hair:4}:outfit?{...C.avatar,outfit:outfit.outfit,hair:outfit.hair}:C.avatar;};
let player = createPerson("player", 5, playerAppearance(),C.lifestyle);
player.root.position.set(P.x, 0, P.z);
player.root.rotation.y = P.heading;
scene.add(player.root);wardrobeDispose=applyWardrobe(player.root,C.kingpin.disguise>0?'':C.pursuits.wearing);
const foes: Foe[] = [];
let nextFoeSerial=0;
const vehicles: Vehicle[] = [];
let nextVehicleSerial=0;
const colors = carColors();

function addVehicle(style: number, x: number, z: number, h: number, color = colors[Math.floor(Math.random() * colors.length)]!): Vehicle {
  const rig = createCar(style, color);
  rig.root.position.set(x, 0, z);
  rig.root.rotation.y = h;
  scene.add(rig.root);
  const v: Vehicle = { key:`street-${nextVehicleSerial++}`,condition:100,gripHeading:h,impactCooldown:0,rig, style, x, z, h, speed: 0, steer: 0 };
  vehicles.push(v);
  return v;
}

function syncVehiclePlate(v:Vehicle){
 const label=v.garage!==undefined?plateLabel(v.garage,vehicleRecord(C,v.garage).plate):`ST-${v.key.slice(7).padStart(4,'0')}`;
 if(v.plateStamp===label)return;
 v.plateDispose?.();v.plateStamp=label;v.plateDispose=applyLicensePlate(v.rig.root,label);
 if(!v.rig.root.userData.plateCleanup){const dispose=v.rig.dispose;v.rig.dispose=()=>{v.plateDispose?.();dispose();};v.rig.root.userData.plateCleanup=true;}
}
function spawnFoe(kind: PersonKind, x: number, z: number, district: number): Foe {
  const person = createPerson(kind, Math.floor(Math.random() * 9999));
  person.root.position.set(x, 0, z);
  scene.add(person.root);
  const f: Foe = {
    bossPattern:newBossPattern(),mind:newEnemyMind(),animTime:0,nav:routeAgent(x,z),cover:null,aiTime:0,serial:nextFoeSerial++,staggerCooldown:0,hitT:0, kind, person, x, z, heading: rnd(0, 6.28), hp: kind === "boss" ? 260 : kind === "cop" ? 70 : kind === "civilian" ? 30 : 55, district,
    cd: rnd(0.5, 1.5), aggro: kind === "cop", dead: 0, wx: x, wz: z, wt: 0, flee: 0, speed: kind === "boss" ? 3.2 : kind === "cop" ? 5 : 3.6,
  };
  foes.push(f);
  return f;
}

function freeSpot(cx: number, cz: number, spread: number): [number, number] {
  for (let i = 0; i < 80; i++) {
    const x = cx + rnd(-spread, spread);
    const z = cz + rnd(-spread, spread);
    if (walkable(x, z) && !pushOut(x, z, 1).hit) return [x, z];
  }
  return [cx, cz];
}

// Restore combat progress, including active turf guards, without respawning defeated rivals.
if (loaded && Array.isArray(loaded.player.foes)) {
  for (const raw of loaded.player.foes.slice(0, 160)) {
    if(raw?.blockId==='operation'&&!C.living.active)continue;
    if(raw?.blockId==='venture'&&!C.kingpin.active)continue;
    if(raw?.blockId==='city-pursuit'&&(!C.pursuits.active||C.pursuits.active.kind==='campaign'))continue;
    if (!raw || !['boss','cop','civilian','gangster'].includes(raw.kind) || typeof raw.x !== 'number' || typeof raw.z !== 'number') continue;
    const x = bounded(raw.x, 0, -238, 238), z = bounded(raw.z, 0, -238, 232);
    const f = spawnFoe(raw.kind, x, z, Math.floor(bounded(raw.district, -1, -1, 4)));
    f.mugged = raw.mugged === true;
    f.hp = bounded(raw.hp, 55, 1, 260); f.aggro = raw.aggro === true;
    if (BLOCKS.some(b => b.id === raw.blockId)||['tutorial','ambush','operation','venture','backup','city-pursuit',...STORIES.map(m=>`story:${m.id}`)].includes(raw.blockId)) f.blockId = raw.blockId;
  }
} else for (const d of DISTRICTS) {
  if (P.captured.has(d.id)) continue;
  for (let i = 0; i < d.need; i++) {
    const [x, z] = freeSpot(d.x, d.z, 38);
    spawnFoe("gangster", x, z, d.id);
  }
}
for (let i = 0; i < (loaded ? 0 : 18); i++) {
  const [x, z] = freeSpot(rnd(-150, 150), rnd(-50, 150), 30);
  spawnFoe("civilian", x, z, -1);
}
await loadCarModels();
for (const [x, z, h, s] of PARKED_CARS) addVehicle(s, x, z, h);

// ───────── HUD ─────────
const feedEl = $("feed");
function feed(text: string) {
  const d = document.createElement("div");
  d.textContent = text;
  feedEl.appendChild(d);
  while (feedEl.childElementCount > 5) feedEl.firstElementChild!.remove();
  setTimeout(() => d.remove(), 7000);
}
const sfx = (n: SfxName, g = 1) => sound.sfx(n, g);
const mini = $<HTMLCanvasElement>("mini");
const mg = mini.getContext("2d")!;
const mapRoute=createMapRoute();

function incomeRate(): number { return revenuePerMinute(C) / 60; }

let contactBlips:ReturnType<typeof contactMapLocations>=[];let contactBlipRefresh=-1;
function drawMini() {
 if(time>=contactBlipRefresh){contactBlipRefresh=time+1;contactBlips=contactMapLocations(C);}
 const S=.45,focus={x:P.x,z:P.z},colors=palette(C.accessibility.palette);
 mg.fillStyle='#101d29';mg.fillRect(0,0,180,180);mg.save();mg.beginPath();mg.rect(4,4,172,172);mg.clip();mg.translate(90,90);
 drawRoads(mg,focus,S);
 mg.fillStyle='#283c48';for(const b of BUILDINGS)if(Math.abs(b.x0-P.x)<220&&Math.abs(b.z0-P.z)<220)mg.fillRect((b.x0-P.x)*S,(b.z0-P.z)*S,(b.x1-b.x0)*S,(b.z1-b.z0)*S);
 if(pursuit.phase==='search'){
  mg.fillStyle='#55bfff28';mg.strokeStyle=colors.police;mg.setLineDash([4,3]);mg.beginPath();mg.arc((pursuit.lastX-P.x)*S,(pursuit.lastZ-P.z)*S,55*S,0,Math.PI*2);mg.fill();mg.stroke();mg.setLineDash([]);
 }
 const destination=target??P.job;
 if(destination){const path=mapRoute.path(focus,destination);mg.strokeStyle=colors.route;mg.lineWidth=2;mg.setLineDash([4,2]);mg.beginPath();path.forEach((p,i)=>i?mg.lineTo((p.x-P.x)*S,(p.z-P.z)*S):mg.moveTo((p.x-P.x)*S,(p.z-P.z)*S));mg.stroke();mg.setLineDash([]);}
 const icon=(p:{x:number;z:number},color:string,shape:'circle'|'square'|'diamond'|'triangle',size=3,clamp=false)=>{const q=miniPoint(p,focus);if(q.edge&&!clamp)return;drawMapIcon(mg,q.x,q.y,color,shape,size);};
 for(const a of contactBlips)icon(a,colors.business,'diamond',3);
 for(const b of BUSINESSES)icon(approach(b),colors.business,'square');
 for(const b of INTERIORS)if(dist2(P.x,P.z,b.x,b.z)<70)icon(approach(b),colors.door,'square',2);
 for(const f of foes)if(!f.dead&&f.kind!=='civilian')icon(f,f.kind==='cop'?colors.police:colors.enemy,f.kind==='cop'?'triangle':'circle',f.kind==='boss'?4:2.5);
 for(const c of streetLife.observers())icon(c,colors.police,'triangle');
 if(C.kingpin.companion.id)icon(C.kingpin.companion,colors.crew,'diamond',4,true);
 if(C.living.active?.id==='rescue')icon(C.living.active.passenger,colors.crew,'diamond',3);
 if(destination)icon(destination,colors.route,'diamond',5,true);
 mg.restore();mg.fillStyle='#ffffff';mg.save();mg.translate(90,90);mg.rotate(Math.PI-P.heading);mg.beginPath();mg.moveTo(0,-6);mg.lineTo(4,5);mg.lineTo(-4,5);mg.closePath();mg.fill();mg.restore();
 mg.fillStyle='#e8f5ef';mg.font='bold 10px sans-serif';mg.fillText('N',85,13);
}

function updateHud() {
  document.body.dataset.controlMode=inside?'inside':P.car?'driving':'foot';
  $('phoneOpen').textContent=`PHONE · ${keyLabel(C.accessibility.bindings.KeyP)}`;
  $('weaponOpen').hidden=!!inside;$('weaponOpen').textContent=`WEAPONS · ${keyLabel(C.accessibility.bindings.KeyQ)}`;
  const chaseVisible=!inside&&C.heat>=30;$('escapeMeter').hidden=!chaseVisible;
  if(chaseVisible){const meter=$<HTMLProgressElement>('escapeProgress');meter.value=pursuit.phase==='detection'?pursuit.exposure:pursuit.phase==='search'?Math.min(1,pursuit.lost/(18+C.heat*.12)):0;$('escapeLabel').textContent=pursuitLabel(pursuit,C.heat);}
  document.body.dataset.tutorial=String(C.legacy.tutorial);
  $('openingGuide').hidden=!C.depth.guided||C.stats.captured>0;
  $('openingGuide').textContent=openingAdvice(C);
  const yielding=foes.find(f=>!f.dead&&f.mind.state==='surrender'&&dist2(P.x,P.z,f.x,f.z)<14);
  $('enemyReaction').hidden=!yielding;
  if(yielding)$('enemyReaction').textContent='RIVAL SURRENDERING · release aim/fire, approach and Interact to secure without a kill';
  $('driverCamera').hidden=!P.car||!P.car.rig.cockpit;
  $('checkpointRetry').hidden=!C.depth.checkpoint||!!practice;
  document.body.dataset.mapPalette=C.accessibility.palette;
  document.documentElement.style.setProperty('--game-text-scale',String(C.accessibility.textScale));
  const labels:Record<string,string>={KeyE:'INTERACT',KeyL:'HOLD LOCKPICK',KeyB:'HANDBRAKE',KeyT:'TAKEDOWN',KeyG:'DISTRACT'};
  for(const [key,label]of Object.entries(labels)){const button=document.querySelector<HTMLElement>(`[data-control="${key==='KeyT'?'takedown':key==='KeyG'?'distract':key}"]`);if(button)button.textContent=document.body.classList.contains('touch-enabled')?label:`${label} · ${keyLabel(C.accessibility.bindings[key as keyof typeof C.accessibility.bindings])}`;}
  $('graphicsStatus').textContent=`${quality.value.toUpperCase()} · ${Math.round(graphics.pixelRatio*100)}% render scale${quality.value==='auto'?` · ${Math.round(frameBudget.fps)} FPS estimate`:''}`;
  const controls=C.living.controls;
  document.body.style.setProperty('--control-scale',String(controls.scale));
  document.body.classList.toggle('left-handed',controls.leftHanded);
  $('moveJoystick').style.scale=String(controls.scale);
  const actions=document.querySelector<HTMLElement>('.touchActions')!;
  if(actions.style.scale!==String(controls.scale)){actions.style.scale=String(controls.scale);measureTouchControls();}
  $('touchControls').style.opacity=String(controls.opacity);
  $('stopReplay').hidden=!practice;
  $('vehicleWarning').hidden=!P.car||P.car.condition>35;
  if(P.car&&P.car.condition<=35)$('vehicleWarning').textContent=`VEHICLE ${Math.ceil(P.car.condition)}% · repair at a workshop`;
  const band=P.car?P.car.condition<=15?15:P.car.condition<=35?35:100:100;
  if(band<conditionBand){feed('Vehicle condition critical. Slow down and find a workshop.');sound.missionCue('failure');}conditionBand=band;
  $("cash").textContent = `$${Math.floor(C.clean).toLocaleString()} clean`;
  $("dirty").textContent = `$${Math.floor(C.dirty).toLocaleString()} dirty`;
  $("mute").textContent = C.audio.muted ? 'UNMUTE' : 'MUTE';
  $("manage").classList.toggle('alert', !!C.defense);
  $("goal").textContent = `Goal $${GOAL.toLocaleString()} clean · turf $${(incomeRate()*60).toFixed(0)}/min dirty`;
  ($("hp").firstElementChild as HTMLElement).style.width = `${Math.max(0, P.hp)}%`;
  ($("armor").firstElementChild as HTMLElement).style.width = `${P.armor * 2}%`;
  $("heat").textContent = `HEAT ${Math.floor(C.heat)}/100 ${P.heat ? "★".repeat(P.heat) : ""} · ${pursuitLabel(pursuit,C.heat)}`;
  $("weapon").textContent = P.car ? `${P.car.garage!==undefined?plateLabel(P.car.garage,vehicleRecord(C,P.car.garage).plate):P.car.operation?'MISSION VEHICLE':'STREET VEHICLE'} · Driving` : `${WEAPONS[P.weapon]!.name} · ${reloading > 0 ? "RELOADING" : `${ammo[P.weapon]}/${MAGAZINES[P.weapon]}`} · R` ;
  $("weather").textContent = `${conditions(C.clock).weather.toUpperCase()}${conditions(C.clock).night ? " · NIGHT BONUS" : ""}`;
  entranceArt.update(C.clock,id=>businessClosed(C,id));
  worldContactArt.update(time);
  const clock = cityClock(C.clock);
  const hours = Math.floor(clock.hour).toString().padStart(2, "0");
  const minutes = Math.floor((clock.hour % 1) * 60).toString().padStart(2, "0");
  $("cityTime").textContent = inside ? "INTERIOR · CITY PAUSED" : `${hours}:${minutes} · ${clock.label}`;
  $("demand").textContent = `HOT DROP · ${DROPS[demandIndex(time, DROPS.length)]!.name}`;
  $("streak").textContent = `Delivery streak ${P.streak} · +${Math.min(5, P.streak) * 10}% contract pay`;
  $('useMedkit').textContent=`MEDKIT · H (${C.lifestyle.medkits})`;
  if(C.living.rested>0)$('streak').textContent+=` · RESTED ${Math.ceil(C.living.rested)}s`;
  const reserve = P.car ? P.boost : P.stamina;
  $("reserveLabel").textContent = `${P.car ? "NITRO" : "STAMINA"} · ${reserve.exhausted ? "RECOVERING" : "SHIFT"}`;
  ($("reserve").firstElementChild as HTMLElement).style.width = `${reserve.value}%`;
  // objective line
  let obj = "";
  if (P.job) obj = `${P.job.priority ? "Priority" : "Delivery"} to ${P.job.name} · ${Math.max(0, Math.ceil(P.job.t))}s · $${P.job.pay}`;
  else {
    const open = DISTRICTS.find((d) => d.id !== 0 && !P.captured.has(d.id));
    if (open) {
      const left = foes.filter((f) => f.district === open.id && f.kind === "gangster" && !f.dead).length;
      obj = P.bossOut.has(open.id) ? `Take down ${open.boss} in ${open.name}!` : `Clear the ${open.gang} in ${open.name}: ${left} left`;
    }
  }
  if (battle) obj = `${battle.defending ? 'DEFEND' : 'CAPTURE'} ${BLOCKS.find(b => b.id === battle!.block)!.name}: ${foes.filter(f => !f.dead && f.blockId === battle!.block).length} guards left`;
  else if (target) obj = `${target.name} · ${Math.round(dist2(P.x, P.z, target.x, target.z))} m · follow white minimap marker`;
  const mission = C.expansion.mission;
  if (mission) { const def = MISSIONS.find(m=>m.id===mission.id)!; obj = `${def.name} · ${def.steps[mission.step]!.name} · ${Math.ceil(mission.remaining)}s · E to interact`; }
  if (C.defense && !battle && !mission) obj = `TURF ATTACK: ${BLOCKS.find(b => b.id === C.defense!.block)!.name} · ${Math.ceil(C.defense.remaining)}s · M to respond`;
  if(inside)obj=C.pursuits.active?.kind==='raid'?`${raidInstruction(C)} · ${Math.ceil(C.pursuits.active.remaining)}s${C.pursuits.active.raid?.alarmed?' · SECURITY ALERT · E near guard to subdue':''}`:`${inside.def.name} · customers & staff · service desk at back · E at exit / Esc to leave`;
  if(target){const angle=Math.atan2(target.x-P.x,target.z-P.z)-yaw;$('objectiveArrow').style.transform=`rotate(${-angle}rad)`;}
  const work=inside?null:workObjective(C);if(work)obj=work.text;
  const story=inside?null:storyObjective(C);if(story){obj=story.text;if(C.cityStories.active?.step===1){const enemies=foes.filter(f=>!f.dead&&f.blockId===`story:${C.cityStories.active!.id}`);obj+=` · ${enemies.length} rivals left${enemies[0]?` · lead HP ${Math.ceil(enemies[0].hp)}`:''}`;}}
  if(crouched&&!inside)obj=(coverStations.some(p=>dist2(P.x,P.z,p.x,p.z)<2.4)?'COVERED (-60% damage) · ':'CROUCHED · ')+obj;
  const cityTask=pursuitObjective(C);if(cityTask&&!inside)obj=cityTask.name;
  const operation=operationObjective(C);if(operation&&!inside)obj=operation.text;
  const venture=venturePoint(C);if(venture&&!inside)obj=`${venture.name} · ${Math.ceil(C.kingpin.active!.remaining)}s · ${C.kingpin.active!.progress.toFixed(0)}s progress`;
  if(C.kingpin.companion.id)$('streak').textContent+=` · CREW ${Math.ceil(C.kingpin.companion.hp)} HP ${C.kingpin.companion.command.toUpperCase()}`;
  if(C.kingpin.disguise>0)$('streak').textContent+=` · DISGUISE ${Math.ceil(C.kingpin.disguise)}s`;
  if(C.legacy.tutorial<3&&!inside)obj=TUTORIAL[C.legacy.tutorial]!;
  $('missionGuide').textContent=P.job?'IMPORT DELIVERY · follow GPS; drive within the drop ring before time expires':missionGuidance(C,!!inside,!!P.car);
  $('holdObjective').hidden=!(actionStage(C)?.seconds&&!inside);
  $('questTracker').textContent=C.legacy.tutorial<3?`TUTORIAL ${C.legacy.tutorial+1}/3`:C.legacy.daily&&!C.legacy.daily.finished?`DAILY: checkpoint ${C.legacy.daily.step+1}/3 · ${C.legacy.daily.elapsed.toFixed(1)}s`:`EMPIRE OBJECTIVE · Launder $${Math.max(0,10000-C.stats.cleaned).toLocaleString()} more · Capture ${Math.max(0,5-C.owned.length)} more corners · $${Math.floor(C.clean).toLocaleString()} / $1,000,000 clean`;
  $("obj").textContent = obj;
  $("obj").style.display = obj ? "block" : "none";
  const sp = P.car ? Math.round(Math.abs(P.car.speed) * 3.6) : 0;
  $("speed").textContent = P.car ? `${sp} km/h · CONDITION ${Math.round(P.car.condition)}%` : "";
  if (consoleUI) {
    let consoleObj = '';
    const st = C.empireStory;
    if (empireTurf) {
      const left = foes.filter(f => !f.dead && f.blockId === 'empire:' + empireTurf).length;
      consoleObj = `Clear rivals at ${FRONTS[empireTurf].name} · ${left} left`;
    } else if (st?.favor) {
      const destDef = INTERIORS.find(i => i.id === st.favor!.destination);
      const dp = destDef ? approach(destDef) : null;
      const dist = dp && !inside ? ` · ${Math.round(dist2(P.x, P.z, dp.x, dp.z))}m` : '';
      consoleObj = `${st.favor.title}: ${FRONTS[st.favor.destination].name}${dist}`;
      if (!target && dp && !inside) target = { x: dp.x, z: dp.z, name: FRONTS[st.favor.destination].name };
    } else if (st && !st.freeRoam) {
      const step = currentStory(C);
      if (step) {
        const destDef = INTERIORS.find(i => i.id === step.location);
        const dp = destDef ? approach(destDef) : null;
        const dist = dp && !inside ? ` · ${Math.round(dist2(P.x, P.z, dp.x, dp.z))}m` : '';
        consoleObj = `${step.objective}${dist}`;
        if (!target && dp && !inside) target = { x: dp.x, z: dp.z, name: FRONTS[step.location].name };
      }
    }
    if (!consoleObj) consoleObj = obj || (target ? `${target.name} · ${Math.round(dist2(P.x, P.z, target.x, target.z))}m` : '');
    const promptEl = $('prompt');
    const hintText = promptEl.style.display !== 'none' && promptEl.textContent ? promptEl.textContent.trim() : '';
    const inCombat = !inside && (C.heat >= 25 || !!empireTurf || !!battle || foes.some(f => !f.dead && f.aggro && dist2(P.x, P.z, f.x, f.z) < 28));
    consoleUI.updateHud(consoleObj, hintText, inCombat);
  }
}


// Level 29 local release layer: progression, settings, branding and platform lifecycle.
let hub:ReturnType<typeof mountLevel29Hub>|null=null;
const clearTouchActions:(()=>void)[]=[];
function haptic(pattern:number|number[]){
 if(!hub?.haptics()||document.hidden)return;
 try{
  const cap=(window as any).Capacitor;
  const native=cap?.isNativePlatform?.()?cap.Plugins?.Haptics:null;
  if(native?.vibrate){void native.vibrate({duration:Array.isArray(pattern)?pattern.reduce((a,b)=>a+b,0):pattern}).catch(()=>{});}
  else navigator.vibrate?.(pattern);
 }catch{/* Haptics are optional. */}
}

// ───────── input ─────────
const keys = new Set<string>();
const joystick=mountJoystick($('moveJoystick'),()=>playing&&!managing&&!shopOpen);
const touchMode=$<HTMLInputElement>('touchMode');
const nativeTouch=!!(window as any).Capacitor?.isNativePlatform?.();
touchMode.checked=nativeTouch||matchMedia('(pointer: coarse)').matches||matchMedia('(any-pointer: coarse)').matches;
try {const preference=localStorage.getItem('cck.touchMode');if(preference!==null&&!nativeTouch)touchMode.checked=preference==='true';}catch{}
addEventListener('touchstart',()=>{
 if(touchMode.checked)return;
 let preference:string|null=null;try{preference=localStorage.getItem('cck.touchMode');}catch{}
 if(nativeTouch||preference===null){touchMode.checked=true;applyTouchMode();}
}, {passive:true});
function measureTouchControls(){
 const actions=document.querySelector<HTMLElement>('.touchActions')!;
 const height=touchMode.checked?Math.ceil(Math.max(actions.getBoundingClientRect().height,$('moveJoystick').getBoundingClientRect().height)):0;
 document.body.style.setProperty('--touch-height',`${height}px`);
}
const touchResize=new ResizeObserver(measureTouchControls);touchResize.observe(document.querySelector('.touchActions')!);touchResize.observe($('moveJoystick'));
const applyTouchMode=()=>{document.body.classList.toggle('touch-enabled',touchMode.checked);joystick.reset();measureTouchControls();try{localStorage.setItem('cck.touchMode',String(touchMode.checked));}catch{}};
touchMode.onchange=applyTouchMode;applyTouchMode();

const actionMotion=newActionMotion();let shoulder=1;let weaponWheelOpen=false;let actionHeld=false;
let phoneOpen=false;let phoneClock=0;
let mouseDown = false;
let lookDragging=false;
let aimHeld = false;
addEventListener("keydown", (e) => {
  if(replayPreparing||hub?.isOpen())return;
  if ((e.target as HTMLElement)?.matches("input, select, textarea")) return;
  const action=canonicalKey(C.accessibility,e.code);if(action===null)return;
  if(phoneOpen){if(action==='KeyP'||action==='Escape'){e.preventDefault();closeCityPhone();}return;}
  if(weaponWheelOpen){if(action==='KeyQ'||action==='Escape'){e.preventDefault();closeWeaponWheel();}else if(/^Digit[1-6]$/.test(action)){const w=Number(action.slice(-1))-1;if(P.owned[w]){equipActionWeapon(w);closeWeaponWheel();}}return;}
  if(!$('replayResult').hidden){if(action==='Enter'||action==='Escape')location.reload();return;}
  if(!$('storyEpilogue').hidden){if(action==='Enter'||action==='Escape')$('storyEpilogueClose').click();return;}
  if(introActive){if(action==='Escape'||action==='Space')finishIntro();return;}
  if (balcony) {if(action === "Escape") $("paradeView").click(); return;}
  if (action === 'Escape' && inside && !managing) { pauseRun(); return; }
  if(!$('pauseMenu').hidden)return;
  if (action === "KeyM") { e.preventDefault(); if (!e.repeat) { if (empire.isOpen()) empire.close(); else if (consoleUI?.isOpen()) consoleUI.close(); else consoleUI?.open('Map'); } return; }
  if (managing) return;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(action)) e.preventDefault();
  if (action === "Escape" && playing && !shopOpen) { if (consoleUI) consoleUI.open('Map'); else pauseRun(); return; }
  if (e.repeat && ['KeyE','KeyR','KeyM'].includes(action)) return;
  keys.add(action);
  if (!playing || shopOpen || managing) return;
  if(action==='KeyP'&&!e.repeat){openCityPhone();return;}
  if(action==='KeyQ'&&!e.repeat){openWeaponWheel();return;}
  if(action==='KeyF'&&!e.repeat){vehicleAction();return;}
  if(action==='KeyX'&&!e.repeat)shoulder*=-1;
  if(action==='Space'&&!e.repeat&&!P.car)jumpAction();
  if(action==='KeyZ'&&!e.repeat)dodgeAction();
  if (action === "KeyE") interact();
  if(action==='KeyH'&&!e.repeat)healWithMedkit();
  if(action==='KeyC'&&!e.repeat)crouched=!crouched;
  if(action==='KeyT'&&!e.repeat)nonlethalTakedown();
  if(action==='KeyG'&&!e.repeat)throwDistraction();
  if(action==='KeyV'&&!e.repeat){C.depth.cockpit=!C.depth.cockpit;saveGame();}
  if (action === "KeyR") reloadWeapon();
  if (/^Digit[1-6]$/.test(action)) {
    const w = Number(action.slice(-1)) - 1;
    if (P.owned[w]) { P.weapon = w; reloading = 0; }
  }
});
addEventListener("keyup", (e) => {const action=canonicalKey(C.accessibility,e.code);if(action)keys.delete(action);});
addEventListener("blur", () => { keys.clear(); joystick.reset(); lookDragging=false;mouseDown = aimHeld = false; });
addEventListener("mousedown", (e) => {
  if (!playing || managing || shopOpen || e.target !== renderer.domElement || (e as MouseEvent & {sourceCapabilities?:{firesTouchEvents:boolean}}).sourceCapabilities?.firesTouchEvents) return;
  if(e.button===0 && touchMode.checked){lookDragging=true;return;}
  if (e.button === 0) mouseDown = true;
  if (e.button === 2) {aimHeld = true;lookDragging=true;}
});
addEventListener("mouseup", (e) => {
  lookDragging=false;
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) aimHeld = false;
});
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("mousemove", (e) => {
  if (!playing || managing || shopOpen) return;
  if (document.pointerLockElement !== renderer.domElement && !((mouseDown||lookDragging) && playing)) return;
  yaw -= e.movementX * 0.0024*C.lifestyle.lookSensitivity;
  pitch = Math.max(-0.7, Math.min(0.45, pitch - e.movementY * 0.0022*C.lifestyle.lookSensitivity*(C.lifestyle.invertLook?-1:1)));
});
addEventListener("wheel", (e) => { if (!playing || managing || shopOpen) return; if(aimHeld&&!P.car&&!inside){equipActionWeapon(nextOwnedWeapon(P.owned,P.weapon,e.deltaY));return;}camDist = Math.max(3.5, Math.min(12, camDist + Math.sign(e.deltaY) * 0.6)); });
let camDist = 6;let cockpitHeading:number|null=null;

function lock() {
  if (touchMode.checked) return;
  const request = renderer.domElement.requestPointerLock?.();
  if (request) void request.catch(() => { /* drag-to-look fallback */ });
}
let locked = false;
document.addEventListener("pointerlockchange", () => { locked = document.pointerLockElement === renderer.domElement || locked; });
function startPlaying(){
  if(hub?.isOpen())return;
  phoneOpen=false;$('cityPhone').hidden=true;weaponWheelOpen=false;$('weaponWheel').hidden=true;actionHeld=false;
  const state=missionSession();
  playing=state.playing;managing=state.managing;shopOpen=state.shopOpen;balcony=state.balcony;
  $('pauseMenu').hidden=true;$('start').style.display='none';$('shop').style.display='none';$('hud').style.display='';
  keys.clear();joystick.reset();mouseDown=aimHeld=false;walkVelocity.set(0,0);
  // A queued pointer-lock loss from closing a menu must not immediately pause the accepted mission.
  locked=false;missionUnlockUntil=performance.now()+600;
  try{lock();}catch{} sound.start();
  if (!storyOpeningShown && C.empireStory && C.empireStory.step === 0 && !inside) {
    storyOpeningShown = true;
    const step = STORY_STEPS[0]!;
    consoleUI?.say('Chapter 1 · ' + CHAPTERS_STORY[0], step.speaker, step.line);
  }
}
function finishIntro(){
  introActive=false;$('cinematic').hidden=true;$('hud').style.display='';
  needsCharacter=true;empire.open('Character');
}
$('skipIntro').onclick=finishIntro;
$('replayIntro').onclick=()=>beginIntro();
function beginIntro(){
  if(hub?.isOpen())return;
  introElapsed=0;introActive=true;playing=false;
  $('start').style.display='none';$('cinematic').hidden=false;$('hud').style.display='none';
  keys.clear();joystick.reset();mouseDown=aimHeld=false;locked=false;
  document.exitPointerLock?.();sound.start();
}
$("go").addEventListener("click", () => {
  if(needsCharacter){beginIntro();return;}
  startPlaying();
});
document.addEventListener("pointerlockchange", () => {
  if (performance.now()<missionUnlockUntil) {locked=document.pointerLockElement===renderer.domElement;return;}
  if (document.pointerLockElement !== renderer.domElement && locked && playing && !shopOpen && !managing && !P.won) pauseRun();

});

// ───────── shop ─────────
function crime(n: number) {
  C.kingpin.disguise=0;
  if (n <= 0) return;
  if (C.heat === 0) sfx('wanted');
  addHeat(C, n * 8);
}

function buy(id: number) {
  const it = SHOP[id]!;
  if (C.clean < it.price) return sfx("deny");
  if (id === 0) { if (P.owned[1]) return sfx("deny"); P.owned[1] = true; P.weapon = 1; }
  else if (id === 1) { if (P.owned[2]) return sfx("deny"); P.owned[2] = true; P.weapon = 2; }
  else if (id === 2) P.armor = 50;
  else if (id === 3) addVehicle(2, 44, -8, Math.PI / 2, 0xc0392b);
  else if (id === 4) { if (C.upgrades >= 5) return sfx("deny"); C.upgrades++; }
  else if (id === 5) P.hp = MAX_HP;
  C.clean -= it.price;
  saveGame();
  sfx("buy");
  feed(`Bought: ${it.name}`);
  renderShop();
}

function startJob(priority = false) {
  if (P.job || C.pursuits.active || C.kingpin.active || C.living.active || C.lifestyle.work || C.cityStories.active || C.expansion.mission || (C.legacy.daily&&!C.legacy.daily.finished) || C.legacy.tutorial<3) {feed('Finish the active job or story before starting an import run.');return;}
  const d = DROPS[priority ? demandIndex(time, DROPS.length) : Math.floor(Math.random() * DROPS.length)]!;
  const len = dist2(HQ.x, HQ.z, d.x, d.z);
  const duration = (30 + len / 9) * (priority ? 0.8 : 1);
  if(C.pursuits.active||C.kingpin.active||C.living.active){feed('Finish your current activity, or abandon it from Objective first.');return;}
  P.job = { name: d.name, x: d.x, z: d.z, t: duration, duration, priority, pay: deliveryPay(len, P.streak, priority) };
  addHeat(C, 4);
  feed(`Import job: take the crates to ${d.name}.`);
  sfx("job");
  closeShop();
}

function renderShop() {
  const panel = $("shop").firstElementChild as HTMLElement;
  panel.innerHTML = `<h2 style="margin-top:0;color:#ffb347">Mama Nola's Back Room</h2><div>Clean capital: <b>$${Math.floor(C.clean).toLocaleString()}</b></div>`;
  for (const it of SHOP) {
    const row = document.createElement("div");
    row.className = "row";
    const taken = (it.id === 0 && P.owned[1]) || (it.id === 1 && P.owned[2]) || (it.id === 4 && C.upgrades >= 5);
    row.innerHTML = `<span>${it.name}${it.id === 4 ? ` (${C.upgrades}/5)` : ""}<small>${it.desc}</small></span>`;
    const b = document.createElement("button");
    b.textContent = taken ? "Owned" : `$${it.price.toLocaleString()}`;
    b.disabled = taken || C.clean < it.price;
    b.onclick = () => buy(it.id);
    row.appendChild(b);
    panel.appendChild(row);
  }
  const row = document.createElement("div");
  row.className = "row";
  const jb = document.createElement("button");
  jb.textContent = P.job ? "Job running" : "Take an import job";
  jb.disabled = !!P.job;
  jb.onclick = () => startJob();
  const cb = document.createElement("button");
  cb.textContent = "Close";
  cb.onclick = closeShop;
  row.append(jb, cb);
  const priority = document.createElement("button");
  priority.className = "priority";
  priority.textContent = `Priority: ${DROPS[demandIndex(time, DROPS.length)]!.name} · 1.5× pay / 20% less time`;
  priority.disabled = !!P.job;
  priority.onclick = () => startJob(true);
  const info = document.createElement("p");
  info.textContent = `Streak ${P.streak}: +${Math.min(5, P.streak) * 10}% pay. Finish early for up to 25% extra. A missed job or death resets the streak.`;
  panel.append(info, priority);
  panel.appendChild(row);
}
function openShop() {
  shopOpen = true;
  mouseDown = aimHeld = false; keys.clear();joystick.reset();
  sound.engine(null); sound.siren(false);
  document.exitPointerLock?.();
  renderShop();
  $("shop").style.display = "flex";
  sfx("door");
}
function closeShop() {
  shopOpen = false;
  keys.clear(); joystick.reset(); lookDragging=false;mouseDown = aimHeld = false;
  $("shop").style.display = "none";
  lock();
}

function openCityPhone(){if(!playing||managing||shopOpen||P.deadT>0||weaponWheelOpen)return;phoneOpen=true;playing=false;keys.clear();joystick.reset();mouseDown=aimHeld=false;locked=false;document.exitPointerLock?.();sound.engine(null);sound.tires(false);sound.siren(false);sound.world(false);refreshPhone(C);phonePanel(C,$('phoneContent'),{route(p){selectedLocation=p;target={x:p.x,z:p.z,name:p.name};},close:closeCityPhone,changed:saveGame});$('cityPhone').hidden=false;$('phoneClose').focus();saveGame();}
function closeCityPhone(){phoneOpen=false;$('cityPhone').hidden=true;startPlaying();}
$('phoneOpen').onclick=openCityPhone;$('phoneClose').onclick=closeCityPhone;
function equipActionWeapon(index:number){if(!P.owned[index])return;P.weapon=index;reloading=0;sfx('click');}
function openWeaponWheel(){
 if(!playing||managing||shopOpen||P.deadT>0||inside)return;
 weaponWheelOpen=true;playing=false;sound.engine(null);sound.tires(false);sound.siren(false);sound.world(false);keys.clear();joystick.reset();mouseDown=aimHeld=false;locked=false;document.exitPointerLock?.();
 const root=$('weaponChoices');root.replaceChildren();for(const [i,w]of WEAPONS.entries()){
  const button=document.createElement('button');button.textContent=`${i+1} · ${w.name}${P.owned[i]?` · ${ammo[i]}/${MAGAZINES[i]}`:' · LOCKED'}`;button.disabled=!P.owned[i];button.setAttribute('aria-pressed',String(i===P.weapon));button.onclick=()=>{equipActionWeapon(i);closeWeaponWheel();};root.append(button);
 }
 $('weaponWheel').hidden=false;$('weaponClose').focus();
}
function closeWeaponWheel(){weaponWheelOpen=false;$('weaponWheel').hidden=true;startPlaying();}
$('weaponOpen').onclick=openWeaponWheel;$('weaponClose').onclick=closeWeaponWheel;
function jumpAction(){if(!playing||managing||shopOpen||inside||P.car||P.deadT>0)return;if(startJump(actionMotion,P.stamina.value)){P.stamina.value-=10;crouched=false;}else feed('Jump needs 10 stamina and both feet on the ground.');}
function dodgeAction(){if(!playing||managing||shopOpen||inside||P.car||P.deadT>0)return;const f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)+joystick.value.y,s=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+joystick.value.x;const dir=movementHeading(yaw,f||s?f:1,s);if(startDodge(actionMotion,P.stamina.value,dir.x,dir.z)){P.stamina.value-=18;crouched=false;}else feed('Dodge needs 18 stamina and a ready cooldown.');}
function vehicleAction(){
 if(!playing||managing||shopOpen||inside||P.deadT>0)return;if(P.car){exitCar();return;}
 if(C.legacy.tutorial<2){feed('Finish the first on-foot lesson before driving.');return;}
 const car=vehicles.filter(v=>v!==roadblock?.vehicle&&Math.abs(v.speed)<2&&(v.garage===undefined||!C.expansion.runs.some(r=>r.car===v.garage))&&dist2(P.x,P.z,v.x,v.z)<4.5).sort((a,b)=>dist2(P.x,P.z,a.x,a.z)-dist2(P.x,P.z,b.x,b.z))[0];
 if(car)boardCityVehicle(car);else feed('No accessible stopped vehicle nearby. Walk closer to a parked car.');
}
$('holdObjective').addEventListener('pointerdown',e=>{if(!playing||managing||shopOpen)return;e.preventDefault();actionHeld=true;try{$('holdObjective').setPointerCapture(e.pointerId);}catch{/* Release is also handled on window. */}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('holdObjective').addEventListener(event,()=>actionHeld=false);
window.addEventListener('blur',()=>actionHeld=false);
let holdObjectivePointer:number|null=null;
$('holdObjective').addEventListener('pointerdown',e=>{if(actionHeld)holdObjectivePointer=e.pointerId;});
for(const event of ['pointerup','pointercancel'] as const)window.addEventListener(event,e=>{
 if(e.pointerId===holdObjectivePointer){actionHeld=false;holdObjectivePointer=null;}
});

// ───────── interaction ─────────
function boardCityVehicle(v:Vehicle){
 if(v.garage!==undefined&&vehicleRecord(C,v.garage).impounded){feed('Vehicle impounded.');return;}
 Object.assign(actionMotion,newActionMotion());player.root.rotation.z=0;P.car=v;lastDriven=v;v.rig.openDoor('driver');
 if(!v.operation&&v!==tutorialCar&&C.legacy.tutorial>=3&&v.garage===undefined&&reportTheft(C,v.key)){feed('Vehicle theft reported. Heat +8; use owned garage cars for legal travel.');saveGame();}sfx('door');
}
function interact() {
  if(P.deadT>0||practice?.finished||replayPreparing)return;
  if(inside){interiorInteract();return;}
  if(!P.car&&(C.pursuits.active?.kind==='race'||C.pursuits.active?.kind==='taxi'||C.pursuits.active?.kind==='adventure')){
    const nearby=vehicles.filter(v=>v!==roadblock?.vehicle&&(v.garage===undefined||!C.expansion.runs.some(r=>r.car===v.garage))&&dist2(P.x,P.z,v.x,v.z)<4.5).sort((a,b)=>dist2(P.x,P.z,a.x,a.z)-dist2(P.x,P.z,b.x,b.z))[0];
    if(nearby){boardCityVehicle(nearby);return;}
  }
  if(!P.car){const surrender=foes.find(f=>!f.dead&&acceptSurrender(f.mind,dist2(P.x,P.z,f.x,f.z),!aimHeld&&!mouseDown));
    if(surrender){surrender.hp=0;surrender.dead=8;surrender.aggro=false;coverPlanner.release(surrender.serial);if(!surrender.blockId)checkDistrictProgress(surrender.district);journalNote(C,'Accepted a rival’s surrender without a kill reward.');feed('Surrender accepted. Rival secured nonlethally; no kill cash.');saveGame();return;}}
  if(!P.car&&!P.job&&!(C.legacy.daily&&!C.legacy.daily.finished)&&!missionCard(C)&&C.legacy.tutorial>=3&&NEIGHBORHOODS.some(n=>!C.districtVisits.includes(n.id)&&atPoint(P.x,P.z,n,5))){const note=inspectNeighborhood(C,P.x,P.z);if(note){feed(note);saveGame();return;}}
  // The recovery wagon is parked at a facade; boarding it must beat the public-door trigger.
  if(!P.car&&C.living.active?.id==='recovery'){
    const wagon=vehicles.find(v=>v.operation&&dist2(P.x,P.z,v.x,v.z)<4.5);
    if(wagon){P.car=wagon;lastDriven=wagon;wagon.rig.openDoor('driver');sfx('door');return;}
  }
  if(P.car&&exitBeforeActivity(C,P.x,P.z,{recovery:!!P.car.operation,vehicleKey:P.car.key,condition:P.car.condition,taxi:P.car.style===10,passengerBoarded:!!C.living.active?.passenger.boarded&&passengerVehicle===P.car})){exitCar();return;}
  if(C.pursuits.active?.kind==='adventure'){const key=missionCard(C)!.key,result=adventureInteract(C,adventureContext());if(result){feed(result);if(!C.pursuits.active){if(result.startsWith('CITY ADVENTURE COMPLETE'))missionCompletionKey=key;cleanupCityPursuitActors();target=null;selectedLocation=null;}saveGame();watchMission();return;}}
  if(C.pursuits.active?.kind==='campaign'){const key=missionCard(C)!.key,step=C.pursuits.active.step,result=pursuitInteract(C,cityPursuitContext());if(result){feed(result);if(!C.pursuits.active){missionCompletionKey=result.startsWith('CAMPAIGN COMPLETE')?key:null;cleanupCityPursuitActors();target=null;}else if(C.pursuits.active.step!==step)cleanupCityPursuitActors();saveGame();watchMission();return;}}
  if(C.pursuits.active?.kind==='raid'){const result=pursuitInteract(C,cityPursuitContext());if(result){feed(result);C.pursuits.report=result;if(!C.pursuits.active){missionCompletionKey=watchedMission?.card.key??null;target=null;selectedLocation=null;}saveGame();return;}}
  if(C.pursuits.active&&C.pursuits.active.kind!=='raid'&&C.pursuits.active.kind!=='campaign'&&C.pursuits.active.kind!=='adventure'){const key=missionCard(C)!.key,result=pursuitInteract(C,cityPursuitContext());if(result){if(result.startsWith('Passenger boarded.')&&P.car)P.car.rig.openDoor('passenger');feed(result);C.pursuits.report=result;if(!C.pursuits.active){if(/^(RACE WON|RACE FINISHED|FARE COMPLETE|FISH LANDED|CITY CONTRACT COMPLETE)/.test(result))missionCompletionKey=key;cleanupCityPursuitActors();target=null;selectedLocation=null;}saveGame();return;}}
  if(C.kingpin.active){const previousKind=C.kingpin.active.kind,previousStep=C.kingpin.active.step,previousKey=missionCard(C)?.key,result=ventureInteract(C,ventureContext());if(result){if(previousKey&&!C.kingpin.active&&(result.startsWith('Relief delivered.')||result.startsWith('Witness safe.')))missionCompletionKey=previousKey;feed(result);C.kingpin.report=result;if(!C.kingpin.active||C.kingpin.active.step!==previousStep)cleanupVentureActors();if(!C.kingpin.active){target=null;selectedLocation=null;if(previousKind==='takeover'&&C.kingpin.takeoverWon){$('storyEpilogueText').textContent=result;$('storyEpilogue').hidden=false;playing=false;keys.clear();document.exitPointerLock?.();}}saveGame();return;}}
  if(C.living.active){
    const result=operationInteract(C,operationContext());
    if(result){feed(result);if(!C.living.active){cleanupOperationActors();target=null;selectedLocation=null;sfx('cash');}saveGame();return;}
  }
  if(!inside&&selectedLocation&&atPoint(P.x,P.z,selectedLocation,8)){
    const id=selectedLocation.id;
    if(id.startsWith('door:')||id.startsWith('property:')||id.startsWith('business:')||id.startsWith('heist:')||id.startsWith('contact:')&&selectedLocation.interiorId){if(P.car){feed('Exit your vehicle first: E / INTERACT or GET OUT.');exitCar();return;}const door=INTERIORS.find(b=>b.id===(selectedLocation!.interiorId??id.slice(5)));if(door&&atPoint(P.x,P.z,door,3)){enterInterior(door);return;}}
    if(id.startsWith('turf:')&&!P.car){startBattle(id.slice(5));return;}

    if(id.startsWith('drop:')&&!P.job){feed('No active import contract. Take an import job at Mama Nola’s first.');return;}
  }
  const workPoint=workObjective(C);
  const worked=workPoint&&!destinationInterior(workPoint)?workInteract(C,P.x,P.z):null;if(worked){if(!C.lifestyle.work){target=null;selectedLocation=null;}feed(worked);sfx('cash');saveGame();return;}
  if(!inside&&C.legacy.tutorial>=3){
    const story=storyInteract(C,P.x,P.z);
    if(story==='fight'){spawnStoryEncounter();feed('Encounter started. Use C / COVER beside sandbags to reduce damage.');saveGame();return;}
    if(story==='complete'){target=null;selectedLocation=null;feed('Chapter complete! Find the next story contact on City Map.');sfx('capture');saveGame();return;}
    const cache=DISCOVERIES.find(d=>!C.cityStories.discovered.includes(d.id)&&atPoint(P.x,P.z,d,6));
    if(cache&&discover(C,cache.id)){feed(`Discovered ${cache.name}! One-time cache recovered.`);sfx('cash');saveGame();return;}
  }
  if(micro?.kind===0&&dist2(P.x,P.z,micro.x,micro.z)<5){if(C.dirty>=100){C.dirty-=100;C.heat=Math.max(0,C.heat-8);micro.t=0;feed('Checkpoint bribe paid.');saveGame();}else feed('Need $100 dirty cash, or find another route.');return;}
  if(C.legacy.tutorial===0&&atPoint(P.x,P.z,HQ,8)){
    advanceTutorial(C,0);feed('Mama Nola: a rival is shaking down our corner. Defend yourself — aim, fire and reload.');
    const [x,z]=freeSpot(10,12,4);tutorialRival=spawnFoe('gangster',x,z,0);tutorialRival.blockId='tutorial';tutorialRival.aggro=true;target={x,z,name:'First rival · aim and shoot'};saveGame();return;
  }
  if (inside) {interiorInteract();return;}
  if (P.deadT > 0) return;
  const sideBefore=C.expansion.mission?.id;
  const advanced = missionInteract(C,P.x,P.z);
  if(advanced&&sideBefore&&!C.expansion.mission)missionCompletionKey=`side:${sideBefore}`;
  if(advanced) {if(!C.expansion.mission){target=null;selectedLocation=null;}feed(advanced); sfx('cash'); saveGame(); return;}
  const heist=HEISTS.find(h=>atPoint(P.x,P.z,h,10)&&target?.name.toLowerCase().includes(h.name.toLowerCase()));
  if(heist){const entry=destinationInterior(heist);if(entry){selectedLocation=mapLocations().find(r=>r.id===`heist:${heist.id}`)??null;enterInterior(entry);return;}}
  const streetContact=nearestContact(C,contactPosition());
  if(streetContact){empire.contact(streetContact.id);return;}
  const entrance=nearestEntrance(P.x,P.z,3);
  if(!P.car&&entrance){enterInterior(entrance);return;}
  const rival = foes.find(f=>f.kind==='gangster'&&!f.dead&&!f.mugged&&dist2(P.x,P.z,f.x,f.z)<2.5);
  if(!P.car&&rival){rival.mugged=true;rival.aggro=true;const pay=conditions(C.clock).night?125:100;C.dirty=Math.min(cashCap(C),C.dirty+pay);addHeat(C,8);feed(`Rival courier shaken down: +$${pay} dirty. Crew alerted!`);sfx('cash');saveGame();return;}
  const corner = BLOCKS.find(b => atPoint(P.x,P.z,b,14) && (!C.owned.includes(b.id) || C.defense?.block === b.id));
  if (!P.car && corner) { startBattle(corner.id); return; }
  if(P.car){exitCar();return;}
  let best: Vehicle | null = null;
  let bd = 4.5;
  for (const v of vehicles) {
    if (roadblock?.vehicle === v || (v.garage !== undefined && C.expansion.runs.some(r=>r.car===v.garage))) continue;
    const d = dist2(v.x, v.z, P.x, P.z);
    if (d < bd) { bd = d; best = v; }
  }
  if(best&&C.legacy.tutorial<2){feed('Meet Mama Nola and finish the rival encounter before driving.');return;}
  if(best){boardCityVehicle(best);return;}
  if (dist2(P.x, P.z, HQ.x, HQ.z) < HQ.r) {const door=INTERIORS.find(b=>b.id==='hq')!;target={...approach(door),name:door.name};feed('Enter Mama Nola’s signed door and walk to the back desk for supplies and import work.');}
}

function exitCar(notify=true){if(!P.car)return;
    const c = P.car;
    const cars=collectVehicleColliders(c.x,c.z,24);
    const size=c.rig.root.userData.collider as {halfWidth:number;halfLength:number}|undefined;
    const own={x:c.x,z:c.z,h:c.h,halfWidth:size?.halfWidth??1.225,halfLength:size?.halfLength??2.45};
    const exit=findVehicleExit(own,cars,footWorld,.5);
    if(!exit){if(notify)feed('Both doors are blocked. Move the car to a clear space before getting out.');return;}
    c.rig.openDoor('driver');P.x=exit.x;P.z=exit.z;
    P.car = null;walkVelocity.set(0,0);player.root.scale.setScalar(1);player.root.position.set(P.x,0,P.z);
    c.speed = 0;c.gripHeading=c.h;
    sfx("door");
}
function handleRecon(id:string){const h=HEISTS.find(h=>h.id===id);if(!h)return;if(recon(C,id,P.x,P.z)){feed(`Recon complete: ${h.name}. Assemble the required crew, then choose Execution actions.`);target=null;selectedLocation=null;saveGame();empire.open('Heists');}else{const p=plan(C,id);feed(p.cooldown>0?`Heist cooldown: ${Math.ceil(p.cooldown)}s remaining.`:p.phase>0?'Recon already gathered. Continue Crew Assembly / Execution on the Heists board.':'Move closer to the marked approach.');empire.open('Heists');}}

// ───────── combat ─────────
const tracers: { line: THREE.Line; t: number }[] = [];
function tracer(a: THREE.Vector3, b: THREE.Vector3, color: number) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, transparent: true }));
  scene.add(line);
  tracers.push({ line, t: 0.045 });
}
const _o = new THREE.Vector3();
const _d = new THREE.Vector3();
const _e = new THREE.Vector3();
let hitFlash = 0;

function hurt(dmg: number,source?:{x:number;z:number}) {
  if (P.deadT > 0 || P.won) return;
  if(source){$('damageDirection').style.transform=`translate(-50%,-50%) rotate(${-damageAngle(P,source,yaw)}rad)`;$('damageDirection').hidden=false;setTimeout(()=>$('damageDirection').hidden=true,700);}
  dmg*=1-trained(C,'muscle')*.03;
  dmg*=coverReduction(coverStations.some(p=>dist2(P.x,P.z,p.x,p.z)<2.4),crouched&&!P.car);
  const soak = Math.min(P.armor, dmg * 0.6);
  P.armor -= soak;
  const stored = P.car?.garage !== undefined ? C.expansion.cars[P.car.garage] : null;
  const armor = stored ? VEHICLES.find(v=>v.id===stored.id)!.armor + stored.armor*.07 : 0;
  P.hp -= (dmg - soak) * (bonus(C).muscle ? .85 : 1) * (C.expansion.gear.includes('Royal Flush Armor') ? .85 : 1) * (P.car ? (1-Math.min(.85,armor)) * (C.expansion.gear.includes('Ghost Transport Plating') ? .85 : 1) : 1);
  $("hurt").style.opacity = "1";
  setTimeout(() => ($("hurt").style.opacity = "0"), 120);
  sfx("hurt", 0.6);
  haptic(P.hp<=0?[60,40,100]:25);
  if(P.hp<=0)hub?.died();
  if (P.hp <= 0) {
    P.hp = 0;
    P.deadT = RESPAWN_SECONDS;
    player.root.scale.setScalar(1);
    if(P.car?.garage!==undefined&&C.heat>=60){const car=P.car;C.living.vehicleCondition[car.garage!]=car.condition;impoundVehicle(C,car.garage!);car.rig.dispose();vehicles.splice(vehicles.indexOf(car),1);feed('Police impounded your garage vehicle. Recover it at the precinct.');}
    if(P.car){P.car.speed=0;P.car.gripHeading=P.car.h;}
    P.car = null;
    C.clean = Math.floor(C.clean * 0.9);
    checkpointAction(C);resetAfterDeath(C);Object.assign(actionMotion,newActionMotion());cleanupVentureActors();cleanupCityPursuitActors();crewActor?.setVisible(false);choiceAlly?.dispose();choiceAlly=null;choiceAllyKey='';
    Object.assign(pursuit,newPursuit());
    P.heat = 0;
    // Remove the old chase immediately rather than letting officers attack the respawn.
    for (const foe of foes) if (foe.kind === 'cop') {
      foe.hp = 0; foe.dead = .01; foe.person.setVisible(false);
    }
    if (roadblock) {
      const v = roadblock.vehicle;
      v.rig.dispose(); vehicles.splice(vehicles.indexOf(v), 1); roadblock = null;
    }
    sound.siren(false);
    target = null; selectedLocation = null;
    mouseDown = false; reloading = 0;
    if (battle?.defending) resolveDefense(C, false); else failMission(C);
    if (battle) clearBattle();
    P.job = null;
    P.streak = 0;
    boosting = false;
    feed("Wasted. You lost 10% of your cash. Police heat cleared; active work cancelled.");
    saveGame();
    sfx("death");
  }
}

function checkDistrictProgress(district:number){
 if(!districtReadyForBoss(district,foes,P.bossOut,P.captured))return;
 const d=DISTRICTS.find(d=>d.id===district);if(!d)return;
 P.bossOut.add(district);const [x,z]=freeSpot(d.x,d.z,20);spawnFoe('boss',x,z,district).aggro=true;
 feed(`${d.boss} steps out in ${d.name}!`);sfx('wanted');
}
function damageFoe(f: Foe, dmg: number, byPlayer: boolean) {
  if (f.dead) return;
  hurtEnemyMind(f.mind);
  const covered=f.kind!=='civilian'&&coverStations.some(p=>dist2(f.x,f.z,p.x,p.z)<2);
  f.hp -= dmg*(covered?.65:1); if(f.staggerCooldown<=0){f.hitT=.18;f.staggerCooldown=.65;}
  if(byPlayer&&f.kind==='civilian')reputationGain(C,districtAt(f.x,f.z),-8);
  f.aggro = true;
  f.flee = 4;
  if (byPlayer && f.kind === "civilian") crime(1);
  if (f.hp > 0) return;
  f.dead = 5;
  sfx("death", 0.4);
  if (!byPlayer){if(f.kind==='gangster'&&!f.blockId)checkDistrictProgress(f.district);return;}
  if (f.kind === "cop") { crime(1); }
  if (f.kind === "gangster") {
    if(!f.blockId)C.dirty += 150;
    if (f.blockId) return;
    checkDistrictProgress(f.district);
  }
  if(f.blockId?.startsWith('story:'))return;
  if (f.kind === "boss") {
    const d = DISTRICTS[f.district]!;
    P.captured.add(f.district);
    C.dirty += 3000;
    addHeat(C, 15);
    const corner = BLOCKS.find(b => b.district === f.district);
    if (corner) captureBlock(C, corner.id);
    feed(`${d.name} is yours! +$3,000 dirty and controlled turf income.`);
    sfx("capture");
  }
}

function rayHit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, range: number): { foe: Foe | null; t: number; head: boolean } {
  const wall = castWorld(ox, oy, oz, dx, dy, dz, range);
  let best: Foe | null = null;
  let bt = wall;
  let head = false;
  for (const f of foes) {
    if (f.dead) continue;
    const hit=actorHit(ox,oy,oz,dx,dy,dz,f.x,f.z,bt);
    if(hit){best=f;bt=hit.t;head=hit.head;}
  }
  return { foe: best, t: bt, head };
}

const MAGAZINES = [12,30,6,24,5,6];
const ammo = [...MAGAZINES];
let reloading = 0;
let recoil = 0;
let shotBloom=0;
let shotFeedback=0;
const walkVelocity = new THREE.Vector2();
function reloadWeapon() { if(inside||P.deadT>0||P.car || reloading>0 || ammo[P.weapon] === MAGAZINES[P.weapon]) return; reloading=P.weapon===2?2.2:1.6; sfx('click'); }
function fire() {
  const w = WEAPONS[P.weapon]!;
  if (P.deadT>0 || P.car || C.legacy.tutorial===0 || inside || reloading > 0 || time - P.lastFire < w.cd) return;
  if (ammo[P.weapon]! <= 0) {reloadWeapon();return;}
  ammo[P.weapon]!--;
  if(practice)practice.shots++;
  P.lastFire = time; operationFired=true;noiseThisFrame=true;C.kingpin.disguise=0;
  sfx(P.weapon === 2 ? "shotgun" : P.weapon === 1 || P.weapon===3 ? "smg" : "pistol");
  // aim point from the camera's centre ray
  camera.getWorldDirection(_d);
  const aim = rayHit(camera.position.x, camera.position.y, camera.position.z, _d.x, _d.y, _d.z, w.range);
  _e.copy(camera.position).addScaledVector(_d, Math.min(aim.t, w.range));
  _o.set(P.x, 1.45, P.z);
  player.root.updateMatrixWorld(true);
  player.muzzle(_o);
  const base = new THREE.Vector3().subVectors(_e, _o).normalize();
  if(adventureCar&&C.pursuits.active?.id==='rolling-manifest'&&C.pursuits.active.step===0){const pos=adventureCar.root.position,t=sphereHit(_o.x,_o.y,_o.z,base.x,base.y,base.z,pos.x,1.1,pos.z,1.8);if(t!==null&&t<w.range&&t<aim.t&&t<castWorld(_o.x,_o.y,_o.z,base.x,base.y,base.z,w.range)){hitConvoy(C,w.dmg*.5);adventureCar.damage(C.pursuits.active.adventure!.vehicleHp);impacts.burst(pos.x,1,pos.z);}}
  if(touchMode.checked&&aimHeld&&C.living.controls.aimAssist){
    const candidates=foes.filter(f=>f.kind!=='civilian'&&!f.dead&&hasLOS(P.x,P.z,f.x,f.z)).map(f=>({f,dir:new THREE.Vector3(f.x-_o.x,1.2-_o.y,f.z-_o.z).normalize()})).filter(v=>v.dir.dot(base)>.995).sort((a,b)=>b.dir.dot(base)-a.dir.dot(base));
    if(candidates[0])base.lerp(candidates[0].dir,.3).normalize();
  }
  const spread = w.spread * spreadMultiplier(aimHeld,crouched,walkVelocity.length()>1,shotBloom) * (C.expansion.gear.includes("Crescent Precision Barrel") ? .75 : 1);
  for (let i = 0; i < w.pellets; i++) {
    const dir = base.clone();
    dir.x += rnd(-spread, spread);
    dir.y += rnd(-spread, spread);
    dir.z += rnd(-spread, spread);
    dir.normalize();
    const r = rayHit(_o.x, _o.y, _o.z, dir.x, dir.y, dir.z, w.range);
    const rescue=C.living.active;
    const passengerHit=rescue?.id==='rescue'&&rescue.step>0&&!rescue.passenger.boarded?actorHit(_o.x,_o.y,_o.z,dir.x,dir.y,dir.z,rescue.passenger.x,rescue.passenger.z,r.t):null;
    if(passengerHit){r.t=passengerHit.t;r.foe=null;hurtRescue(w.dmg);}
    const cp=C.kingpin.companion,crewHit=cp.id?actorHit(_o.x,_o.y,_o.z,dir.x,dir.y,dir.z,cp.x,cp.z,r.t):null;
    if(crewHit){r.t=crewHit.t;r.foe=null;if(injureCompanion(C,w.dmg))feed('Companion injured by friendly fire. Recovery required.');}
    tracer(_o.clone(), _o.clone().addScaledVector(dir, r.t), 0xffe9a0);
    if (r.t < w.range) impacts.burst(_o.x + dir.x * r.t, _o.y + dir.y * r.t, _o.z + dir.z * r.t);
    if (r.foe) {
      damageFoe(r.foe, w.dmg * damageFalloff(r.t,w.range) * (C.legacy.trait==='enforcer'?1.15:C.legacy.trait==='accountant'?.9:1) * (1+trained(C,'demo')*.03+C.expansion.weaponLevel*.08+(furnished(C,"locker")?.1:0)) * (r.head ? 2 : 1), true);
      hitFlash = 0.16;shotFeedback=.6;$('combatFeedback').textContent=r.foe.dead?'TARGET DOWN':r.head?'HEADSHOT':'HIT';$('combatFeedback').classList.toggle('headshot',r.head);
      sfx(r.head ? "headshot" : "hit", 0.6);
    }
  }
  shotBloom=Math.min(1.5,shotBloom+.16);
  crimeNoise();
  player.flash(1);
  recoil = Math.min(.045, recoil + (P.weapon===2?.025:.009));
  // Visual kick recovers separately from the player’s aim instead of permanently ratcheting pitch upward.
  if(C.expansion.mission?.id==='parade' && Math.abs(P.x)<12) {addHeat(C,3);feed('Keep the parade safe — firing draws police attention.');}
}
function crimeNoise() {
  // loud guns near civilians draw attention
  for (const f of foes) if (f.kind === "civilian" && !f.dead && dist2(f.x, f.z, P.x, P.z) < 30) f.flee = 5;
}

// ───────── movement helpers ─────────
function slide(o: { x: number; z: number }, dx: number, dz: number, r: number): boolean {
  let nx = o.x + dx;
  let nz = o.z + dz;
  if (!walkable(nx, nz)) {
    if (walkable(nx, o.z)) nz = o.z;
    else if (walkable(o.x, nz)) nx = o.x;
    else return true;
  }
  if(coverStations.some(p=>Math.abs(nx-p.x)<1.5+r&&Math.abs(nz-p.z)<.5+r))return true;
  if (roadblock && dist2(nx, nz, roadblock.vehicle.x, roadblock.vehicle.z) < r + 2.2) return true;
  if(micro?.kind===0&&micro.t>0&&dist2(nx,nz,micro.x,micro.z)<r+1.5&&(!P.car||Math.abs(P.car.speed)<15))return true;
  const p = pushOut(nx, nz, r);
  o.x = nx + p.x;
  o.z = nz + p.z;
  return p.hit;
}

const colliderPool:VehicleCollider[]=[],nearbyColliders:VehicleCollider[]=[];
const velocityAdapter={x:0,z:0};
const footWorld:StaticWorld={
 walkable,pushOut,
 blocked(x,z,r){
  return coverStations.some(p=>Math.abs(x-p.x)<1.5+r&&Math.abs(z-p.z)<.5+r)
   ||!!(micro?.kind===0&&micro.t>0&&dist2(x,z,micro.x,micro.z)<r+1.5);
 }
};
function collectVehicleColliders(x:number,z:number,range=18):VehicleCollider[]{
 nearbyColliders.length=0;
 const add=(rig:Car,cx:number,cz:number,h:number)=>{
  const dx=cx-x,dz=cz-z;if(dx*dx+dz*dz>range*range)return;
  const size=rig.root.userData.collider as {halfWidth:number;halfLength:number}|undefined;
  let c=colliderPool[nearbyColliders.length];
  if(!c){c={x:0,z:0,h:0,halfWidth:1,halfLength:2};colliderPool.push(c);}
  c.x=cx;c.z=cz;c.h=h;c.halfWidth=size?.halfWidth??1.225;c.halfLength=size?.halfLength??2.45;c.active=true;
  nearbyColliders.push(c);
 };
 for(const v of vehicles){
  if(v.garage!==undefined&&vehicleRecord(C,v.garage).impounded)continue;
  add(v.rig,v.x,v.z,v.h);
 }
 for(const c of streetLife.colliders())if(c.rig.root.visible)add(c.rig,c.x,c.z,c.heading);
 for(const rig of racingCars)if(rig.root.visible&&rig.root.parent)add(rig,rig.root.position.x,rig.root.position.z,rig.root.rotation.y);
 if(adventureCar?.root.visible&&adventureCar.root.parent)add(adventureCar,adventureCar.root.position.x,adventureCar.root.position.z,adventureCar.root.rotation.y);
 return nearbyColliders;
}
const escapeFootWorld:StaticWorld={walkable,pushOut};
function walkPlayer(dx:number,dz:number,r=.5):boolean{
 const cars=collectVehicleColliders(P.x,P.z,18+Math.min(12,Math.hypot(dx,dz)));
 velocityAdapter.x=walkVelocity.x;velocityAdapter.z=walkVelocity.y;
 // A player already inside legacy cover must still be able to walk out of it.
 const world=footWorld.blocked?.(P.x,P.z,r)?escapeFootWorld:footWorld;
 const hit=movePlayer(P,dx,dz,r,cars,world,velocityAdapter);
 walkVelocity.set(velocityAdapter.x,velocityAdapter.z);
 return hit;
}
const finalContact={nx:0,nz:0,depth:0};
function settlePlayerAgainstVehicles(){
 if(inside||P.car||P.deadT>0)return;
 const cars=collectVehicleColliders(P.x,P.z);
 let overlap=false;
 for(const c of cars)if(vehicleContact(P.x,P.z,.4999,c,finalContact)){overlap=true;break;}
 if(!overlap)return;
 velocityAdapter.x=walkVelocity.x;velocityAdapter.z=walkVelocity.y;
 resolvePlayer(P,.5,cars,footWorld.blocked?.(P.x,P.z,.5)?escapeFootWorld:footWorld,velocityAdapter);
 walkVelocity.set(velocityAdapter.x,velocityAdapter.z);
 player.root.position.x=P.x;player.root.position.z=P.z;
}

function hasLOS(ax: number, az: number, bx: number, bz: number): boolean {
  const d = dist2(ax, az, bx, bz);
  if (d < 1) return true;
  return castWorld(ax, 1.4, az, (bx - ax) / d, 0, (bz - az) / d, d) >= d - 0.5;
}

// ───────── per-frame updates ─────────
function updateFoes(dt: number) {
  npcNavigation.beginFrame(graphics.pathBudget);
  const observers=[...foes.filter(f=>f.kind==='cop'&&!f.dead),...streetLife.observers()];
  const concealed=C.kingpin.disguise>0&&C.heat<45&&pursuit.phase!=='pursuit'&&pursuit.phase!=='search';
  const observed=P.deadT<=0&&observers.some(f=>dist2(f.x,f.z,P.x,P.z)<55*conditions(C.clock).visibility&&hasLOS(f.x,f.z,P.x,P.z));
  const reported=P.car?.garage!==undefined&&vehicleRecord(C,P.car.garage).reported;
  const seen=observed&&(!concealed||reported);
  if(reported&&observed&&theftNotice===0){addHeat(C,30);C.heat=Math.max(30,C.heat);theftNotice=20;feed('Dispatch recognized your reported plate. Replate at a garage after escaping.');}
  if(tickPursuit(pursuit,dt,C.heat,seen,P.x,P.z)){
    C.heat=0;P.heat=0;C.intervention='';C.policeClock=0;feed('Escaped. Police lost your trail.');saveGame();
  }
  const px = P.car ? P.car.x : P.x;
  const pz = P.car ? P.car.z : P.z;
  const alive = P.deadT <= 0;
  let copsNear = false;
  let cops = 0;
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i]!;
    if (f.dead > 0) {
      f.dead -= dt;
      f.person.pose("down", 0, time, 0, dt);
      if (f.dead <= 0) {
        coverPlanner.release(f.serial);
        f.person.root.removeFromParent();
        f.person.dispose();
        foes.splice(i, 1);
      }
      continue;
    }
    const d = dist2(f.x, f.z, px, pz);
    let moving = 0;
    let aiming = false;
    let destination:{x:number;z:number}|null=null;
    if (f.kind === "cop") {
      cops++;
      if (P.heat === 0 || d > 150) { f.hp = 0; f.dead = 0.01; continue; }
      if (d < 40) copsNear = true;
    }
    if (f.kind === "civilian") {
      if(streetLife.near(f.x,f.z)||(pursuit.phase==='pursuit'&&streetLife.sirenNear(f.x,f.z))) {f.flee=Math.max(f.flee,1);}
      if (f.flee > 0) {
        f.flee -= dt;
        const a = Math.atan2(f.x - px, f.z - pz);
        f.heading = a;
        const goal={x:f.x+Math.sin(a)*7,z:f.z+Math.cos(a)*7};destination=npcNavigation.clear(goal.x,goal.z)?goal:null;
        moving = destination?6:0;
      } else {
        f.wt -= dt;
        if (f.wt <= 0) { [f.wx, f.wz] = freeSpot(f.x, f.z, 18); f.wt = rnd(4, 10); }
        const dd = dist2(f.x, f.z, f.wx, f.wz);
        if (dd > 1) { destination={x:f.wx,z:f.wz};moving = 1.6; }
      }
    } else if (alive && (C.legacy.tutorial>=3 || f===tutorialRival)) {
      const sight = f.kind === "cop" ? conditions(C.clock).visibility : 1;
      const los = d < 60*sight && hasLOS(f.x, f.z, px, pz);
      const allies=foes.filter(other=>other!==f&&!other.dead&&other.kind===f.kind&&dist2(f.x,f.z,other.x,other.z)<14).length;
      const reaction=updateEnemyMind(f.mind,dt,{hp:f.hp,kind:f.kind,seen:los,aimedAt:aimHeld&&los&&Math.abs(Math.atan2(Math.sin(Math.atan2(f.x-px,f.z-pz)-yaw),Math.cos(Math.atan2(f.x-px,f.z-pz)-yaw)))<.14,playerClose:d<12,nearAllies:allies,heard:noiseThisFrame&&d<35,mission:!!f.blockId});
      if(reaction.callBackup&&gangBackupCooldown===0&&f.kind==='gangster'&&foes.filter(o=>o.blockId==='backup'&&!o.dead).length<4){
        const [bx,bz]=freeSpot(f.x+8,f.z+8,5);const backup=spawnFoe('gangster',bx,bz,f.district);backup.blockId='backup';backup.aggro=true;backup.wx=f.wx;backup.wz=f.wz;gangBackupCooldown=30;feed('A rival called for backup. One reinforcement is approaching.');
      }
      if(f.mind.state==='surrender'){
        f.aggro=false;f.person.root.position.set(f.x,0,f.z);f.person.root.rotation.y=Math.atan2(px-f.x,pz-f.z);f.person.pose('surrender',0,time,0,dt);continue;
      }
      if(f.mind.state==='retreat'){
        const direction=Math.atan2(f.x-px,f.z-pz),goal={x:f.x+Math.sin(direction)*7,z:f.z+Math.cos(direction)*7};f.nav.x=f.x;f.nav.z=f.z;
        const next=npcNavigation.clear(goal.x,goal.z)?npcNavigation.next(f.nav,goal,dt):null;
        if(next){f.heading=Math.atan2(next.x-f.x,next.z-f.z);slide(f,Math.sin(f.heading)*f.speed*dt,Math.cos(f.heading)*f.speed*dt,.5);}f.person.root.position.set(f.x,0,f.z);f.person.root.rotation.y=f.heading;f.person.pose('run',f.speed,time,0,dt);continue;
      }
      if(!los&&f.mind.state==='calm'&&!f.blockId)f.aggro=false;

      const negotiating=f.blockId==='venture'&&C.kingpin.active?.kind==='protection'&&C.kingpin.active.method==='bribe'&&C.heat<30&&!noiseThisFrame;
      if(negotiating){f.aggro=false;continue;}
      if(!los&&noiseThisFrame&&d<35){f.wx=px;f.wz=pz;f.wt=6;f.aggro=true;}
      if(los){f.wx=px;f.wz=pz;f.wt=6;f.aggro=true;}else f.wt=Math.max(0,f.wt-dt);
      const searching=f.kind==='cop'&&pursuit.phase!=='pursuit';
      const lured=f.kind==='gangster'&&C.kingpin.distraction>0&&distractionPoint&&dist2(f.x,f.z,distractionPoint.x,distractionPoint.z)<25;
      if(lured){f.aggro=true;f.cover=null;coverPlanner.release(f.serial);}
      const known=lured?distractionPoint!:f.kind==='cop'?{x:pursuit.lastX,z:pursuit.lastZ}:{x:f.wx,z:f.wz};
      if(f.kind==='cop'&&searching){
        if(pursuit.phase==='search'&&dist2(f.x,f.z,known.x,known.z)>2){destination=known;moving=f.speed*.65;}
        f.cover=null;coverPlanner.release(f.serial);
      }else if(f.aggro){
        const knownDistance=dist2(f.x,f.z,known.x,known.z);
        f.heading=Math.atan2(known.x-f.x,known.z-f.z);aiming=los&&!lured;
        if(knownDistance>(f.kind==='boss'&&bossStyle(f.district)==='brawler'?6:13)||!los||lured){destination=known;moving=f.speed;}
        if(f.kind!=='cop'&&!los&&f.wt===0&&knownDistance<2)f.aggro=false;
        f.aiTime-=dt;
        if(f.aiTime<=0){f.aiTime=1.2+(f.serial%4)*.15;f.cover=los&&!lured&&!(f.kind==='boss'&&bossStyle(f.district)==='brawler')?coverPlanner.choose(f.serial,f,known,time):null;}
        if(f.cover&&f.cover.until>time&&d>10){
          const phase=coverPhase(time,f.serial),goal=phase==='hide'?f.cover.hide:f.cover.peek;
          destination=goal;moving=dist2(f.x,f.z,goal.x,goal.z)>.45?f.speed:0;
          aiming=los&&phase==='peek'&&moving===0;
        }
        if(f.kind==='gangster'&&!lured&&!f.cover){const tactic=squadDecision(f.serial,time,f.hp,allies,los,d);if(tactic.flank){const point=flankPoint(f,known,tactic.side,npcNavigation.clear);if(point){destination=point;moving=f.speed;aiming=false;}}else if(tactic.suppress){destination=null;moving=0;aiming=los;}}
        if(f.kind==='boss'){
          const heading=Math.atan2(px-f.x,pz-f.z),pattern=tickBoss(f.bossPattern,f.district,dt,heading,los,d,f.hitT<=0,aiming);
          if(pattern.telegraph&&d<60){$('bossWarning').hidden=false;$('bossWarning').textContent=`${bossStyle(f.district).toUpperCase()} WINDUP · dodge or break line of sight!`;bossWarningUntil=time+.2;}
          if(pattern.fire){tracer(new THREE.Vector3(f.x,1.4,f.z),new THREE.Vector3(f.x+Math.sin(pattern.heading)*Math.min(60,d),1.2,f.z+Math.cos(pattern.heading)*Math.min(60,d)),0xffa74e);sfx('enemyShot',.65);if(insideBossCone(pattern.heading,heading,pattern.cone))hurt(pattern.damage,{x:f.x,z:f.z});}
          f.speed=pattern.speed;
        }

        f.cd -= dt;
        if (f.kind!=='boss' && f.cd <= 0 && los && aiming && f.hitT<=0 && d < 42*sight) {
          f.cd = rnd(1,1.7);
          sfx("enemyShot", Math.max(0.1, 1 - d / 50));
          const sx = f.x + Math.sin(f.heading) * 0.7;
          const sz = f.z + Math.cos(f.heading) * 0.7;
          const rescue=C.living.active;
          const stray=rescue?.id==='rescue'&&rescue.step>0&&dist2(rescue.passenger.x,rescue.passenger.z,px,pz)<5&&hasLOS(f.x,f.z,rescue.passenger.x,rescue.passenger.z)&&Math.random()<.15;
          const cp=C.kingpin.companion;const hitsCrew=!stray&&cp.id&&dist2(f.x,f.z,cp.x,cp.z)<25&&hasLOS(f.x,f.z,cp.x,cp.z)&&Math.random()<.22;
          const hitsAlly=!stray&&!hitsCrew&&choiceAlly&&dist2(f.x,f.z,choiceAlly.root.position.x,choiceAlly.root.position.z)<22&&hasLOS(f.x,f.z,choiceAlly.root.position.x,choiceAlly.root.position.z)&&Math.random()<.18;
          const tx=stray?rescue!.passenger.x:hitsCrew?cp.x:hitsAlly?choiceAlly!.root.position.x:px,tz=stray?rescue!.passenger.z:hitsCrew?cp.z:hitsAlly?choiceAlly!.root.position.z:pz;
          tracer(new THREE.Vector3(sx, 1.35, sz), new THREE.Vector3(tx, 1.2, tz), 0xff8a5a);
          if(hitsAlly){C.depth.allyHp=Math.max(0,C.depth.allyHp-10);if(C.depth.allyHp===0){choiceAlly?.dispose();choiceAlly=null;feed('Your dockworker ally withdrew after being injured.');}saveGame();}
          else if(hitsCrew){if(injureCompanion(C,8)){feed('Companion injured. They withdrew; 90s recovery and -8 loyalty.');saveGame();}}
          else if(stray)hurtRescue(8);
          else if (Math.random() < 0.5 - d / 150) hurt(f.kind === "cop" ? 5 : 6,{x:f.x,z:f.z});
        }
      }
    }
    f.staggerCooldown=Math.max(0,f.staggerCooldown-dt);
    f.hitT=Math.max(0,f.hitT-dt);if(f.hitT>0)moving*=.25;
    if(moving>0&&destination){
      f.nav.x=f.x;f.nav.z=f.z;
      const next=npcNavigation.next(f.nav,destination,dt);
      if(next){const distance=dist2(f.x,f.z,next.x,next.z);f.heading=Math.atan2(next.x-f.x,next.z-f.z);const step=Math.min(distance,moving*dt);slide(f,Math.sin(f.heading)*step,Math.cos(f.heading)*step,.5);}else moving=0;
    }
    f.person.root.position.set(f.x, 0, f.z);
    f.person.root.rotation.y = f.heading;
    f.person.root.rotation.z=f.hitT>0?Math.sin(f.hitT*35)*.1:0;
    f.person.setVisible(d<graphics.actorRange);
    f.animTime+=dt;
    if(d<45||f.animTime>.15){
    f.person.pose(aiming ? (moving > 0 ? "run" : "aim") : moving > 2 ? "run" : moving > 0 ? "walk" : "idle", moving, time, 0, f.animTime);f.animTime=0;
    }
  }
  gangBackupCooldown=Math.max(0,gangBackupCooldown-dt);
  policeReinforcement=Math.max(0,policeReinforcement-dt);
  // cops chase the player when wanted
  if (alive && P.heat > 0 && pursuit.phase==='pursuit' && policeReinforcement===0 && cops < Math.min(8,P.heat * 2)) {
    const a = rnd(0, 6.28);
    const [x, z] = freeSpot(pursuit.lastX + Math.sin(a) * 55, pursuit.lastZ + Math.cos(a) * 55, 6);
    if (dist2(x, z, px, pz) > 35){spawnFoe("cop", x, z, -1);policeReinforcement=3;}
  }
  sound.siren(pursuit.phase==='pursuit' && (copsNear||streetLife.sirenNear(P.x,P.z)));
}

function updateDriving(dt: number) {
  const c = P.car!;c.rig.detail(true);
  updateReserve(P.stamina, false, dt, 22, 16);
  const fwd = keys.has('KeyW') || keys.has('ArrowUp') || joystick.value.y>.08;
  const back = keys.has('KeyS') || keys.has('ArrowDown') || joystick.value.y<-.08;
  const brake=keys.has('Space'),handbrake=keys.has('KeyB');
  boosting=updateReserve(P.boost,fwd&&!brake&&!handbrake&&(keys.has('ShiftLeft')||keys.has('ShiftRight')),dt,30*(1-.15*(C.legacy.mods[c.garage??-1]?.nitro??0)),12*(1+.1*Math.min(5,C.legacy.generation)));
  const stored=c.garage!==undefined?C.expansion.cars[c.garage]:null;
  const model=VEHICLES.find(v=>stored?v.id===stored.id:v.style===c.style);
  const performance=(model?model.speed+(stored?.engine??0)*.1:1)*(C.legacy.trait==='driver'?1.15:1);
  const throttle=Math.max(-1,Math.min(1,(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+joystick.value.y*C.legacy.sensitivity));
  const want=Math.max(-1,Math.min(1,(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)-(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-joystick.value.x*C.legacy.sensitivity));
  const move=driveStep(c,c.style,dt,throttle,want,brake,handbrake,boosting,performance,C.living.tires[c.garage??-1]??0);
  const speed=Math.abs(c.speed);
  const hit=slide(c,move.dx,move.dz,c.style===6?.55:c.style===8||c.style===9?1.8:1.5);
  P.x=c.x;P.z=c.z;
  if(hit){
    const damage=impactVehicle(c,speed,(model?.armor??0)+(stored?.armor??0)*.07);
    if(damage>0){
      if(C.pursuits.active?.kind==='taxi'||C.pursuits.active?.kind==='race')C.pursuits.active.condition=Math.max(0,C.pursuits.active.condition-damage*.5);
      if(C.kingpin.active?.kind==='shipment')C.kingpin.active.cargo=Math.max(0,C.kingpin.active.cargo-damage*.8);
      if(speed>10)hurtRescue(speed*.9);
      if(speed>14)hurt(speed*.4);
      if(P.deadT>0)return;
      c.speed*=-.2;c.gripHeading=c.h;
      shake=Math.max(shake,.65);if(P.deadT<=0)addHeat(C,2);sound.collision(speed);
      impacts.burst(c.x,1,c.z);
      feed(`Collision · vehicle condition ${Math.round(c.condition)}%. Workshops offer repairs.`);
    }else c.speed*=.6;
  }
  sound.tires(move.skid||brake&&speed>12,speed);
  if(move.skid&&Math.floor(time*12)!==Math.floor((time-dt)*12))tireSmoke.burst(c.x,.2,c.z);
  if(c.condition<35&&Math.floor(time*5)!==Math.floor((time-dt)*5))tireSmoke.burst(c.x,1,c.z);
  c.rig.damage(c.condition);
  c.rig.root.position.set(c.x, 0, c.z);
  c.rig.root.rotation.y = c.h;
  c.rig.motion(c.speed, c.steer, brake||handbrake, time);
  // run people over
  if (Math.abs(c.speed) > 8) {
    for (const f of foes) {
      if (!f.dead && dist2(f.x, f.z, c.x, c.z) < 2.2) {
        damageFoe(f, Math.abs(c.speed) * 6, true);
        if (f.kind === "civilian") crime(2);
      }
    }
  }
  sound.engine(Math.min(1, Math.abs(c.speed) / handlingProfile(c.style).max));
  if(Math.abs(c.speed)>32)addHeat(C,dt*.25);
  P.x = c.x;
  P.z = c.z;
  player.root.scale.setScalar(1);player.setVisible(true);
  if(c.style!==6&&P.deadT<=0){const seat=c.rig.driverSeat.clone().applyAxisAngle(new THREE.Vector3(0,1,0),c.h);player.root.scale.setScalar(.7);player.root.position.set(c.x+seat.x,seat.y,c.z+seat.z);player.root.rotation.y=c.h;player.pose('seated',0,time,0,dt);}
  if(c.style===6){player.root.position.set(c.x-Math.sin(c.h)*.15,.12,c.z-Math.cos(c.h)*.15);player.root.rotation.y=c.h;player.pose('ride',0,time,0,dt);}
}

function updateWalking(dt: number) {
  player.root.scale.setScalar(1);
  player.setVisible(true);
  player.root.scale.y=crouched?.78:1;
  sound.engine(null);
  const f = Math.max(-1,Math.min(1,(keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) + joystick.value.y*C.legacy.sensitivity));
  const s = Math.max(-1,Math.min(1,(keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + joystick.value.x*C.legacy.sensitivity));
  boosting = false;
  updateReserve(P.boost, false, dt, 30*(1-.15*(C.legacy.mods[P.car?.garage??-1]?.nitro??0)), 12*(1+.1*Math.min(5,C.legacy.generation)));
  const run = updateReserve(P.stamina, !aimHeld&&actionMotion.dodge<=0&&(f !== 0 || s !== 0) && (keys.has("ShiftLeft") || keys.has("ShiftRight")), dt, 22 * conditions(C.clock).stamina*(C.living.rested>0?.8:1), 16);
  const shooting = time - P.lastFire < 0.7 || aimHeld;
  let moving = 0;
  if (f !== 0 || s !== 0) {
    // camera-relative: forward = (sin yaw, cos yaw), right = (-cos yaw, sin yaw)
    let dx = Math.sin(yaw) * f - Math.cos(yaw) * s;
    let dz = Math.cos(yaw) * f + Math.sin(yaw) * s;
    const m = Math.hypot(dx, dz);
    dx /= m;
    dz /= m;
    const analog=Math.hypot(joystick.value.x,joystick.value.y)>0;
    const amount=Math.min(1,Math.hypot(f,s));
    moving = (aimHeld?2.5:crouched?2.6:run ? 8.2*(C.legacy.trait==='enforcer'?.85:1) : 5)*(analog?analogResponse(amount):amount);
    const acceleration=1-Math.exp(-(analog?14:20)*dt);
    walkVelocity.x+=(dx*moving-walkVelocity.x)*acceleration;
    walkVelocity.y+=(dz*moving-walkVelocity.y)*acceleration;
    walkPlayer(walkVelocity.x * dt, walkVelocity.y * dt, 0.5);
    if (!shooting) {
      const target = Math.atan2(dx, dz);
      let diff = target - P.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      P.heading += diff * Math.min(1, dt * 14);
    }
  }
  if(f===0 && s===0) { walkVelocity.multiplyScalar(Math.exp(-18*dt)); walkPlayer(walkVelocity.x*dt,walkVelocity.y*dt,.5); }
  if (shooting) P.heading = yaw;
  const dodge=tickActionMotion(actionMotion,dt);if(dodge.x||dodge.z)walkPlayer(dodge.x,dodge.z,.5);
  player.root.position.set(P.x, actionMotion.height, P.z);
  player.root.rotation.y = P.heading;
  if(actionMotion.dodge>0){player.root.rotation.z=Math.sin(actionMotion.dodge/.36*Math.PI)*.65*shoulder;player.root.scale.y=.65;}else player.root.rotation.z=0;
  player.pose(actionMotion.dodge>0?"dodge":actionMotion.height>0?"jump":shooting ? "aim" : moving > 6 ? "run" : moving > 0 ? "walk" : "idle", moving, time, Math.min(2,P.weapon===3||P.weapon===4?1:P.weapon), dt);
  if (mouseDown && playing && actionMotion.dodge<=0 && actionMotion.height===0) fire();
}

const markerRing = new THREE.Mesh(
  new THREE.RingGeometry(1.6,2.1,40),
  new THREE.MeshBasicMaterial({ color: 0x40f0ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }),
);
markerRing.rotation.x=-Math.PI/2;
markerRing.visible = false;
scene.add(markerRing);

function updateEconomy(dt: number) {
  if (P.deadT > 0) return;
  for (const msg of tickCampaign(C, dt)) { feed(msg); if (msg.includes('ATTACK') || msg.includes('RAID')) sfx('wanted'); }
  P.heat = C.heat < 30 ? 0 : Math.min(5, Math.ceil(C.heat / 20));
  if (battle && (battle.defending && C.defense?.block !== battle.block)) clearBattle();
  if (battle && !foes.some(f => !f.dead && f.blockId === battle!.block)) {
    if (battle.defending) resolveDefense(C, true); else captureBlock(C, battle.block);
    feed(`${BLOCKS.find(b => b.id === battle!.block)!.name} secured! Controlled turf earns dirty cash.`);
    for (const a of unlock(C)) feed(`Achievement: ${a}`);
    battle = null; target = null; saveGame();
  }
  for(const msg of tickExpansion(C,dt)){feed(msg);if(msg.includes('WARNING')||msg.includes('SHOWDOWN'))sfx('wanted');}
  if (P.car?.garage !== undefined && C.expansion.runs.some(r=>r.car===P.car!.garage)) {P.car=null;player.setVisible(true);}
  for(const b of INTERIORS){const p=approach(b);if(dist2(P.x,P.z,p.x,p.z)<10&&hasLOS(P.x,P.z,p.x,p.z)&&witnessRecognizes(C,b.id,true)){feed('A shop witness recognized you. Police notified.');saveGame();}}
  phoneClock-=dt;if(phoneClock<=0){phoneClock=5;if(refreshPhone(C)){feed('PHONE · new contact message. P to read.');sound.missionCue('contact');saveGame();}}
  updateCityPursuits(dt);
  updateKingpin(dt);
  updateOperations(dt);
  const expired=tickWork(C,dt);if(expired){target=null;feed(expired);}
  const work=workObjective(C);if(work)target={x:work.x,z:work.z,name:work.text};
  updateStoryCity(dt);
  updateTraining(dt);
  if(C.legacy.daily&&!C.legacy.daily.finished){C.legacy.daily.elapsed+=dt;const point=dailyRoute(C.legacy.daily.date)[C.legacy.daily.step];if(point)target={...point,name:'Daily speedrun checkpoint'};if(dailyCheckpoint(C,P.x,P.z)){target=null;selectedLocation=null;feed('Daily route complete! +$1,000 clean.');saveGame();}}
  milestoneRewards(C);
  updateMicroEvents(dt);
  updateRoadblock(dt);
  updatePickups(dt);
  if(C.expansion.mission) {
    const def=MISSIONS.find(m=>m.id===C.expansion.mission!.id)!;
    const step=def.steps[C.expansion.mission.step]!;
    target={x:step.x,z:step.z,name:step.name};
    if(def.id==='parade'&&C.expansion.mission.step===4) {
      const escort=C.expansion.mission.escort??0;
      if(dist2(P.x,P.z,0,42+Math.min(40,escort)*1.5)<18)C.expansion.mission.escort=escort+dt;
      target={x:0,z:42+Math.min(40,C.expansion.mission.escort??0)*1.5,name:`Escort jester float ${Math.floor(Math.min(40,C.expansion.mission.escort??0))}/40s`};
    }
  }
  const automatic=!!C.pursuits.active||!!C.kingpin.active||!!C.living.active||!!C.lifestyle.work||!!C.cityStories.active||!!C.expansion.mission||!!(C.legacy.daily&&!C.legacy.daily.finished)||C.legacy.tutorial<3||!!P.job;
  if(!automatic&&(previousAuto||target?.name.startsWith('Tutorial delivery')||target?.name.startsWith('First delivery'))){target=null;selectedLocation=null;}
  previousAuto=automatic;
  if(target&&C.pursuits.active?.kind!=='adventure'&&C.pursuits.active?.kind!=='race'&&C.pursuits.active?.kind!=='fishing'){const p=approach(target);target.x=p.x;target.z=p.z;}
  // heal at HQ
  if (dist2(P.x, P.z, HQ.x, HQ.z) < HQ.r && P.hp < MAX_HP && P.deadT <= 0) P.hp = Math.min(MAX_HP, P.hp + 6 * dt);
  const j = P.job;
  markerRing.visible = !!j || (!!target && !(selectedLocation?.interiorId&&['Buildings & homes','Businesses','Heists','Contacts & work'].includes(selectedLocation.category)));
  if(!j&&target){const point=C.pursuits.active?.kind==='adventure'||C.pursuits.active?.kind==='race'||C.pursuits.active?.kind==='fishing'?target:approach(target);markerRing.position.set(point.x,.09,point.z);}
  if (j) {
    j.t -= dt;
    markerRing.position.set(approach(j).x,.09,approach(j).z);

    (markerRing.material as THREE.MeshBasicMaterial).color.setHex(j.priority ? 0xffb347 : 0x40f0ff);
    if (atPoint(P.x,P.z,j,6)) {
      const bonus = deliveryBonus(j.pay, j.t, j.duration);
      C.dirty += Math.round((j.pay + bonus) * (1 + crewPayout()) * peakMultiplier(C.clock,C.heat));
      P.streak++;
      hub?.delivery();
      feed(`Delivery #${P.streak}: +$${j.pay} + $${bonus} speed bonus!`);
      sfx("cash");
      P.job = null;target=null;selectedLocation=null;saveGame();
    } else if (j.t <= 0) {
      P.streak = 0;
      failMission(C);
      feed("Too late. The buyer walked. Delivery streak reset.");
      sfx("deny");
      P.job = null;target=null;selectedLocation=null;saveGame();
    }
  }
  if (!practice && C.clean >= GOAL && !P.won && !C.expansion.completed.includes("millionKingpin")) {
    C.expansion.completed.push("millionKingpin");
    P.won = true;
    document.exitPointerLock?.();
    $("endTitle").textContent = "KINGPIN OF NEW ORLEANS";
    $("endText").textContent = `You reached $${GOAL.toLocaleString()} clean capital. Your empire has arrived.`;
    playing = false; saveGame();
    $("end").style.display = "flex";
    sfx("capture");
  }
}

function prompt() {
  let t = "";
  if (inside) {
    t=atSupply(inside.x,inside.z)?`E / INTERACT: ${C.lifestyle.inspected.includes(inside.def.id)?'supplies already searched':'inspect supplies'} · H medkit (${C.lifestyle.medkits})`:inside.z>5?'E / INTERACT: exit building':inside.z < -3.6 && Math.abs(inside.x)<3?'E / INTERACT: talk / local services':'E at floor emblem: inspect supplies · Shift: sprint · Back desk: services · Teal doorway: exit';
  } else if (!P.car && P.deadT <= 0) {
    const corner = BLOCKS.find(b => atPoint(P.x,P.z,b,14) && (!C.owned.includes(b.id) || C.defense?.block === b.id));
    const work=workObjective(C);
    const cache=DISCOVERIES.find(d=>!C.cityStories.discovered.includes(d.id)&&atPoint(P.x,P.z,d,6));
    const storyContact=storyObjective(C);
    const entrance=nearestEntrance(P.x,P.z,3);
    const contact=nearestContact(C,contactPosition());
    const landmark=C.legacy.tutorial>=3&&!P.job&&!(C.legacy.daily&&!C.legacy.daily.finished)&&!missionCard(C)&&NEIGHBORHOODS.find(n=>!C.districtVisits.includes(n.id)&&atPoint(P.x,P.z,n,5));
    if(landmark)t=`INTERACT: record ${landmark.name} field note`;
    else if(work&&atPoint(P.x,P.z,work,7))t=destinationInterior(work)?'E / INTERACT at the signed door · cargo desk inside':'E / INTERACT: work order';
    else if(storyContact&&C.cityStories.active?.step!==1&&atPoint(P.x,P.z,storyContact,8))t='E / INTERACT: story contact';
    else if(cache)t=`E / INTERACT: discover ${cache.name}`;
    else if(contact)t=`E / INTERACT: talk to ${contact.speaker}`;
    else if(entrance)t=`E / INTERACT: enter ${entrance.name}`;
    else if(foes.some(f=>f.kind==='gangster'&&!f.dead&&!f.mugged&&dist2(P.x,P.z,f.x,f.z)<2.5))t='E: shake down rival courier (raises heat)';
    else if (corner && !battle) t = `E: ${C.defense?.block === corner.id ? 'defend' : 'fight for'} ${corner.name}`;
    else
    if (vehicles.some((v) => dist2(v.x, v.z, P.x, P.z) < 4.5)) t = "E: get in car";
    else if (dist2(P.x, P.z, HQ.x, HQ.z) < HQ.r) t = "Enter Mama Nola’s signed door for the back room";
  } else if (P.car) t = "E: get out";
  if(!inside&&target&&atPoint(P.x,P.z,target,10)){
    const heist=HEISTS.find(h=>atPoint(P.x,P.z,h,10)&&target!.name.toLowerCase().includes(h.name.toLowerCase()));
    const mission=C.expansion.mission?MISSIONS.find(m=>m.id===C.expansion.mission!.id):null;
    if(selectedLocation?.interiorId&&['Buildings & homes','Businesses','Heists','Contacts & work'].includes(selectedLocation.category))t=P.car?'Exit your vehicle, then walk to the signed entrance':`E / INTERACT at the signed door: enter ${INTERIORS.find(b=>b.id===selectedLocation!.interiorId)!.name}`;
    else if(heist)t='ARRIVED · enter the signed building; recon is at the service desk';
    else if(C.cityStories.active)t=C.cityStories.active.step===1?'ENCOUNTER: defeat remaining rivals, then return to Mama Nola':'ARRIVED · E / INTERACT: speak to story contact';
    else if(C.pursuits.active)t=pursuitObjective(C)?.name??'CITY ACTIVITY · follow marker';
    else if(C.kingpin.active)t='VENTURE · E to advance; L hold lockpick, T takedown, G distract';
    else if(C.living.active)t='OPERATION · E / INTERACT: '+(operationObjective(C)?.name??'follow the marker');
    else if(C.lifestyle.work)t=destinationInterior(workObjective(C)!)?'ARRIVED · enter the signed door; collect/deliver at the back desk':'ARRIVED · E / INTERACT: collect or deliver work cargo';
    else if(mission)t=mission.id==='parade'&&C.expansion.mission?.step===4?`ESCORT: stay beside float (${Math.floor(C.expansion.mission.escort??0)}/40s), then E at finale`:'ARRIVED · E / INTERACT: advance mission';
    else if(C.legacy.tutorial===2)t=P.car?'DELIVERY: drive within the ground ring — auto-completes':'Driving lesson: enter the marked sedan with E, then drive to the drop';
    else if(C.legacy.tutorial===0)t='ARRIVED · E / INTERACT: meet Mama Nola';
    else if(selectedLocation)t=selectedLocation.instruction;
  }
  if(!inside&&P.job&&atPoint(P.x,P.z,P.job,8))t='IMPORT DELIVERY · drive/walk within 6m — completes automatically';
  $('arrivalHelp').textContent=t|| (target?`FOLLOW MARKER · ${selectedLocation?.instruction??'Reach the ground ring, then use E / INTERACT when prompted.'}`:'Use CITY MAP to find a contact or address. Travel there and Interact; the map never starts a job.');
  $('interactionGlow').hidden=!t||!playing||managing||shopOpen;
  $('interactionGlow').textContent=t?`${keyLabel(C.accessibility.bindings.KeyE)} / INTERACT · ${t.replace(/^E[^:]*:\s*/, '')}`:'';
  $('contextAction').hidden=!t||!playing||managing||shopOpen;
  $('contextAction').textContent=inside?'INTERACT / EXIT':P.car?'INTERACT / GET OUT':`${keyLabel(C.accessibility.bindings.KeyE)} · INTERACT`;
  const el = $("prompt");
  el.textContent = t;
  el.style.display = t && playing && !managing && !shopOpen ? "block" : "none";
}

const balconyPosition = new THREE.Vector3(9,24,45);
const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
function updateCamera(dt: number) {
  if(introActive){const shot=INTRO_SHOTS[introShot(introElapsed)]!;const p=shot.from;camera.position.lerp(new THREE.Vector3(p[0]+(matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(introElapsed*.3)*5),p[1],p[2]),1-Math.exp(-1.6*dt));camera.lookAt(shot.look[0],shot.look[1],shot.look[2]);camera.fov=58;camera.updateProjectionMatrix();return;}
  if(inside){camera.position.set(inside.x,5.2,Math.min(11,inside.z+6.5));camera.lookAt(inside.x,1,inside.z-2);camera.fov=65;camera.updateProjectionMatrix();return;}
  if(balcony){camera.position.lerp(balconyPosition,1-Math.exp(-8*dt));camera.lookAt(0,2,-45);camera.fov=62;camera.updateProjectionMatrix();return;}
  if(P.car&&C.depth.cockpit&&P.car.rig.cockpit){
    const car=P.car;
    if(cockpitHeading===null)yaw=car.h;else yaw+=Math.atan2(Math.sin(car.h-cockpitHeading),Math.cos(car.h-cockpitHeading));cockpitHeading=car.h;
    const seat=car.rig.cockpit!.clone().applyAxisAngle(new THREE.Vector3(0,1,0),car.h);
    camera.position.set(car.x+seat.x,seat.y,car.z+seat.z);
    const look=Math.max(-.8,Math.min(.8,Math.atan2(Math.sin(yaw-car.h),Math.cos(yaw-car.h))));
    camera.lookAt(camera.position.x+Math.sin(car.h+look)*20,camera.position.y+Math.sin(pitch)*12,camera.position.z+Math.cos(car.h+look)*20);
    camera.fov=72;camera.updateProjectionMatrix();player.setVisible(false);return;
  }
  cockpitHeading=null;
  if (P.car && Math.abs(P.car.speed) > 3 && !mouseDown && !touchLook.active) {
    let diff = P.car.h - yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    yaw += diff * Math.min(1, dt * 1.8) * (P.car.speed > 0 ? 1 : 0);
  }
  const cp = Math.cos(pitch+recoil);
  const dx = Math.sin(yaw) * cp;
  const dy = Math.sin(pitch+recoil);
  const dz = Math.cos(yaw) * cp;
  const driving = !!P.car;
  const portrait=camera.aspect<1;
  const shoulderOffset=driving?0:(portrait?(aimHeld?.45:.25):.9)*shoulder;
  const tx = P.x - Math.cos(yaw) * shoulderOffset;
  const tz = P.z + Math.sin(yaw) * shoulderOffset;
  const ty = driving ? 1.8 : 1.7+actionMotion.height*.7;
  const dist = (driving ? camDist + 3 : aimHeld ? 3.2 : camDist) + (portrait&&!aimHeld?1.5:0);
  const free = castWorld(tx, ty, tz, -dx, -dy, -dz, dist + 0.4);
  const use = Math.max(1, Math.min(dist, free - 0.4));
  camPos.set(tx - dx * use, Math.max(0.6, ty - dy * use), tz - dz * use);
  camLook.set(tx + dx * 30, ty + dy * 30, tz + dz * 30);
  if(cameraReset){camera.position.copy(camPos);cameraReset=false;}else camera.position.lerp(camPos,1-Math.exp(-18*dt));
  camera.lookAt(camLook);
  const targetFov = driving ? 68 + Math.min(14, Math.abs(P.car!.speed) * 0.4) + (boosting ? 6 : 0) : aimHeld ? 52 : portrait?70:62;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
  camera.updateProjectionMatrix();
}

// Dynamic arena loot is finite, spatial and earned by moving to it.
const pickupGeo = new THREE.BoxGeometry(.85,.7,.85);
const pickupMaterials=[0xf5c34a,0x9c52e0,0x47d7c1].map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.45,roughness:.45}));
const pickups:{mesh:THREE.Object3D;kind:number;x:number;z:number;life:number}[]=[];
let pickupClock=18;
function updatePickups(dt:number){
  pickupClock+=dt;
  if(pickupClock>=22&&pickups.length<12){
    pickupClock=0;
    for(let trial=0;trial<12;trial++){
      const a=rnd(0,Math.PI*2),distance=rnd(12,45);
      const x=P.x+Math.sin(a)*distance,z=P.z+Math.cos(a)*distance;
      if(!walkable(x,z)||pushOut(x,z,1).hit||dist2(x,z,SPAWN.x,SPAWN.z)<12)continue;
      const kind=Math.floor(rnd(0,3));const mesh=kind===0?createMoneyBundle():new THREE.Mesh(pickupGeo,pickupMaterials[kind]);mesh.position.set(x,kind===0?.16:.7,z);scene.add(mesh);
      pickups.push({mesh,kind,x,z,life:180});break;
    }
  }
  for(let i=pickups.length-1;i>=0;i--){const p=pickups[i]!;p.life-=dt;if(p.kind!==0){p.mesh.rotation.y+=dt;p.mesh.position.y=.7+Math.sin(time*3+i)*.12;}
    let collected=false;
    if(!P.car&&P.deadT<=0&&dist2(P.x,P.z,p.x,p.z)<1.8){
      if(p.kind===0){C.dirty=Math.min(cashCap(C),C.dirty+80);feed('Stash recovered: +$80 dirty');collected=true;}
      else if(p.kind===2){C.expansion.parts++;feed('Mechanical part recovered');collected=true;}
      else if(C.inventory.reduce((a,b)=>a+b,0)<inventoryCap(C)){C.inventory[Math.floor(rnd(0,C.inventory.length))]!++;feed('Contraband box recovered');collected=true;}
      if(collected){C.expansion.pickupCount++;sfx('cash');saveGame();}
    }
    if(collected||p.life<=0){p.mesh.removeFromParent();pickups.splice(i,1);}
  }
}

// ───────── empire, controls and persistence ─────────
function crewPayout() { return bonus(C).payout; }
function clearBattle() {
  if (!battle) return;
  // Mark for the existing cleanup loop instead of mutating its array mid-combat.
  for (const f of foes) if (f.blockId === battle.block) f.dead = .01;
  battle = null;
}
function startBattle(id: string) {
  const block = BLOCKS.find(b => b.id === id);
  if (!block || P.car || P.deadT > 0) return;
  if (!atPoint(P.x,P.z,block,14)) { target = { ...block }; feed('Travel to the marked corner to fight.'); return; }
  if (battle) { feed('Finish your current turf fight first.'); return; }
  if (C.owned.includes(id) && C.defense?.block !== id) { feed('You already control this corner.'); return; }
  battle = { block: id, defending: C.defense?.block === id };
  target = { x: block.x, z: block.z, name: block.name };
  for (let i = 0; i < 3; i++) {
    const [x, z] = freeSpot(block.x + (i - 1) * 5, block.z + 6, 4);
    const f = spawnFoe('gangster', x, z, block.district); f.blockId = id; f.aggro = true;
  }
  addHeat(C, 5); feed(`Turf battle: defeat the three rival guards at ${block.name}.`); sfx('wanted'); saveGame();
}
function updateRoadblock(dt: number) {
  if (roadblock) {
    roadblock.t -= dt;
    if (C.heat < 30 || roadblock.t <= 0) {
      const v = roadblock.vehicle;
      if (P.car === v) P.car = null;
      v.rig.root.removeFromParent(); v.rig.dispose(); vehicles.splice(vehicles.indexOf(v), 1); roadblock = null;
    }
  } else if (C.intervention === 'Patrol roadblock' && C.heat >= 60 && pursuit.phase==='pursuit') {
    const [x, z] = freeSpot(P.x + Math.sin(yaw) * 22, P.z + Math.cos(yaw) * 22, 8);
    if (dist2(x, z, P.x, P.z) < 8) return;
    const v = addVehicle(3, x, z, yaw + Math.PI / 2, 0x15335c);
    roadblock = { vehicle: v, t: 75 };
    spawnFoe('cop', x + 3, z, -1); spawnFoe('cop', x - 3, z, -1);
  }
}
function snapshotPlayer() {
  // Reloading during the death animation must not resurrect a 1-HP player at the fight.
  for(const v of vehicles){if(v.garage!==undefined)C.living.vehicleCondition[v.garage]=v.condition;if(v.operation&&C.living.active)C.living.active.vehicleCondition=v.condition;}
  const position = P.deadT > 0 ? {...SPAWN, hp: MAX_HP} : P;
  return { x: position.x, z: position.z, heading: position.heading, hp: position.hp, armor: P.armor, owned: P.owned, weapon: P.weapon,
    captured: [...P.captured], bossOut: [...P.bossOut], streak: P.streak, jobActive: !!P.job,
    target, battle, foes: foes.filter(f => !f.dead).map(f => ({ kind: f.kind, x: f.x, z: f.z, hp: f.hp, district: f.district, aggro: f.aggro, mugged: f.mugged, blockId: f.blockId })) };
}
const autosave=createSaveCoalescer(()=>saveGame(false,true));
function saveGame(manual = false,flush=false) {
  if(resetting)return;
  if(!canPersistReplay(!!practice)){if(manual)feed('Practice is not saved. Exit replay to return to your saved campaign.');return;}
  if(!manual&&!flush&&playing&&!document.hidden){autosave.request();return;}
  autosave.cancel();
  invalidateCompletedCheckpoint(C,missionCompletionKey??undefined);
  const result = store.save(C, snapshotPlayer());
  if (manual) void result.mirrored.then(mirrored => {const message=result.local && mirrored ? 'Game saved to localStorage and IndexedDB.' : result.local || mirrored ? 'Game saved to one storage copy; backup unavailable.' : 'Save failed: browser storage is unavailable.';feed(message);$('saveNotice').textContent=message;});
}
$('paradeView').onclick=()=>{
  if(C.expansion.mission?.id!=='parade')return;
  if(!balcony){balconyWasPlaying=playing;playing=false;balcony=true;keys.clear();mouseDown=aimHeld=false;document.exitPointerLock?.();$('start').style.display='none';$('hud').style.display='none';$('paradeView').textContent='RETURN TO PLAY';}
  else {balcony=false;$('hud').style.display='';playing=balconyWasPlaying;$('paradeView').textContent='PARADE BALCONY';if(playing)lock();else $('start').style.display='flex';}
};
let wasPlaying = false;
function contactPosition():ContactPosition{
 return {x:P.x,z:P.z,room:inside?.def.id??null,atDesk:!!inside&&!inside.backroom&&inside.z<-3.6&&Math.abs(inside.x)<3,driving:!!P.car,blocked:!!P.job||!!battle||P.deadT>0||!!practice};
}
const empire = createEmpireUI({
  retryAction(){
    if(practice||P.deadT>0||P.job||battle||inside||P.car){feed('Respawn and return to the street on foot before retrying.');return;}
    const cp=C.pursuits.actionCheckpoint,stage=cp?ACTION_CAMPAIGN.find(m=>m.id===cp.id)?.stages[cp.step]:null;if(stage){const point=approach(stage);if(!npcNavigation.clear(point.x,point.z)){feed('The retry approach is blocked. Return to the original contact instead.');return;}}if(!cp||!retryActionChapter(C)){feed('Retry unavailable: finish other activities/defense or bring $50 clean.');return;}
    cleanupCityPursuitActors();const p=approach(actionObjective(C)!);P.x=p.x;P.z=p.z;P.hp=MAX_HP;Object.assign(actionMotion,newActionMotion());player.root.position.set(P.x,0,P.z);target=null;selectedLocation=null;watchedMission=null;empire.close();startPlaying();watchMission();saveGame();feed('Campaign stage restored · $50 clean. Prior funds and rewards are unchanged.');
  },
  contactPosition,creatingCharacter:()=>needsCharacter,
  retryCheckpoint(){
    if(practice||replayPreparing||P.deadT>0||P.job||battle){feed('Finish practice, import work, combat or respawn before retrying.');return;}
    const checkpoint=C.depth.checkpoint;if(!checkpoint){feed('No supported mission checkpoint available.');return;}
    const point=approach(checkpoint);if(!npcNavigation.clear(point.x,point.z)){feed('Checkpoint approach is blocked. Keep your current run or return to the original contact to restart.');return;}
    const retry=retryCheckpoint(C);if(!retry){feed('Checkpoint unavailable: finish other activities/defense, bring $50, or the mission is already completed.');return;}
    if(inside)leaveInterior();if(P.car){P.car.speed=0;P.car=null;}
    // Rebuild only encounter-specific actors, never restore ordinary rivals or their rewards.
    for(const f of foes)if(f.blockId==='venture'||f.blockId==='operation'||f.blockId?.startsWith('story:')){f.hp=0;f.dead=.01;f.blockId='checkpoint-retired';f.person.setVisible(false);}
    cleanupOperationActors();storySpawned=false;P.hp=MAX_HP;P.x=point.x;P.z=point.z;P.car=null;P.stamina={value:100,exhausted:false};
    player.root.scale.setScalar(1);player.root.position.set(P.x,0,P.z);player.setVisible(true);target=null;selectedLocation=null;watchedMission=null;
    empire.close();startPlaying();watchMission();saveGame();feed(`Checkpoint restored: ${retry.title}. $50 paid; previous costs/earnings unchanged.`);
  },
  replay:(key,challenge)=>{void beginReplay(key,challenge);},stopReplay:()=>location.reload(),replaying:()=>!!practice,
  garage:()=>inside?.def.theme==='garage'||atPoint(P.x,P.z,{x:30,z:4},35)||atPoint(P.x,P.z,{x:-60,z:0},12),
  room:()=>inside&&!inside.backroom&&inside.z<-3.6&&Math.abs(inside.x)<3?inside.def.id:null,
  service(action){
    if(!inside||inside.z>=-3.6||Math.abs(inside.x)>=3||P.deadT>0)return;
    const car=lastDriven&&vehicles.includes(lastDriven)&&dist2(lastDriven.x,lastDriven.z,P.x,P.z)<30?lastDriven:null;
    const result=localService(C,inside.def.id,action,{hp:P.hp,stamina:P.stamina.value,condition:car?.condition??null});
    if(!result){feed('Service unavailable: check hours, cooldown, cash, or whether you need treatment/food/repair. Park your last driven vehicle within 30m for repairs.');return;}
    P.hp=result.hp;P.stamina={value:result.stamina,exhausted:false};if(car&&result.condition!==null){car.condition=result.condition;car.rig.damage(car.condition);}
    feed(`Service complete · $${result.cost} clean paid.`);saveGame();updateHud();
  },
  deploy(index) {
    if(vehicleRecord(C,index).impounded){feed('This car is impounded. Visit the precinct back desk to recover it.');return;}
    const existing=vehicles.find(v=>v.garage===index);if(existing)C.living.vehicleCondition[index]=existing.condition;
    if(inside?.def.id!=='garage' && dist2(P.x,P.z,HQ.x,HQ.z)>35) {feed('Return within 35m of Mama Nola’s garage to deploy a stored vehicle.');return;}
    const stored=C.expansion.cars[index]; if(!stored || C.expansion.runs.some(r=>r.car===index))return;
    if(P.car?.garage===index) {feed('Exit this vehicle before redeploying it.');return;}
    for(let i=vehicles.length-1;i>=0;i--)if(vehicles[i]!.garage===index){vehicles[i]!.rig.dispose();vehicles[i]!.rig.root.removeFromParent();vehicles.splice(i,1);}
    const model=VEHICLES.find(v=>v.id===stored.id)!;
    const gx=inside?.def.id==='garage'?-60:44,gz=inside?.def.id==='garage'?6:-8;
    const v=addVehicle(model.style,gx,gz,Math.PI/2,stored.color);v.garage=index;v.condition=C.living.vehicleCondition[index]??100;
    const style=C.lifestyle.carStyle[index];const disposeStyle=applyBodyStyle(v.rig.root,style);const originalDispose=v.rig.dispose;v.rig.dispose=()=>{disposeStyle();originalDispose();};
    const mods=C.legacy.mods[index];
    if(mods){
      const ownedResources:{dispose():void}[]=[];const disposeRig=v.rig.dispose;v.rig.dispose=()=>{ownedResources.forEach(r=>r.dispose());disposeRig();};
      if(mods.glow){const glow=new THREE.Mesh(new THREE.PlaneGeometry(2.5,4.5),new THREE.MeshBasicMaterial({color:[0xa84dff,0x42ddde,0xe6b84b][style?.glowColor??0],transparent:true,opacity:.35,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.06;v.rig.root.add(glow);ownedResources.push(glow.geometry,glow.material);}
      v.rig.root.traverse(o=>{if((!mods.matte&&!mods.rims)||o.name==='vehicle-damage'||o.name==='vehicle-tail-light'||!(o instanceof THREE.Mesh)||!(o.material instanceof THREE.MeshStandardMaterial))return;const material=o.material.clone();ownedResources.push(material);if(mods.matte)material.roughness=1;if(mods.rims&&material.color.getHex()===0xc8ccd2)material.color.setHex([0xe7bd63,0xc8ccd2,0x16212a][style?.rimColor??0]!);o.material=material;});
    }
    const disposeLivery=applyLivery(v.rig.root,C.pursuits.liveries[index]??'none',model.style),disposeBeforeLivery=v.rig.dispose;v.rig.dispose=()=>{disposeLivery();disposeBeforeLivery();};
    syncVehiclePlate(v);
    feed(`${model.name} deployed at garage marker. E to enter.`);target={x:gx,z:gz,name:'Your garage vehicle'};
  },
  gearOwned: weapon => P.owned[weapon]===true,
  armory(weapon) {
    const prices=[0,2500,5000,6500,9000,12000];if(!WEAPONS[weapon]||(weapon===5&&!C.cityStories.revolver))return;
    if(!P.owned[weapon]){if(C.clean<prices[weapon]!)return;C.clean-=prices[weapon]!;P.owned[weapon]=true;}
    P.weapon=weapon;reloading=0;feed(`${WEAPONS[weapon]!.name} equipped.`);
  },
  missionStarted(){
    if((C.pursuits.active||C.kingpin.active||C.living.active)&&P.job){P.job=null;feed('Import contract cancelled to start the operation. No payout.');}
    if(C.pursuits.active||C.kingpin.active||C.living.active||C.expansion.mission||C.lifestyle.work||C.cityStories.active)selectedLocation=null;
    if(inside&&C.lifestyle.work?.step===0){const point=workObjective(C);if(point&&destinationInterior(point)?.id===inside.def.id){const collected=workInteract(C,P.x,P.z);if(collected)feed(collected);}}
    if(introActive){introActive=false;$('cinematic').hidden=true;}
    noiseThisFrame=false;operationFired=false;
    startPlaying();watchMission();saveGame();feed(inside?'Offer accepted. Cargo, if any, collected at the desk. Walk to the exit, then follow your destination marker.':'Offer accepted — follow the destination marker. E / INTERACT advances objectives.');
  },
  characterConfirmed(){needsCharacter=false;startPlaying();saveGame();},
  milestone(){milestoneRewards(C);const rewards=C.legacy.pending.splice(0);if(rewards.length){$('milestoneToast').textContent=rewards.join(' · ');$('milestoneToast').hidden=false;sfx('capture');setTimeout(()=>$('milestoneToast').hidden=true,6000);saveGame();}},
  travel(x,z){if(inside)leaveInterior();const p=approach({x,z});P.car=null;P.x=p.x;P.z=p.z;player.root.position.set(p.x,0,p.z);walkVelocity.set(0,0);saveGame();},
  repair(){if(C.clean>=50&&C.cooldown<=0){C.clean-=50;P.armor=50;C.cooldown=60;feed('Mechanic reinforced your armor.');saveGame();}},
  retire(){if(practice){feed('Retirement is disabled during replay.');return;}const inheritance=legacyInheritance(C);const next=newCampaign();next.legacy.generation=inheritance.generation;next.legacy.inherited=inheritance.inherited;next.clean+=inheritance.inherited;resetting=true;const result=store.save(next,{});void result.mirrored.then(()=>location.reload());},
  backRoom: openShop,
  buildings: () => INTERIORS.map(b=>({...b,...approach(b)})),
  trackLocation(location){selectedLocation=location;target={x:location.x,z:location.z,name:location.name};yaw=Math.atan2(location.x-P.x,location.z-P.z);feed(location.instruction);},
  enterBuilding(id) { const def=INTERIORS.find(b=>b.id===id);if(def){enterInterior(def);if(inside){wasPlaying=true;startPlaying();}} },
  campaign: C,
  pause(open) {
    if (open) { actionHeld=false;if(balcony){balcony=false;$('hud').style.display='';playing=balconyWasPlaying;$("paradeView").textContent="PARADE BALCONY";} wasPlaying = playing; managing = true; keys.clear(); joystick.reset(); lookDragging=false;mouseDown = aimHeld = false; document.exitPointerLock?.(); }
    else {
      managing = false; playing = wasPlaying;
      if(needsCharacter&&!introActive){needsCharacter=false;startPlaying();saveGame();return;}
      if (playing) { $('start').style.display = 'none'; lock(); }
      else if($('start').style.display==='none'&&$('pauseMenu').hidden&&!introActive&&!phoneOpen&&!weaponWheelOpen&&!shopOpen&&!balcony&&!P.won&&$('replayResult').hidden&&$('storyEpilogue').hidden){
        // Never leave the player in a visible city with no active controls.
        pauseRun();
      }
    }
  },
  changed() { if(!C.pursuits.active)cleanupCityPursuitActors();syncDisguiseAppearance(); sound.station(C.kingpin.radio,districtAt(P.x,P.z)); for(const v of vehicles)if(v.garage!==undefined)syncVehiclePlate(v); if(!C.kingpin.active)cleanupVentureActors(); if(!C.living.active)cleanupOperationActors(); if(C.stats.cleaned>lastCleaned){lastCleaned=C.stats.cleaned;sfx('cash');$('cashBurst').classList.remove('animate');void $('cashBurst').offsetWidth;$('cashBurst').classList.add('animate');} if (battle?.defending && C.defense?.block !== battle.block) clearBattle(); for (const a of unlock(C)) feed(`Achievement: ${a}`); updateHud();watchMission(); saveGame(); sfx('click'); },
  notice: feed, location: () => ({ x:P.x, z:P.z, district:districtAt(P.x,P.z) }),
  attack: startBattle,
  waypoint(x, z, name) {if(inside)leaveInterior();const p=approach({x,z}); target = { ...p, name };selectedLocation=namedDestination({x,z},name); yaw=Math.atan2(p.x-P.x,p.z-P.z); feed(`Route marked: ${name}. White dot on minimap.`); },
  appearance() {
    if(inside){const pos=inside.room.avatar.root.position.clone(),heading=inside.room.avatar.root.rotation.y;inside.room.avatar.dispose();inside.room.avatar=dressIndoorAvatar(createPerson("player",5,playerAppearance(),C.lifestyle));inside.room.avatar.root.position.copy(pos);inside.room.avatar.root.rotation.y=heading;inside.room.scene.add(inside.room.avatar.root);}
    player.root.removeFromParent();wardrobeDispose?.();player.dispose(); player = createPerson('player', 5, playerAppearance(),C.lifestyle);wardrobeDispose=applyWardrobe(player.root,C.kingpin.disguise>0?'':C.pursuits.wearing);
    player.root.position.set(P.x, 0, P.z); player.root.rotation.y = P.heading; scene.add(player.root);
  },
  save: () => saveGame(true),
  async reset() {
    if(practice){feed('Reset is disabled during replay.');return;}
    resetting = true;autosave.cancel();
    try { await store.reset(); location.reload(); } catch { resetting = false; feed('Unable to reset: browser storage is blocked.'); }
  },
  audio() { sound.start(); sound.configure(C.audio); $('mute').textContent = C.audio.muted ? 'UNMUTE' : 'MUTE'; },
});
let hiddenSince: number | null = null;
setInterval(() => { if (!document.hidden) saveGame(false,true); }, 30000);
addEventListener('pagehide', () => { if (hiddenSince === null) saveGame(false,true); });
addEventListener('beforeunload', () => { if (hiddenSince === null) saveGame(false,true); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveGame(false,true); hiddenSince = Date.now(); keys.clear(); joystick.reset(); lookDragging=false;mouseDown = aimHeld = false;
    if (playing && !managing && !shopOpen) {
      pausedForHidden = true; playing = false; $('go').textContent = 'RESUME'; $('start').style.display = 'flex';
    }
    releaseAllTouch();sound.engine(null); sound.siren(false);sound.suspend(true);
  } else {
    sound.suspend(false);
    if (hiddenSince !== null) {
      const earnings = offlineProgress(C, (Date.now() - hiddenSince) / 1000); hiddenSince = null;
      if (earnings.seconds > 60) showWelcome(earnings);
      saveGame(); updateHud();
    }
    if (pausedForHidden) pausedForHidden = false; // Explicit Resume prevents surprise combat.
  }
});
// Touch controls use held pointer state, not one-shot clicks. Drag the right side to look.
for (const element of Array.from(document.querySelectorAll<HTMLElement>('[data-control]'))) {
  const code = element.dataset.control!;
  let owner:number|null=null;
  const release = (e:PointerEvent) => {
    if(owner!==e.pointerId)return;
    owner=null;element.classList.remove('l29-pressed');
    if (code === 'fire') mouseDown = false; else if (code === 'aim') aimHeld = false; else keys.delete(code);
  };
  const clear=()=>{owner=null;element.classList.remove('l29-pressed');if(code==='fire')mouseDown=false;else if(code==='aim')aimHeld=false;else keys.delete(code);};
  clearTouchActions.push(clear);
  element.addEventListener('pointerdown', e => {
    e.preventDefault(); if (!playing || managing || shopOpen) return;
    if(e.pointerType==='touch'&&e.isPrimary)releaseAllTouch();
    if(owner!==null)return;
    try{element.setPointerCapture(e.pointerId);}catch{/* Window listeners still release this control. */}
    owner=e.pointerId;element.classList.add('l29-pressed');haptic(8);
    if (code === 'fire') mouseDown = true;
    else if (code === 'aim') aimHeld = true;
    else if(code==='cover')crouched=!crouched;
    else if(code==='takedown')nonlethalTakedown();
    else if(code==='distract')throwDistraction();
    else if(code==='jump')jumpAction();
    else if(code==='dodge')dodgeAction();
    else if(code==='wheel')openWeaponWheel();
    else if(code==='vehicle')vehicleAction();
    else if(code==='shoulder')shoulder*=-1;
    else if (code === 'reload') reloadWeapon();
    else if (code === 'weapon') { for (let i = 1; i <= WEAPONS.length; i++) { const next = (P.weapon + i) % WEAPONS.length; if (P.owned[next]) { P.weapon = next; reloading=0; break; } } }
    else if (code === 'KeyE') interact();
    else keys.add(code);
  });
  element.addEventListener('pointerup', release); element.addEventListener('pointercancel', release);
  element.addEventListener('lostpointercapture', release);
  addEventListener('pointerup',release);addEventListener('pointercancel',release);
}

const touchLook=createTouchLook();
function beginGameTouch(e:PointerEvent){
  if (e.pointerType !== 'touch' || !playing || managing || shopOpen || introActive || balcony || hub?.isOpen()) return;
  e.preventDefault();
  // The first finger of a new touch sequence means every earlier touch has ended.
  if(e.isPrimary)releaseAllTouch();
  const leftHanded=document.body.classList.contains('left-handed');
  if(touchMode.checked&&touchZone(e.clientX,innerWidth,leftHanded)==='move'){
    joystick.begin(e,true);return;
  }
  if(touchLook.begin(e.pointerId,e.clientX,e.clientY,joystick.pointerId)){
   try{renderer.domElement.setPointerCapture(e.pointerId);}catch{/* Window listeners continue tracking the drag. */}
  }
}
renderer.domElement.addEventListener('pointerdown',beginGameTouch);
// Passive HUD surfaces also accept camera and movement drags; interactive controls never do.
$('hud').addEventListener('pointerdown',e=>{
 const target=e.target as HTMLElement|null;
 if(target?.closest('button,a,input,select,textarea,label,[data-control]'))return;
 beginGameTouch(e);
});
addEventListener('pointermove', e => {
  if (touchLook.lookTouchId===null || e.pointerId !== touchLook.lookTouchId || e.pointerId===joystick.pointerId) return;
  if(!playing||managing||shopOpen){touchLook.cancel();return;}
  if(e.cancelable)e.preventDefault();
  touchLook.move(e.pointerId,e.clientX,e.clientY,C.lifestyle.lookSensitivity,C.lifestyle.invertLook,aimHeld);
},{passive:false});
addEventListener('pointerup',e=>{touchLook.end(e.pointerId);});
addEventListener('pointercancel',e=>{if(touchLook.lookTouchId===e.pointerId)touchLook.cancel();});
renderer.domElement.addEventListener('lostpointercapture',e=>{touchLook.end(e.pointerId);});
function applyTouchLook(dt:number){
 if(!playing||managing||shopOpen||introActive||hub?.isOpen()){touchLook.cancel();return;}
 const delta=touchLook.consume(dt);
 if(delta.yaw||delta.pitch){
  yaw+=delta.yaw;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  pitch=Math.max(MIN_PITCH,Math.min(MAX_PITCH,pitch+delta.pitch));
 }
}
// Prevent iOS page zoom and scrolling gestures during play without blocking menu scrolling.
for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
for(const type of ['touchstart','touchmove'] as const)renderer.domElement.addEventListener(type,e=>{
 if(playing&&e.cancelable)e.preventDefault();
},{passive:false});
let cameraReset=false;
const recenterCamera=document.getElementById('recenterCamera')!;
recenterCamera.addEventListener('click',()=>{
 if(!playing||managing||shopOpen||inside)return;
 touchLook.cancel();yaw=P.car?P.car.h:P.heading;pitch=0;cameraReset=true;
});
function releaseAllTouch(){
  clearTouchActions.forEach(clear=>clear());touchLook.cancel();keys.clear();joystick.reset();
  lookDragging=false;mouseDown=aimHeld=false;actionHeld=false;raidInteractHeld=false;holdObjectivePointer=null;
}
addEventListener('blur',releaseAllTouch);
installTouchRecovery(window,document,()=>{releaseAllTouch();walkVelocity.set(0,0);});
addEventListener('orientationchange',()=>{releaseAllTouch();if(playing&&!managing&&!shopOpen)pauseRun();});

function showWelcome(earnings: { seconds: number; income: number; heat: number }) {
  const modal = $('welcome'); modal.hidden = false;
  $('offlineReport').textContent = `Away ${Math.floor(earnings.seconds / 60)} minutes (24h cap). Your controlled corners earned $${earnings.income.toLocaleString()} dirty cash at 35% rate and accumulated ${earnings.heat} heat. Daily wages were processed where due. No turf means no passive income.`;
  $('welcomeClose').onclick = () => modal.hidden = true;
}
if (offline && offline.seconds > 60) showWelcome(offline);
saveGame(); // Claim offline earnings immediately so a reload cannot award them twice.

// Interiors are safe, instanced visits: outdoor combat/economy pauses, and saves retain your street position.
function dressIndoorAvatar(avatar:Person){
 const dispose=avatar.dispose,trim=applyWardrobe(avatar.root,C.kingpin.disguise>0?'':C.pursuits.wearing);avatar.dispose=()=>{trim();dispose();};return avatar;
}
function lightInterior(room: ReturnType<typeof createInterior>) {
  // Borrow the outdoor PMREM; rooms do not own or dispose this shared texture.
  room.scene.environment=scene.environment;
  room.scene.environmentIntensity=.4;
  return room;
}
function enterInterior(def:InteriorDefinition){
  Object.assign(actionMotion,newActionMotion());
  if(businessClosed(C,def.id)){feed('Business temporarily closed after a robbery. Check the phone for repair status.');return;}
  if(inside||P.car||P.deadT>0){feed('Exit your vehicle and finish respawning before entering.');return;}
  // Match the visible facade threshold, not a wide street-centre trigger.
  if(!atPoint(P.x,P.z,def,3)){target={...approach(def),name:`Entrance: ${def.name}`};feed('Travel to the building entrance first.');return;}
  balcony=false;$("hud").style.display="";
  inside={room:lightInterior(createInterior(def,playerAppearance(),C.lifestyle,C.expansion.furniture,C.pursuits.decor[def.id]??0)),def,arrival:selectedLocation,x:0,z:5.8};
  dressIndoorAvatar(inside.room.avatar);
  joystick.reset();keys.clear();mouseDown=aimHeld=false;walkVelocity.set(0,0);sound.engine(null);sound.siren(false);
  target=null;selectedLocation=null;$('exitInterior').hidden=false;$('insideLabel').textContent=def.name;
  feed(`Entered ${def.name}. ${ROBBABLE.includes(def.id)?'Back-register hold-ups are available after onboarding; loot only pays after escape. ':''}Walk to the attendant at the back desk for local services and work. E at the floor emblem inspects supplies. E at the teal exit leaves.`);
}
function leaveInterior(){if(!inside)return;Object.assign(actionMotion,newActionMotion());raidInteractHeld=false;for(const id of ['businessTalk','stockroomKey','stockroomDoor'])$(id).hidden=true;$('holdUp').hidden=true;$('raidInteract').hidden=true;inside.room.dispose();inside=null;renderPass.scene=scene;joystick.reset();keys.clear();mouseDown=aimHeld=false;$('exitInterior').hidden=true;$('insideLabel').textContent='';feed('Back on the street.');}
$('exitInterior').onclick=leaveInterior;
$('businessTalk').onclick=()=>{if(!inside||!playing||managing||inside.backroom||inside.z>=-3||Math.abs(inside.x)>=3)return;feed(localConversation(C,inside.def.id));};
$('stockroomKey').onclick=()=>{if(!inside||!playing||managing||inside.backroom||inside.z>=-3||Math.abs(inside.x)>=3)return;feed(purchaseBackroomKey(C,inside.def.id)?'Stockroom key purchased · $75 clean. Use STOCKROOM at the aisle marker.':'Already owned, wanted, closed or insufficient funds.');saveGame();};
$('stockroomDoor').onclick=()=>{
 if(!inside||!playing||managing||C.pursuits.active||Math.hypot(inside.x,inside.z-2)>1.8)return;
 if(!C.pursuits.memory.keys.includes(inside.def.id)){feed('Ask for stockroom access at the counter first ($75).');return;}
 const old=inside,backroom=!old.backroom;old.room.dispose();inside={...old,backroom,room:lightInterior(createInterior(old.def,playerAppearance(),C.lifestyle,C.expansion.furniture,0,backroom)),x:0,z:2};dressIndoorAvatar(inside.room.avatar);$('insideLabel').textContent=`${old.def.name}${backroom?' · Stockroom':''}`;feed(backroom?'Stockroom entered. Rear safe: approach the brass marker, choose QUIET SAFE, then hold Interact.':'Returned to the public shop.');
};
$('holdUp').onclick=()=>{
 if(!inside||!playing||managing||shopOpen||P.deadT>0)return;
 const a=C.pursuits.active;
 if(a?.kind==='raid'&&a.raid?.phase==='alarm'&&Math.hypot(inside.x,inside.z)<1.8){raiseRaidAlarm(C);a.raid.phase='vault';a.raid.progress=0;feed('Vault forced. Security alerted! Hold Interact at the vault marker.');saveGame();return;}
 if(startRaid(C,inside.def.id,inside.def.id,inside.x,inside.z,inside.backroom?'safe':'register')){if(P.job){P.job=null;feed('Import delivery cancelled without pay.');}feed(inside.backroom?'Quiet safe job started. Hold Interact at the safe marker for 8 seconds, then escape.':'HOLD-UP! Customers panic. Hold INTERACT at the register to fill your bag, then escape.');saveGame();}
 else feed('Reach a robbable register after onboarding with no other job active. Recently robbed shops need time to recover.');
};
const heldInteract=(e:PointerEvent)=>{if(!inside||!playing||managing||shopOpen)return;e.preventDefault();raidInteractHeld=true;try{(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}catch{/* Release is also handled on window. */}};
for(const id of ['raidInteract']){const b=$(id);b.addEventListener('pointerdown',heldInteract);for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>raidInteractHeld=false);}
window.addEventListener('blur',()=>raidInteractHeld=false);
$('contextAction').onclick=interact;
$('checkpointRetry').onclick=()=>{empire.open('Objective');};
$('driverCamera').onclick=()=>{C.depth.cockpit=!C.depth.cockpit;saveGame();};
$('storyEpilogueClose').onclick=()=>{$('storyEpilogue').hidden=true;startPlaying();};
function healWithMedkit(){if(!playing||managing||shopOpen||P.deadT>0)return;const hp=useMedkit(C,P.hp);if(hp===P.hp){feed(P.hp>=100?'Health is already full.':'No medkits. Inspect supplies inside buildings.');return;}P.hp=hp;feed('Medkit used · +35 health (maximum 100).');saveGame();}
$('useMedkit').onclick=healWithMedkit;
$('clearWaypoint').onclick=()=>{selectedLocation=null;target=null;feed('Manual route cleared. Active mission objectives remain tracked.');};
function interiorInteract(){
 if(!inside)return;
 if(inside.z>5){leaveInterior();return;}
 const raid=C.pursuits.active?.raid;
 if(raid?.alarmed&&raidInterior(C.pursuits.active!.id)===inside.def.id&&inside.room.life.subdue(inside.x,inside.z)){feed('Security subdued. Customers are unharmed.');return;}
 if(raid&&raid.phase!=='escape'&&raidInterior(C.pursuits.active!.id)===inside.def.id){feed(raidInstruction(C));return;}
 if(atSupply(inside.x,inside.z)){feed(inspectSupplies(C,inside.def.id,inside.x,inside.z)??'Supplies already searched. Explore another building.');saveGame();return;}
 if(inside.backroom){feed('Private stockroom. Safe marker at rear; use QUIET SAFE, or RETURN TO SHOP at the aisle marker.');return;}
 if(inside.z<-3.6&&Math.abs(inside.x)<3){
  if (isFront(inside.def.id)) {
   const fid = inside.def.id;
   const favMsg = completeFavor(C, fid);
   if (favMsg) { target = null; selectedLocation = null; feed(favMsg); consoleUI?.say('Street Job', FRONTS[fid].name, favMsg); saveGame(); updateHud(); return; }
   const activeStep = currentStory(C);
   if (activeStep && activeStep.location === fid) {
    const res = storyInteractAt(C, fid);
    if (res.fight) { startEmpireTurf(res.fight); return; }
    if (res.ok) {
     target = null; selectedLocation = null;
     feed(res.message);
     const next = currentStory(C);
     if (next) consoleUI?.say('Chapter ' + (next.chapter + 1) + ' · ' + next.title, next.speaker, next.line);
     else consoleUI?.say('Crescent City Kingpin', 'New Orleans', res.message);
     saveGame(); updateHud(); return;
    }
    feed(res.message); consoleUI?.say('Chapter ' + (activeStep.chapter + 1), activeStep.speaker, res.message); return;
   }
   const found = collectInteriorCash(C, fid);
   if (found > 0) { feed('Collected $' + found + ' dirty cash from the back counter.'); saveGame(); updateHud(); return; }
   const st = storyState(C);
   if (!st.owned.includes(fid)) {
    const bought = buyFront(C, fid);
    if (bought.ok) { feed(bought.message); consoleUI?.say('Empire', FRONTS[fid].name, bought.message); saveGame(); updateHud(); return; }
   }
   consoleUI?.open('Empire / Businesses');
   return;
  }
  if(inside.arrival?.id.startsWith('heist:')){handleRecon(inside.arrival.id.slice(6));return;}
  const work=workObjective(C);
  if(work&&destinationInterior(work)?.id===inside.def.id){const result=workInteract(C,P.x,P.z);if(result){if(!C.lifestyle.work){target=null;selectedLocation=null;}feed(result);saveGame();watchMission();return;}}
  const side=C.expansion.mission?MISSIONS.find(m=>m.id===C.expansion.mission!.id):null;
  const stage=side?.steps[C.expansion.mission!.step];
  if(stage&&destinationInterior(stage)?.id===inside.def.id){const id=side!.id,result=missionInteract(C,P.x,P.z);if(result){if(!C.expansion.mission){missionCompletionKey=`side:${id}`;target=null;}feed(result);saveGame();watchMission();return;}}
  const routed=inside.arrival?.id.startsWith('contact:')?worldActivities(C).find(a=>a.id===inside!.arrival!.id.slice(8)):null;
  const contact=routed??nearestContact(C,contactPosition());
  if(contact&&!missionCard(C)){empire.contact(contact.id);return;}
  empire.open('Services');return;
 }
 feed('Walk to the attendant at the back desk to talk or use local services. The teal doorway leads outside.');
}
function updateIndoor(dt:number){
  if(!inside)return;
  if(C.pursuits.active?.kind==='adventure'){const msg=tickAdventure(C,dt,adventureContext());if(msg){feed(msg);saveGame();}}
  if(C.pursuits.active?.kind==='campaign'){const msg=tickActionChapter(C,dt,{x:P.x,z:P.z,inside:true,driving:false,speed:0,guards:0,fired:false,holding:false});if(msg){feed(msg);saveGame();}}
  const dx=Math.max(-1,Math.min(1,(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystick.value.x));
  const forward=Math.max(-1,Math.min(1,(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+joystick.value.y));
  const magnitude=Math.max(1,Math.hypot(dx,forward));
  const running=updateReserve(P.stamina,(dx!==0||forward!==0)&&(keys.has('ShiftLeft')||keys.has('ShiftRight')),dt,22*(C.living.rested>0?.8:1),16);
  const pace=running?6:4;
  const next=indoorMove(inside.x,inside.z,dx/magnitude*pace*dt,-forward/magnitude*pace*dt,inside.room.obstacles);
  const speed=Math.hypot(next.x-inside.x,next.z-inside.z)/Math.max(dt,.001);
  if(speed>.1)inside.room.avatar.root.rotation.y=Math.atan2(next.x-inside.x,next.z-inside.z);
  inside.x=next.x;inside.z=next.z;inside.room.avatar.root.position.set(next.x,0,next.z);
  inside.room.avatar.pose(speed>.1?'walk':'idle',speed,performance.now()/1000,0,dt);
  const a=C.pursuits.active,r=a?.raid;
  const commerce=ROBBABLE.includes(inside.def.id)&&!a;const atDesk=inside.z<-3&&Math.abs(inside.x)<3;
  $('businessTalk').hidden=!commerce||!atDesk||!!inside.backroom;
  $('stockroomKey').hidden=!commerce||!atDesk||!!inside.backroom||C.pursuits.memory.keys.includes(inside.def.id);
  $('stockroomDoor').hidden=!commerce||Math.hypot(inside.x,inside.z-2)>1.8;$('stockroomDoor').textContent=inside.backroom?'RETURN TO SHOP':'ENTER STOCKROOM';
  if(a?.kind==='raid'){
    for(const id of Object.keys(C.pursuits.raided))C.pursuits.raided[id]=Math.max(0,C.pursuits.raided[id]!-dt);
    const result=tickRaid(C,dt,{interior:inside.def.id,x:inside.x,z:inside.z,interact:keys.has('KeyE')||raidInteractHeld,driving:false,dead:P.deadT>0});
    if(result){feed(result);saveGame();}
  }
  const damage=inside.room.life.update(dt,inside.x,inside.z,!!r?.alarmed&&raidInterior(a!.id)===inside.def.id,!!r?.bag&&raidInterior(a!.id)===inside.def.id);
  if(r?.alarmed&&raidInterior(a!.id)===inside.def.id&&keys.has('KeyE')&&inside.room.life.subdue(inside.x,inside.z))feed('Security subdued.');
  if(damage>0){hurt(damage);if(P.deadT>0){leaveInterior();return;}}
  const robbery=ROBBABLE.includes(inside.def.id)&&!a&&C.legacy.tutorial>=3&&Math.hypot(inside.x,inside.z+3.5)<1.8;
  const force=a?.kind==='raid'&&r?.phase==='alarm'&&raidInterior(a.id)===inside.def.id&&Math.hypot(inside.x,inside.z)<1.8;
  $('holdUp').hidden=!robbery&&!force;$('holdUp').textContent=force?'FORCE VAULT · TRIP ALARM':inside.backroom?'QUIET SAFE · 8s':'HOLD UP REGISTER';
  $('raidInteract').hidden=!(r&&r.phase!=='escape'&&raidInterior(a!.id)===inside.def.id);
  $('raidInteract').textContent=r?`HOLD · INTERACT ${r.progress.toFixed(1)}s`: 'HOLD · INTERACT';
}

function spawnStoryEncounter(){
 const a=C.cityStories.active;if(!a||a.step!==1)return;
 const def=STORIES.find(m=>m.id===a.id)!;
 if(foes.some(f=>!f.dead&&f.blockId===`story:${a.id}`)){storySpawned=true;return;}
 const count=a.id==='crown'?3:2;
 for(let i=0;i<count;i++){const [x,z]=freeSpot(def.x+(i-1)*4,def.z+8,5);const f=spawnFoe(i===0?'boss':'gangster',x,z,0);f.blockId=`story:${a.id}`;f.hp=i===0?(a.id==='crown'?220:140):65;f.aggro=true;}
 storySpawned=true;
}
function cityPursuitContext(){return {x:P.x,z:P.z,driving:!!P.car,taxi:P.car?.style===10,speed:P.car?.speed??0,vehicleKey:P.car?.key??'',condition:P.car?.condition??100,guards:foes.filter(f=>f.blockId==='city-pursuit'&&!f.dead).length,fired:noiseThisFrame,holding:keys.has('KeyE')||actionHeld};}
function cleanupCityPursuitActors(){
 adventureCar?.dispose();adventureCar=null;adventureDriver=null;adventureRider?.dispose();adventureRider=null;
 taxiRider?.dispose();taxiRider=null;racingCars.forEach(car=>car.dispose());racingCars=[];raceDrivers=[];$('cityActivityStatus').hidden=true;
 for(const f of foes)if(f.blockId==='city-pursuit'){f.hp=0;f.dead=.01;f.blockId='retired-city';f.person.setVisible(false);coverPlanner.release(f.serial);}
}
function adventureContext(){const pos=adventureCar?.root.position??ADVENTURE_ROUTE[0];return {x:P.x,z:P.z,driving:!!P.car,speed:P.car?.speed??0,vehicleKey:P.car?.key??'',hasSeat:!!P.car?.rig.passengerSeat,guards:foes.filter(f=>f.blockId==='city-pursuit'&&!f.dead).length,fired:noiseThisFrame,crewAboard:!!crewVehicle&&crewVehicle===P.car,targetX:pos.x,targetZ:pos.z,inside:!!inside};}
function updateAdventure(dt:number){
 const a=C.pursuits.active,r=a?.adventure;if(a?.kind!=='adventure'||!r)return;
 if((a.id==='shadow-route'||a.id==='rolling-manifest')&&a.step===0){
  if(!adventureDriver){adventureDriver=createRaceDriver(ADVENTURE_ROUTE,a.id==='rolling-manifest'?6:7);adventureCar=createCar(a.id==='rolling-manifest'?8:0,a.id==='rolling-manifest'?0x8e7254:0x374752);scene.add(adventureCar.root);adventureCar.root.position.set(adventureDriver.state.x,0,adventureDriver.state.z);}
  if(adventureDriver.state.finished)adventureDriver=createRaceDriver(ADVENTURE_ROUTE,a.id==='rolling-manifest'?6:7);
  if(a.id!=='shadow-route'||a.boarded||P.car&&dist2(P.x,P.z,adventureDriver.state.x,adventureDriver.state.z)<55){a.boarded=true;adventureDriver.update(dt,streetLife.positions());}const d=adventureDriver.state;r.targetX=d.x;r.targetZ=d.z;adventureCar!.root.position.set(d.x,0,d.z);adventureCar!.root.rotation.y=d.heading;adventureCar!.motion(d.speed,0,false,time);
  adventureImpact=Math.max(0,adventureImpact-dt);if(a.id==='rolling-manifest'&&P.car&&Math.abs(P.car.speed)>5&&dist2(P.x,P.z,d.x,d.z)<3&&adventureImpact===0){adventureImpact=.8;hitConvoy(C,Math.abs(P.car.speed));P.car.speed*=.65;sound.collision(P.car.speed);}
 }
 if(a.id==='rolling-manifest'&&a.step===1&&!a.spawned){const p=adventureCar?.root.position??ADVENTURE_ROUTE[0];for(let i=0;i<2;i++){const [x,z]=freeSpot(p.x+(i?3:-3),p.z+4,3),f=spawnFoe('gangster',x,z,0);f.blockId='city-pursuit';f.aggro=true;}a.spawned=true;saveGame();}
 if(a.id==='last-call-rescue'){
  if(!adventureRider){adventureRider=createPerson('civilian',19);scene.add(adventureRider.root);}
  if(r.boarded&&P.car?.rig.passengerSeat){const p=P.car.rig.passengerSeat.clone().applyAxisAngle(new THREE.Vector3(0,1,0),P.car.h);adventureRider.root.position.set(P.car.x+p.x,p.y,P.car.z+p.z);adventureRider.root.rotation.y=P.car.h;adventureRider.root.scale.setScalar(.7);adventureRider.pose('seated',0,time,0,dt);}
  else{const p=approach({x:-180,z:-60});adventureRider.root.position.set(p.x,0,p.z);adventureRider.root.scale.setScalar(1);adventureRider.pose('idle',0,time,0,dt);}
 }
 const result=tickAdventure(C,dt,adventureContext());if(result){feed(result);saveGame();}
 if(!C.pursuits.active){cleanupCityPursuitActors();target=null;selectedLocation=null;return;}
 const point=adventureObjective(C,adventureCar?.root.position)!;target={...point,...(a.id==='crew-exit'&&a.step<3||a.id==='rolling-manifest'&&a.step<2||a.id==='shadow-route'&&a.step===0?{}:approach(point))};$('cityActivityStatus').hidden=false;$('cityActivityStatus').textContent=point.name;
}
function updateCityPursuits(dt:number){
 if(C.pursuits.active?.kind==='adventure'){tickPursuits(C,dt,cityPursuitContext());updateAdventure(dt);return;}
 const previous=C.pursuits.active?.step;
 const message=tickPursuits(C,dt,cityPursuitContext());if(message){feed(message);C.pursuits.report=message;if(C.pursuits.active?.kind==='campaign'&&previous!==C.pursuits.active.step)cleanupCityPursuitActors();saveGame();}
 const a=C.pursuits.active,p=pursuitObjective(C);if(!a||!p){cleanupCityPursuitActors();if(message){target=null;selectedLocation=null;}return;}
 target={...(a.kind==='race'||a.kind==='fishing'?p:approach(p)),name:p.name};selectedLocation=null;
 if(a.kind==='campaign'){const stage=actionStage(C);if(stage?.type==='fight'&&!a.spawned){const entry=approach(stage);for(let i=0;i<(stage.guards??3);i++){const [x,z]=freeSpot(entry.x+(i-1)*3,entry.z+6,4),f=spawnFoe('gangster',x,z,districtAt(entry.x,entry.z));f.blockId='city-pursuit';f.aggro=true;}a.spawned=true;saveGame();}}
 if(a.kind==='race'){
  if(a.step>0){
    const race=RACES.find(m=>m.id===a.id)!;
    if(!raceDrivers.length){raceDrivers=[createRaceDriver(race.points),createRaceDriver(race.points,9.6)];racingCars=raceDrivers.map((_,i)=>{const rig=createCar(i?7:2,i?0xd2a44b:0xa862bd);scene.add(rig.root);rig.root.visible=false;return rig;});}
    a.opponentRacing=true;
    raceDrivers.forEach((driver,i)=>{
      if(i===1&&a.elapsed<2)return;
      driver.update(dt,[...streetLife.positions(),...vehicles.filter(v=>v!==P.car).map(v=>({x:v.x,z:v.z})),...raceDrivers.filter((_,k)=>k!==i).map(d=>d.state),...(P.car?[{x:P.car.x,z:P.car.z}]:[])]);
      const d=driver.state,rig=racingCars[i]!;rig.root.visible=true;rig.root.position.set(d.x,0,d.z);rig.root.rotation.y=d.heading;rig.motion(d.speed,0,false,time);rig.detail(dist2(P.x,P.z,d.x,d.z)<40);
      if(d.finished&&a.opponentTime===undefined)a.opponentTime=a.elapsed;
      if(P.car&&dist2(P.car.x,P.car.z,d.x,d.z)<2.6){d.speed*=.8;P.car.speed*=.94;}
    });
  }
  const result=pursuitInteract(C,cityPursuitContext());if(result&&result!=='Enter a road vehicle before taking the checkpoint.'&&(result!==C.pursuits.report||result==='Race checkpoint cleared.')){feed(result);C.pursuits.report=result;if(!C.pursuits.active){if(/^RACE (WON|FINISHED)/.test(result))missionCompletionKey=`pursuit:race:${a.id}`;cleanupCityPursuitActors();target=null;selectedLocation=null;saveGame();return;}saveGame();}
 }
 if(a.kind==='taxi'){
  if(!taxiRider){taxiRider=createPerson('civilian',14);scene.add(taxiRider.root);}
  if(a.step===1&&a.boarded&&P.car?.rig.passengerSeat){const pos=P.car.rig.passengerSeat.clone().applyAxisAngle(new THREE.Vector3(0,1,0),P.car.h);taxiRider.root.position.set(P.car.x+pos.x,pos.y,P.car.z+pos.z);taxiRider.root.rotation.y=P.car.h;taxiRider.root.scale.setScalar(.7);taxiRider.pose('seated',0,time,0,dt);}
  else {const location=approach(p);taxiRider.root.position.set(location.x+1,0,location.z);taxiRider.root.scale.setScalar(1);taxiRider.pose('idle',0,time,0,dt);}
 }
 if((a.kind==='bounty'||a.kind==='rival')&&a.step===0&&!a.spawned){
  if(!foes.some(f=>f.blockId==='city-pursuit')){const entry=approach(p);for(let i=0;i<3;i++){const [x,z]=freeSpot(entry.x+(i-1)*3,entry.z+6,4);const f=spawnFoe('gangster',x,z,districtAt(entry.x,entry.z));f.blockId='city-pursuit';f.aggro=true;}}
  a.spawned=true;saveGame();
 }
 if(a.kind==='fishing'){$('cityActivityStatus').hidden=false;$('cityActivityStatus').textContent=a.window>0?`BITE! ${a.window.toFixed(1)}s · INTERACT NOW`:a.cast>0?'Line cast · watch for the bite':'FISHING PIER · Interact to cast';}
 else {$('cityActivityStatus').hidden=false;$('cityActivityStatus').textContent=p.name;}
}

function syncDisguiseAppearance(){
 const disguised=C.kingpin.disguise>0;if(disguised===disguiseVisual)return;disguiseVisual=disguised;
 wardrobeDispose?.();player.dispose();player=createPerson('player',5,playerAppearance(),C.lifestyle);wardrobeDispose=applyWardrobe(player.root,C.kingpin.disguise>0?'':C.pursuits.wearing);player.root.position.set(P.x,0,P.z);player.root.rotation.y=P.heading;scene.add(player.root);
 if(inside){const pos=inside.room.avatar.root.position.clone(),heading=inside.room.avatar.root.rotation.y;inside.room.avatar.dispose();inside.room.avatar=dressIndoorAvatar(createPerson('player',5,playerAppearance(),C.lifestyle));inside.room.avatar.root.position.copy(pos);inside.room.avatar.root.rotation.y=heading;inside.room.scene.add(inside.room.avatar.root);}
}
function ventureContext(){return {x:P.x,z:P.z,driving:!!P.car,guards:foes.filter(f=>f.blockId==='venture'&&!f.dead).length,heat:C.heat,noise:noiseThisFrame,lockHeld:keys.has('KeyL')};}
function cleanupVentureActors(){
 // Death can run inside updateFoes. Retire actors now; that loop owns array removal.
 retireVentureActors(foes,foe=>{coverPlanner.release(foe.serial);foe.person.setVisible(false);});
}
function nonlethalTakedown(){
 if(!playing||managing||inside||P.car||P.deadT>0)return;
 const foe=foes.find(f=>canTakedown({x:P.x,z:P.z,crouched},f)&&hasLOS(P.x,P.z,f.x,f.z));
 if(!foe){feed('Crouch and approach a rival gangster from behind within 2.4m.');return;}
 foe.hp=0;foe.dead=8;foe.aggro=false;coverPlanner.release(foe.serial);if(!foe.blockId)checkDistrictProgress(foe.district);feed('Rival subdued nonlethally. No kill cash awarded.');saveGame();
}
function throwDistraction(){
 if(!playing||managing||inside||P.car||P.deadT>0)return;
 if(!useDistraction(C)){feed('Need $10 clean and a ready distraction (20s cooldown).');return;}
 const p={x:P.x+Math.sin(yaw)*8,z:P.z+Math.cos(yaw)*8};distractionPoint=npcNavigation.clear(p.x,p.z)?p:{x:P.x,z:P.z};
 impacts.burst(distractionPoint.x,.2,distractionPoint.z);sfx('click');feed('Noise lure thrown. Nearby rivals investigate for 7 seconds.');saveGame();
}
function updateCompanion(dt:number){
 const companion=C.kingpin.companion,member=C.crew.find(m=>m.id===companion.id);
 if(companion.id&&(!member||member.owed>0||member.loyalty<25)){companion.id='';companion.injury=Math.max(30,100-companion.hp);feed('Companion returned home: wages or loyalty need attention.');}
 if(!companion.id){crewVehicle=null;crewBoarding=0;crewActor?.dispose();crewActor=null;crewActorId='';return;}
 if(crewActorId!==companion.id){crewActor?.dispose();crewActor=createPerson('player',3,{...C.avatar,outfit:2},C.lifestyle);crewActorId=companion.id;crewNav=routeAgent(companion.x,companion.z);scene.add(crewActor.root);}
 const actor=crewActor!;let movement=0;
 const seatFree=C.pursuits.active?.kind!=='taxi'&&C.pursuits.active?.id!=='last-call-rescue'&&C.living.active?.id!=='rescue';
 if(crewVehicle&&(crewVehicle!==P.car||companion.command!=='follow'||!seatFree)){
  const old=crewVehicle;const exit=vehicleExit(old,(x,z)=>npcNavigation.clear(x,z));
  if(exit){companion.x=exit.x;companion.z=exit.z;crewVehicle=null;crewBoarding=0;actor.root.scale.setScalar(1);}else{actor.setVisible(false);return;}
 }
 const car=P.car,seat=car?.rig.passengerSeat;
 if(!crewVehicle&&car&&seat&&seatFree&&companion.command==='follow'&&Math.abs(car.speed)<1.5&&dist2(companion.x,companion.z,car.x,car.z)<4){
  crewBoarding+=dt;if(crewBoarding>=.8){crewVehicle=car;car.rig.openDoor('passenger');feed('Crew companion on board.');}
 }else if(!crewVehicle)crewBoarding=0;
 if(crewVehicle&&companion.command==='follow'&&seatFree){
  const car=crewVehicle,seat=car.rig.passengerSeat!;const pos=seat.clone().applyAxisAngle(new THREE.Vector3(0,1,0),car.h);
  companion.x=car.x;companion.z=car.z;actor.root.position.set(car.x+pos.x,pos.y,car.z+pos.z);actor.root.rotation.y=car.h;actor.root.scale.setScalar(.7);actor.setVisible(true);actor.pose('seated',0,time,0,dt);return;
 }
 actor.root.scale.setScalar(1);
 const retreat=companion.command==='retreat';
 const behind={x:P.x-Math.sin(P.heading)*2.5,z:P.z-Math.cos(P.heading)*2.5};
 const goal=retreat?approach({x:30,z:4}):companion.command==='follow'?(P.car&&seatFree?{x:P.car.x+Math.cos(P.car.h)*2.2,z:P.car.z-Math.sin(P.car.h)*2.2}:npcNavigation.clear(behind.x,behind.z)?behind:{x:P.x,z:P.z}):{x:companion.x,z:companion.z};
 if(companion.command!=='hold'&&dist2(companion.x,companion.z,goal.x,goal.z)>2){
  crewNav.x=companion.x;crewNav.z=companion.z;const next=npcNavigation.next(crewNav,goal,dt);if(next){const d=dist2(companion.x,companion.z,next.x,next.z),step=Math.min(d,4.3*dt),h=Math.atan2(next.x-companion.x,next.z-companion.z);slide(companion,Math.sin(h)*step,Math.cos(h)*step,.5);actor.root.rotation.y=h;movement=4.3;}
 }
 if(retreat&&atPoint(companion.x,companion.z,{x:30,z:4},5)){companion.id='';companion.injury=Math.max(30,100-companion.hp);feed('Companion reached home safely and is recovering.');return;}
 crewFire=Math.max(0,crewFire-dt);
 const enemy=!retreat?foes.filter(f=>!f.dead&&f.kind==='gangster'&&f.aggro&&dist2(companion.x,companion.z,f.x,f.z)<22&&hasLOS(companion.x,companion.z,f.x,f.z)).sort((a,b)=>dist2(a.x,a.z,companion.x,companion.z)-dist2(b.x,b.z,companion.x,companion.z))[0]:null;
 if(enemy){actor.root.rotation.y=Math.atan2(enemy.x-companion.x,enemy.z-companion.z);if(crewFire===0){crewFire=C.kingpin.personal.includes(companion.id)?1.2:1.8;tracer(new THREE.Vector3(companion.x,1.4,companion.z),new THREE.Vector3(enemy.x,1.2,enemy.z),0x6de7cb);damageFoe(enemy,(C.kingpin.personal.includes(companion.id)?22:14)+Math.floor((C.pursuits.bond[companion.id]??0)/25),false);}}
 actor.root.position.set(companion.x,0,companion.z);actor.setVisible(dist2(P.x,P.z,companion.x,companion.z)<graphics.actorRange);actor.pose(enemy?'aim':movement?'run':'idle',movement,time,0,dt);
}
function updateKingpin(dt:number){
 const ctx=ventureContext();
 for(const message of tickKingpin(C,dt,ctx)){feed(message);C.kingpin.report=message;saveGame();}
 const a=C.kingpin.active,p=venturePoint(C);
 const alliance=choiceEffects(C);
 const helpKey=a&&p&&alliance.dockAllies&&(a.kind==='story'&&a.id!=='union'||a.kind==='takeover')?`${a.kind}:${a.id}:${a.step}`:'';
 if(!helpKey){choiceAlly?.dispose();choiceAlly=null;choiceAllyKey='';}
 else if(choiceAllyKey!==helpKey){
   if(C.depth.allyStage!==helpKey){C.depth.allyStage=helpKey;C.depth.allyHp=100;}
   choiceAlly?.dispose();choiceAllyKey=helpKey;if(C.depth.allyHp>0){choiceAlly=createPerson('player',12,{...C.avatar,outfit:4},C.lifestyle);choiceAllyKey=helpKey;const entry=approach(p!),[ax,az]=freeSpot(entry.x+3,entry.z+2,4);choiceAlly.root.position.set(ax,0,az);scene.add(choiceAlly.root);
   journalNote(C,'The dockworker alliance sent a local guide and defender for the current stage.');feed('Dockworker ally: We remember you protected the harbor. I’ll watch this approach.');}else choiceAlly=null;
 }
 if(choiceAlly){
   choiceAllyFire=Math.max(0,choiceAllyFire-dt);const pos=choiceAlly.root.position;
   const rival=dist2(P.x,P.z,pos.x,pos.z)<35?foes.find(f=>!f.dead&&f.blockId==='venture'&&f.aggro&&dist2(pos.x,pos.z,f.x,f.z)<18&&hasLOS(pos.x,pos.z,f.x,f.z)):undefined;
   if(rival&&choiceAllyFire===0){choiceAllyFire=2.4;tracer(new THREE.Vector3(pos.x,1.2,pos.z),new THREE.Vector3(rival.x,1.2,rival.z),0x9be8cd);damageFoe(rival,10,false);}
   choiceAlly.pose(rival?'aim':'idle',0,time,0,dt);
 }
 if(!a)cleanupVentureActors();
 else if(p){
  if(guardsRequired(a)&&!a.spawned){
   if(!foes.some(f=>f.blockId==='venture')){const entry=approach(p),count=encounterGuards(C,a.kind,a.id);
    for(let i=0;i<count;i++){const [x,z]=freeSpot(entry.x+(i-1)*3,entry.z+7,5);const guard=spawnFoe('gangster',x,z,districtAt(entry.x,entry.z));guard.blockId='venture';guard.aggro=a.kind!=='protection';}}
   a.spawned=true;saveGame();
  }
  if(a.spawned&&!foes.some(f=>f.blockId==='venture'&&!f.dead)&&guardsRequired(a))a.resolved=true;
  target={...approach(p),name:p.name};
 }
 if(!practice&&!P.job&&!battle)for(const message of tickAtmosphere(C,dt,districtAt(P.x,P.z)))feed(message);
 sound.station(C.kingpin.radio,districtAt(P.x,P.z));
 theftNotice=Math.max(0,theftNotice-dt);
 if(P.car?.garage!==undefined&&C.heat>=60)vehicleRecord(C,P.car.garage).reported=true;
 syncDisguiseAppearance();updateCompanion(dt);noiseThisFrame=false;
}

function hurtRescue(amount:number){
 hurtAdventurePassenger(C,amount);
  const a=C.living.active;if(a?.id!=='rescue'||a.step===0)return;
  const damage=damagePassenger(a.passenger,amount,a.passenger.boarded);
  if(damage>0){feed(`Musician hurt · ${Math.ceil(a.passenger.hp)} HP. Keep them safe.`);saveGame();}
}
function operationContext(){return {x:P.x,z:P.z,driving:!!P.car,bike:P.car?.style===6,recoveryCar:!!P.car?.operation,condition:P.car?.condition??0,passengerBoarded:C.living.active?.id==='rescue'&&C.living.active.passenger.boarded&&passengerVehicle===P.car,guards:foes.filter(f=>!f.dead&&f.blockId==='operation').length,fired:operationFired,searching:pursuit.phase==='pursuit'||pursuit.phase==='search'};}
function cleanupOperationActors(){
  operationPassenger?.dispose();operationPassenger=null;passengerVehicle=null;passengerNav=routeAgent(0,0);
  for(let i=foes.length-1;i>=0;i--)if(foes[i]!.blockId==='operation'){foes[i]!.person.dispose();foes.splice(i,1);}
  for(let i=vehicles.length-1;i>=0;i--)if(vehicles[i]!.operation){if(P.car===vehicles[i]){exitCar(false);if(P.car===vehicles[i])continue;}vehicles[i]!.rig.dispose();vehicles.splice(i,1);}
}
function updateOperations(dt:number){
  const failed=tickOperation(C,dt,operationFired);operationFired=false;
  if(failed){feed(failed);target=null;selectedLocation=null;saveGame();}
  const a=C.living.active;
  if(!a){cleanupOperationActors();return;}
  const def=OPERATIONS.find(m=>m.id===a.id)!;
  if(a.id==='recovery'&&!vehicles.some(v=>v.operation)){
    const p=approach(def.stages[0]!);const car=addVehicle(12,p.x,p.z,Math.PI/2,0xc69d52);car.operation=true;car.condition=a.vehicleCondition;
    feed('The gold estate wagon is marked for recovery. Enter it with E, then E again to begin the return.');
  }
  const recovery=vehicles.find(v=>v.operation);if(recovery)a.vehicleCondition=recovery.condition;
  if(a.id==='rescue'){
    const passenger=a.passenger;
    if(!operationPassenger){operationPassenger=createPerson('civilian',2);scene.add(operationPassenger.root);passengerNav=routeAgent(passenger.x,passenger.z);}
    if(a.step===0){const p=approach(def.stages[0]!);passenger.x=p.x;passenger.z=p.z;}
    const car=P.car,seat=car?.rig.passengerSeat;
    const worldSeat=car&&seat?seat.clone().applyAxisAngle(new THREE.Vector3(0,1,0),car.h).add(new THREE.Vector3(car.x,0,car.z)):null;
    const wasBoarded=passenger.boarded;
    if(passengerVehicle&&passengerVehicle!==car){
      // Exit beside the previous car, only at a collision-free location.
      const previous=passengerVehicle;
      for(const side of [1,-1]){const x=previous.x+Math.cos(previous.h)*2.8*side,z=previous.z-Math.sin(previous.h)*2.8*side;if(npcNavigation.clear(x,z)){passenger.x=x;passenger.z=z;break;}}
      passengerVehicle=null;
    }
    const board=a.step>0&&car&&seat?{key:car.key,distance:dist2(passenger.x,passenger.z,car.x+Math.cos(car.h)*2.2,car.z-Math.sin(car.h)*2.2),speed:car.speed,hasSeat:true}:null;
    updateBoarding(passenger,dt,board);
    if(passenger.boarded&&car&&worldSeat){
      passengerVehicle=car;passenger.x=car.x;passenger.z=car.z;
      operationPassenger.root.position.copy(worldSeat);operationPassenger.root.rotation.y=car.h;operationPassenger.root.scale.setScalar(.7);
      operationPassenger.pose('seated',0,time,0,dt);if(!wasBoarded){car.rig.openDoor('passenger');}if(!wasBoarded)feed('Musician on board. Drive carefully — crashes and gunfire can injure them.');
    }else{
      let moving=0;
      if(a.step>0){const goal=car?{x:car.x+Math.cos(car.h)*2.2,z:car.z-Math.sin(car.h)*2.2}:{x:P.x-Math.sin(P.heading)*1.8,z:P.z-Math.cos(P.heading)*1.8};
        if(dist2(passenger.x,passenger.z,goal.x,goal.z)>1.1){passengerNav.x=passenger.x;passengerNav.z=passenger.z;const next=npcNavigation.next(passengerNav,goal,dt);if(next){const d=dist2(passenger.x,passenger.z,next.x,next.z),step=Math.min(d,3.8*dt);const h=Math.atan2(next.x-passenger.x,next.z-passenger.z);passenger.x+=Math.sin(h)*step;passenger.z+=Math.cos(h)*step;operationPassenger.root.rotation.y=h;moving=3.8;}}
      }
      operationPassenger.root.scale.setScalar(1);operationPassenger.root.position.set(passenger.x,0,passenger.z);
      if(passenger.boarding>0&&worldSeat){car!.rig.openDoor('passenger');operationPassenger.root.position.lerp(worldSeat,passenger.boarding);operationPassenger.root.scale.setScalar(1-passenger.boarding*.3);operationPassenger.pose('seated',0,time,0,dt);}
      else operationPassenger.pose(moving?'walk':'idle',moving,time,0,dt);
    }
    operationPassenger.setVisible(true);
    if(a.step>0){const hit=passengerTrafficImpact(passenger,dt,[...streetLife.state(),...vehicles]);if(hit>0){feed(`Musician struck by traffic · ${Math.ceil(passenger.hp)} HP.`);saveGame();}}

  }
  const combat=(a.id==='protection'||a.id==='heist'&&a.choice==='loud')&&a.step===1;
  if(combat&&!a.spawned){
    if(!foes.some(f=>f.blockId==='operation')){
      const p=approach(def.stages[1]!);
      for(let i=0;i<3;i++){const [x,z]=freeSpot(p.x+(i-1)*4,p.z+6,5);const f=spawnFoe('gangster',x,z,0);f.blockId='operation';f.aggro=true;}
    }
    a.spawned=true;saveGame();
  }
  if(a.id==='protection'&&a.step===1&&a.spawned&&!foes.some(f=>f.blockId==='operation'&&!f.dead)){a.step=2;feed('Extortionists defeated. Return to the club manager.');saveGame();}
  const point=operationObjective(C);if(point){const p=a.id==='recovery'&&recovery&&P.car!==recovery?{x:recovery.x,z:recovery.z}:a.id==='rescue'&&a.step>0&&!a.passenger.boarded?{x:a.passenger.x,z:a.passenger.z}:approach(point);target={...p,name:point.text};}
}

function updateStoryCity(dt:number){
 const neighborhood=districtAt(P.x,P.z);
 if(neighborhood!==lastNeighborhood){lastNeighborhood=neighborhood;const area=NEIGHBORHOODS[neighborhood];if(area){$('neighborhoodName').textContent=area.name;$('neighborhoodTag').textContent=area.tag;$('neighborhoodIntro').hidden=false;neighborhoodUntil=time+5;}const trust=C.living.reputation[neighborhood]??0;if(neighborhood===3&&choiceEffects(C).dockAllies)feed('Dockworkers wave you through: the harbor alliance is holding.');else if(neighborhood===3&&choiceEffects(C).dockPressure)feed('Dockworkers fall silent: selling their routes has not been forgotten.');if(trust>=15)feed(`Neighborhood welcome · trust ${trust}/100. Locals remember your help.`);}

 const a=C.cityStories.active;
 if(a){if(a.step===1&&!storySpawned)spawnStoryEncounter();
 if(a.step===1&&storySpawned&&!foes.some(f=>!f.dead&&f.blockId===`story:${a.id}`)){a.step=2;storySpawned=false;feed('Rival encounter won. Return to Mama Nola with the evidence.');saveGame();}
 const objective=storyObjective(C);if(objective)target={x:objective.x,z:objective.z,name:objective.text};}
 DISCOVERIES.forEach((d,i)=>{discoveryMeshes[i]!.visible=!C.cityStories.discovered.includes(d.id);discoveryMeshes[i]!.rotation.y=time*.7;});
 streetLife.update(dt,time,P.x,P.z,C.heat,C.legacy.tutorial>=3,Cspeed=>{C.cityStories.trafficHits++;if(P.car){P.car.speed*=.65;impactVehicle(P.car,Cspeed,.1);P.car.rig.damage(P.car.condition);hurtRescue(Cspeed);if(C.pursuits.active?.kind==='taxi')C.pursuits.active.condition=Math.max(0,C.pursuits.active.condition-Cspeed);hurt(Cspeed*.25);if(P.deadT<=0)addHeat(C,2);}else hurt(4);shake=.3;},(x,z)=>{if(P.deadT<=0&&foes.filter(f=>f.kind==='cop'&&!f.dead).length<8){const p=freeSpot(x,z,3);spawnFoe('cop',p[0],p[1],-1);feed('Police cruiser stopped — uniformed officer deploying.');}},pursuit,vehicles.filter(v=>v!==P.car).map(v=>({x:v.x,z:v.z})));
 if(P.car&&streetLife.near(P.x,P.z))P.car.speed*=Math.exp(-dt*3);
}

// Staged onboarding teaches one mechanic at a time, without paying for idling.
let micro:null|{kind:number;x:number;z:number;t:number;mesh:THREE.Mesh}=null;
function updateTraining(dt:number){
 const stage=C.legacy.tutorial;
 if(stage===0&&!selectedLocation){target={x:HQ.x,z:HQ.z,name:'➜ Mama Nola — walk here, then E'};}
 if(stage===1&&!tutorialRival){const [x,z]=freeSpot(10,12,3);tutorialRival=spawnFoe('gangster',x,z,0);tutorialRival.blockId='tutorial';tutorialRival.aggro=true;}
 if(stage===1&&tutorialRival?.dead){
  advanceTutorial(C,1);tutorialCar=addVehicle(0,12,0,Math.PI/2,0xc79a44);target={x:12,z:0,name:'First delivery sedan · E to enter'};
  feed('Driving unlocked. Take the marked sedan to the nearby drop at x=0, z=60.');saveGame();
 }
 if(stage===2){if(!tutorialCar)tutorialCar=addVehicle(0,12,0,Math.PI/2,0xc79a44);
  if(P.car){target={x:0,z:60,name:'Tutorial delivery drop'};if(atPoint(P.x,P.z,{x:0,z:60},8)){advanceTutorial(C,2);C.dirty+=250;target=null;selectedLocation=null;journalNote(C,'Opening completed: met Mama Nola, defeated the practice rival and delivered the first shipment.');feed('Tutorial complete! +$250 dirty. Next: visit the clinic or Mama Nola’s back desk for a clean delivery job. Use City Map for directions.');saveGame();}}
 }
 C.legacy.lieutenantClock+=dt;
 if(C.legacy.lieutenantClock>60){C.legacy.lieutenantClock=0;if(C.defense&&C.crew.some(m=>m.id==='muscle'&&m.loyalty>=25&&!m.owed)){const success=Math.random()<.6;if(success){resolveDefense(C,true);feed('Your Enforcer automatically held the corner.');saveGame();}}}
}
function updateMicroEvents(dt:number){
 checkpointNotice=Math.max(0,checkpointNotice-dt);
 C.legacy.microClock+=dt;
 if(micro){micro.t-=dt;if(micro.t<=0){micro.mesh.removeFromParent();micro.mesh.geometry.dispose();(micro.mesh.material as THREE.Material).dispose();micro=null;}
 else if(micro.kind===0&&dist2(P.x,P.z,micro.x,micro.z)<4){if(checkpointNotice===0){checkpointNotice=4;feed('Checkpoint: E for a $100 dirty bribe, detour, or drive through at speed (heat +15).');}if(P.car&&Math.abs(P.car.speed)>15){addHeat(C,15);shake=.7;micro.t=0;}}
 else if(micro.kind===2&&dist2(P.x,P.z,micro.x,micro.z)<2){if(P.car){addHeat(C,3);P.car.speed*=.7;}else walkVelocity.multiplyScalar(.7);}}
 if(!micro&&C.legacy.microClock>55&&C.legacy.tutorial>=3){C.legacy.microClock=0;const [x,z]=freeSpot(P.x+Math.sin(yaw)*22,P.z+Math.cos(yaw)*22,8);const kind=Math.floor(Math.random()*3);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(kind===0?5:1.2,1.2,.7),new THREE.MeshStandardMaterial({color:kind===0?0x4466cc:kind===1?0xaa3344:0xd4a840}));mesh.position.set(x,.6,z);scene.add(mesh);micro={kind,x,z,t:35,mesh};
 if(kind===1&&P.job){for(let i=0;i<2;i++){const rival=spawnFoe('gangster',x+i*2,z,0);rival.aggro=true;rival.blockId='ambush';}feed('Shipment ambush! Rival couriers spotted your delivery.');}else feed(kind===0?'Police checkpoint ahead — dirty-cash bribe or detour.':'Street performer ahead — maneuver carefully.');}
 if(C.legacy.lastHeat>=30&&C.heat<30){C.legacy.copsOutrun++;saveGame();}C.legacy.lastHeat=C.heat;
 effectClock-=dt;if(effectClock<=0){effectClock=.12;if(boosting&&P.car){tireSmoke.burst(P.x-Math.sin(P.car.h)*2,.2,P.z-Math.cos(P.car.h)*2);sound.nitro();}}
}
function pauseRun(){if(autosave.pending)saveGame(false,true);releaseAllTouch();playing=false;keys.clear();joystick.reset();mouseDown=aimHeld=false;$('pauseMenu').hidden=false;locked=false;document.exitPointerLock?.();}
$('endLegacy').onclick=()=>{$('end').style.display='none';empire.open('Progress');};
function startEmpireTurf(id: FrontId) {
  const step = currentStory(C);
  if (inside) leaveInterior();
  const def = INTERIORS.find(i => i.id === id)!;
  const p = approach(def);
  const blockKey = 'empire:' + id;
  if (!foes.some(f => !f.dead && f.blockId === blockKey)) {
    const isFinal = id === 'hood-warehouse';
    const count = isFinal ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const [fx, fz] = freeSpot(p.x + (i - 2) * 4.5, p.z + (i % 2 === 0 ? 7 : -7), 6);
      const f = spawnFoe(isFinal && i === 0 ? 'boss' : 'gangster', fx, fz, 0);
      f.blockId = blockKey;
      f.hp = isFinal && i === 0 ? 180 : 65;
      f.aggro = true;
    }
  }
  empireTurf = id;
  target = { x: p.x, z: p.z, name: FRONTS[id].name };
  if (step) consoleUI?.say('Chapter ' + (step.chapter + 1) + ' · ' + step.title, step.speaker, step.line);
  feed('Clear the rival crew outside ' + FRONTS[id].name + '!');
}
consoleUI = createConsoleUI({
  campaign: C,
  scene,
  renderer,
  player: () => ({ x: P.x, z: P.z, heading: P.heading, hp: P.hp, armor: P.armor, weapon: P.weapon, owned: P.owned }),
  canOpen: () => !replayPreparing && !introActive && !hub?.isOpen() && $('start').style.display === 'none' && !P.won,
  paused() {
    if (autosave.pending) saveGame(false, true);
    releaseAllTouch(); playing = false; keys.clear(); joystick.reset(); mouseDown = aimHeld = false;
    locked = false; document.exitPointerLock?.();
  },
  resumed: startPlaying,
  changed: () => { saveGame(); updateHud(); },
  pins(): MapPin[] {
    const out: MapPin[] = [];
    const st = C.empireStory;
    const step = st && !st.freeRoam ? currentStory(C) : null;
    for (const id of Object.keys(FRONTS) as FrontId[]) {
      const def = INTERIORS.find(i => i.id === id); if (!def) continue;
      const p = approach(def);
      const owned = !!st?.owned.includes(id);
      const isStep = step?.location === id;
      const isFav = st?.favor?.destination === id;
      out.push({
        id: 'front:' + id,
        name: FRONTS[id].name,
        x: p.x,
        z: p.z,
        kind: isStep ? 'story' : isFav ? 'favor' : owned ? 'owned' : 'sale',
        label: isStep ? step!.title : isFav ? st!.favor!.title : FRONTS[id].name,
      });
    }
    if (target) out.push({ id: 'waypoint:active', name: target.name, x: target.x, z: target.z, kind: 'waypoint', label: target.name });
    return out;
  },
  waypoint(x, z, name) {
    if (inside) leaveInterior();
    const p = approach({ x, z });
    target = { ...p, name };
    selectedLocation = namedDestination({ x, z }, name);
    updateHud();
  },
  clearWaypoint() { target = null; selectedLocation = null; updateHud(); },
  legacy(tab) { empire.open(tab as any); },
  save: () => saveGame(true),
  legacyPause: pauseRun,
  favor(id) {
    const msg = acceptFavor(C, id);
    const dest = C.empireStory?.favor?.destination;
    if (dest) {
      const def = INTERIORS.find(i => i.id === dest);
      if (def) { const p = approach(def); target = { x: p.x, z: p.z, name: FRONTS[dest].name }; }
    }
    feed(msg);
    consoleUI?.say('Street Job', FRONTS[id].name, msg);
    saveGame(); updateHud();
  },
  heal: healWithMedkit,
  equip(index) { if (P.owned[index]) { P.weapon = index; updateHud(); } },
  beforeMap(x, z) {
    hoodArt.update(x, z, 420);
    cityDressing.update(0, x, z, 240);
    scenery.update(C.clock, x, z, graphics.waterInterval);
  },
  audio() { sound.start(); sound.configure(C.audio); $('mute').textContent = C.audio.muted ? 'UNMUTE' : 'MUTE'; },
});
$('pauseButton').onclick = () => consoleUI?.open('Map');
$('resumeRun').onclick=startPlaying;$('pauseSave').onclick=()=>saveGame(true);
$('exportSave').onclick=()=>{if(practice){$('saveNotice').textContent='Export is disabled during replay. Return to your saved campaign first.';return;}saveGame();const code=encodeSave(C,snapshotPlayer());$<HTMLTextAreaElement>('importCode').value=code;$('saveNotice').textContent='Copy this code to your other device. Keep it private: it contains your alias and progress.';};
$('importSave').onclick=()=>{if(practice){$('saveNotice').textContent='Import is disabled during replay.';return;}const save=decodeSave($<HTMLTextAreaElement>('importCode').value.trim());if(!save){$('saveNotice').textContent='Invalid or unsupported save code. Current progress unchanged.';return;}if(!confirm('Replace this device’s current run with this save?'))return;resetting=true;const result=store.save(save.campaign,save.player);void result.mirrored.then(ok=>{if(ok||result.local)location.reload();else{resetting=false;$('saveNotice').textContent='Import failed: storage unavailable.';}});};

function showMissionNotice(card:MissionCard,kind:'contact'|'success'|'failure',text:string){
 $('missionPortrait').replaceChildren(contactPortrait(card.speaker));$('missionSpeaker').textContent=card.speaker;
 $('missionTitle').textContent=kind==='contact'?card.title:kind==='success'?'MISSION COMPLETE':'ACTIVITY ENDED';
 $('missionDialogue').textContent=text;$('missionPanel').dataset.kind=kind;$('missionPanel').hidden=false;noticeUntil=time+(kind==='contact'?10:14);
 sound.missionCue(kind);
}
function watchMission(){
 if(!practice){const cleared=invalidateCompletedCheckpoint(C,missionCompletionKey??undefined),captured=captureCheckpoint(C);if(cleared||captured)saveGame();}
 const next=missionCard(C);
 if(watchedMission&&watchedMission.card.key!==next?.key){
  const previous=watchedMission,delta=missionDelta(previous.before,ledger(C)),success=missionProof(C,previous.card.key)>previous.card.proof||missionCompletionKey===previous.card.key;
  if(!practice)missionHistory(C,previous.card.key,previous.card.title,success);
  showMissionNotice(previous.card,success?'success':'failure',`${previous.card.title} · ${success?'Objective complete':'Stopped, failed or abandoned'}. Net activity-session changes: clean $${delta.clean>=0?'+':''}${delta.clean}, dirty $${delta.dirty>=0?'+':''}${delta.dirty}, heat ${delta.heat>=0?'+':''}${delta.heat}, total crew loyalty ${delta.loyalty>=0?'+':''}${delta.loyalty}. ${practice?'PRACTICE: none of these changes will be saved.':''}`);
  watchedMission=null;missionCompletionKey=null;
 }
 if(next&&!watchedMission){watchedMission={card:next,before:ledger(C)};showMissionNotice(next,'contact',next.dialogue);}
 if(next&&watchedMission){if(next.step!==watchedMission.card.step){feed(`OBJECTIVE ${next.step}/${next.total} · ${next.objective}`);showMissionNotice(next,'contact',next.objective);}watchedMission.card={...next,proof:watchedMission.card.proof};}
 if(next){$('missionStage').textContent=`${practice?'PRACTICE · ':''}STEP ${next.step}/${next.total} · ${next.objective}`;}
 else $('missionStage').textContent='';
 if(noticeUntil>0&&time>noticeUntil)$('missionPanel').hidden=true;
}
async function beginReplay(key:string,challenge:'finish'|'quiet'|'speed'){
 if(replayPreparing||practice||missionCard(C)||P.job||battle||P.deadT>0||C.defense||(C.legacy.daily&&!C.legacy.daily.finished)){feed('Finish your current activity, defense or respawn before replaying.');return;}
 const prepared=prepareReplay(C,key);if(!prepared){feed('Complete that mission in your campaign before replaying it.');return;}
 replayPreparing=true;$('replayLoading').hidden=false;playing=false;keys.clear();mouseDown=aimHeld=false;
 const saved=store.save(C,snapshotPlayer());const mirrored=await saved.mirrored;replayPreparing=false;$('replayLoading').hidden=true;
 if(!saved.local&&!mirrored){feed('Replay cancelled: the original campaign could not be saved safely.');$('start').style.display='flex';return;}
 if(inside)leaveInterior();if(P.car)exitCar();cleanupVentureActors();cleanupOperationActors();
 practice={choice:prepared.choice,challenge,elapsed:0,shots:0,finished:false};
 Object.assign(C,prepared.sandbox);operationFired=false;noiseThisFrame=false;reloading=0;P.lastFire=-10;ammo.splice(0,ammo.length,...MAGAZINES);P.job=null;P.hp=MAX_HP;P.deadT=0;P.won=false;P.car=null;Object.assign(pursuit,newPursuit());watchedMission=null;missionCompletionKey=null;
 $('replayBanner').hidden=false;$('replayBanner').textContent=`PRACTICE · ${prepared.choice.name} · rewards discarded`;
 empire.close();startPlaying();watchMission();
}
function updateReplay(dt:number){
 if(!practice||practice.finished)return;practice.elapsed+=dt;
 if(P.deadT>0||!replayActive(C,practice.choice)){
  const completed=P.deadT<=0&&replayCompleted(C,practice.choice),passed=replayVerdict(completed,practice.elapsed,practice.shots,practice.challenge);
  practice.finished=true;playing=false;keys.clear();mouseDown=aimHeld=false;document.exitPointerLock?.();
  $('replayResultText').textContent=`${practice.choice.name}: ${completed?'Mission complete':'Mission ended'} · ${practice.elapsed.toFixed(1)}s · ${practice.shots} player shots · ${passed?'CHALLENGE PASSED':'CHALLENGE NOT MET'}. All practice rewards, costs and choices are discarded. Return to reload your saved campaign.`;
  $('replayResult').hidden=false;
 }
}
$('missionDismiss').onclick=()=>{$('missionPanel').hidden=true;noticeUntil=0;};
$('replayReturn').onclick=()=>location.reload();$('stopReplay').onclick=()=>location.reload();

// ───────── main loop ─────────
let previousFrameTime=performance.now();
const clock={getDelta(){const now=performance.now();const delta=Math.max(0,(now-previousFrameTime)/1000);previousFrameTime=now;return delta;}};
let hudT = 0;
let miniT = 0;
let contextLost=false;
function frame() {
  if(contextLost){clock.getDelta();return;}
  if(!playing||document.hidden){actionHeld=false;}
  if(weaponWheelOpen||phoneOpen){document.body.classList.add("l29-menu");clock.getDelta();return;}
  const menuObscuresControls = weaponWheelOpen || !$('replayResult').hidden || !$('storyEpilogue').hidden || !$('pauseMenu').hidden || introActive || managing || shopOpen || $("start").style.display !== "none";
  toolbar.classList.toggle("menu-obscured", menuObscuresControls);
  $("touchControls").classList.toggle("menu-obscured", menuObscuresControls);
  const frameDelta=clock.getDelta();
  if(quality.value==='auto'&&sampleFrame(frameBudget,frameDelta,playing&&!managing&&!shopOpen&&!inside&&!document.hidden))applyGraphics();
  const dt = clampDelta(frameDelta);
  if(introActive&&!document.hidden){
    introElapsed+=dt;
    const shot=INTRO_SHOTS[introShot(introElapsed)]!;
    $('introTitle').textContent=shot.title;$('introCaption').textContent=shot.text;
    if(introElapsed>=12)finishIntro();
  }
  if(inside && playing && !shopOpen && !managing && !document.hidden){updateIndoor(dt);watchMission();prompt();updateHud();}
  else if(inside)raidInteractHeld=false;
  else if (playing && !shopOpen && !managing && !P.won && !document.hidden) {
    time += dt;
    if(reloading>0){reloading-=dt;if(reloading<=0)ammo[P.weapon]=MAGAZINES[P.weapon]!;}
    recoil*=Math.exp(-10*dt);shotBloom=Math.max(0,shotBloom-dt*1.8);shotFeedback=Math.max(0,shotFeedback-dt);$('combatFeedback').style.opacity=String(Math.min(1,shotFeedback*4));$('cross').style.scale=String(aimHeld?.65:1+shotBloom*.28);
    player.flash(Math.max(0,1-(time-P.lastFire)*16));
    if (P.deadT > 0) {
      P.deadT -= dt;
      player.pose("down", 0, time, 0, dt);
      player.root.position.set(P.x, 0, P.z);
      if (P.deadT <= 0) {
        P.hp = MAX_HP;
        P.x = SPAWN.x;
        P.z = SPAWN.z;
        P.heading = SPAWN.heading;
        resetAfterDeath(C);
        Object.assign(pursuit,newPursuit()); P.heat = 0;
        P.stamina = {value:100,exhausted:false};
        saveGame();
        player.setVisible(true);
      }
    } else if (!shopOpen) {
      if (P.car) updateDriving(dt);
      else updateWalking(dt);
    }
    // parked cars keep their rigs in sync
    for (const v of vehicles) if (v !== P.car) { v.rig.detail(dist2(P.x,P.z,v.x,v.z)<35);v.rig.root.visible=v.garage===undefined||!vehicleRecord(C,v.garage).impounded;v.rig.root.position.set(v.x, 0, v.z); v.rig.root.rotation.y = v.h; v.rig.motion(0, 0, false, time);v.rig.damage(v.condition); }
    updateFoes(dt);
    updateEconomy(dt);
    settlePlayerAgainstVehicles();
    empireLife.update(dt,time,C,P.x,P.z,graphics.actorRange);
    watchMission();updateReplay(dt);
    impacts.update(dt);tireSmoke.update(dt);
    if (hitFlash > 0) hitFlash -= dt;
    $("cross").classList.toggle("hit", hitFlash > 0);
    for (let i = tracers.length - 1; i >= 0; i--) {
      const t = tracers[i]!;
      t.t -= dt;
      if (t.t <= 0) { t.line.removeFromParent(); t.line.geometry.dispose(); (t.line.material as THREE.Material).dispose(); tracers.splice(i, 1); }
    }
    prompt();
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.1; updateHud(); }
    miniT -= dt;
    if (miniT <= 0) { miniT = 0.15; drawMini(); }
  }
  if (!playing || managing || shopOpen || P.deadT > 0) { sound.engine(null); sound.siren(false); }
  sound.world(playing&&!managing&&!shopOpen&&!document.hidden);
  sound.intensity(playing&&!managing&&!inside&&(boosting||C.heat>=30),conditions(C.clock).night);
  if(time>bossWarningUntil)$('bossWarning').hidden=true;
  if(neighborhoodUntil&&time>neighborhoodUntil)$('neighborhoodIntro').hidden=true;
  hub?.update(dt);
  if (playing && !managing && !shopOpen && !consoleUI?.isOpen()) {
    tickFronts(C, dt);
    if (empireTurf && !foes.some(f => !f.dead && f.blockId === 'empire:' + empireTurf)) {
      const finishedTurf = empireTurf;
      empireTurf = null;
      const done = advanceStory(C);
      if (done) {
        feed(done.completion);
        const next = currentStory(C);
        if (next) consoleUI?.say('Chapter ' + (next.chapter + 1) + ' · ' + next.title, next.speaker, next.line);
        else consoleUI?.say('Crescent City Kingpin', FRONTS[finishedTurf].name, done.completion);
        saveGame(); updateHud();
      }
    }
  }
  consoleUI?.tickDialogue(dt);
  const menuOpen=consoleUI?.isOpen()||hub?.isOpen()||weaponWheelOpen||phoneOpen||!$('replayResult').hidden||!$('storyEpilogue').hidden||!$('pauseMenu').hidden||introActive||managing||shopOpen||$('start').style.display!=='none';
  document.body.classList.toggle('l29-menu',!!menuOpen);
  applyTouchLook(dt);
  updateCamera(dt);
  if(shake>0&&!hub?.reduced()&&C.accessibility.shake>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){shake=Math.max(0,shake-dt*2);camera.position.x+=(Math.random()-.5)*shake*.2*C.accessibility.shake;camera.position.y+=(Math.random()-.5)*shake*.1*C.accessibility.shake;}
  lootBag.visible=!inside&&!P.car&&!!C.pursuits.active?.raid?.bag;lootBag.position.set(P.x+Math.cos(P.heading)*.45,.7,P.z-Math.sin(P.heading)*.45);lootBag.rotation.y=P.heading;
  if (consoleUI?.mapOpen()) { consoleUI.renderMap(dt); return; }
  if(inside){renderPass.scene=inside.room.scene;contactShadows.scene=inside.room.scene;if(graphics.bloom)composer.render();else renderer.render(inside.room.scene,camera);return;}
  renderPass.scene=scene;contactShadows.scene=scene;
  hoodArt.update(P.x, P.z, 190);
  cityDressing.update(playing&&!managing&&!shopOpen&&!consoleUI?.isOpen()?dt:0, P.x, P.z, 130);
  scenery.setWetness(conditions(C.clock).weather==='Rainstorm'?1:0);
  scenery.update(C.clock, P.x, P.z,graphics.waterInterval);
  const weatherState=weather.update(C.clock,playing&&!managing&&!shopOpen?dt:0,P.x,P.z,graphics.weatherParticles);
  const parade=C.expansion.mission?.id==='parade';
  $('paradeView').hidden=!parade;
  festival.update(time,playing&&!managing&&!shopOpen?dt:0,parade,parade&&C.expansion.mission?.step===4?(C.expansion.mission.escort??0):null);
  sound.environment(P.x>60&&P.z<-60,weatherState.weather==='Rainstorm');
  shotLight.intensity=Math.max(0,1-(time-P.lastFire)*18)*12;
  shotLight.position.set(P.x+Math.sin(P.heading)*.8,1.4,P.z+Math.cos(P.heading)*.8);
  const night = 1 - cityClock(C.clock).daylight;
  headlights.intensity = P.car && night > 0.5 ? 32 : 0;
  if (P.car) {
    headlights.position.set(P.x + Math.sin(P.car.h) * 2, 1.2, P.z + Math.cos(P.car.h) * 2);
    headlights.target.position.set(P.x + Math.sin(P.car.h) * 25, 0, P.z + Math.cos(P.car.h) * 25);
  }
  if (graphics.bloom) composer.render();
  else renderer.render(scene, camera);
}


hub=mountLevel29Hub({
 campaign:C,scene,
 open(fromPause){
  if(replayPreparing||introActive)return false;
  if(fromPause){if($('pauseMenu').hidden)return false;$('pauseMenu').hidden=true;}
  else if($('start').style.display==='none')return false;
  releaseAllTouch();document.exitPointerLock?.();sound.start();return true;
 },
 close(to){
  if(to==='pause')$('pauseMenu').hidden=false;
  updateHud();
 },
 save(){saveGame();},
 cue(kind){sound.start();sound.uiCue(kind);if(kind==='reward')haptic([20,30,35]);else if(kind==='chain')haptic(12);},
 haptic,
 audioChanged(){sound.configure(C.audio);$('mute').textContent=C.audio.muted?'UNMUTE':'MUTE';},
 context(){
  const district=districtAt(P.x,P.z);
  return {x:P.x,z:P.z,driving:!!P.car,indoor:!!inside,dead:P.deadT>0,hp:P.hp,district,
   districtName:DISTRICTS.find(d=>d.id===district)?.name??'New Orleans',
   active:playing&&!managing&&!shopOpen&&!document.hidden&&!P.won,practice:!!practice};
 }
});
document.addEventListener('click',e=>{
 const b=(e.target as HTMLElement)?.closest?.('button');
 if(b&&!b.disabled&&!b.closest('#touchControls'))sound.uiCue('tap');
});

// WebGL context loss: save and pause; Three.js restores its resources when the context returns.
renderer.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault();contextLost=true;saveGame(false,true);releaseAllTouch();
 if(playing&&!managing&&!shopOpen)pauseRun();
 feed('Graphics interrupted. Your progress was saved; waiting for graphics to recover.');
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;resizeKey='';previousFrameTime=performance.now();applyGraphics();feed('Graphics restored.');});

const nativeCap=(window as any).Capacitor;
const isNative=!!nativeCap?.isNativePlatform?.();
if(isNative){
 const app=nativeCap.Plugins?.App;
 void app?.addListener?.('appStateChange',({isActive}:{isActive:boolean})=>{
  if(!isActive){saveGame(false,true);releaseAllTouch();if(playing&&!managing&&!shopOpen)pauseRun();sound.suspend(true);}
  else {previousFrameTime=performance.now();releaseAllTouch();sound.suspend(false);}
 });
 void app?.addListener?.('backButton',()=>{
  if(hub?.isOpen())hub.close();
  else if(!$('pauseMenu').hidden)startPlaying();
  else if(phoneOpen)closeCityPhone();
  else if(weaponWheelOpen)closeWeaponWheel();
  else if(shopOpen)closeShop();
  else if(empire.isOpen())empire.close();
  else if(introActive)finishIntro();
  else if(playing)pauseRun();
 });
}else if(import.meta.env.PROD&&'serviceWorker' in navigator){
 addEventListener('load',()=>{void navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{/* The game remains playable online. */});});
 if(document.readyState==='complete')void navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
}

feed("No free idle income: capture corners via Empire / M. Mama Nola's is your safehouse.");
if (loaded?.player.jobActive) feed('Interrupted delivery failed. Crew loyalty fell; your other progress is restored.');
updateHud();
drawMini();
let lastFrameError=-Infinity;
const frameLoop=createFrameLoop(frame,callback=>requestAnimationFrame(callback),error=>{
 releaseAllTouch();walkVelocity.set(0,0);previousFrameTime=performance.now();
 const now=performance.now();
 if(now-lastFrameError>5000){lastFrameError=now;console.error('Game frame recovered:',error);}
});
frameLoop.start();
