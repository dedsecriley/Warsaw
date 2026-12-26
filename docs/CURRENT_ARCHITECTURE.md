# Current Architecture Audit — Warsaw

## 1. Engine, Runtime & Dependencies
- **Rendering Engine:** Three.js `v0.188.0` (WebGL2, ES Modules via `<script type="importmap">` in `index.html`, vendored at `vendor/three.module.js` and `vendor/three.core.js`).
- **Languages:** Vanilla JavaScript (ES2022 Modules), HTML5, CSS3.
- **Server & Hosting:** Node.js `v26.13.1` static server (`server.mjs`), deployed on GitHub Pages and Vercel (`warsaw-nu.vercel.app`).
- **Available Three.js Loaders (installed in `node_modules/three/examples/jsm/`):**
  - Models: `GLTFLoader`, `FBXLoader`, `OBJLoader`, `MTLLoader`, `USDLoader`, `BVHLoader`.
  - Textures/Env: `KTX2Loader`, `DDSLoader`, `RGBELoader`, `HDRLoader`.
  - Post-Processing: `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `SMAAPass`, `FXAAPass`, `BokehPass`, `OutputPass`.

## 2. Existing Gameplay & World Systems (`src/`)
| Module | Responsibility | Status |
| :--- | :--- | :--- |
| `src/main.js` | Main loop, input bindings, camera rig, discovery checks | Working |
| `src/world/CostaRicaWorld.js` | Puerto Solís, Market, Sendero Verde, Río Claro, Mangroves, Highlands, Casa Segura, rain, destructibles, discoveries | Working |
| `src/world/WorldGrid.js` | Legacy 7×7 grid city (superseded by `CostaRicaWorld.js`, retained for reference) | Legacy |
| `src/entities/Player.js` | Articulated toon character (`Wilhelm`), 3D rooftop/support physics, dodge roll, melee/gun poses | Working |
| `src/entities/Vehicle.js` | Cars, sports, muscle, taxi, motorcycle, truck, tank, police, helicopter, prop plane, jet, boat, ship | Working |
| `src/systems/CombatSystem.js` | 28 weapons/gadgets (hand combat, melee, pistols, SMGs, shotguns, rifles, scoped sniper, frag, molotov, C4, RPG) | Working |
| `src/systems/ArenaDuelSystem.js` | Side-on 2.5D fighting mode, frame data, input buffer, counters, throws, finishers, reduced-gore toggle | Working |
| `src/systems/MartialArtsRoster.js` | 4 martial arts styles (`Flowing Crane`, `Iron Tide`, `Boa Lock`, `Viper Tempo`) & named opponents | Working |
| `src/systems/PedestrianSystem.js` | Striped Costa Rica locals, context-aware conversations (`E`), panic/flee AI | Working |
| `src/systems/TrafficSystem.js` | Road, water & air vehicle spawning, mass-weighted collision momentum | Working |
| `src/systems/WantedSystem.js` | 1–5 star wanted level, Stealth/Avoid Police (`P`), Bribe (`B`) | Working |
| `src/systems/MissionSystem.js` | Mission 01 (Prologue, route, safehouse inspection, 2-wave 6-goon attack, Crew Leader duel, Epilogue) | Working |
| `src/systems/AudioEngine.js` | Web Audio engine synths, 3-station radio, rain/forest ambience, Kenney `.ogg` SFX | Working |
| `src/systems/SaveSystem.js` | `localStorage` checkpoint persistence (player, mission, discoveries, inventory) | Working |
| `src/ui/HUD.js` | Exploration HUD, minimap, sniper scope, cutscene overlay, Arena Duel HUD | Working |

## 3. Engine Migration Evaluation (Godot / Unreal / Unity vs. Three.js)
- **Godot / Unreal / Unity:** Neither Godot nor Unreal is installed on this host, and migrating away from Three.js would break the instant zero-install web deployment on Vercel (`warsaw-nu.vercel.app`) and GitHub Pages.
- **Decision:** Keep and upgrade the **Three.js WebGL2** engine incrementally—leveraging its built-in `EffectComposer` post-processing, `GLTFLoader`/`FBXLoader`/`OBJLoader`, ACES Filmic tone mapping, fixed-timestep physics accumulator, and **Blender 5.3** (installed locally) for offline `.blend` → `.glb` conversion.
