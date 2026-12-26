import { resolveVehiclePair, hitByVehicle, updateImpact } from '../src/systems/ImpactPhysics.js';
import { Player } from '../src/entities/Player.js';
import { PedestrianSystem } from '../src/systems/PedestrianSystem.js';
import { WantedSystem } from '../src/systems/WantedSystem.js';
import { TrafficSystem } from '../src/systems/TrafficSystem.js';
import * as THREE from 'three';
import { Vehicle } from '../src/entities/Vehicle.js';
import { CombatSystem, SIGHT_Y } from '../src/systems/CombatSystem.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { FIGHT_STYLES, STYLE_ORDER, NAMED_OPPONENTS } from '../src/systems/MartialArtsRoster.js';
import { SaveSystem } from '../src/systems/SaveSystem.js';
import { GRAPHICS_PRESETS } from '../src/systems/GraphicsManager.js';
import { WEAPONS, WEAPON_FBX_MAP, getWeaponProfile } from '../src/systems/CombatSystem.js';
import { CombatInitiationGate } from '../src/systems/CombatInitiationGate.js';

const ROOT = process.cwd();

// 1. Asset Registry & File Integrity Test
const regPath = path.join(ROOT, 'assets', 'asset-registry.json');
assert.ok(fs.existsSync(regPath), 'asset-registry.json must exist');
const registry = JSON.parse(fs.readFileSync(regPath, 'utf8'));
assert.ok(registry.count >= 100, `Expected >= 100 assets, got ${registry.count}`);
for (const asset of registry.assets) {
  const diskPath = path.join(ROOT, asset.sourcePath.replace('./', ''));
  assert.ok(fs.existsSync(diskPath), `Missing asset on disk: ${asset.sourcePath}`);
}
console.log(`PASS: Asset Registry (${registry.count} files verified on disk)`);

// 2. Martial Arts Frame Data & Roster Test
assert.equal(STYLE_ORDER.length, 4, 'Must have 4 initial fighting styles');
for (const id of STYLE_ORDER) {
  const s = FIGHT_STYLES[id];
  assert.ok(s.moves.light.startup > 0 && s.moves.heavy.damage > s.moves.light.damage);
  assert.ok(s.moves.signature.meterCost === 50);
  assert.ok(s.finisher.name);
}
assert.equal(NAMED_OPPONENTS.policeOfficer.outcomeType, 'arrest');
console.log('PASS: MartialArtsRoster frame data & finishers');

// 3. SaveSystem Checkpoint Persistence Test
const saveSys = new SaveSystem();
const snap = saveSys.saveCheckpoint('Test Checkpoint', {
  playerPos: { x: 1, y: 0, z: -100 },
  playerYaw: 1.5,
  playerHealth: 85,
  playerCash: 600,
  missionStep: 'WAVE1',
  suppliesCollected: true,
  attackCleared: false,
  epilogueSeen: false,
  freeExploreUnlocked: false,
  nextMissionUnlocked: false,
  rewardGranted: true,
  discoveries: ['mural_town'],
  inventory: [{ mag: 5, reserve: 20 }],
  tutorials: { move: true },
  subtitlesEnabled: true,
});
const loaded = saveSys.loadCheckpoint();
assert.equal(loaded.label, 'Test Checkpoint');
assert.deepEqual(loaded.discoveries, ['mural_town']);
assert.equal(loaded.mission.rewardGranted, true);
console.log('PASS: SaveSystem checkpoint & discovery persistence');

// 4. Graphics Presets Test
for (const name of ['Low', 'Medium', 'High', 'Ultra', 'Cinematic']) {
  assert.ok(GRAPHICS_PRESETS[name], `Missing preset ${name}`);
}
console.log('PASS: GraphicsManager presets');

