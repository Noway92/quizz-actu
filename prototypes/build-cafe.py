import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = random.Random(42)

def make_img_tex(name, w, h, fn):
    img = bpy.data.images.new(name, width=w, height=h, alpha=False)
    buf = [0.0] * (w * h * 4)
    for y in range(h):
        v = y / (h - 1)
        for x in range(w):
            u = x / (w - 1)
            r, g, b = fn(u, v, x, y)
            idx = (y * w + x) * 4
            buf[idx] = r
            buf[idx + 1] = g
            buf[idx + 2] = b
            buf[idx + 3] = 1.0
    img.pixels.foreach_set(buf)
    img.pack()
    return img

def make_mat(name, color=(0.8, 0.8, 0.8), roughness=0.5, metallic=0.0, coat=0.0, img=None, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else None
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if img is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    return mat

def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for p in obj.data.polygons:
        p.use_smooth = True

def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels

# --- PROCEDURAL PACKED TEXTURES (export cleanly inside GLB!) ---
img_marble = make_img_tex("TexMarble", 256, 256, lambda u, v, x, y: (
    lambda vein: (0.94 - vein*0.18, 0.92 - vein*0.18, 0.89 - vein*0.17)
)(max(0.0, 1.0 - abs(math.sin((u*3.2 + v*1.7 + 0.35*math.sin(v*9.0 + u*4.0)) * math.pi)) * 8.0) * 0.55
  + max(0.0, 1.0 - abs(math.sin((u*5.0 - v*2.6 + 0.25*math.cos(u*11.0)) * math.pi)) * 12.0) * 0.35))

img_floor = make_img_tex("TexFloor", 256, 256, lambda u, v, x, y: (
    (0.76, 0.70, 0.61) if ((int(u*4) + int(v*4)) % 2 == 0) else (0.16, 0.14, 0.13)
))

img_rattan = make_img_tex("TexRattan", 128, 128, lambda u, v, x, y: (
    (0.76, 0.60, 0.38) if ((int(u*16) + int(v*16)) % 2 == 0) else
    ((0.52, 0.12, 0.16) if (int(u*8) % 4 == 0 and int(v*8) % 4 == 0) else (0.64, 0.48, 0.28))
))

img_awning = make_img_tex("TexAwning", 256, 128, lambda u, v, x, y: (
    (0.46, 0.08, 0.12) if (int(u*10) % 2 == 0) else (0.95, 0.91, 0.83)
))

img_stone = make_img_tex("TexStone", 256, 256, lambda u, v, x, y: (
    (0.68, 0.62, 0.52) if (y % 42 < 2 or (x + (y // 42) * 32) % 85 < 2) else (0.83, 0.77, 0.66)
))

# Materials
mat_marble   = make_mat("TableMarble", img=img_marble, roughness=0.22, coat=0.35)
mat_brass    = make_mat("TableBrass",  (0.84, 0.66, 0.26), roughness=0.22, metallic=0.88)
mat_iron     = make_mat("CastIron",    (0.08, 0.09, 0.10), roughness=0.45, metallic=0.72)
mat_floor    = make_mat("BistroFloor", img=img_floor, roughness=0.65)
mat_stone    = make_mat("Haussmann",   img=img_stone, roughness=0.85)
mat_wood_grn = make_mat("BistroGreen", (0.09, 0.20, 0.15), roughness=0.42, coat=0.2)
mat_wood_brk = make_mat("Bentwood",    (0.20, 0.11, 0.07), roughness=0.40, coat=0.25)
mat_rattan   = make_mat("Rattan",      img=img_rattan, roughness=0.72)
mat_awning   = make_mat("Awning",      img=img_awning, roughness=0.82)
mat_glass_wm = make_mat("WarmWindow",  (1.0, 0.82, 0.52), roughness=0.15, emission=(1.0, 0.74, 0.36), emission_strength=0.65)
mat_porc     = make_mat("Porcelain",   (0.97, 0.96, 0.94), roughness=0.12, coat=0.75)
mat_coffee   = make_mat("Espresso",    (0.11, 0.05, 0.02), roughness=0.10, coat=0.6)
mat_crema    = make_mat("Crema",       (0.58, 0.36, 0.16), roughness=0.35)
mat_silver   = make_mat("Silver",      (0.86, 0.87, 0.89), roughness=0.18, metallic=0.92)
mat_croiss1  = make_mat("Croissant",   (0.78, 0.44, 0.14), roughness=0.58)
mat_croiss2  = make_mat("CroissantDk", (0.55, 0.26, 0.07), roughness=0.52)
mat_water    = make_mat("GlassCup",    (0.88, 0.94, 0.97), roughness=0.06, coat=0.9, alpha=0.35)
mat_paper_sd = make_mat("PaperEdge",   (0.85, 0.81, 0.72), roughness=0.92)
mat_news_top = make_mat("NewspaperTop",(0.94, 0.91, 0.84), roughness=0.88)

# ============================================================================
# 1. PARISIAN BISTRO TABLE (tabletop surface at Blender Z = 0 -> Three.js Y = 0)
# ============================================================================
# Marble tabletop with beveled edge
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.55, depth=0.065, location=(0, 0, -0.0325))
top = bpy.context.active_object
top.name = "TableTop"
top.data.materials.append(mat_marble)
set_smooth(top)

# Molded brass rim around tabletop
bpy.ops.mesh.primitive_torus_add(major_radius=1.56, minor_radius=0.042, major_segments=56, minor_segments=14, location=(0, 0, -0.032))
rim = bpy.context.active_object
rim.name = "BrassRim"
rim.data.materials.append(mat_brass)
set_smooth(rim)

# Ornate turned cast-iron pedestal (lathed via bmesh.ops.spin)
bm = bmesh.new()
profile = [
    (0.28, 0, -0.07), (0.14, 0, -0.14), (0.10, 0, -0.30),
    (0.16, 0, -0.46), (0.09, 0, -0.60), (0.11, 0, -1.15),
    (0.18, 0, -1.35), (0.24, 0, -1.65), (0.34, 0, -1.85), (0.10, 0, -1.92)
]
verts = [bm.verts.new(p) for p in profile]
edges = [bm.edges.new((verts[i], verts[i+1])) for i in range(len(verts)-1)]
bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=24)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
ped_mesh = bpy.data.meshes.new("PedestalMesh")
bm.to_mesh(ped_mesh)
bm.free()
ped = bpy.data.objects.new("TablePedestal", ped_mesh)
scene.collection.objects.link(ped)
ped.data.materials.append(mat_iron)
set_smooth(ped)

# 3 scrolled iron bistro feet
for i in range(3):
    ang = i * (math.tau / 3) + 0.4
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(math.cos(ang)*0.48, math.sin(ang)*0.48, -1.92))
    leg = bpy.context.active_object
    leg.name = f"TableLeg_{i}"
    leg.scale = (0.72, 0.11, 0.11)
    leg.rotation_euler = (0, 0.16, ang)
    leg.data.materials.append(mat_iron)
    add_subsurf(leg, 1)
    set_smooth(leg)

# ============================================================================
# 2. REALISTIC WAVY MULTI-SHEET PAPER NEWSPAPER ON TABLE
#    Material "NewspaperTop" is cleanly UV-mapped [0..1] for Three.js dynamic CanvasTexture!
# ============================================================================
# Newspaper rests at Blender (X=-0.06, Y=-0.18, Z=0.002) -> Three.js (X=-0.06, Y=0.002, Z=+0.18)
NEWS_X, NEWS_Y = -0.06, -0.32
NEWS_W, NEWS_H = 1.38, 1.60

# 4 slightly offset paper sheets underneath for real stacked newsprint feel
for s in range(4):
    ox = (s - 1.5) * 0.008
    oy = (s - 1.5) * 0.006
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(NEWS_X + ox, NEWS_Y + oy, 0.003 + s * 0.003))
    sh = bpy.context.active_object
    sh.name = f"NewsSheet_{s}"
    sh.scale = (NEWS_W + 0.012, NEWS_H + 0.012, 0.0025)
    sh.rotation_euler = (0, 0, -0.04 + (s - 1.5) * 0.008)
    sh.data.materials.append(mat_paper_sd)

