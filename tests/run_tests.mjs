import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { FIGHT_STYLES, STYLE_ORDER, NAMED_OPPONENTS } from '../src/systems/MartialArtsRoster.js';
import { SaveSystem } from '../src/systems/SaveSystem.js';
import { GRAPHICS_PRESETS } from '../src/systems/GraphicsManager.js';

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