// 5. ES Module Syntax Verification Across All src/ Files
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []
  );
}
const srcFiles = walk(path.join(ROOT, 'src'));
for (const f of srcFiles) {
  const r = cp.spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: fs.readFileSync(f),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `Syntax error in ${f}: ${r.stderr}`);
}
console.log(`PASS: ES Module syntax check (${srcFiles.length} files)`);

// 6. Static Relative Import Resolution Guard (src/ and vendor/jsm/)
const allJsFiles = [...srcFiles, ...walk(path.join(ROOT, 'vendor', 'jsm'))];
const brokenImports = [];
for (const f of allJsFiles) {
  const raw = fs.readFileSync(f, 'utf8');
  const stripped = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  for (const m of stripped.matchAll(/(?:import|export)\s+[^'"\n]*from\s+['"](\.[^'"]+)['"]/g)) {
    const resolved = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(resolved)) {
      brokenImports.push(`${path.relative(ROOT, f)} -> ${m[1]}`);
    }
  }
}
assert.equal(brokenImports.length, 0, `Broken relative imports:\n${brokenImports.join('\n')}`);
console.log(`PASS: Relative import resolution (${allJsFiles.length} files)`);

// 7. Weapon Profile & FBX Asset Mapping Validation
const regIds = new Set(registry.assets.map((a) => a.id));
for (const w of WEAPONS) {
  const prof = getWeaponProfile(w);
  assert.ok(['unarmed', 'melee', 'pistol', 'rifle', 'sniper', 'heavy', 'throwable'].includes(prof), `Invalid weapon profile ${prof} for ${w.id}`);
  if (WEAPON_FBX_MAP[w.id]) {
    assert.ok(regIds.has(WEAPON_FBX_MAP[w.id]), `Missing FBX asset in registry: ${WEAPON_FBX_MAP[w.id]}`);
  }
}
console.log(`PASS: Weapon profiles & FBX mappings (${WEAPONS.length} weapons)`);

// 8. Swept Collision Anti-Penetration Test (Building & Furniture AABB)
const testBox = { minX: 10, maxX: 20, minY: 0, maxY: 6, minZ: 10, maxZ: 20 };
function resolveTest(pos, r) {
  const cx = Math.max(testBox.minX, Math.min(pos.x, testBox.maxX));
  const cz = Math.max(testBox.minZ, Math.min(pos.z, testBox.maxZ));
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 < r * r) {
    const d = Math.sqrt(d2) || 0.001;
    pos.x += (dx / d) * (r - d);
    pos.z += (dz / d) * (r - d);
  }
}
const simPos = { x: 8.5, y: 0, z: 15 };
const r = 0.6;
// Attempt a high-speed 3.5m lunge straight into the wall using swept sub-steps
const totalDx = 3.5;
const steps = Math.ceil(totalDx / (r * 0.45));
for (let s = 0; s < steps; s++) {
  simPos.x += totalDx / steps;
  resolveTest(simPos, r);
}
assert.ok(simPos.x <= testBox.minX - r + 0.01, `Penetrated solid AABB! x=${simPos.x}`);
console.log('PASS: Swept collision anti-penetration test');

// 9. Shared Combat Initiation Gate Test (Player Must Initiate Every Fight)
const gate = new CombatInitiationGate();
assert.equal(gate.canRetaliate('police'), false);
assert.equal(gate.canRetaliate('safehouse_crew'), false);
assert.equal(gate.canRetaliate('nemesis'), false);

// Deliberate attack opens ONLY the attacked group and records rival grudge
gate.registerDeliberatePlayerAttack('nemesis', 'Vinnie Vance');
assert.equal(gate.canRetaliate('nemesis'), true);
assert.equal(gate.canRetaliate('police'), false);
assert.equal(gate.hasRivalGrudge('Vinnie Vance'), true);

// Save/restore mid-encounter preserves active retaliation + grudge
const savedGate = gate.serialize();
const restoredGate = new CombatInitiationGate();
restoredGate.restore(savedGate);
assert.equal(restoredGate.canRetaliate('nemesis'), true);
assert.equal(restoredGate.hasRivalGrudge('Vinnie Vance'), true);

