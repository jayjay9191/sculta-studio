export type PresetCategory = "Mechanical" | "Enclosure" | "Industrial" | "Architectural";

export interface ModelPreset {
  id: string;
  name: string;
  nameZh: string;
  category: PresetCategory;
  unit: string;
  tagline: string;
  taglineZh: string;
  code: string;
}

export const MODEL_PRESETS: ModelPreset[] = [
  {
    id: "spur-gears",
    name: "Meshing Spur Gears",
    nameZh: "双材质啮合正齿轮组",
    category: "Mechanical",
    unit: "mm",
    tagline: "Dual-material involute gear pair with parametric lightening holes",
    taglineZh: "硬化钢主动轮与黄铜腹板减重从动轮精密啮合装配体",
    code: `# Meshing Spur Gears — Parametric Assembly
units("mm")

m = 2.0        # @range(1.2, 3.6, 0.2) @label(Module mm)
z1 = 12        # @range(8, 22, 1)      @label(Pinion Teeth)
z2 = 24        # @range(16, 36, 2)     @label(Wheel Teeth)
h = 8.0        # @range(4.0, 18.0, 0.5) @label(Face Width)
holes = 6      # @range(4, 8, 1)       @label(Web Holes)
drive = 0.0    # @range(0, 180, 6)     @label(Drive Angle °)

cd = m * (z1 + z2) / 2
web_r = m * z2 * 0.28
hole_r = m * z2 * 0.055

def ring(n, r, z=0) = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n)]

_cut = cyl(hole_r, h + 4)

pinion = gear(z1, module=m, h=h, bore=3.0, z0=0)
  | rot(0, 0, drive)
  | mat("hardened_steel", color=(0.64, 0.69, 0.76), metallic=0.92, roughness=0.22)

wheel = gear(z2, module=m, h=h, bore=4.5, z0=0)
  | cut(_cut, at=ring(holes, web_r, h / 2))
  | rot(0, 0, 180 / z2 - drive * z1 / z2)
  | move(cd, 0, 0)
  | mat("machined_brass", color=(0.84, 0.67, 0.30), metallic=0.88, roughness=0.26)

pinion_shaft = cyl(2.6, h + 10, segs=32, z0=-5)
  | mat("dark_oxide", color=(0.20, 0.22, 0.25), metallic=0.85, roughness=0.36)

wheel_shaft = cyl(4.0, h + 10, segs=32, z0=-5)
  | move(cd, 0, 0)
  | mat("dark_oxide", color=(0.20, 0.22, 0.25), metallic=0.85, roughness=0.36)
`,
  },
  {
    id: "planetary-gears",
    name: "Planetary Gearset",
    nameZh: "行星齿轮传动系",
    category: "Mechanical",
    unit: "mm",
    tagline: "Central steel sun gear driving three 120° brass planets on an anodized carrier",
    taglineZh: "中心钢制太阳轮驱动三颗 120° 均布黄铜行星轮与阳极黑行星架",
    code: `# Epicyclic Planetary Gear Train — Sun + 3 Planets + Carrier
units("mm")

m = 1.8          # @range(1.2, 2.8, 0.2) @label(Module mm)
z_sun = 16       # @range(12, 24, 2)     @label(Sun Teeth)
z_planet = 12    # @range(10, 18, 2)     @label(Planet Teeth)
h = 7.0          # @range(4.0, 14.0, 0.5) @label(Gear Height)
carrier_t = 3.5  # @range(2.5, 6.0, 0.5) @label(Carrier Plate)

orbit = m * (z_sun + z_planet) / 2
ang1 = 2 * pi / 3
ang2 = 4 * pi / 3

sun = gear(z_sun, module=m, h=h, bore=4.0, z0=0)
  | mat("sun_steel", color=(0.68, 0.73, 0.80), metallic=0.92, roughness=0.20)

planet_a = gear(z_planet, module=m, h=h, bore=3.0, z0=0)
  | rot(0, 0, 180 / z_planet)
  | move(orbit, 0, 0)
  | mat("planet_brass", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.26)

planet_b = gear(z_planet, module=m, h=h, bore=3.0, z0=0)
  | rot(0, 0, 180 / z_planet + 120 * z_sun / z_planet)
  | move(orbit, 0, 0)
  | rot(0, 0, 120)
  | mat("planet_brass", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.26)

planet_c = gear(z_planet, module=m, h=h, bore=3.0, z0=0)
  | rot(0, 0, 180 / z_planet + 240 * z_sun / z_planet)
  | move(orbit, 0, 0)
  | rot(0, 0, 240)
  | mat("planet_brass", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.26)

_pins = cyl(2.6, h + carrier_t + 2.5, segs=24, at=[
  (orbit, 0, -carrier_t - 0.5),
  (orbit * cos(ang1), orbit * sin(ang1), -carrier_t - 0.5),
  (orbit * cos(ang2), orbit * sin(ang2), -carrier_t - 0.5)
]) | align_z0(-carrier_t - 0.4)

carrier = cyl(orbit + m * 3.2, carrier_t, segs=48, z0=-carrier_t - 0.4)
  | bevel(bottom_rim, 1.0)
  | cut(cyl(4.2, carrier_t + 4, segs=32, z0=-carrier_t - 2))
  | add(_pins)
  | mat("anodized_carrier", color=(0.18, 0.20, 0.23), metallic=0.80, roughness=0.35)
`,
  },
  {
    id: "oldham-coupling",
    name: "Oldham Shaft Coupling",
    nameZh: "十字滑块联轴器三件套",
    category: "Mechanical",
    unit: "mm",
    tagline: "3-part misalignment coupling with orthogonal steel hubs and PEEK center disc",
    taglineZh: "双正交拉丝钢轴套配琥珀色 PEEK 工程塑料十字扭矩滑块（极佳爆炸视图）",
    code: `# 3-Piece Oldham Shaft Coupling (Try Explode Slider!)
units("mm")

r = 22.0        # @range(16, 34, 1)     @label(Outer Radius)
hub_h = 14.0    # @range(10, 22, 1)     @label(Hub Length)
disc_h = 8.0    # @range(6, 14, 0.5)    @label(Center Disc H)
tongue_w = 7.0  # @range(5.0, 10.0, 0.5) @label(Tongue Width)
bore = 5.0      # @range(3.0, 8.0, 0.5) @label(Shaft Bore R)

tenon_h = 3.2
z_disc = hub_h + 0.3
z_top = z_disc + disc_h + 0.3

lower_hub = cyl(r, hub_h, segs=48, z0=0)
  | bevel(bottom_rim, 1.2)
  | add(box(r * 2 - 1.0, tongue_w - 0.4, tenon_h + 0.6, z0=hub_h - 0.6))
  | cut(cyl(bore, hub_h + tenon_h + 4, segs=32, z0=-2))
  | mat("hub_steel", color=(0.68, 0.72, 0.78), metallic=0.91, roughness=0.23)

peek_disc = cyl(r, disc_h, segs=48, z0=z_disc)
  | cut(box(r * 2 + 4, tongue_w, tenon_h + 0.5, z0=z_disc - 0.4))
  | cut(box(tongue_w, r * 2 + 4, tenon_h + 0.5, z0=z_disc + disc_h - tenon_h - 0.1))
  | cut(cyl(bore + 1.2, disc_h + 4, segs=32, z0=z_disc - 2))
  | mat("amber_peek", color=(0.86, 0.55, 0.18), metallic=0.08, roughness=0.38)

upper_hub = cyl(r, hub_h, segs=48, z0=z_top)
  | bevel(top_rim, 1.2)
  | add(box(tongue_w - 0.4, r * 2 - 1.0, tenon_h + 0.6, z0=z_top - tenon_h))
  | cut(cyl(bore, hub_h + tenon_h + 4, segs=32, z0=z_top - tenon_h - 2))
  | mat("hub_steel_top", color=(0.64, 0.69, 0.75), metallic=0.91, roughness=0.23)
`,
  },
  {
    id: "steel-flange",
    name: "5-Hole Mounting Flange",
    nameZh: "五孔工业拉丝法兰",
    category: "Mechanical",
    unit: "mm",
    tagline: "CNC brushed-steel plate with brass center bushing and beveled corners",
    taglineZh: "四角圆弧倒角 CNC 钢制安装法兰盘配青铜衬套",
    code: `# 5-Hole Brushed Steel Mounting Flange
units("mm")

w = 80.0       # @range(54, 120, 2)    @label(Plate Width)
d = 44.0       # @range(32, 70, 2)     @label(Plate Depth)
t = 8.0        # @range(4.0, 18.0, 1)  @label(Thickness)
bore = 11.0    # @range(6.0, 15.0, 0.5) @label(Center Bore)
bolt_r = 4.2   # @range(2.5, 6.0, 0.25) @label(Bolt Radius)
bevel_r = 4.0  # @range(1.0, 8.0, 0.5)  @label(Corner Bevel)

ox = w * 0.34
oy = d * 0.27

flange = box(w, d, t, z0=0)
  | bevel(vertical, bevel_r, segs=3)
  | cut(cyl(bore, t + 6, segs=40, z0=-3))
  | cut(cyl(bolt_r, t + 6, segs=24, z0=-3), at=[(-ox, -oy, 0), (-ox, oy, 0), (ox, -oy, 0), (ox, oy, 0)])
  | mat("brushed_steel", color=(0.66, 0.72, 0.79), metallic=0.90, roughness=0.25)

bushing = pipe(bore - 0.3, bore - 2.6, t + 3.0)
  | align_z0(0)
  | mat("bronze_sleeve", color=(0.80, 0.60, 0.28), metallic=0.88, roughness=0.28)
`,
  },
  {
    id: "titanium-bolt",
    name: "Titanium Helical Bolt",
    nameZh: "钛合金螺旋六角螺栓",
    category: "Mechanical",
    unit: "mm",
    tagline: "True helical screw thread with beveled hex head and copper washer",
    taglineZh: "五级钛合金真实螺旋螺纹六角螺栓与退火紫铜垫圈",
    code: `# Titanium Helical Hex Bolt & Copper Washer
units("mm")

head_r = 12.0   # @range(9.0, 18.0, 0.5) @label(Hex Radius)
head_h = 6.5    # @range(4.0, 11.0, 0.5) @label(Head Height)
minor_r = 5.4   # @range(3.8, 7.6, 0.2)  @label(Thread Minor R)
pitch = 2.4     # @range(1.6, 3.6, 0.2)  @label(Thread Pitch)
turns = 7       # @range(3, 12, 1)       @label(Thread Turns)

_head = cyl(head_r, head_h, segs=6, z0=0)
  | bevel(top_rim, 0.8)

_shank = thread(minor_r, minor_r + 1.2, pitch, turns)
  | align_z0(head_h - 0.3)

bolt = _head | add(_shank)
  | mat("grade5_titanium", color=(0.74, 0.77, 0.82), metallic=0.94, roughness=0.20)

washer = pipe(head_r + 1.5, minor_r + 1.6, 1.8)
  | align_z0(head_h + 0.4)
  | mat("annealed_copper", color=(0.82, 0.48, 0.30), metallic=0.90, roughness=0.26)
`,
  },
  {
    id: "stepper-bracket",
    name: "NEMA-17 Stepper Bracket",
    nameZh: "NEMA-17 步进电机加强支架",
    category: "Mechanical",
    unit: "mm",
    tagline: "Gusseted L-mount bracket for 3D printers with pilot bore and M3 pattern",
    taglineZh: "带双侧三角加强筋、中心定位止口与底座安装孔的 3D 打印电机支架",
    code: `# NEMA-17 Stepper Motor Gusseted L-Bracket
units("mm")

face_w = 50.0   # @range(44, 68, 2)     @label(Frame Width)
base_d = 46.0   # @range(36, 70, 2)     @label(Base Depth)
t = 5.0         # @range(3.5, 8.0, 0.5) @label(Plate Thick)
pitch = 31.0    # @range(26, 36, 1)     @label(Bolt Pitch)
pilot_r = 11.5  # @range(9.0, 14.0, 0.5) @label(Pilot Bore R)

hp = pitch / 2
face_h = face_w
gusset_x = face_w / 2 - t * 0.6

_base = box(face_w, base_d, t, z0=0)
  | move(0, base_d / 2 - t / 2, 0)

_upright = box(face_w, t, face_h, z0=0)

_rib_pts = [(0, t - 0.5), (base_d - t - 2, t - 0.5), (0, face_h - 4)]
_rib_l = extrude2d(_rib_pts, -t / 2, t / 2)
  | rot(0, -90, 0)
  | rot(0, 0, 90)
  | move(-gusset_x, t * 0.5 - 0.2, 0)
_rib_r = _rib_l | move(gusset_x * 2, 0, 0)

_m3_face = cyl(1.75, t + 8, segs=20, axis=y, at=[
  (-hp, 0, face_h / 2 + 2 - hp),
  (hp, 0, face_h / 2 + 2 - hp),
  (-hp, 0, face_h / 2 + 2 + hp),
  (hp, 0, face_h / 2 + 2 + hp)
])

bracket = _base
  | add(_upright)
  | add([_rib_l, _rib_r])
  | cut(cyl(pilot_r, t + 8, segs=40, axis=y) | move(0, 0, face_h / 2 + 2))
  | cut(_m3_face)
  | cut(cyl(2.4, t + 6, segs=24, z0=-2), at=[(-hp * 0.85, base_d * 0.62, 0), (hp * 0.85, base_d * 0.62, 0)])
  | mat("petg_carbon", color=(0.19, 0.20, 0.22), metallic=0.28, roughness=0.46)

washers = pipe(4.6, 2.4, 1.2)
  | align_z0(t + 0.15)
  | move(-hp * 0.85, base_d * 0.62, 0)
  | add(pipe(4.6, 2.4, 1.2) | align_z0(t + 0.15) | move(hp * 0.85, base_d * 0.62, 0))
  | mat("stainless", color=(0.76, 0.79, 0.83), metallic=0.92, roughness=0.22)
`,
  },
  {
    id: "anodized-enclosure",
    name: "Anodized CNC Enclosure",
    nameZh: "阳极氧化 CNC 仪器机箱",
    category: "Enclosure",
    unit: "mm",
    tagline: "Machined aluminum body, recessed smoked lid, and brass standoffs",
    taglineZh: "CNC 掏腔铝壳、黄铜 PCB 支撑柱与烟熏顶盖精密装配体",
    code: `# Anodized CNC Instrument Enclosure
units("mm")

w = 76.0       # @range(50, 120, 2)    @label(Width mm)
d = 50.0       # @range(34, 80, 2)     @label(Depth mm)
h = 26.0       # @range(16, 44, 2)     @label(Height mm)
corner = 5.0   # @range(1.5, 9.0, 0.5) @label(Corner Radius)
wall = 3.2     # @range(2.0, 5.0, 0.2) @label(Wall Thickness)

ox = w / 2 - wall - 5.0
oy = d / 2 - wall - 5.0

chassis = box(w, d, h, z0=0)
  | bevel(vertical, corner, segs=4)
  | shell(wall, open_top=true)
  | cut(box(14.0, wall + 6, 8.0) | move(0, -d / 2, h * 0.46))
  | mat("anodized_slate", color=(0.22, 0.32, 0.35), metallic=0.78, roughness=0.32)

standoffs = cyl(2.6, h - wall - 2.0, segs=20, at=[(-ox, -oy, wall), (-ox, oy, wall), (ox, -oy, wall), (ox, oy, wall)])
  | align_z0(wall)
  | mat("brass_boss", color=(0.84, 0.68, 0.32), metallic=0.88, roughness=0.24)

top_plate = box(w - wall * 2 - 0.6, d - wall * 2 - 0.6, 2.2, z0=h + 0.4)
  | bevel(vertical, max(1.0, corner - wall), segs=3)
  | mat("smoked_glass", color=(0.14, 0.15, 0.17), metallic=0.18, roughness=0.18)
`,
  },
  {
    id: "embossed-badge",
    name: "Embossed CNC Nameplate",
    nameZh: "立体浮雕金属铭牌",
    category: "Enclosure",
    unit: "mm",
    tagline: "3D extruded vector typography set into a chamfered anodized frame",
    taglineZh: "阳极黑拉丝底板嵌琥珀金 3D 矢量浮雕字与四角沉头孔",
    code: `# Embossed CNC Metal Nameplate (text3d + Beveled Frame)
units("mm")

w = 92.0        # @range(74, 130, 2)    @label(Plate Width)
d = 34.0        # @range(26, 52, 2)     @label(Plate Height)
base_t = 4.5    # @range(3.0, 8.0, 0.5) @label(Plate Thick)
relief = 2.0    # @range(1.0, 4.0, 0.2) @label(Letter Relief)
corner = 4.0    # @range(1.5, 7.0, 0.5) @label(Corner Bevel)

ox = w / 2 - 6.5
oy = d / 2 - 6.5

plate = box(w, d, base_t, z0=0)
  | bevel(vertical, corner, segs=4)
  | cut(box(w - 10, d - 10, 1.2, z0=base_t - 1.1) | bevel(vertical, max(1.0, corner - 1.5), segs=3))
  | cut(cyl(1.8, base_t + 4, segs=20, z0=-2), at=[(-ox, -oy, 0), (-ox, oy, 0), (ox, -oy, 0), (ox, oy, 0)])
  | mat("matte_obsidian", color=(0.14, 0.14, 0.16), metallic=0.65, roughness=0.36)

lettering = text3d("SCULTA", height=11.0, depth=relief + 0.4)
  | align_z0(base_t - 1.0)
  | mat("champagne_gold", color=(0.88, 0.70, 0.34), metallic=0.92, roughness=0.22)
`,
  },
  {
    id: "radial-heatsink",
    name: "Radial Aluminum Heatsink",
    nameZh: "放射状紫铜芯铝散热器",
    category: "Industrial",
    unit: "mm",
    tagline: "Extruded radial fin array bonded to a solid copper thermal core",
    taglineZh: "CNC 喷砂铝放射状鳍片阵列嵌实心高导热紫铜柱芯",
    code: `# Radial CNC Aluminum Heatsink with Copper Core
units("mm")

base_r = 34.0  # @range(24, 52, 1)     @label(Outer Radius)
base_h = 6.0   # @range(4.0, 12.0, 0.5) @label(Base Height)
fin_h = 26.0   # @range(12, 46, 2)     @label(Fin Height)
fins = 16      # @range(8, 28, 2)      @label(Fin Count)
fin_t = 2.0    # @range(1.2, 3.6, 0.2) @label(Fin Thickness)

core_r = base_r * 0.34
fin_len = base_r - core_r - 0.4

_base = cyl(base_r, base_h, segs=48, z0=0)
_fin_array = [
  box(fin_len, fin_t, fin_h, z0=base_h - 0.4)
    | move(core_r + fin_len / 2, 0, 0)
    | rot(0, 0, 360 * i / fins)
  for i in range(fins)
]

heatsink = _base
  | add(_fin_array)
  | cut(cyl(core_r + 0.2, base_h + fin_h + 6, segs=36, z0=-2))
  | mat("bead_blasted_alu", color=(0.76, 0.79, 0.83), metallic=0.86, roughness=0.34)

copper_core = cyl(core_r, base_h + fin_h * 0.72, segs=36, z0=0)
  | bevel(top_rim, 1.2)
  | mat("solid_copper", color=(0.84, 0.47, 0.30), metallic=0.92, roughness=0.22)
`,
  },
  {
    id: "copper-duct",
    name: "Copper Loft Duct",
    nameZh: "紫铜方转八角过渡风道",
    category: "Industrial",
    unit: "mm",
    tagline: "Hollow square-to-octagon aerodynamic transition with mounting collar",
    taglineZh: "薄壁旋压紫铜方形至八角形气动放样风道配枪灰法兰箍",
    code: `# Hollow Copper Square-to-Octagon Loft Duct
units("mm")

h = 68.0       # @range(40, 110, 2)    @label(Duct Height)
base_w = 26.0  # @range(18, 40, 1)     @label(Base Half-Size)
top_r = 21.0   # @range(14, 32, 1)     @label(Top Oct Radius)
wall = 3.0     # @range(1.8, 5.5, 0.2) @label(Shell Wall)

square = [(-base_w, -base_w), (base_w, -base_w), (base_w, base_w), (-base_w, base_w)]
oct = [(top_r * cos(2 * pi * i / 8), top_r * sin(2 * pi * i / 8)) for i in range(8)]

duct = loft([(0, square), (h, oct)], segs=32)
  | shell(wall)
  | mat("spun_copper", color=(0.82, 0.48, 0.30), metallic=0.90, roughness=0.26)

collar = box(base_w * 2 + 12, base_w * 2 + 12, 4.0, z0=-4.0)
  | bevel(vertical, 3.0, segs=3)
  | cut(box(base_w * 2 - wall * 2, base_w * 2 - wall * 2, 10.0, z0=-7.0))
  | mat("gunmetal", color=(0.30, 0.32, 0.36), metallic=0.85, roughness=0.34)
`,
  },
  {
    id: "acoustic-horn",
    name: "Exponential Acoustic Horn",
    nameZh: "指数扩张声学号角",
    category: "Industrial",
    unit: "mm",
    tagline: "Revolved hollow waveguide flare paired with machined driver flange",
    taglineZh: "旋转闭合薄壁指数波导号角配香槟铝高频驱动器法兰",
    code: `# Exponential Acoustic Waveguide Horn
units("mm")

throat = 11.0  # @range(7, 18, 1)      @label(Throat Radius)
mouth = 46.0   # @range(30, 68, 2)     @label(Mouth Radius)
depth = 58.0   # @range(36, 88, 2)     @label(Horn Depth)
wall = 3.2     # @range(2.0, 5.5, 0.2) @label(Wall Thickness)

r1 = throat + (mouth - throat) * 0.14
r2 = throat + (mouth - throat) * 0.42
r3 = throat + (mouth - throat) * 0.76

horn = revolve([
  (throat, 0),
  (throat + wall, 0),
  (r1 + wall, depth * 0.28),
  (r2 + wall, depth * 0.58),
  (r3 + wall, depth * 0.84),
  (mouth + wall, depth),
  (mouth, depth),
  (r3, depth * 0.84),
  (r2, depth * 0.58),
  (r1, depth * 0.28),
  (throat, 0)
], segs=56)
  | mat("matte_graphite", color=(0.24, 0.24, 0.26), metallic=0.35, roughness=0.48)

driver_ring = pipe(throat + 11.0, throat, 6.0)
  | align_z0(-6.0)
  | mat("champagne_alu", color=(0.82, 0.74, 0.58), metallic=0.90, roughness=0.25)
`,
  },
  {
    id: "terracotta-mug",
    name: "Terracotta Studio Mug",
    nameZh: "陶土手作弧柄马克杯",
    category: "Architectural",
    unit: "mm",
    tagline: "Thin-walled ceramic cup fused seamlessly with swept elliptical handle",
    taglineZh: "素烧赤陶薄壁杯身与椭圆扫掠弧形把手一体成型",
    code: `# Terracotta Studio Ceramic Mug
units("mm")

r = 38.0       # @range(28, 52, 1)     @label(Outer Radius)
h = 84.0       # @range(58, 118, 2)    @label(Cup Height)
wall = 5.0     # @range(3.0, 8.0, 0.5) @label(Wall Thickness)
reach = 22.0   # @range(14, 34, 1)     @label(Handle Reach)
tube_r = 5.2   # @range(3.5, 7.5, 0.25) @label(Handle Tube R)

_body = cyl(r, h, segs=40, z0=0)
  | shell(wall, open_top=true)

_handle = arc_tube(center=(r - 2.0, 0, h * 0.5), rx=reach, rz=h * 0.28, start=-82, end=82, r=tube_r)

mug = _body
  | add(_handle)
  | mat("raw_terracotta", color=(0.74, 0.38, 0.25), metallic=0.0, roughness=0.72)
`,
  },
  {
    id: "twisted-vase",
    name: "Twisted Sculptural Vessel",
    nameZh: "建筑扭转雕塑花器",
    category: "Architectural",
    unit: "mm",
    tagline: "Multi-station sinusoidal lofted polygon vessel seated on a walnut plinth",
    taglineZh: "多层正弦收腰旋转多边形薄壁花器配胡桃木底座",
    code: `# Twisted Architectural Polygon Vessel on Walnut Plinth
units("mm")

sides = 6       # @range(5, 10, 1)      @label(Polygon Sides)
h = 105.0       # @range(70, 150, 5)    @label(Vessel Height)
base_r = 28.0   # @range(20, 42, 1)     @label(Base Radius)
twist = 54.0    # @range(12, 96, 4)     @label(Total Twist deg)
flare = 0.22    # @range(0.05, 0.40, 0.05) @label(Waist Flare)
wall = 3.2      # @range(2.2, 5.0, 0.2) @label(Wall Thickness)

def ring_poly(n, rad, ang_deg) = [
  (rad * cos(2 * pi * i / n + rad(ang_deg)), rad * sin(2 * pi * i / n + rad(ang_deg)))
  for i in range(n)
]

stations = [
  (h * k / 6, ring_poly(sides, base_r * (1.0 + flare * sin(pi * k / 4)), twist * k / 6))
  for k in range(7)
]

vessel = loft(stations)
  | shell(wall, open_top=true)
  | mat("porcelain_cream", color=(0.90, 0.87, 0.82), metallic=0.04, roughness=0.36)

plinth = cyl(base_r + 6.0, 6.0, segs=48, z0=-6.2)
  | bevel(top_rim, 1.2)
  | mat("oiled_walnut", color=(0.30, 0.20, 0.14), metallic=0.05, roughness=0.62)
`,
  },
  {
    id: "bauhaus-organizer",
    name: "Bauhaus Desk Organizer",
    nameZh: "包豪斯极简桌面收纳坞",
    category: "Architectural",
    unit: "mm",
    tagline: "Minimalist machined tray with pen silo, phone dock slot, and brass totem",
    taglineZh: "极简圆角铝制收纳托盘（笔仓 + 手机立槽 + 卡槽）配黄铜镇纸柱",
    code: `# Bauhaus Minimalist Desk Organizer & Brass Paperweight
units("mm")

w = 112.0       # @range(90, 150, 2)    @label(Tray Width)
d = 68.0        # @range(54, 96, 2)     @label(Tray Depth)
h = 24.0        # @range(18, 36, 2)     @label(Tray Height)
corner = 7.0    # @range(3.0, 12.0, 0.5) @label(Corner Radius)
silo_r = 16.0   # @range(12, 22, 1)     @label(Pen Cup Radius)

tray = box(w, d, h, z0=0)
  | bevel(vertical, corner, segs=4)
  | cut(cyl(silo_r, h + 4, segs=36, z0=3.5) | move(-w * 0.26, 0, 0))
  | cut(box(w * 0.44, 13.0, h + 4, z0=4.0) | bevel(vertical, 2.5, segs=2) | move(w * 0.18, d * 0.18, 0))
  | cut(box(w * 0.44, 18.0, h + 4, z0=h - 7.0) | bevel(vertical, 3.0, segs=2) | move(w * 0.18, -d * 0.20, 0))
  | mat("warm_sand_alu", color=(0.79, 0.76, 0.71), metallic=0.58, roughness=0.42)

brass_totem = cyl(9.5, h + 14.0, segs=36, z0=3.7)
  | bevel(top_rim, 2.0)
  | move(-w * 0.26, 0, 0)
  | mat("satin_brass", color=(0.85, 0.68, 0.30), metallic=0.90, roughness=0.25)
`,
  },
  {
    id: "turbo-impeller",
    name: "Turbocharger Impeller",
    nameZh: "CNC 涡轮增压多叶片叶轮",
    category: "Mechanical",
    unit: "mm",
    tagline: "Revolved aerodynamic hub with canted radial compressor blades & locknut",
    taglineZh: "旋转流线型轮毂、多片倾角离心压气机叶片与阳极黑轴锁螺母",
    code: `# CNC Centrifugal Turbocharger Impeller Rotor
units("mm")

tip_r = 36.0    # @range(26, 48, 1)     @label(Rotor Radius)
height = 24.0   # @range(16, 36, 1)     @label(Impeller Height)
blades = 10     # @range(6, 14, 1)      @label(Blade Count)
blade_t = 1.8   # @range(1.2, 3.0, 0.2) @label(Blade Thick)
tilt = 22.0     # @range(8, 36, 2)      @label(Blade Pitch °)

hub_r = tip_r * 0.36
blade_len = tip_r - hub_r * 0.72

_hub = revolve([
  (0, 0),
  (tip_r, 0),
  (tip_r, 3.2),
  (tip_r * 0.74, height * 0.22),
  (hub_r * 1.15, height * 0.58),
  (hub_r * 0.72, height),
  (0, height)
], segs=48)

_vanes = [
  box(blade_len, blade_t, height * 0.72, z0=2.4)
    | rot(tilt, 0, 0)
    | move(hub_r * 0.78 + blade_len / 2, 0, 0)
    | rot(0, 0, 360 * i / blades)
  for i in range(blades)
]

impeller = _hub
  | add(_vanes)
  | intersect(cyl(tip_r, height + 6, segs=48, z0=-1))
  | cut(cyl(4.2, height + 8, segs=32, z0=-2))
  | mat("billet_alu", color=(0.78, 0.81, 0.85), metallic=0.92, roughness=0.22)

locknut = cyl(hub_r * 0.58, 5.0, segs=6, z0=height + 0.2)
  | bevel(top_rim, 0.8)
  | cut(cyl(4.2, 10, segs=24, z0=height - 2))
  | mat("anodized_nut", color=(0.18, 0.20, 0.24), metallic=0.84, roughness=0.30)
`,
  },
  {
    id: "artisan-keycap",
    name: "MX Mechanical Keycap",
    nameZh: "MX 机械键盘个性键帽",
    category: "Enclosure",
    unit: "mm",
    tagline: "1U sculpted OEM profile keycap with watertight Cherry MX cross stem",
    taglineZh: "标准 1U OEM 梯形球面键帽，内置精密 Cherry MX 十字菊花轴心",
    code: `# 1U OEM Mechanical Keyboard Keycap with Cherry MX Stem
units("mm")

base_w = 18.0   # @range(16.5, 22.0, 0.5) @label(Base Width)
top_w = 13.4    # @range(11.0, 15.5, 0.2) @label(Top Width)
h = 10.5        # @range(7.5, 14.5, 0.5)  @label(Keycap Height)
wall = 1.6      # @range(1.2, 2.4, 0.1)   @label(Shell Wall)
stem_h = 6.2    # @range(4.5, 8.0, 0.2)   @label(MX Stem Depth)

hb = base_w / 2
ht = top_w / 2
hbi = hb - wall
hti = ht - wall

s0 = [(-hb, -hb), (hb, -hb), (hb, hb), (-hb, hb)]
s1 = [(-ht, -ht), (ht, -ht), (ht, ht), (-ht, ht)]
s0i = [(-hbi, -hbi), (hbi, -hbi), (hbi, hbi), (-hbi, hbi)]
s1i = [(-hti, -hti), (hti, -hti), (hti, hti), (-hti, hti)]

_outer = loft([(0, s0), (h, s1)], segs=4)
  | bevel(vertical, 1.2, segs=3)

_cavity = loft([(-0.5, s0i), (h - wall, s1i)], segs=4)

_cap_shell = _outer
  | cut(_cavity)

_mx_stem = cyl(2.75, stem_h, segs=28, z0=h - wall - stem_h + 0.4)
  | cut(box(4.15, 1.35, stem_h + 2, z0=h - wall - stem_h - 0.5))
  | cut(box(1.35, 4.15, stem_h + 2, z0=h - wall - stem_h - 0.5))

keycap = _cap_shell
  | add(_mx_stem)
  | mat("pbt_obsidian", color=(0.16, 0.16, 0.18), metallic=0.06, roughness=0.58)

legend = text3d("A", height=4.6, depth=0.6)
  | align_z0(h + 0.05)
  | mat("amber_inlay", color=(0.94, 0.62, 0.14), metallic=0.15, roughness=0.40)
`,
  },
  {
    id: "acoustic-grille",
    name: "Braun Speaker Grille",
    nameZh: "博朗风极简多孔音箱面板",
    category: "Architectural",
    unit: "mm",
    tagline: "Dieter Rams inspired concentric perforated aluminum speaker faceplate",
    taglineZh: "致敬 Dieter Rams 的极简同心圆阵穿孔铝合金音箱前面板配吸音背衬",
    code: `# Dieter Rams Inspired Concentric Perforated Speaker Faceplate
units("mm")

w = 96.0       # @range(76, 130, 2)    @label(Panel Size)
t = 4.2        # @range(2.5, 8.0, 0.5) @label(Plate Thick)
corner = 8.0   # @range(2.0, 14.0, 1)  @label(Corner Radius)
hole_r = 2.0   # @range(1.2, 2.8, 0.2) @label(Hole Radius)
ring_n = 12    # @range(8, 16, 2)      @label(Outer Ring Holes)

def ring(n, rad) = [(rad * cos(2 * pi * i / n), rad * sin(2 * pi * i / n), 0) for i in range(n)]

r1 = w * 0.14
r2 = w * 0.27
r3 = w * 0.39

_c0 = cyl(hole_r, t + 6, segs=16, z0=-2)
_c1 = cyl(hole_r, t + 6, segs=16, z0=-2, at=ring(6, r1))
_c2 = cyl(hole_r, t + 6, segs=16, z0=-2, at=ring(ring_n, r2))
_c3 = cyl(hole_r, t + 6, segs=16, z0=-2, at=ring(ring_n + 6, r3))

faceplate = box(w, w, t, z0=0)
  | bevel(vertical, corner, segs=4)
  | cut(_c0)
  | cut(_c1)
  | cut(_c2)
  | cut(_c3)
  | mat("silver_alu", color=(0.82, 0.81, 0.78), metallic=0.84, roughness=0.30)

acoustic_mesh = box(w - 8, w - 8, 1.8, z0=-2.0)
  | bevel(vertical, max(1.0, corner - 3), segs=3)
  | mat("matte_charcoal", color=(0.13, 0.13, 0.14), metallic=0.10, roughness=0.82)
`,
  },
  {
    id: "geneva-drive",
    name: "Geneva Intermittent Drive",
    nameZh: "马耳他十字间歇机构",
    category: "Mechanical",
    unit: "mm",
    tagline: "4-slot Maltese cross wheel paired with rotating drive crank & index pin",
    taglineZh: "四槽黄铜马耳他十字槽轮、钢制主动曲柄拨盘与可动拨销机构",
    code: `# 4-Slot Maltese Cross Geneva Intermittent Mechanism
units("mm")

r_wheel = 28.0  # @range(22, 38, 1)     @label(Cross Radius)
h = 6.5         # @range(4.0, 12.0, 0.5) @label(Wheel Thick)
slot_w = 5.2    # @range(4.0, 7.2, 0.2) @label(Slot Width)
crank = 0.0     # @range(-45, 45, 5)    @label(Crank Angle °)

cd = r_wheel * 1.4142
pin_r = (slot_w - 0.8) / 2
crank_r = r_wheel * 0.92

_slots = [
  box(r_wheel * 0.85, slot_w, h + 4, z0=-2)
    | move(r_wheel * 0.72, 0, 0)
    | rot(0, 0, 90 * i)
  for i in range(4)
]

_cutouts = [
  cyl(r_wheel * 0.44, h + 4, segs=28, z0=-2)
    | move(r_wheel * 1.02, 0, 0)
    | rot(0, 0, 45 + 90 * i)
  for i in range(4)
]

maltese_wheel = cyl(r_wheel, h, segs=48, z0=0)
  | cut(_slots)
  | cut(_cutouts)
  | cut(cyl(4.0, h + 4, segs=28, z0=-2))
  | mat("swiss_brass", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.25)

drive_crank = cyl(crank_r * 0.68, h * 0.6, segs=40, z0=-h * 0.75)
  | add(cyl(pin_r, h + 2.5, segs=24, z0=-h * 0.3) | move(-crank_r * 0.56, 0, 0))
  | rot(0, 0, crank)
  | move(cd, 0, 0)
  | mat("drive_steel", color=(0.66, 0.71, 0.78), metallic=0.92, roughness=0.22)

base_plate = box(cd + r_wheel * 2.1, r_wheel * 2.2, 3.6, z0=-h * 0.75 - 4.0)
  | bevel(vertical, 6.0, segs=4)
  | move(cd / 2, 0, 0)
  | mat("anodized_base", color=(0.16, 0.17, 0.19), metallic=0.75, roughness=0.38)
`,
  },
  {
    id: "cam-follower",
    name: "Eccentric Cam & Follower",
    nameZh: "偏心凸轮配顶杆机构",
    category: "Mechanical",
    unit: "mm",
    tagline: "Animated eccentric steel cam driving a reciprocating brass tappet follower",
    taglineZh: "可实时动画驱动的偏心钢制凸轮、黄铜往复顶杆与阳极黑导向座",
    code: `# Eccentric Cam & Reciprocating Brass Follower (Press ▶ on Cam Angle!)
units("mm")

cam_r = 22.0     # @range(16, 30, 1)     @label(Cam Radius)
ecc = 6.5        # @range(3.0, 10.0, 0.5) @label(Eccentricity)
thick = 10.0     # @range(6, 16, 1)      @label(Cam Thickness)
cam_deg = 0.0    # @range(0, 360, 10)    @label(Cam Angle °)

lift = ecc * cos(rad(cam_deg))
follower_z = cam_r + lift + 0.45

cam = cyl(cam_r, thick, segs=48, axis=y)
  | move(0, 0, ecc)
  | rot(0, -cam_deg, 0)
  | cut(cyl(4.5, thick + 6, segs=28, axis=y))
  | mat("hardened_cam", color=(0.68, 0.72, 0.78), metallic=0.92, roughness=0.20)

cam_shaft = cyl(4.2, thick + 14, segs=28, axis=y)
  | mat("oxide_shaft", color=(0.18, 0.20, 0.23), metallic=0.84, roughness=0.36)

follower = cyl(9.5, 4.0, segs=36, z0=follower_z)
  | add(cyl(4.2, 26.0, segs=28, z0=follower_z + 3.6))
  | mat("brass_tappet", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.25)

guide = box(24.0, 18.0, 14.0, z0=cam_r + ecc + 7.5)
  | bevel(vertical, 3.0, segs=3)
  | cut(cyl(4.7, 20.0, segs=28, z0=cam_r + ecc + 5.0))
  | mat("anodized_guide", color=(0.20, 0.22, 0.26), metallic=0.76, roughness=0.34)
`,
  },
  {
    id: "gyro-gimbal",
    name: "3-Axis Gyroscope Gimbal",
    nameZh: "三轴同心陀螺仪万向环",
    category: "Industrial",
    unit: "mm",
    tagline: "Concentric print-in-place gimbal rings with orthogonal trunnions & copper core",
    taglineZh: "3D 打印经典三轴同心嵌套万向环（拉丝钢/黄铜/青灰）配实心紫铜陀螺球芯",
    code: `# Concentric 3-Axis Gyroscope Gimbal Assembly
units("mm")

outer_r = 42.0   # @range(32, 56, 2)     @label(Outer Radius)
ring_w = 4.2     # @range(3.0, 6.0, 0.2) @label(Ring Width)
gap = 2.2        # @range(1.2, 4.0, 0.2) @label(Clearance Gap)
h = 10.0         # @range(6, 16, 1)      @label(Ring Height)
tilt_mid = 18.0  # @range(-45, 45, 3)    @label(Mid Ring Tilt °)

r1_out = outer_r
r1_in = r1_out - ring_w
r2_out = r1_in - gap
r2_in = r2_out - ring_w
r3_out = r2_in - gap
r3_in = r3_out - ring_w
core_r = max(6.0, r3_in - gap - 1.5)

outer_ring = pipe(r1_out, r1_in, h)
  | mat("steel_outer", color=(0.68, 0.72, 0.78), metallic=0.92, roughness=0.22)

middle_ring = pipe(r2_out, r2_in, h)
  | rot(tilt_mid, 0, 0)
  | mat("brass_middle", color=(0.85, 0.68, 0.30), metallic=0.88, roughness=0.25)

inner_ring = pipe(r3_out, r3_in, h)
  | rot(tilt_mid, -tilt_mid * 0.8, 0)
  | mat("slate_inner", color=(0.24, 0.36, 0.40), metallic=0.80, roughness=0.30)

gyro_core = sphere(core_r, segs=36)
  | mat("copper_core", color=(0.84, 0.48, 0.30), metallic=0.92, roughness=0.20)
`,
  },
];
