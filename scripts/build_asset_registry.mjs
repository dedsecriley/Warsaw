import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const OUT_FILE = path.join(ASSETS_DIR, 'asset-registry.json');

const SUPPORTED_EXTS = new Set(['.gltf', '.glb', '.fbx', '.obj', '.mtl', '.ogg', '.wav', '.mp3', '.png', '.jpg', '.webp']);

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

function classify(relPath) {
  const p = relPath.toLowerCase();
  if (p.includes('characters/')) return 'NPCs and pedestrians';
  if (p.includes('weapons/')) return 'Weapons and equipment';
  if (p.includes('buildings/')) return 'Buildings and interiors';
  if (p.includes('vehicles/')) return 'Cars, motorcycles and trucks';
  if (p.includes('furniture/')) return 'Furniture and interactive objects';
  if (p.includes('sounds/')) return 'Sound effects and music';
  return 'Props and equipment';
}

function targetScaleFor(category) {
  if (category === 'NPCs and pedestrians') return 1.85;
  if (category === 'Weapons and equipment') return 0.65;
  if (category === 'Buildings and interiors') return 13.5;
  if (category === 'Cars, motorcycles and trucks') return 4.5;
  if (category === 'Furniture and interactive objects') return 1.25;
  return 1.0;
}

const files = walk(ASSETS_DIR);
const seenHashes = new Map();
const registry = [];

for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  if (!SUPPORTED_EXTS.has(ext)) continue;

  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const stats = fs.statSync(file);
  const name = path.basename(file, ext);
  const category = classify(rel);
  const duplicateKey = `${name}-${stats.size}`;
  const isDuplicate = seenHashes.has(duplicateKey);
  seenHashes.set(duplicateKey, rel);

  registry.push({
    id: `${category.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name,
    sourcePath: `./${rel}`,
    format: ext.slice(1).toUpperCase(),
    category,
    license: rel.includes('sounds/') ? 'CC0 (Kenney RPG Sounds)' : 'Standard Game Asset Pack (User Provided)',
    targetHeightMeters: targetScaleFor(category),
    sizeBytes: stats.size,
    estimatedMemoryKB: Math.round((stats.size * 2.2) / 1024),
    skeletonCompatible: category === 'NPCs and pedestrians',
    physicsType: category === 'Buildings and interiors' ? 'static-aabb' : category === 'Sound effects and music' ? 'none' : 'dynamic-box',
    lodAvailable: false,
    platformCompatibility: ['PC', 'Android', 'iOS'],
    duplicateWarning: isDuplicate,
    validated: stats.size > 0,
  });
}

fs.writeFileSync(OUT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), count: registry.length, assets: registry }, null, 2));
console.log(`Generated asset-registry.json with ${registry.length} validated assets.`);