// Ending encounter closes the attack gate, while rival grudge persists peacefully until next attack
restoredGate.closeGroupGate('nemesis');
assert.equal(restoredGate.canRetaliate('nemesis'), false);
assert.equal(restoredGate.hasRivalGrudge('Vinnie Vance'), true);
console.log('PASS: CombatInitiationGate (player-initiated combat, grudge memory & save/restore)');

// Fire through the occupied car toward a police car at close range.
{
  const gate = new CombatInitiationGate();
  let crimes = 0;
  const combat = new CombatSystem(new THREE.Scene(), { colliders: [] }, null, null,
    { reportCrime: n => { crimes += n; } }, null, gate);
  const car = new Vehicle(combat.scene, 'sedan', 0, 0);
  const police = new Vehicle(combat.scene, 'police', 0, -8);
  combat.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 450);
  combat.camera.position.set(0, 3, 7);
  combat.camera.rotation.x = -Math.atan2(2.3, 15) - Math.atan(combat.sightY * Math.tan(Math.PI / 6));
  const driver = { vehicle: car, position: car.position, yaw: 1 };
  const fire = () => combat.tryAttack(driver, 0, 0.32, { vehicles: [car, police] }, { peds: [] }, null);
  fire();
  assert.equal(police.hp, 120);
  combat.cycleDriveByWeapon(1);
  const { mag, weapon } = combat.getAmmoInfo();
  assert.equal(weapon.category, 'PISTOL');
  fire();
  fire();
  assert.equal(combat.getAmmoInfo().mag, mag - 1);
  assert.equal(car.hp, 120);
  assert.equal(driver.yaw, 1);
  assert.equal(police.hp, 120 - weapon.damage);
  assert.equal(crimes, 1);
  assert.ok(gate.canRetaliate('police'));
  const aim = () => combat._aimDirection(new THREE.Vector3(0.28, 1.38, 0), 60,
    driver, { vehicles: [car, police] }, { peds: [] }, null, null);
  const beforeZoom = aim();
  combat.camera.fov = 48;
  combat.camera.updateProjectionMatrix();
  assert.ok(aim().distanceTo(beforeZoom) < 1e-6);
  combat.cycleDriveByWeapon(-1);
  assert.equal(combat.getCurrentWeapon().category, 'SMG');
  combat.cooldown = 0;
  fire();
  assert.equal(police.hp, 120 - weapon.damage - combat.getCurrentWeapon().damage);
  driver.vehicle = { isAir: true };
  combat.cooldown = 0;
  fire();
  assert.equal(crimes, 2);
  console.log('PASS: Drive-by weapon limits, ammo, cooldown, steering, damage and police response');
}

