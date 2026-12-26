# Asset Discovery & License Verification Report — Warsaw

## 1. Host Hardware & Engine Assessment
- **Verified Host GPU:** NVIDIA GeForce RTX 5050 Laptop GPU (`8151 MiB` / ~8 GB VRAM).
- **Installed 3D Pipeline Tools:** Blender `5.3` (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`), Node.js `v26.13.1`, Three.js `v0.188.0`.
- **Engine Decision:** Retain **Three.js WebGL2** for zero-install web & Vercel/GitHub Pages deployment, while replacing primitive placeholder geometry with real rigged 43-bone `.gltf` characters, converted `.glb` vehicles & interior furniture, and `.fbx` buildings & weapons. (Migrating to Unreal Engine 5 or Godot would require a destructive rewrite and lose instant browser playability; documented here per Section 2.)

## 2. Verified Legally Reusable External Sources (Researched)
| Source | Content Types | License | Commercial Use | Redistribution / Auth Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Poly Haven** (`polyhaven.com`) | PBR Textures (1K–8K), 3D Models, HDRIs | **CC0 1.0** | Yes | No attribution required; safe to bundle in builds |
| **ambientCG** (`ambientcg.com`) | PBR Materials (Albedo/Normal/Roughness/AO), HDRIs | **CC0 1.0** | Yes | No attribution required; safe to bundle |
| **Quaternius** (`quaternius.com`) | Rigged/Animated Characters, Vehicles, Buildings, Nature | **CC0 1.0** | Yes | Matches our existing 43-bone `CharacterArmature` `.gltf` & `.fbx` style |
| **Kenney** (`kenney.nl`) | 3D Modular Kits, Audio SFX, UI | **CC0 1.0** | Yes | RPG Sounds (`.ogg`) already integrated (`assets/sounds/OGG/`) |
| **CMU MoCap Database** | 2,500+ Human Motion Capture sequences (ASF/AMC/BVH) | Free / Open Research | Yes (in games) | Cannot resell raw/converted files standalone; credit CMU Graphics Lab; requires Blender bone retargeting |
| **Adobe Mixamo** (`mixamo.com`) | Rigged Characters & MoCap Animations (FBX) | Adobe Royalty-Free | Yes (in games) | Requires Adobe account sign-in (not bypassed); cannot redistribute standalone |

## 3. Locally Validated & Integrated Production Assets (`assets/`)
- **Rigged 43-Bone Animated Characters (`assets/models/characters/`):** `Character_Soldier.gltf` (20,725 tris), `Character_Enemy.gltf` (19,491 tris), `Character_Hazmat.gltf` (20,359 tris) — each includes **17 embedded animations** (`Idle`, `Walk`, `Run`, `Jump`, `Jump_Idle`, `Jump_Land`, `Duck`, `Punch`, `HitReact`, `Death`, `Idle_Shoot`, `Walk_Shoot`, `Run_Gun`, `Run_Shoot`, `Wave`, `Yes`, `No`).
- **Converted 3D Vehicles (`assets/models/vehicles/` via Blender 5.3):** `SportsCar.glb`, `SportsCar2.glb`, `SUV.glb`, `Taxi.glb`, `Cop.glb`, `NormalCar1.glb`, `NormalCar2.glb`.
- **Converted 3D Safehouse Furniture (`assets/models/furniture/` via Blender 5.3):** 20 interior props (`Table.glb`, `Sofa2.glb`, `Sofa3.glb`, `Stool.glb`, `ShortCloset.glb`, etc.).
- **3D Buildings (`assets/models/buildings/`):** 9 `.fbx` architectural models (`Building1-4`, `House1-2`).
- **3D Weapons (`assets/models/weapons/`):** 55 `.fbx` firearms & attachments.
- **Audio SFX (`assets/sounds/OGG/`):** 51 CC0 `.ogg` sound effects (Kenney RPG Sounds).