# Top wavy paper sheet with real subtle center fold crease & gentle organic curl!
bm = bmesh.new()
uv_layer = bm.loops.layers.uv.new("UVMap")
nx, ny = 24, 24
grid = []
for iy in range(ny + 1):
    row = []
    v = iy / ny  # 0 at bottom (-Y in Blender? wait: let's map v=0 at bottom-front (-Y) and v=1 at top-back (+Y))
    # Wait: in Three.js, +Y in Blender -> -Z (away from camera), -Y in Blender -> +Z (toward camera)!
    # So top of newspaper = +Y in Blender (v=1), bottom of newspaper = -Y in Blender (v=0)!
    ly = (v - 0.5) * NEWS_H
    for ix in range(nx + 1):
        u = ix / nx  # 0 left (-X), 1 right (+X)
        lx = (u - 0.5) * NEWS_W
        # Natural subtle paper wave + gentle center vertical fold crease at u=0.5 + soft corner lift
        fold = 0.014 * math.exp(-((u - 0.5) * 10.0) ** 2)
        wave = 0.003 * math.sin(u * math.pi * 2.0) * math.cos(v * math.pi)
        corner_lift = 0.012 * ((max(0.0, u - 0.72) ** 2) * (max(0.0, 0.28 - v) ** 2) * 18.0)
        lz = 0.024 + fold + wave + corner_lift
        row.append(bm.verts.new((lx, ly, lz)))
    grid.append(row)