{
  const scene = new THREE.Scene();
  const combat = new CombatSystem(scene, { colliders: [] }, null, null, { reportCrime() {} });
  const player = { position: new THREE.Vector3(), cash: 0, triggerAttackAnim() {} };
  const car = new Vehicle(scene, 'sedan', 0, -42);
  const traffic = { vehicles: [car] };
  const peds = { peds: [] };
  const camera = combat.camera = new THREE.PerspectiveCamera(62, 1.6, 0.1, 450);
  camera.position.set(0, 4, 7);
  camera.rotation.x = -Math.atan2(3.3, 49) - Math.atan(SIGHT_Y * Math.tan(31 * Math.PI / 180));
  combat.cycleDriveByWeapon(1);
  const fire = () => combat.tryAttack(player, 0, 0.28, traffic, peds, null);
  // Camera sees over this wall but the shot must stop at it.
  combat.world.colliders.push({ minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -2, maxZ: -1 });
  fire();
  assert.equal(car.hp, car.maxHp);
  combat.world.colliders.length = 0;
  combat.cooldown = 0;
  fire();
  assert.equal(car.damageStage, 'dented');
  assert.equal(car.hp, car.maxHp - combat.getCurrentWeapon().damage);
  assert.equal(car.rayDistance(new THREE.Vector3(0, 2.5, 0), new THREE.Vector3(0, 0, -1), 60), null);
  console.log('PASS: On-foot long-range reticle, low cover and near misses above vehicle roof');

  const tick = dt => combat._updateVehicleDamage(dt, player, traffic, peds, null);
  car.applyDamage(999);
  tick(0.31);
  assert.equal(car.damageStage, 'smoking');
  tick(0.81);
  assert.equal(car.damageStage, 'burning');
  assert.ok(car.disabled);
  tick(2.9);
  assert.equal(car.damageStage, 'burning');
  tick(0.11);
  assert.equal(car.damageStage, 'wreck');
  assert.equal(car.mesh.children[0].material.color.getHex(), 0x151414);
  assert.ok(car.mesh.parent);
  tick(19.9);
  assert.equal(player.cash, 75);
  tick(0.11);
  assert.equal(traffic.vehicles.length, 0);
  assert.equal(car.mesh.parent, null);
  console.log('PASS: Dents, smoke, timed fire, single explosion, charred wreck and cleanup');
}

// The procedural character shirt only needs a drawing surface in Node.
{
  const context = { fillRect() {}, save() {}, translate() {}, rotate() {}, restore() {} };
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const scene = new THREE.Scene();
  const world = { colliders: [], resolveCollisions: () => false };
  const player = new Player(scene);
  const traffic = new TrafficSystem(scene, world);
  traffic.maxAmbient = 0;
  const peds = new PedestrianSystem(scene, world);
  peds.maxPeds = 0;
  const wanted = peds.wanted = new WantedSystem();
  const gate = peds.combatGate = new CombatInitiationGate();
  const combat = new CombatSystem(scene, world, null, null, wanted, null, gate);
  const car = new Vehicle(scene, 'sedan', 0, 0);
  car.driver = 'ai';
  player.position.set(-2, 0, 0);
  peds.disembark(car);
  const driver = peds.peds.at(-1);
  player.beginBoarding(car);
  for (let i = 0; i < 46; i++) {
    player.updateBoarding(1 / 60);
    peds.update(1 / 60, player, traffic, wanted, combat);
  }
  assert.ok(!driver.exit && driver.fleeTimer > 0);
  assert.equal(player.vehicle, null);
  assert.equal(car.driver, 'boarding');
  for (let i = 0; i < 60 && player.boarding; i++) player.updateBoarding(1 / 60);
  assert.equal(player.vehicle, car);
  assert.equal(car.driver, 'player');
  player.exitVehicle();
  player.position.set(0, 0, 10);
  console.log('PASS: Civilian gets out and flees before player takes control');

  const patrol = new Vehicle(scene, 'police', 0, 0);
  traffic.vehicles = [patrol];
  patrol.driver = 'police';
  wanted.level = 1;
  const tick = () => {
    traffic.update(0.05, player, wanted, 0, null, peds);
    peds.update(0.05, player, traffic, wanted, combat);
  };
  for (let i = 0; i < 60; i++) tick();
  const officers = peds.peds.filter(p => p.patrol);
  assert.equal(officers.length, 2);
  assert.equal(traffic.vehicles.length, 1);
  assert.equal(patrol.driver, null);
  assert.equal(player.health, 100);
  peds.damagePed(peds.peds.indexOf(officers[0]), 5, null, player);
  assert.ok(gate.canRetaliate('police'));
  world.colliders.push({ minX: -8, maxX: 8, minY: 0, maxY: 4, minZ: 6, maxZ: 7 });
  for (let i = 0; i < 40; i++) tick();
  assert.equal(player.health, 100);
  world.colliders.length = 0;
  for (let i = 0; i < 50; i++) tick();
  assert.ok(player.health < 100);
  wanted.toggleAvoidPolice();
  tick();
  assert.equal(peds.peds.filter(p => p.patrol).length, 0);
  delete globalThis.document;
  console.log('PASS: Patrol pair dismounts, respects cover and retaliation gate, stops on police toggle');
}

