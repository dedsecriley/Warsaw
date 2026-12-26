# Implementation Roadmap — Warsaw

- **Phase 1 (Complete):** Repository audit, archive inventory, compatibility matrix, and performance budget.
- **Phase 2 (Active):** Universal `AssetManager` (`src/systems/AssetManager.js`), `asset-registry.json`, extracted `.gltf`/`.fbx` models in `assets/models/`, offline Blender `.blend` → `.glb` script, and live **Asset Browser** inside the Developer Dashboard (`F9`).
- **Phase 3 (Active):** Fixed-timestep physics accumulator (`1/60s`) with render interpolation, ACES Filmic tone mapping, PBR presets (`Low`, `Medium`, `High`, `Ultra`, `Cinematic`, `Custom`), and `UnrealBloomPass` / `SMAAPass`.
- **Phase 4 (Active):** Modular body-part injury system (`InjurySystem.js`: `head`, `torso`, `arms`, `hands`, `legs`, `feet`, status states & limping), configurable blood/gore settings (`disabled`, `reduced`, `standard`, `cinematic`) with pooled decals, and event-driven Character Audio reactions.
- **Phase 5–7 (Integrated):** 28 weapons/gadgets, 5 vehicle classes, Costa Rica open-world route, Mission 01, Arena Duel Mode, and hidden discoveries.
- **Phase 8–9 (Active):** Automated test suite (`tests/run_tests.mjs`), performance profiler in Dev Dashboard, and final GitHub/Vercel release.