for iy in range(ny):
    for ix in range(nx):
        v00 = grid[iy][ix]
        v10 = grid[iy][ix+1]
        v11 = grid[iy+1][ix+1]
        v01 = grid[iy+1][ix]
        f = bm.faces.new((v00, v10, v11, v01))
        for loop, (lu, lv) in zip(f.loops, [
            (ix/nx, iy/ny), ((ix+1)/nx, iy/ny), ((ix+1)/nx, (iy+1)/ny), (ix/nx, (iy+1)/ny)
        ]):
            loop[uv_layer].uv = (lu, lv)

bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
news_mesh = bpy.data.meshes.new("NewspaperTopMesh")
bm.to_mesh(news_mesh)
bm.free()
news_top = bpy.data.objects.new("NewspaperTop", news_mesh)
scene.collection.objects.link(news_top)
news_top.location = (NEWS_X, NEWS_Y, 0.0)
news_top.rotation_euler = (0, 0, -0.04)
news_top.data.materials.append(mat_news_top)
set_smooth(news_top)

# ============================================================================
# 3. ESPRESSO CUP + SAUCER + CREMA + TEASPOON (right-back of table)
# ============================================================================
cup_grp = bpy.data.objects.new("EspressoSet", None)
scene.collection.objects.link(cup_grp)
cup_grp.location = (0.90, 0.86, 0.0)

# Lathed porcelain saucer
bm = bmesh.new()
s_prof = [(0.001,0,0.004),(0.14,0,0.004),(0.22,0,0.014),(0.28,0,0.036),(0.27,0,0.044),(0.20,0,0.022),(0.12,0,0.014),(0.001,0,0.014)]
sv = [bm.verts.new(p) for p in s_prof]
se = [bm.edges.new((sv[i], sv[i+1])) for i in range(len(sv)-1)]
bmesh.ops.spin(bm, geom=sv+se, cent=(0,0,0), axis=(0,0,1), angle=math.tau, steps=32)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
sm = bpy.data.meshes.new("SaucerMesh")
bm.to_mesh(sm); bm.free()
saucer = bpy.data.objects.new("Saucer", sm)
scene.collection.objects.link(saucer); saucer.parent = cup_grp
saucer.data.materials.append(mat_porc); set_smooth(saucer)

# Lathed hollow porcelain cup
bm = bmesh.new()
c_prof = [(0.001,0,0.016),(0.10,0,0.016),(0.12,0,0.05),(0.155,0,0.14),(0.168,0,0.24),(0.152,0,0.245),(0.140,0,0.14),(0.10,0,0.05),(0.001,0,0.032)]
cv = [bm.verts.new(p) for p in c_prof]
ce = [bm.edges.new((cv[i], cv[i+1])) for i in range(len(cv)-1)]
bmesh.ops.spin(bm, geom=cv+ce, cent=(0,0,0), axis=(0,0,1), angle=math.tau, steps=32)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
cm = bpy.data.meshes.new("CupMesh")
bm.to_mesh(cm); bm.free()
cup = bpy.data.objects.new("EspressoCup", cm)
scene.collection.objects.link(cup); cup.parent = cup_grp
cup.data.materials.append(mat_porc); set_smooth(cup)

