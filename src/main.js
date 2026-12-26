import * as THREE from 'three';
import { CostaRicaWorld } from './world/CostaRicaWorld.js';
import { Player } from './entities/Player.js';
import { TrafficSystem } from './systems/TrafficSystem.js';
import { PedestrianSystem } from './systems/PedestrianSystem.js';
import { WantedSystem } from './systems/WantedSystem.js';
import { DayNightSystem } from './systems/DayNightSystem.js';
import { AudioEngine } from './systems/AudioEngine.js';
import { DialogueSystem } from './systems/DialogueSystem.js';
import { NemesisSystem } from './systems/NemesisSystem.js';
import { CombatSystem, QUICK_SLOTS } from './systems/CombatSystem.js';
import { SaveSystem } from './systems/SaveSystem.js';
import { MissionSystem } from './systems/MissionSystem.js';
import { ArenaDuelSystem } from './systems/ArenaDuelSystem.js';
import { CombatInitiationGate } from './systems/CombatInitiationGate.js';
import { NAMED_OPPONENTS } from './systems/MartialArtsRoster.js';
import { AssetManager } from './systems/AssetManager.js';
import { GraphicsManager } from './systems/GraphicsManager.js';
import { InjurySystem } from './systems/InjurySystem.js';
import { CinematicSequencer } from './systems/CinematicSequencer.js';
import { DevDashboard } from './ui/DevDashboard.js';
import { createAnimatedCharacter } from './entities/Player.js';
import { HUD } from './ui/HUD.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x60a5fa);
scene.fog = new THREE.FogExp2(0x60a5fa, 0.0042);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 450);

const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.72);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
dirLight.position.set(80, 120, 60);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 10;
dirLight.shadow.camera.far = 360;
const d = 140;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// Subsystems
const world = new CostaRicaWorld(scene);
const audio = new AudioEngine();
const saveSystem = new SaveSystem();
const dialogue = new DialogueSystem(audio);
const assetManager = new AssetManager();
const graphics = new GraphicsManager(renderer, scene, dirLight);
const injury = new InjurySystem(scene);
const player = new Player(scene, audio);
const traffic = new TrafficSystem(scene, world, assetManager, audio);
const peds = new PedestrianSystem(scene, world);
const wanted = new WantedSystem();
const combatGate = new CombatInitiationGate();
const dayNight = new DayNightSystem(scene, dirLight, hemiLight);
const nemesis = new NemesisSystem(scene, world, dialogue, audio, combatGate);
const combat = new CombatSystem(scene, world, audio, dialogue, wanted, assetManager, combatGate);
combat.attachToPlayer(player);
const arenaDuel = new ArenaDuelSystem(scene, world, audio);
const cinematic = new CinematicSequencer();
const mission = new MissionSystem(scene, world, saveSystem, dialogue, audio, combatGate);
mission.startNewOrResume(player, combat);

// Upgrade static Prologue cutscene into a real-time multi-camera animated sequence
if (dialogue.cutscene && mission.step === 'PROLOGUE') {
  dialogue.cutscene = null;
  cinematic.start({
    title: 'MISSION 01: ARRIVAL IN PUERTO SOLÍS',
    shots: [
      {
        speaker: 'NARRATOR',
        text: 'Puerto Solís, Costa Rica. After a cartel betrayal in San José, Wilhelm arrives on the Pacific coast with nothing but a map and a safehouse key.',
        duration: 4.5,
        camStart: new THREE.Vector3(22, 14, 128),
        camEnd: new THREE.Vector3(8, 5.5, 115),
        lookStart: new THREE.Vector3(0, 2, 92),
        lookEnd: new THREE.Vector3(0, 1.5, 106),
      },
      {
        speaker: 'WILHELM',
        text: 'Follow Calle del Mercado south, cross Sendero Verde and Río Claro, and reach Casa Segura before they catch up.',
        duration: 4.5,
        camStart: new THREE.Vector3(-4.5, 2.2, 111),
        camEnd: new THREE.Vector3(3.5, 2.0, 102),
        lookStart: new THREE.Vector3(0, 1.5, 106),
        lookEnd: new THREE.Vector3(0, 1.5, 106),
        onEnter: () => player.animController?.playOneShot?.('Wave', 1.4, 1.0),
      },
    ],
    onComplete: () => {
      mission.step = 'TRAVEL';
    },
  });
}

