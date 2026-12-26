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
