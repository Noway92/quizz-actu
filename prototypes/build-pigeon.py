import bpy, bmesh, math, os

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Couleurs reprises de la mascotte 2D (video/composants/Pigeon.tsx), converties en linéaire pour Blender.
def hex_lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def make_mat(name, hexcol, roughness=0.5, metallic=0.0, coat=0.0, sheen=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*hex_lin(hexcol), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    return mat

m_corps   = make_mat("PigeonCorps",   "#A9C4E4", roughness=0.62, sheen=0.35)
m_ventre  = make_mat("PigeonVentre",  "#DCE8F6", roughness=0.66, sheen=0.4)
m_aile    = make_mat("PigeonAile",    "#8AA8D4", roughness=0.6, sheen=0.3)
m_plume   = make_mat("PigeonPlume",   "#6F8FC0", roughness=0.6, sheen=0.25)
m_bec     = make_mat("PigeonBec",     "#FFC61A", roughness=0.3, coat=0.4)
m_bec_bas = make_mat("PigeonBecBas",  "#E5A400", roughness=0.35, coat=0.3)
m_pattes  = make_mat("PigeonPattes",  "#FFC61A", roughness=0.45)
m_joues   = make_mat("PigeonJoues",   "#FFB4A2", roughness=0.7)
m_oeil    = make_mat("OeilBlanc",     "#FFFFFF", roughness=0.08, coat=0.8)
m_pupille = make_mat("OeilPupille",   "#0E1A3D", roughness=0.05, coat=0.9)
m_sac     = make_mat("Sacoche",       "#F4492B", roughness=0.5)
m_rabat   = make_mat("SacocheRabat",  "#E8374B", roughness=0.48)
m_sangle  = make_mat("Sangle",        "#C8341F", roughness=0.55)
m_badge   = make_mat("PresseBadge",   "#FFFFFF", roughness=0.4)
m_papier  = make_mat("JournalRoule",  "#F3EEE2", roughness=0.85)
m_encre   = make_mat("JournalEncre",  "#2A2622", roughness=0.8)

root = bpy.data.objects.new("PigeonRoot", None)
scene.collection.objects.link(root)

def lier(obj, parent=root):
    if obj.name not in scene.collection.objects:
        scene.collection.objects.link(obj)
    obj.parent = parent
    return obj

def lisse(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True

def sphere(nom, pos, rayons, mat, parent=root, seg=32, anneaux=20, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=anneaux, radius=1.0, location=pos)
    o = bpy.context.active_object
    o.name = nom
    o.scale = rayons
    o.rotation_euler = rot
    o.data.materials.append(mat)
    lisse(o)
    return lier(o, parent)

def vide(nom, pos, parent=root, rot=(0, 0, 0)):
    o = bpy.data.objects.new(nom, None)
    o.location = pos
    o.rotation_euler = rot
    return lier(o, parent)

# Face au -Y de Blender (donc vers +Z / la caméra dans Three.js). Pattes posées à Z = 0.

# --- Corps rond et dodu, tête volumineuse fondue dans le corps (silhouette de la mascotte) ---
sphere("Corps", (0, 0.02, 0.36), (0.30, 0.29, 0.30), m_corps)
sphere("Cou", (0, -0.01, 0.55), (0.24, 0.23, 0.16), m_corps)
sphere("Ventre", (0, -0.155, 0.33), (0.205, 0.15, 0.225), m_ventre, rot=(0.12, 0, 0))

# --- Queue en éventail ---
queue = vide("Queue", (0, 0.27, 0.27), rot=(0.55, 0, 0))
for i in range(-2, 3):
    a = i * 0.22
    sphere(f"Queue_{i+2}", (math.sin(a) * 0.07, 0.1, 0), (0.05, 0.14, 0.018), m_plume if abs(i) == 2 else m_aile, queue, seg=16, anneaux=10, rot=(0, 0, -a))

# --- Ailes articulées (WingLeft / WingRight), plumes de bout plus foncées ---
for nom, sx in (("WingLeft", -1), ("WingRight", 1)):
    aile = vide(nom, (sx * 0.27, 0.0, 0.48))
    sphere(f"{nom}_Couverture", (sx * 0.035, 0.03, -0.11), (0.075, 0.2, 0.17), m_aile, aile, rot=(0.25, 0, sx * -0.12))
    for k in range(3):
        sphere(f"{nom}_Plume{k}", (sx * (0.04 + k * 0.005), 0.11 + k * 0.05, -0.2 - k * 0.025), (0.05, 0.11, 0.035), m_plume, aile, seg=16, anneaux=10, rot=(0.5 + k * 0.1, 0, sx * -0.1))

# --- Tête : grosse, ronde, grands yeux, joues roses, petit bec jaune, houppette ---
tete = vide("Head", (0, -0.02, 0.70))
sphere("Crane", (0, 0, 0.02), (0.245, 0.235, 0.235), m_corps, tete)

for sx, nom in ((-1, "EyeL"), (1, "EyeR")):
    oeil = vide(nom, (sx * 0.095, -0.195, 0.06), tete, rot=(0, 0, sx * 0.28))
    sphere(f"{nom}_Blanc", (0, 0, 0), (0.078, 0.05, 0.088), m_oeil, oeil, seg=24, anneaux=16)
    sphere(f"{nom}_Pupille", (sx * 0.006, -0.038, -0.006), (0.044, 0.022, 0.05), m_pupille, oeil, seg=20, anneaux=14)
    sphere(f"{nom}_Reflet", (sx * 0.018, -0.056, 0.022), (0.014, 0.008, 0.014), m_oeil, oeil, seg=10, anneaux=8)
    sphere(f"Joue_{nom}", (sx * 0.145, -0.165, -0.06), (0.045, 0.02, 0.03), m_joues, tete, seg=16, anneaux=10, rot=(0, 0, sx * 0.5))

bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.05, radius2=0.006, depth=0.12, location=(0, -0.27, -0.02))
bec = bpy.context.active_object
bec.name = "BeakUpper"
bec.rotation_euler = (math.pi / 2 + 0.25, 0, 0)
bec.scale = (1.0, 0.75, 1.0)
bec.data.materials.append(m_bec)
lisse(bec)
lier(bec, tete)

bec_bas = vide("BeakLower", (0, -0.235, -0.045), tete)
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.038, radius2=0.005, depth=0.075, location=(0, -0.03, -0.006))
bb = bpy.context.active_object
bb.name = "BeakLowerMesh"
bb.rotation_euler = (math.pi / 2 - 0.15, 0, 0)
bb.scale = (0.95, 0.6, 1.0)
bb.data.materials.append(m_bec_bas)
lisse(bb)
lier(bb, bec_bas)