const devDashboard = new DevDashboard({ assetManager, graphics, injury, audio, renderer });

// Stream real 3D production assets into Wilhelm, Locals, Vehicles, Buildings, and Safehouse Interior
assetManager.init().then(async () => {
  // 1. Upgrade Wilhelm to 43-bone rigged Character_Soldier.gltf (17 animations)
  const wilhelmRig = await assetManager.loadSkinnedCharacter('npcs_character_soldier', 1.85);
  if (wilhelmRig) player.attachSkinnedModel(wilhelmRig);

  // 2. Upgrade Costa Rica locals to real 43-bone rigged characters
  const localIds = ['npcs_character_hazmat', 'npcs_character_soldier', 'npcs_character_enemy'];
  for (let i = 0; i < Math.min(6, peds.peds.length); i++) {
    const ped = peds.peds[i];
    const rigData = await assetManager.loadSkinnedCharacter(localIds[i % localIds.length], 1.78);
    if (rigData) {
      for (const ch of ped.mesh.children) ch.visible = false;
      rigData.root.traverse((o) => { if (o.name === 'Shotgun') o.visible = false; });
      ped.mesh.add(rigData.root);
      ped.animController = rigData.controller;
    }
  }

  // 3. Upgrade starter vehicles with Blender-converted .glb models
  const vehMap = {
    supercar: 'cars_sportscar2',
    sports: 'cars_sportscar',
    taxi: 'cars_taxi',
    sedan: 'cars_normalcar1',
    police: 'cars_cop',
    muscle: 'cars_suv',
  };
  for (const v of traffic.vehicles) {
    const id = vehMap[v.type];
    if (id) {
      const m = await assetManager.loadModel(id, 4.4);
      if (m) v.attachGlbModel(m);
    }
  }

  // 4. Stream real 3D FBX buildings along aligned Puerto Solís plots & register solid colliders
  const townPlacements = [
    { id: 'buildings_house2', x: 24, z: 44, rot: -Math.PI / 2, scale: 12 },
    { id: 'buildings_house1', x: -24, z: 44, rot: Math.PI / 2, scale: 12 },
    { id: 'buildings_building1_small', x: 22, z: 114, rot: -Math.PI / 2, scale: 14 },
    { id: 'buildings_building2_small', x: -22, z: 114, rot: Math.PI / 2, scale: 14 },
  ];
  for (const bp of townPlacements) {
    const bModel = await assetManager.loadModel(bp.id, bp.scale);
    if (bModel) {
      bModel.position.set(bp.x, 0, bp.z);
      bModel.rotation.y = bp.rot;
      scene.add(bModel);
      world.registerObjectCollider(bModel, 0.15);
    }
  }

  // 5. Furnish Casa Segura (Safehouse interior at z = -116) with real Blender-converted .glb furniture + solid colliders
  const safehouseProps = [
    { id: 'furniture_sofa2', x: 0, z: -120.5, rot: 0, scale: 2.3 },
    { id: 'furniture_table', x: 0, z: -117.5, rot: 0, scale: 1.5 },
    { id: 'furniture_beddouble', x: -5.2, z: -119.5, rot: Math.PI / 2, scale: 2.4 },
    { id: 'furniture_desk', x: 4.4, z: -120.0, rot: 0, scale: 1.8 },
    { id: 'furniture_bookcase_books', x: 6.4, z: -114.5, rot: -Math.PI / 2, scale: 2.0 },
    { id: 'furniture_shortcloset', x: -6.4, z: -114.0, rot: Math.PI / 2, scale: 1.6 },
  ];
  for (const sp of safehouseProps) {
    const fModel = await assetManager.loadModel(sp.id, sp.scale);
    if (fModel) {
      fModel.position.set(sp.x, 0.3, sp.z);
      fModel.rotation.y = sp.rot;
      scene.add(fModel);
      world.registerObjectCollider(fModel, 0.05);
    }
  }
});

const hud = new HUD();
const controlsModal = document.getElementById('controls-modal');