# Cup handle
bpy.ops.mesh.primitive_torus_add(major_radius=0.068, minor_radius=0.016, major_segments=20, minor_segments=10, location=(0.165, 0, 0.145))
hdl = bpy.context.active_object
hdl.rotation_euler = (math.pi/2, 0, 0)
hdl.scale = (1.0, 1.15, 0.85)
hdl.data.materials.append(mat_porc); set_smooth(hdl); hdl.parent = cup_grp

# Espresso liquid + golden crema ring
bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.145, depth=0.01, location=(0, 0, 0.21))
liq = bpy.context.active_object
liq.data.materials.append(mat_coffee); liq.parent = cup_grp
bpy.ops.mesh.primitive_torus_add(major_radius=0.125, minor_radius=0.016, major_segments=24, minor_segments=8, location=(0, 0, 0.216))
crm = bpy.context.active_object
crm.scale = (1, 1, 0.35)
crm.data.materials.append(mat_crema); set_smooth(crm); crm.parent = cup_grp

# Silver teaspoon resting on saucer
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.10, -0.17, 0.032))
sp = bpy.context.active_object
sp.scale = (0.24, 0.018, 0.008)
sp.rotation_euler = (0, 0.06, -0.45)
sp.data.materials.append(mat_silver); sp.parent = cup_grp

# ============================================================================
# 4. FLAKY CROISSANT ON PORCELAIN PLATE (left-back of table)
# ============================================================================
cr_grp = bpy.data.objects.new("CroissantSet", None)
scene.collection.objects.link(cr_grp)
cr_grp.location = (-0.80, 0.92, 0.0)
cr_grp.rotation_euler = (0, 0, -0.35)

bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.26, depth=0.022, location=(0, 0, 0.011))
pl = bpy.context.active_object
pl.data.materials.append(mat_porc); set_smooth(pl); pl.parent = cr_grp

# Sculpted crescent croissant (7 overlapping tapered puff segments)
for i in range(-3, 4):
    t = i / 3.0  # -1..1
    ang = t * 1.15
    rad = 0.095 * (1.0 - 0.58 * abs(t))
    cx = math.sin(ang) * 0.22
    cy = math.cos(ang) * 0.14 - 0.08
    cz = 0.065 + (1.0 - abs(t)) * 0.025
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=rad, location=(cx, cy, cz))
    seg = bpy.context.active_object
    seg.scale = (0.95, 1.45, 0.85)
    seg.rotation_euler = (0, 0, -ang)
    seg.data.materials.append(mat_croiss2 if abs(i) <= 1 else mat_croiss1)
    set_smooth(seg); seg.parent = cr_grp

# ============================================================================
# 5. PARISIAN BISTRO CHAIR (behind-left)
# ============================================================================
ch_grp = bpy.data.objects.new("BistroChair", None)
scene.collection.objects.link(ch_grp)
ch_grp.location = (-1.85, 1.35, -2.0)
ch_grp.rotation_euler = (0, 0, -0.62)

bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.58, depth=0.06, location=(0, 0, 1.25))
seat = bpy.context.active_object
seat.data.materials.append(mat_rattan); set_smooth(seat); seat.parent = ch_grp

bpy.ops.mesh.primitive_torus_add(major_radius=0.59, minor_radius=0.042, major_segments=32, minor_segments=10, location=(0, 0, 1.25))
srim = bpy.context.active_object
srim.data.materials.append(mat_wood_brk); set_smooth(srim); srim.parent = ch_grp

for lx, ly in [(-0.38, -0.38), (0.38, -0.38), (-0.38, 0.38), (0.38, 0.38)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.038, depth=1.25, location=(lx, ly, 0.625))
    cl = bpy.context.active_object
    cl.data.materials.append(mat_wood_brk); set_smooth(cl); cl.parent = ch_grp

# Curved bentwood backrest
for sx in (-0.48, 0.48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.042, depth=0.95, location=(sx, 0.48, 1.72))
    bk = bpy.context.active_object
    bk.data.materials.append(mat_wood_brk); set_smooth(bk); bk.parent = ch_grp
bpy.ops.mesh.primitive_torus_add(major_radius=0.48, minor_radius=0.045, major_segments=24, minor_segments=10, location=(0, 0.48, 2.18))
arch = bpy.context.active_object
arch.rotation_euler = (math.pi/2, 0, 0)
arch.data.materials.append(mat_wood_brk); set_smooth(arch); arch.parent = ch_grp

