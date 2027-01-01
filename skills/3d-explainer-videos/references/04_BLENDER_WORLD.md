# 04 - Building the world in Blender (from code)

Everything is built by `blender/set_build.py`: primitives, curves, modifiers and node materials. No downloaded
models, no clicking. Start from the closest example (`tools/new_project.py`) and keep its helpers.

## The look (already set in shots.py / test_still.py)
- EEVEE, 720x1280 (HD) or 360x640 (preview), 30 fps; samples 20 (HD) / 8 (preview).
- Colour: `view_transform = 'Standard'`, look `'Medium High Contrast'`, exposure `-0.15`. Shadows + screen ray tracing on.
- Light: one strong warm sun (energy about 4.2, colour (1.0, 0.93, 0.80), angle 3°) + a blue sky world (strength about 0.75).
  The tilapia example animates the sky/sun for dawn, night, noon (the LOOK states in shots.py).
- Camera: Track-To constraint onto an empty `CamTarget`; light depth of field in HD (f/5.6), none in preview.
  Optional `CamFill` area light parented to the camera for close-ups in dark scenes.
- Stylised low-poly: soft colours, noise-textured materials (`noisy()`), smooth shading on round things.

## Coordinates
Metres, Z up, the camera usually looks toward +Y. Keep the main subject near the origin and about life size
(a person is about 1.7 m), so camera distances and depth of field stay natural.

## Kit functions in the examples' set_build.py (reuse them)
| Function | Makes |
|---|---|
| `mat(name, color, rough, metal, alpha, emit, emit_k, blended, dithered)` | Principled material (alpha < 1 = see-through) |
| `noisy(m, color2, scale)` | adds a noise colour variation (soil, wood, concrete, grass) |
| `value_node(m, 'Name', v)` + `math_node(...)` | a named value inside a material that shots.py animates (glow, level, wave time) |
| `cyl / box / sphere / empty / mesh_obj` | primitives (location, rotation, parent, material) |
| `text(name, body, loc, size, m, ...)` | 3D text: use it for the channel name (`BRAND`) on signs, plates, tags |
| `curve(name, points, radius, m)` / `sag(a, b)` | pipes, cables, wires, flow arrows (animate `bevel_factor_end` to "draw" them) |
| `leaf_mesh`, `banana_tree`, `coconut_tree`, `build_vegetation` | tropical plants |
| `build_world()` | sky + sun (+ moon) |
| `build_ground`, `heightfield`, `build_fence`, `build_house` | yard, soil, fence with the brand sign, small house with a red roof |
| `Boxes` class | merges hundreds of small boxes/dots into ONE mesh (fast): grass, fish schools, bubbles, rain |
| `show(o, on, frame)` / `set_xray(S, on, frame)` | hide/show with keyframes; x-ray switch |
| `build_all()` | builds everything and returns a dict of the important objects for shots.py |

## X-ray (seeing inside)
- **Sliced ground** (tilapia example): the ground is cut at y = 0. Everything in front hangs under the empty
  `FrontRig`; `set_xray(S, True, frame)` hides it and shows a section face (soil layers, water like a glass tank).
  Props flagged `ob['opt'] = True` are skipped, so shots.py controls them.
- **See-through materials**: alpha 0.2-0.5 for walls, tanks, pipes, skin, phone cases; put a slightly glowing
  material on what flows inside (water, air, electricity, blood) so it reads.
- **Exploded view**: move parts apart along one axis over 1 s, labelled by pills.

## Settings per niche (build from the same kit)
| Niche | Setting |
|---|---|
| House, water, power, farm, animals, roads | tropical yard: brown soil, grass, banana + coconut trees, wooden fence, hazy hills, small house with a red roof |
| Kitchen, food | an open kitchen cut in half: tiled floor, counter, window with sun, the stove/pot/ref as the hero |
| Cars, machines | a workshop or roadside: concrete floor, tool wall, the machine big and cut open |
| Gadgets, body, science, money | a clean studio: soft gradient sky, a coloured round floor, the hero object 2-10x real size, see-through shell |
| Disasters, cities | a street or barangay block from boxes; rain/wind/flood as particles built with `Boxes` |

## Channel name
`BRAND = '@ChannelName'` at the top of set_build.py. Put it on at least one prop the camera sees clearly
(sign, plate, tag, sack, box), in the world, at a readable size. Never as a floating watermark.

## Speed (it matters: every second per frame is about 1 hour per 2-minute video)
- Merge small repeated things with `Boxes` (one object instead of 500).
- Use few, simple materials; avoid big transparent areas overlapping each other.
- Hide what the camera cannot see in a shot (`vis()` in shots.py).
- Measured on a laptop with Intel Iris Xe: preview 1.1-1.5 s/frame, HD 2.1-3.8 s/frame for a full yard scene.

## Look-dev check (before the voice)
`python tools/blender.py -b -y --python projects/<p>/blender/test_still.py -- projects/<p>/out/look --fast`
renders stills from candidate camera spots (edit the `render(...)` calls in test_still.py). LOOK at each one:
- Is the hero object big and clear at phone size? Is anything too dark, too grey, too small, or hidden behind something?
- Does the x-ray read (can you tell what is inside)? Is the brand readable?
- Is the camera too tight (things cut at the edges) or too far (hero under 1/3 of the frame)?
Fix and render again before showing the user.