// UI Buttons
document.getElementById('btn-cutscene-next')?.addEventListener('click', () => {
  if (cinematic.active) cinematic.advance();
  else dialogue.advanceCutscene();
});
document.getElementById('btn-cutscene-skip')?.addEventListener('click', () => {
  if (cinematic.active) cinematic.skip();
  else dialogue.skipCutscene();
});
document.getElementById('btn-close-controls')?.addEventListener('click', () => controlsModal.classList.add('hidden'));
document.getElementById('btn-hud-mode')?.addEventListener('click', (e) => {
  const m = hud.cycleHudMode();
  e.target.textContent = `HUD: ${m.toUpperCase()}`;
});
document.getElementById('btn-retry-checkpoint')?.addEventListener('click', () => mission.retryFromCheckpoint(player));
document.getElementById('btn-style').addEventListener('click', (e) => {
  const st = arenaDuel.cyclePlayerStyle(1);
  e.target.textContent = `[Tab] Style: ${st.origin.toUpperCase()}`;
});
document.getElementById('btn-gore').addEventListener('click', (e) => {
  const red = arenaDuel.toggleReducedGore();
  e.target.textContent = `[N] Gore: ${red ? 'REDUCED' : 'STD'}`;
});
document.getElementById('btn-subtitles').addEventListener('click', (e) => {
  const on = dialogue.toggleSubtitles();
  e.target.textContent = `[U] Subtitles: ${on ? 'ON' : 'OFF'}`;
});
document.getElementById('btn-new-mission').addEventListener('click', () => {
  saveSystem.clearSave();
  window.location.reload();
});

const input = {
  keys: {},
  mouseDown: false,
  camYaw: 0,
  camPitch: 0.32,
};

window.addEventListener('keydown', (e) => {
  audio.unlock();
  input.keys[e.code] = true;

  // Real-time cinematic or dialogue cutscene skip / advance
  if (cinematic.active) {
    if (e.code === 'Space' || e.code === 'Escape') {
      e.preventDefault();
      cinematic.skip();
    } else if (e.code === 'Enter') {
      cinematic.advance();
    }
    return;
  }
  if (dialogue.cutscene) {
    if (e.code === 'Space' || e.code === 'Escape') {
      e.preventDefault();
      dialogue.skipCutscene();
    } else if (e.code === 'Enter') {
      dialogue.advanceCutscene();
    }
    return;
  }

  // Arena Duel Mode Inputs
  if (arenaDuel.active) {
    if (e.code === 'KeyJ') arenaDuel.bufferInput('light');
    else if (e.code === 'KeyK') arenaDuel.bufferInput('heavy');
    else if (e.code === 'KeyT') arenaDuel.bufferInput('throwMove');
    else if (e.code === 'KeyF') arenaDuel.bufferInput('signature');
    else if (e.code === 'KeyC') arenaDuel.bufferInput('dodge');
    else if (e.code === 'KeyX') arenaDuel.bufferInput('finisher');
    else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      arenaDuel.skipFinisherOrIntro();
    }
    return;
  }

  // Cycle Martial Arts Style (Tab) or Reduced Gore (N)
  if (e.code === 'Tab') {
    e.preventDefault();
    const st = arenaDuel.cyclePlayerStyle(1);
    document.getElementById('btn-style').textContent = `[Tab] Style: ${st.origin.toUpperCase()}`;
  }
  if (e.code === 'KeyN') {
    const red = arenaDuel.toggleReducedGore();
    document.getElementById('btn-gore').textContent = `[N] Gore: ${red ? 'REDUCED' : 'STD'}`;
  }

  if (e.code === 'KeyH') {
    controlsModal.classList.toggle('hidden');
  }

  if (e.code === 'F9') {
    e.preventDefault();
    devDashboard.toggle();
  }

  if (e.code === 'KeyU') {
    const on = dialogue.toggleSubtitles();
    document.getElementById('btn-subtitles').textContent = `[U] Subtitles: ${on ? 'ON' : 'OFF'}`;
  }

  // E: Interact (Safehouse props OR talk to nearby NPC)
  if (e.code === 'KeyE' && !player.vehicle) {
    const usedSafehouse = mission.handleInteract(player, combat);
    if (!usedSafehouse) {
      const danger = wanted.level > 0 || mission.goons.length > 0;
      peds.interactWithNearest(player, dialogue, danger);
    }
  }

  // C: Dodge roll on foot (when not in air vehicle)
  if (e.code === 'KeyC' && !player.vehicle) {
    player.triggerDodge(input.camYaw, input);
  }

  // F: Enter / Exit Vehicle (unlocked in Free Exploration, or anytime near starter vehicles)
  if (e.code === 'KeyF') {
    if (player.vehicle) {
      player.exitVehicle();
      audio.playCarDoor(false);
    } else {
      const nearest = traffic.findNearestVehicle(player.position, 6.0);
      if (nearest) {
        audio.playCarDoor(true);
        if (nearest.driver === 'ai' || nearest.driver === 'police') {
          wanted.reportCrime(nearest.isPolice ? 2 : 1);
        }
        nearest.driver = 'player';
        player.enterVehicle(nearest);
      }
    }
  }

  if (e.code.startsWith('Digit')) {
    const num = Number(e.code.slice(5));
    if (num >= 1 && num <= QUICK_SLOTS.length) {
      combat.selectWeapon(QUICK_SLOTS[num - 1]);
    }
  }
  if (e.code === 'BracketLeft') combat.cycleWeapon(-1);
  if (e.code === 'BracketRight') combat.cycleWeapon(1);

  if (e.code === 'KeyK') {
    combat.performQuickKick(player, traffic, peds, nemesis, mission);
  }

  if (e.code === 'KeyR') {
    if (player.vehicle) audio.cycleRadio();
    else combat.startReload();
  }

  // Z: Toggle Sniper Scope / Cycle Zoom
  if (e.code === 'KeyZ' && !player.vehicle) {
    if (combat.scoped) combat.cycleScopeZoom();
    else combat.toggleScope();
  }

  // V: Detonate Remote Charges (C4)
  if (e.code === 'KeyV' && !player.vehicle) {
    combat.detonateRemoteCharges(player, traffic, peds, nemesis, mission);
  }

  if (e.code === 'KeyG') world.toggleDebugGrid();
  if (e.code === 'KeyT') dayNight.advanceHours(3);
  if (e.code === 'KeyM') audio.muted = !audio.muted;
  if (e.code === 'KeyP') wanted.toggleAvoidPolice();
  if (e.code === 'KeyB') {
    const res = wanted.bribePolice(player);
    if (res.ok) audio.playCoins();
  }
});

