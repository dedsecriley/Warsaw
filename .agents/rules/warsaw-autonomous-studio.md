---
trigger: always_on
---

# Warsaw Autonomous Godot Studio Rule

All work on Warsaw (`WarsawGodot4/`) must follow the persistent studio mandate in root `AGENTS.md` and the `warsaw-autonomous-godot` workflow skill:

1. **Autonomous Asset Pipeline:** Reuse existing assets first → public CC0/MIT/CC-BY libraries → Blender 5.3 background procedural generation (`WarsawGodot4/tools/blender_process_asset.py`) → temporary substitutes only as last resort (and always logged in `WarsawGodot4/TEMPORARY_ASSETS.md`). Never halt because an asset is missing; never purchase, create accounts, or extract proprietary game assets.
2. **Asset Registry & Import Gate:** Every added/generated asset must be registered in `WarsawGodot4/ASSET_REGISTRY.json` with license, category, scale/collision/LOD status, and verified with Godot 4.8 `--headless --import`.
3. **Player-Initiated Combat Invariant:** Wilhelm must initiate every combat encounter. Route all NPC offensive retaliation through `CombatInitiationGate`.
4. **No Unverified Claims:** Run `node WarsawGodot4/tools/verify_pipeline.mjs` (or Godot 4.8 headless tests + soak benchmark) before reporting completion. Report actual measured metrics and never label placeholder primitives as realistic final assets.
5. **Preserve Existing Builds:** Keep `WarsawGodot4/` playable at all times and preserve the legacy web build in `src/`/`index.html`.
6. **Gameplay Capture + Commit & Push Every Verified Step:** Before committing and pushing any verified milestone, render and show a fresh Godot 4.8 Forward+ gameplay capture, then commit and push to `origin/main` before moving to the next phase.
