import bpy, math, sys

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=r"C:\Users\DELL\Documents\Projet\Other\Quiz-Actu\prototypes\3d\pigeon.glb")

cam_data = bpy.data.cameras.new("Cam")
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (0.75, -1.9, 0.95)
cam.rotation_euler = (math.radians(80), 0, math.radians(21))
scene.camera = cam

sun_data = bpy.data.lights.new("Sun", type='SUN')
sun_data.energy = 3.5
sun = bpy.data.objects.new("Sun", sun_data)
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(30))
scene.collection.objects.link(sun)

world = bpy.data.worlds.new("W")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.85, 0.82, 0.76, 1)
bg.inputs["Strength"].default_value = 0.9

try:
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
except TypeError:
    try:
        scene.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        pass
scene.render.resolution_x = 720
scene.render.resolution_y = 900
scene.render.filepath = r"C:\Users\DELL\Documents\Projet\Other\Quiz-Actu\sorties\archives\apercus\protos-intro-3d\pigeon-apercu.png"
bpy.ops.render.render(write_still=True)
print("RENDU OK")