window.addEventListener('keyup', (e) => {
  input.keys[e.code] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (dialogue.cutscene || mission.failed) return;
  audio.unlock();
  if (arenaDuel.active) {
    if (e.button === 0) arenaDuel.bufferInput('light');
    else if (e.button === 2) arenaDuel.bufferInput('heavy');
    return;
  }
  if (e.button === 2 && !player.vehicle) {
    if (combat.getCurrentWeapon().hasScope) {
      combat.toggleScope();
    } else {
      combat.detonateRemoteCharges(player, traffic, peds, nemesis, mission);
    }
    return;
  }
  if (e.button !== 0) return;
  if (document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
  }
  input.mouseDown = true;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.mouseDown = false;
});

window.addEventListener('wheel', (e) => {
  if (player.vehicle || dialogue.cutscene || arenaDuel.active) return;
  if (combat.scoped) {
    combat.cycleScopeZoom();
    return;
  }
  combat.cycleWeapon(e.deltaY > 0 ? 1 : -1);
}, { passive: true });

window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas || e.buttons === 2) {
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) {
      mission.tutorials.camera = true;
    }
    const sens = combat.scoped ? (combat.scopeZoom === 4 ? 0.0009 : 0.0016) : 0.0032;
    input.camYaw -= e.movementX * sens;
    input.camPitch = THREE.MathUtils.clamp(input.camPitch + e.movementY * (sens * 0.78), 0.08, 1.15);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const camTarget = new THREE.Vector3();
