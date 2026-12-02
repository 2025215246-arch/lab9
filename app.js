import bpy
import os

# --- 1. CONFIGURATION ---
IMAGE_PATH = ""C:\Users\STUDENT\Downloads\41wU23xCiAL._UXNaN_FMjpg_QL85_.jpg""  # Path to your 2D grayscale/heightmap image
DISPLACEMENT_STRENGTH = 1.5               # Height multiplier
SUBDIVISION_LEVELS = 6                    # Detail level (higher = more detailed)
OUTPUT_GLTF_PATH = "C:/path/to/your/model.gltf"  # Output file for WebAR

# --- 2. CLEANUP SCENE ---
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(confirm=False)

# --- 3. CREATE BASE PLANE ---
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0))
plane = bpy.context.active_object
plane.name = "3D_Image_Mesh"

# --- 4. SUBDIVIDE PLANE ---
# Add Subdivision Surface modifier to create fine grid detail
subsurf_mod = plane.modifiers.new(name="Subsurf", type='SUBSURF')
subsurf_mod.subdivision_type = 'SIMPLE'
subsurf_mod.levels = SUBDIVISION_LEVELS
subsurf_mod.render_levels = SUBDIVISION_LEVELS

# --- 5. CREATE IMAGE TEXTURE FOR DISPLACEMENT ---
if os.path.exists(IMAGE_PATH):
    img = bpy.data.images.load(IMAGE_PATH)
    
    # Create texture resource
    disp_tex = bpy.data.textures.new("DisplaceTexture", type='IMAGE')
    disp_tex.image = img
    
    # --- 6. APPLY DISPLACE MODIFIER ---
    displace_mod = plane.modifiers.new(name="Displace", type='DISPLACE')
    displace_mod.texture = disp_tex
    displace_mod.strength = DISPLACEMENT_STRENGTH
    displace_mod.mid_level = 0.0
    
    # Apply Base Material with the Image
    mat = bpy.data.materials.new(name="ImageMaterial")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    tex_node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    mat.node_tree.links.new(bsdf.inputs['Base Color'], tex_node.outputs['Color'])
    plane.data.materials.append(mat)
    
    # --- 7. APPLY MODIFIERS & EXPORT GLTF/GLB ---
    bpy.ops.object.modifier_apply(modifier="Subsurf")
    bpy.ops.object.modifier_apply(modifier="Displace")
    
    # Export as glTF/GLB (Standard 3D format for WebAR)
    bpy.ops.export_scene.gltf(
        filepath=OUTPUT_GLTF_PATH,
        export_format='GLTF_EMBEDDED'
    )
    print(f"Success: Exported 3D model to {OUTPUT_GLTF_PATH}")
else:
    print(f"Error: Image not found at {IMAGE_PATH}")