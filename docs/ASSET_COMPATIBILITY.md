# Asset Compatibility & Pipeline Report

## 1. Format Compatibility Matrix (Three.js v0.188.0)
| Format | Runtime Support | Offline Pipeline | Notes |
| :--- | :--- | :--- | :--- |
| `.gltf` / `.glb` | Native (`GLTFLoader`) | Primary runtime target | Fastest parse, preserves PBR materials & animations |
| `.fbx` | Native (`FBXLoader`) | Supported directly or convert to `.glb` | Used for 55 Weapons & 9 Buildings in `assets/models/` |
| `.obj` / `.mtl` | Native (`OBJLoader` + `MTLLoader`) | Supported | Static meshes |
| `.blend` | Not loaded at runtime | **Blender 5.3** (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`) headless export to `.glb` | `scripts/blend_to_glb.py` converts `.blend` → `.glb` without modifying originals |
| `.ogg` | Native (`AudioContext.decodeAudioData`) | Ready | Kenney SFX (`CC0`) verified HTTP 200 |
| `.sfk` | SoundForge peak cache | Excluded via `.gitignore` | Non-runtime editor metadata |

## 2. Automated Validation Rules
- **Coordinate System & Scale:** Y-up right-handed meters; bounding box normalized per category (`character ~1.8m`, `weapon ~0.4–1.2m`, `vehicle ~4.5m`).
- **Pivot & Grounding:** Bottom-center pivot computed via `THREE.Box3` so models sit flush on `y = 0`.
- **Missing Texture / Broken Model Guard:** `AssetManager` catches load/parse errors and falls back cleanly to procedural geometry without crashing the frame loop.
- **License Tracking:** Every registered asset records `license`, `attribution`, `memoryKB`, `polyCount`, and `platformCompatibility`.
