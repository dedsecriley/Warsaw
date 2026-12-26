# Warsaw UE5 Migration Status & Environment Blockers

## Verified Host Environment Check (2026-12-26)
- **GPU:** NVIDIA GeForce RTX 5050 Laptop GPU (`8151 MiB` VRAM)
- **Unreal Engine 5 (`UE_5.x`):** **NOT INSTALLED** (`C:\Program Files\Epic Games\` contains only `GTAV`, `MortalKombat1`, and `RedDeadRedemption2`).
- **Visual Studio 2022 / MSVC (`cl.exe`, `msbuild.exe`):** **NOT INSTALLED**.

Because neither Unreal Engine 5 nor the MSVC C++ compiler is installed on this machine, a compiled/runnable UE5 binary cannot be built or launched locally yet.

## What Is Ready Now
1. **Original Playable Build Preserved & Upgraded (`http://127.0.0.1:3000/`):**
   - Shared **Player-Initiated Combat Gate** (`src/systems/CombatInitiationGate.js`) is implemented, wired into Mission 01 (`safehouse_crew` armed standoff), Nemesis rivals (persistent grudge memory with closed gate on new encounters), and Police duels, and persisted in `SaveSystem.js`.
   - Verified 3D rigged Wilhelm (`Character_Soldier.gltf`) with clean hand-gripped weapon switching (`Fists`, `9mm Pistol`, `Scoped Sniper`, etc.), solid 3D colliders, reactive traffic, and PBR Costa Rica streets.
2. **Parallel UE5 C++ Project Scaffold (`WarsawUE5/`):**
   - `WarsawUE5.uproject`, `WarsawUE5.Build.cs`, `WarsawUE5.Target.cs`, `WarsawUE5Editor.Target.cs`
   - `UCombatInitiationGateSubsystem` (`Public/CombatInitiationGateSubsystem.h`, `Private/CombatInitiationGateSubsystem.cpp`)
   - `AWilhelmCharacter` (`Public/WilhelmCharacter.h`, `Private/WilhelmCharacter.cpp`) with `EWeaponGripProfile`, `hand_r_weapon_socket`, and `LeftHandIKAlpha`.

## Pending Migration Steps (Once UE5 + VS 2022 Are Installed)
1. Install **Unreal Engine 5.4+** via Epic Games Launcher and **Visual Studio 2022** with the *Game development with C++* workload.
2. Right-click `WarsawUE5/WarsawUE5.uproject` → **Generate Visual Studio project files**, build in Visual Studio, and open in Unreal Editor.
3. Import `assets/models/characters/*.gltf`, `assets/models/vehicles/*.glb`, `assets/models/furniture/*.glb`, `assets/models/buildings/*.fbx`, `assets/models/weapons/*.fbx`, and `assets/sounds/OGG/*.ogg` into `WarsawUE5/Content/`, bind `AWilhelmCharacter` in an Animation Blueprint (`ABP_Wilhelm`), and author the Puerto Solís neighborhood & Level Sequence cutscenes.