let lastTime = performance.now();
let fpsSmooth = 60;
let discoveryToast = null;
let discoveryTimer = 0;
let physicsAccumulator = 0;
const FIXED_DT = 1 / 60;
const damageFlashEl = document.getElementById('damage-flash');
let prevPlayerHp = player.health;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const nowSec = now / 1000;
  if (dt > 0) fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;

  const nightAmount = dayNight.update(dt, world);
  world.updateRain(dt, player.position);

  // Zone-specific lighting & ambience (Town vs Forest/River)
  const zone = world.getZoneLightingType(player.position.z);
  audio.updateAmbience(dt, zone, zone === 'FOREST' ? 0.8 : 0.35);
  if (zone === 'FOREST') {
    hemiLight.color.setHex(0x86efac);
    dirLight.intensity *= 0.82;
  } else {
    hemiLight.color.setHex(0xdbeafe);
  }

  const paused = Boolean(dialogue.cutscene) || mission.failed || devDashboard.isOpen || cinematic.active;
  if (cinematic.active) {
    cinematic.update(dt, camera);
    player.animController?.update(dt, { speed: 0, onGround: true });
    for (const p of peds.peds) p.animController?.update(dt, { speed: 0, onGround: true });
  } else if (!paused && arenaDuel.active) {
    arenaDuel.update(dt, input, camera, player);
  } else if (!paused) {
    // Fixed-timestep physics accumulator (60 Hz)
    physicsAccumulator += dt;
    let substeps = 0;
    while (physicsAccumulator >= FIXED_DT && substeps < 4) {
      if (player.vehicle) {
        player.vehicle.updatePlayerControl(FIXED_DT, input, world, input.camYaw);
        if (document.pointerLockElement !== canvas && Math.abs(player.vehicle.speed) > 4) {
          const desiredCamYaw = player.vehicle.yaw + Math.PI;
          let diff = desiredCamYaw - input.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          input.camYaw += diff * Math.min(1, FIXED_DT * 1.8);
        }
      }
      player.update(FIXED_DT, input, input.camYaw, world);
      physicsAccumulator -= FIXED_DT;
      substeps++;
    }

    const currentWeapon = combat.getCurrentWeapon();
    player.setAimPose(currentWeapon.type !== 'melee');
    if (input.mouseDown || input.keys['KeyJ']) {
      combat.tryAttack(player, input.camYaw, input.camPitch, traffic, peds, nemesis, mission);
    }
    combat.update(dt, player, traffic, peds, nemesis, mission);

    // Track damage events in InjurySystem
    if (player.health < prevPlayerHp) {
      const dmg = prevPlayerHp - player.health;
      injury.recordDamage({
        attackerId: mission.goons.length > 0 ? 'goon_squad' : 'world_hazard',
        category: 'melee',
        location: dmg > 15 ? 'legs' : 'torso',
        intensity: dmg,
        playerHealth: player.health,
        hitPos: player.position,
      });
    }
    prevPlayerHp = player.health;
    injury.update(dt, player.health);
    damageFlashEl?.classList.toggle('hidden', injury.screenFlashTimer <= 0);

    // Check Hidden Discoveries (Murals, Overlooks, Mangrove Shrine, Easter Egg)
    if (discoveryTimer > 0) {
      discoveryTimer -= dt;
      if (discoveryTimer <= 0) discoveryToast = null;
    }
    for (const d of world.discoveries) {
      if (d.found) continue;
      if (Math.hypot(player.position.x - d.x, player.position.z - d.z) <= d.radius) {
        d.found = true;
        if (d.mesh) d.mesh.visible = false;
        player.cash += d.rewardCash || 0;
        if (d.rewardWeaponIdx !== null && combat.ammoState[d.rewardWeaponIdx]) {
          const st = combat.ammoState[d.rewardWeaponIdx];
          if (st.reserve !== Infinity) st.reserve += 15;
          combat.selectWeapon(d.rewardWeaponIdx);
        }
        audio.playCoins();
        discoveryToast = d;
        discoveryTimer = 5.0;
        mission._saveCheckpoint?.('Discovery Saved', player);
      }
    }

    traffic.update(dt, player, wanted, nightAmount, (a, b, impact) => {
      audio.playCollision(Math.min(2, impact / 12));
    }, peds);
    peds.update(dt, player, traffic, wanted);
    wanted.update(dt, player.position, traffic.vehicles);
    mission.update(dt, player, input, arenaDuel);

    // Police Officer In-Place Arrest/Duel Trigger ONLY when Wilhelm has deliberately attacked police (combatGate open)
    if (wanted.level > 0 && !wanted.policeDisabled && combatGate.canRetaliate('police') && !player.vehicle && !arenaDuel.active) {
      const copCar = traffic.vehicles.find(
        (v) => v.isPolice && v.driver === 'police' && v.position.distanceTo(player.position) < 9.5
      );
      if (copCar) {
        const prof = NAMED_OPPONENTS.policeOfficer;
        const oppRig = createAnimatedCharacter({
          shirtColor: prof.shirt,
          stripeColor: prof.stripe,
          stripeStyle: 'vertical',
          hasCap: true,
          scale: 1.05,
        });
        scene.add(oppRig.group);
        // Upgrade Oficial Calderón to a rigged 43-bone glTF fighter seamlessly
        assetManager.loadSkinnedCharacter('npcs_character_enemy', 1.88).then((rigData) => {
          if (!rigData || !arenaDuel.active) return;
          for (const ch of oppRig.group.children) ch.visible = false;
          rigData.root.traverse((o) => { if (o.name === 'Shotgun') o.visible = false; });
          oppRig.group.add(rigData.root);
          if (arenaDuel.p2) arenaDuel.p2.animController = rigData.controller;
        });
        arenaDuel.startDuel({
          player,
          opponentRig: oppRig,
          opponentProfile: prof,
          originPos: player.position,
          onComplete: ({ outcome, playerHp, savedPos }) => {
            scene.remove(oppRig.group);
            player.position.copy(savedPos);
            if (outcome === 'arrested') {
              player.health = 100;
              player.cash = Math.max(0, player.cash - 100);
              wanted.level = 0;
              wanted.crimeScore = 0;
              player.position.set(0, 0, 92);
            } else {
              player.health = playerHp;
              wanted.level = Math.max(0, wanted.level - 1);
            }
          },
        });
      }
    }

    // Nemesis NPCs appear during Free Exploration after Mission 01!
    if (mission.freeExploreUnlocked && !arenaDuel.active) {
      nemesis.update(dt, player, traffic);
    }

    // Hospital / Cafe healing perks
    for (const lm of world.landmarks) {
      const dLm = Math.hypot(player.position.x - lm.x, player.position.z - lm.z);
      if (dLm < lm.radius && player.position.y < 3) {
        if ((lm.type === 'hospital' || lm.type === 'cafe') && player.health < 100) {
          player.health = Math.min(100, player.health + 25 * dt);
        }
      }
    }
  }

  dialogue.update(dt, player.position);
  audio.update(player.vehicle, wanted.level, nowSec);

  // Camera follow rig (only in exploration mode; ArenaDuelSystem & CinematicSequencer own camera when active)
  if (!arenaDuel.active && !cinematic.active) {
    const targetFov = combat.scoped && !player.vehicle ? (combat.scopeZoom === 4 ? 18 : 30) : 62;
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 14));
      camera.updateProjectionMatrix();
    }

    const followDist = player.vehicle ? (player.vehicle.isAir ? 15.5 : 11.5) : combat.scoped ? 1.2 : 7.0;
    const followHeight = player.vehicle ? (player.vehicle.isAir ? 3.2 : 2.35) : combat.scoped ? 1.55 : 1.75;
    const desiredTarget = new THREE.Vector3(
      player.position.x,
      player.position.y + followHeight,
      player.position.z
    );
    camTarget.lerp(desiredTarget, Math.min(1, dt * 12));

    const horiz = Math.cos(input.camPitch) * followDist;
    const vert = Math.sin(input.camPitch) * followDist;
    camera.position.set(
      camTarget.x + Math.sin(input.camYaw) * horiz,
      camTarget.y + vert,
      camTarget.z + Math.cos(input.camYaw) * horiz
    );
    camera.lookAt(camTarget);
  }

  dirLight.target.position.copy(player.position);
  dirLight.target.updateMatrixWorld();

  // Context interaction prompt (safehouse or nearby NPC)
  let interactPrompt = mission.getNearbySafehousePrompt(player.position);
  if (!interactPrompt && !player.vehicle) {
    const nearPed = peds.findNearestPed(player.position, 4.5);
    if (nearPed) interactPrompt = `Press E: Talk to ${nearPed.name}`;
  }

  const nearestVehicle = player.vehicle ? null : traffic.findNearestVehicle(player.position, 5.5);
  hud.update({
    player,
    wantedLevel: wanted.level,
    policeDisabled: wanted.policeDisabled,
    timeStr: dayNight.getFormattedTime(),
    district: world.getDistrictAt(player.position.x, player.position.z),
    nearestVehicle,
    interactPrompt,
    traffic,
    peds,
    landmarks: world.landmarks,
    fps: fpsSmooth,
    station: audio.getCurrentStation(),
    dialogueSystem: dialogue,
    nemesis: mission.freeExploreUnlocked ? nemesis : null,
    mission,
    arenaDuel,
    combat,
    cinematic,
    discoveryToast,
    ammoInfo: combat.getAmmoInfo(),
  });

  devDashboard.updateLivePanels(fpsSmooth);
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
