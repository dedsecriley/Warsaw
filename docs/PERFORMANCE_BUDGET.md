# Performance Budget — Warsaw

## Target Reference Hardware
- **PC Target:** 60 FPS @ 1080p (12 GB VRAM reference GPU).
- **Mobile Target:** 30 FPS (Mid-range) / 60 FPS (High-end) via scalable quality presets (`Low` / `Medium`).

## Per-Frame & Memory Budgets
| Subsystem | Desktop Budget (High/Ultra) | Mobile Budget (Low/Medium) | Enforcement Mechanism |
| :--- | :--- | :--- | :--- |
| **Draw Calls** | ≤ 250 | ≤ 100 | Instanced road markings, pooled particles, chunked visibility |
| **Shadow Map** | `2048×2048` PCFSoft | `512×512` / `1024×1024` | Quality preset scaling in `GraphicsManager` |
| **Pixel Ratio** | `Math.min(dpr, 2)` | `1.0` | Dynamic preset scaling |
| **Active Particles** | ≤ 300 | ≤ 80 | Pooled particle arrays & cap |
| **Ground Decals (Blood/Scorch)** | ≤ 48 pooled | ≤ 16 pooled | FIFO ring buffer with distance culling |
| **Physics Step** | Fixed `16.67ms` (`60 Hz`), max 4 substeps | Fixed `16.67ms`, max 2 substeps | Fixed-timestep accumulator in `main.js` |
| **Asset Memory** | ≤ 512 MB | ≤ 180 MB | Lazy on-demand model loading + `AssetManager` memory tracking |