# ============================================================================
# 6. PARISIAN CAFÉ STOREFRONT & TERRACE FLOOR
# ============================================================================
# Checkered bistro terrace floor at Z = -2.0
bpy.ops.mesh.primitive_plane_add(size=20.0, location=(0, 0, -2.0))
fl = bpy.context.active_object
fl.name = "TerraceFloor"
fl.data.materials.append(mat_floor)

# Haussmann façade wall at Y = +4.2 (behind table -> -Z in Three.js!)
fac = bpy.data.objects.new("CafeFacade", None)
scene.collection.objects.link(fac)
fac.location = (0, 4.2, -2.0)

bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.25, 3.8))
wall = bpy.context.active_object
wall.scale = (14.0, 0.5, 7.6)
wall.data.materials.append(mat_stone); wall.parent = fac

# Classic Parisian dark-green wood storefront paneling
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.05, 2.3))
pan = bpy.context.active_object
pan.scale = (7.4, 0.16, 4.6)
pan.data.materials.append(mat_wood_grn); pan.parent = fac

# Two warm glowing mullioned bistro windows
for wx in (-1.75, 1.75):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(wx, -0.15, 2.45))
    win = bpy.context.active_object
    win.rotation_euler = (math.pi/2, 0, 0)
    win.scale = (2.6, 3.0, 1.0)
    win.data.materials.append(mat_glass_wm); win.parent = fac

    # Vertical & horizontal mullions
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(wx, -0.17, 2.45))
    mv = bpy.context.active_object
    mv.scale = (0.09, 0.06, 3.0)
    mv.data.materials.append(mat_wood_grn); mv.parent = fac
    for wz in (1.75, 2.85):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(wx, -0.17, wz))
        mh = bpy.context.active_object
        mh.scale = (2.6, 0.06, 0.09)
        mh.data.materials.append(mat_wood_grn); mh.parent = fac

# Brass fascia trim above windows
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.16, 4.35))
trim = bpy.context.active_object
trim.scale = (7.4, 0.12, 0.10)
trim.data.materials.append(mat_brass); trim.parent = fac

# Striped burgundy & cream canvas awning sloping forward (-Y)
bm = bmesh.new()
uv_layer = bm.loops.layers.uv.new("UVMap")
aw_w, aw_d = 7.6, 2.1
for ix in range(21):
    u = ix / 20.0
    lx = (u - 0.5) * aw_w
    # subtle cloth scallop wave along front edge
    scallop = 0.045 * math.sin(u * math.pi * 10.0)
    v_back = bm.verts.new((lx, 0.0, 4.75))
    v_front = bm.verts.new((lx, -aw_d, 3.92 + scallop))
    v_val = bm.verts.new((lx, -aw_d, 3.65 + scallop))
    if ix > 0:
        f1 = bm.faces.new((prev_b, v_back, v_front, prev_f))
        f2 = bm.faces.new((prev_f, v_front, v_val, prev_v))
        for loop, uv in zip(f1.loops, [((ix-1)/20, 0), (u, 0), (u, 0.8), ((ix-1)/20, 0.8)]):
            loop[uv_layer].uv = uv
        for loop, uv in zip(f2.loops, [((ix-1)/20, 0.8), (u, 0.8), (u, 1.0), ((ix-1)/20, 1.0)]):
            loop[uv_layer].uv = uv
    prev_b, prev_f, prev_v = v_back, v_front, v_val
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
aw_mesh = bpy.data.meshes.new("AwningMesh")
bm.to_mesh(aw_mesh); bm.free()
aw = bpy.data.objects.new("BistroAwning", aw_mesh)
scene.collection.objects.link(aw); aw.parent = fac
aw.data.materials.append(mat_awning); set_smooth(aw)

# Export GLB
out_dir = r"C:\Users\DELL\Documents\Projet\Other\Quiz-Actu\prototypes\3d"
os.makedirs(out_dir, exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for obj in scene.objects:
    if obj.type in ('MESH', 'EMPTY'):
        obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=os.path.join(out_dir, "cafe-parisien.glb"),
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
)
print("EXPORTED cafe-parisien.glb OK")
