# Offline Blender 5.x batch converter: .blend -> .glb without modifying source files
# Usage: "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blend_to_glb.py -- <input_dir> <output_dir>
import sys
import os
import bpy

argv = sys.argv
if "--" in argv:
    args = argv[argv.index("--") + 1:]
else:
    args = []

if len(args) < 2:
    print("Usage: blender --background --python blend_to_glb.py -- <input_dir> <output_dir>")
    sys.exit(1)

in_dir, out_dir = args[0], args[1]
os.makedirs(out_dir, exist_ok=True)

for root, _, files in os.walk(in_dir):
    for f in files:
        if f.lower().endswith(".blend"):
            src = os.path.join(root, f)
            dst = os.path.join(out_dir, os.path.splitext(f)[0] + ".glb")
            bpy.ops.wm.open_mainfile(filepath=src)
            bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_apply=True)
            print("Exported:", dst)