{
  const scene = new THREE.Scene();
  const world = { resolveCollisions: () => false, getSupportHeight: () => 0 };
  const a = new Vehicle(scene, 'sedan', 0, 0);
  const b = new Vehicle(scene, 'sedan', 0, 4, Math.PI);
  a.speed = b.speed = 12;
  assert.ok(resolveVehiclePair(a, b, world) > 23);
  assert.ok(a.speed < 0 && b.speed < 0);
  const rebound = a.speed;
  b.position.z -= 0.1;
  assert.equal(resolveVehiclePair(a, b, world), 0);
  assert.equal(a.speed, rebound);
  b.yaw = 0;
  b.position.set(0, 0, 4);
  a.position.set(0, 0, 0);
  a.speed = 18;
  b.speed = 0;
  resolveVehiclePair(a, b, world);
  assert.ok(b.speed > a.speed && a.speed > 0);
  assert.ok(Math.abs(a.speed + b.speed - 18) < 1e-6);
  b.position.set(3, 0, 0);
  a.position.set(0, 0, 0);
  a.yaw = Math.PI / 2;
  a.speed = 15;
  b.speed = 7;
  resolveVehiclePair(a, b, world);
  assert.ok(b.slide > 5 && Math.abs(b.speed - 7) < 1e-6);
  b._integrateMovement(1 / 60, world);
  assert.ok(b.position.x > 3 && b.position.z > 0);
  b.slide = 5;
  b._integrateMovement(1 / 60, { ...world, resolveCollisions(pos) { pos.x -= 0.05; return true; } });
  assert.ok(b.slide <= 0 && b.speed > 6.9);
  console.log('PASS: Head-on rebound, separation, momentum transfer, side impacts and wall glancing');

  const traffic = new TrafficSystem(scene, world);
  traffic.maxAmbient = 0;
  const ai = new Vehicle(scene, 'sedan', 3.1, 35);
  ai.driver = 'ai';
  const parked = new Vehicle(scene, 'sedan', 3.1, 44);
  traffic.vehicles = [ai, parked];
  const bystander = { position: new THREE.Vector3(25, 0, 50) };
  const wanted = new WantedSystem();
  for (let i = 0; i < 300; i++) traffic.update(1 / 60, bystander, wanted, 0);
  assert.ok(ai.position.z > 49 && ai.speed > 1, 'AI must pass a stationary obstruction');
  console.log('PASS: Traffic resumes after encountering a stationary car');

  for (const speed of [5, 18]) {
    const car = new Vehicle(scene, 'sedan', 0, 0);
    car.speed = speed;
    const mesh = new THREE.Group();
    const rig = Object.fromEntries(['leftArmPivot','rightArmPivot','leftLegPivot','rightLegPivot']
      .map(name => [name, new THREE.Group()]));
    const actor = { mesh, rig, position: mesh.position, hp: 70 };
    actor.position.z = car.spec.length / 2 + 0.1;
    assert.ok(hitByVehicle(actor, car, world) > 0);
    assert.equal(actor.impact.hard, speed >= 8);
    assert.equal(hitByVehicle(actor, car, world), 0);
    for (let i = 0; i < 12; i++) updateImpact(actor, 1 / 60, world);
    assert.ok(actor.mesh.rotation.x < -0.2);
    for (let i = 0; actor.impact && i < 100; i++) updateImpact(actor, 1 / 60, world);
    assert.ok(!actor.impact && Math.abs(actor.mesh.rotation.x) < 0.001);
    assert.ok(actor.position.x > car.spec.width / 2);
  }
  console.log('PASS: Pedestrian stagger, knockdown, single impact and recovery');
}
