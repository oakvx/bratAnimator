# Models, textures and fonts of the 3D scenes

Everything here comes from open-licence sources or was made for this project.
The files were made lighter with `scripts/pack_models.py`: fewer parts and
animations, compact numbers, pictures re-encoded as WebP.

## Attribution required

| File | Work | Author | Licence |
| --- | --- | --- | --- |
| `car.glb` | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | Eric Chadwick / Darmstadt Graphics Group GmbH | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Changes to the car: badges, licence plate, engine, pedals and other hidden parts
removed, materials simplified, paint recoloured by the scene.

**A video made with the *Night drive* scene shows this car.** Whoever publishes
it should credit it, for example: `Car model: Eric Chadwick / DGG, CC BY 4.0`.
The Style step of the editor shows this line with a Copy button.

## Free to use without attribution (CC0)

| File | Work | Source |
| --- | --- | --- |
| `rogue.glb`, `mage.glb`, `mug.glb` | Character Pack: Adventurers, by Kay Lousberg | [KayKit](https://kaylousberg.com/game-assets) |
| `autumn.glb` | Halloween Bits, by Kay Lousberg | [KayKit](https://kaylousberg.com/game-assets) |
| `duck.glb` | Rubber Duck Toy, by Plat251 | [Poly Haven](https://polyhaven.com/models) |
| `shrub.glb` | Shrub 01, by Rico Cilliers | [Poly Haven](https://polyhaven.com/models) |
| `lamp.glb` | `desk_lamp_arm_01` | [Poly Haven](https://polyhaven.com/models) |
| `plant.glb` | `potted_plant_04` | [Poly Haven](https://polyhaven.com/models) |
| `boombox.glb` | `boombox` | [Poly Haven](https://polyhaven.com/models) |
| `workshop.hdr` | `artist_workshop` | [Poly Haven](https://polyhaven.com/hdris) |
| `night.hdr` | `moonless_golf` | [Poly Haven](https://polyhaven.com/hdris) |
| `../textures/pebbles.webp` | River Small Rocks, by Rob Tuytel | [Poly Haven](https://polyhaven.com/textures) |
| `../textures/bricks-*` | `brick_wall_001` | [Poly Haven](https://polyhaven.com/textures) |
| `../textures/planks-*` | `old_wood_floor` | [Poly Haven](https://polyhaven.com/textures) |
| `../textures/concrete-*` | `brushed_concrete` | [Poly Haven](https://polyhaven.com/textures) |
| `../textures/parquet-*` | `wood_floor` | [Poly Haven](https://polyhaven.com/textures) |
| `beach.hdr`, `../textures/beach.webp`, `../textures/beach-near.webp`, `../textures/beach-water.webp` | Secluded Beach, by Greg Zaal | [Poly Haven](https://polyhaven.com/a/secluded_beach) |
| `../textures/night.webp`, `../textures/night-one.webp`, `../textures/night-two.webp`, `../textures/night-around.webp` | Shanghai Bund, by Greg Zaal | [Poly Haven](https://polyhaven.com/a/shanghai_bund) |
| `../textures/beach-grain.webp` | Damp Beach Sand | [Poly Haven](https://polyhaven.com/textures) |
| `seashell.glb` | *Cypraecassis rufa*, USNM 1127926 | [Smithsonian Open Access](https://www.si.edu/openaccess) |
| `starfish.glb` | *Linckia laevigata*, USNM E15868 | [Smithsonian Open Access](https://www.si.edu/openaccess) |

The beach is a 360° photograph of a real beach laid on the ground and on the
sky, so that the camera can move in it. `scripts/pack_beach.py` prepares it out
of the 16K original: a small view of everything and a sharp one of the shore.

## Free to use, notice kept

| File | Work | Licence |
| --- | --- | --- |
| `../textures/foam.webp` | Foam photograph from [Crest](https://github.com/wave-harmonic/crest), © 2019 Wave Harmonic and contributors | MIT: `../textures/foam-LICENSE.txt` |
| `../textures/waves-nor.webp` | `waternormals.jpg` from [three.js](https://github.com/mrdoob/three.js) | MIT: `assets/vendor/three/LICENSE` |

## Made for this project or by its author

- The pond water, the caustics and the lily pads (`../textures/lily-*`) come from
  the code of the author's own site, [oakvx.github.io](https://oakvx.github.io/).
- Turntable, amplifier, guitars, drums, microphones, pedals, tent, campfire,
  city, gulf and silk are built in code in `assets/js/stage/` and
  `assets/js/scene3d-*.js`. The lettering types are drawn by `assets/js/flat/`.

## Library and fonts

- [three.js](https://threejs.org/) r187, MIT: `assets/vendor/three/LICENSE`.
- Unbounded and Anton, SIL Open Font License: `assets/fonts/scene3d/*-OFL.txt`.
- Young Serif, Allura, Inter Tight, Stint Ultra Condensed and Roboto Condensed,
  SIL Open Font License: `assets/fonts/poster/*-OFL.txt`.
- Inter Display, SIL Open Font License: `assets/fonts/flow/Inter-OFL.txt`.
- The faces of the lettering types, in `assets/fonts/flat/` with their licences:
  Abril Fatface, Archivo Black, Bangers, Caveat, Chango, Dela Gothic One, Marck
  Script, Playfair Display and Shrikhand (SIL Open Font License); Permanent
  Marker and Special Elite (Apache License 2.0).

No assets of Minecraft, Mojang, Microsoft, Valve or Apple are used.