for i, (dx, inc) in enumerate(((-0.03, -0.35), (0.0, 0.0), (0.03, 0.35))):
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.028, radius2=0.004, depth=0.11, location=(dx, 0.02, 0.27))
    h = bpy.context.active_object
    h.name = f"Houppe_{i}"
    h.rotation_euler = (-0.45, inc * 0.4, inc)
    h.data.materials.append(m_aile)
    lisse(h)
    lier(h, tete)

# --- Pattes jaunes ---
for sx, nom in ((-1, "LegLeft"), (1, "LegRight")):
    patte = vide(nom, (sx * 0.1, -0.02, 0.12))
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.02, depth=0.12, location=(0, 0, -0.05))
    t = bpy.context.active_object
    t.data.materials.append(m_pattes)
    lisse(t)
    lier(t, patte)
    for a, l in ((-0.5, 0.09), (0.0, 0.1), (0.5, 0.09), (math.pi, 0.05)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.016, depth=l, location=(math.sin(a) * l * 0.5, -math.cos(a) * l * 0.5, -0.108))
        d = bpy.context.active_object
        d.rotation_euler = (math.pi / 2, 0, a)
        d.data.materials.append(m_pattes)
        lisse(d)
        lier(d, patte)

# --- Sacoche de reporter : sangle plate en bandoulière + sac rouge + étiquette PRESSE ---
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.305, depth=0.045, end_fill_type='NOTHING', location=(0, 0.0, 0.33))
sangle = bpy.context.active_object
sangle.name = "Sangle"
sangle.rotation_euler = (0.12, 0.6, 0.0)
sangle.scale = (1.0, 1.0, 1.0)
sol = sangle.modifiers.new("Epaisseur", "SOLIDIFY")
sol.thickness = 0.012
sangle.data.materials.append(m_sangle)
lisse(sangle)
lier(sangle)

sac = vide("Sacoche", (0.21, -0.22, 0.27), rot=(0.1, 0.0, -0.3))
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
s = bpy.context.active_object
s.scale = (0.19, 0.075, 0.15)
bev = s.modifiers.new("Arrondi", "BEVEL")
bev.width = 0.025
bev.segments = 3
s.data.materials.append(m_sac)
lisse(s)
lier(s, sac)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.006, 0.045))
r = bpy.context.active_object
r.scale = (0.2, 0.08, 0.07)
bev = r.modifiers.new("Arrondi", "BEVEL")
bev.width = 0.02
bev.segments = 3
r.data.materials.append(m_rabat)
lisse(r)
lier(r, sac)
bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -0.04, -0.045))
b = bpy.context.active_object
b.name = "PresseBadge"
b.rotation_euler = (math.pi / 2, 0, 0)
b.scale = (0.13, 0.045, 1.0)
b.data.materials.append(m_badge)
lier(b, sac)

# --- Journal roulé coincé sous l'aile gauche ---
jr = vide("JournalRoule", (-0.27, -0.06, 0.32), rot=(0.2, 0.0, 1.15))
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.04, depth=0.26, location=(0, 0, 0))
c = bpy.context.active_object
c.rotation_euler = (0, math.pi / 2, 0)
c.data.materials.append(m_papier)
lisse(c)
lier(c, jr)
for k in (-0.06, 0.06):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.0415, depth=0.012, location=(k, 0, 0))
    e = bpy.context.active_object
    e.rotation_euler = (0, math.pi / 2, 0)
    e.data.materials.append(m_encre)
    lier(e, jr)

out_dir = r"C:\Users\DELL\Documents\Projet\Other\Quiz-Actu\prototypes\3d"
os.makedirs(out_dir, exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for obj in scene.objects:
    if obj.type in ('MESH', 'EMPTY'):
        obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(out_dir, "pigeon.glb"),
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
)
print("EXPORTED pigeon.glb OK")
