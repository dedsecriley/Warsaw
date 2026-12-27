---
name: warsaw-autonomous-godot
description: >-
  Autonomous Godot 4.8 game development studio workflow for Warsaw (Puerto Solis).
  Covers autonomous asset acquisition, Blender 5.3 background GLB/LOD/collision
  processing, ASSET_REGISTRY.json registration, temporary asset tracking, and
  Godot 4.8 headless testing, profiling, and screenshot verification.
---

# Warsaw Autonomous Godot Development Workflow

Follow this runbook for every development phase of `WarsawGodot4/`.

## 1. Asset Acquisition & Processing Loop

1. **Check existing inventory first:** Inspect `WarsawGodot4/ASSET_REGISTRY.json` and `WarsawGodot4/assets/`.
2. **Acquire or generate missing assets:**
   - Public CC0 / MIT / CC-BY sources via permitted HTTP interfaces (record exact source URL and license).
   - Procedural 3D generation or conversion via Blender 5.3 in background mode:
     ```powershell
     & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "WarsawGodot4/tools/blender_process_asset.py" -- "<input_file>" "<output.glb>"
     ```
   - If a temporary procedural substitute is used, append it to `WarsawGodot4/TEMPORARY_ASSETS.md` with its target replacement phase.
3. **Import into Godot 4.8:**
   ```powershell
   & "C:\Users\comet\Downloads\Godot_v4.8-stable_win64.exe\Godot_v4.8-stable_win64_console.exe" --headless --path "WarsawGodot4" --import
   ```
4. **Update `WarsawGodot4/ASSET_REGISTRY.json`** with path, category, source, license, polygon count, collision status, LOD availability, and `importStatus: "imported_ok"`.

## 2. Coding & Architecture Standards

- Use **typed GDScript** by default; prefer `preload(...)` over relying on unrefreshed global `class_name` caches so `--script` headless tests compile cleanly on fresh checkouts.
- Keep **Jolt Physics** (`physics/3d/physics_engine="Jolt Physics"`) and the 8 named collision layers (`world_static`, `player`, `npc`, `vehicle`, `dynamic_prop`, `water`, `interactable`, `ragdoll`).
- Enforce **Wilhelm-initiated combat** via `/root/CombatInitiationGate` on all hostile groups (police, rivals, safehouse crew, reinforcements).
- Keep the default gameplay HUD clean; controls live in Settings (`H`) and diagnostics live behind `F3`.

## 3. Mandatory Verification Gate

Before marking any phase or feature complete, run the unified pipeline verifier:

```powershell
node WarsawGodot4/tools/verify_pipeline.mjs
```

Or run the individual Godot 4.8 commands directly:

```powershell
# Unit & integration tests (must exit 0 with 0 errors and 0 leaks)
& "C:\Users\comet\Downloads\Godot_v4.8-stable_win64.exe\Godot_v4.8-stable_win64_console.exe" --headless --path "WarsawGodot4" --script "res://scripts/tests/run_godot_tests.gd"

# Jolt Physics soak benchmark (records avg/peak frame ms and static memory)
& "C:\Users\comet\Downloads\Godot_v4.8-stable_win64.exe\Godot_v4.8-stable_win64_console.exe" --headless --path "WarsawGodot4" --script "res://scripts/tests/run_soak_test.gd"

# Visual screenshot capture (non-headless, saves PNG to user:// or specified path)
& "C:\Users\comet\Downloads\Godot_v4.8-stable_win64.exe\Godot_v4.8-stable_win64.exe" --path "WarsawGodot4" --script "res://scripts/tools/capture_screenshot.gd"
```

Never report a task complete if any script error, parse error, assertion failure, or ObjectDB leak appears.

## 4. Gameplay Capture, Commit & Push Gate

Once `node WarsawGodot4/tools/verify_pipeline.mjs` passes with 0 errors and 0 leaks, always:
1. Render and inspect a fresh Godot 4.8 Forward+ gameplay screenshot (`res://captures/`), and show it to the user.
2. Stage, commit, and push the verified milestone to `origin/main` before starting the next phase.
