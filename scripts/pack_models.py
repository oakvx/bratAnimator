#!/usr/bin/env python3
"""Makes light GLB files for the 3D scenes out of open-licence models.

    python3 -I scripts/pack_models.py SITE KAYKIT KHRONOS

SITE     checkout of oakvx/oakvx.github.io (Poly Haven models, already light)
KAYKIT   folder with the KayKit packs
KHRONOS  checkout of KhronosGroup/glTF-Sample-Assets

Keeps only the animations and parts that are used, stores normals and texture
coordinates in fewer bytes and re-encodes pictures as WebP. Needs numpy, Pillow.
Origins and licences are listed in assets/models/CREDITS.md.
"""
import io, json, os, re, struct, sys
import numpy as np
from PIL import Image

TYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


class Model:
    def __init__(self, path):
        self.dir = os.path.dirname(path)
        data = open(path, "rb").read()
        if data[:4] == b"glTF":
            size = struct.unpack("<I", data[12:16])[0]
            self.json = json.loads(data[20:20 + size])
            self.buffers = [data[28 + size:]]
        else:
            self.json = json.loads(data)
            self.buffers = [open(os.path.join(self.dir, b["uri"]), "rb").read() for b in self.json["buffers"]]

    def view(self, index):
        v = self.json["bufferViews"][index]
        start = v.get("byteOffset", 0)
        return self.buffers[v["buffer"]][start:start + v["byteLength"]], v.get("byteStride")

    def accessor(self, index):
        a = self.json["accessors"][index]
        kind, width = TYPES[a["componentType"]], WIDTH[a["type"]]
        if "bufferView" not in a:
            return np.zeros((a["count"], width), kind)
        data, stride = self.view(a["bufferView"])
        item = np.dtype(kind).itemsize * width
        offset = a.get("byteOffset", 0)
        if stride and stride != item:
            rows = [np.frombuffer(data, kind, width, offset + i * stride) for i in range(a["count"])]
            return np.array(rows)
        return np.frombuffer(data, kind, a["count"] * width, offset).reshape(-1, width)

    def image(self, index):
        item = self.json["images"][index]
        if "uri" in item:
            return Image.open(os.path.join(self.dir, item["uri"]))
        return Image.open(io.BytesIO(self.view(item["bufferView"])[0]))


class Writer:
    def __init__(self):
        self.blob = bytearray()
        self.views, self.accessors = [], []

    def add(self, data, target=None):
        while len(self.blob) % 4:
            self.blob.append(0)
        view = {"buffer": 0, "byteOffset": len(self.blob), "byteLength": len(data)}
        if target:
            view["target"] = target
        self.blob += data
        self.views.append(view)
        return len(self.views) - 1

    def array(self, values, kind, normalized=False, bounds=False, target=None):
        values = np.ascontiguousarray(values)
        count, width = values.shape
        item = values.dtype.itemsize * width
        data = values.tobytes()
        stride = None
        if target == 34962 and item % 4:          # vertex data is aligned to 4 bytes
            stride = (item + 3) // 4 * 4
            data = b"".join(row.tobytes() + b"\0" * (stride - item) for row in values)
        view = self.add(data, target)
        if stride:
            self.views[view]["byteStride"] = stride
        a = {"bufferView": view, "componentType": next(k for k, v in TYPES.items() if v == values.dtype.type), "count": count, "type": kind}
        if normalized:
            a["normalized"] = True
        if bounds:
            a["min"], a["max"] = values.min(0).tolist(), values.max(0).tolist()
        self.accessors.append(a)
        return len(self.accessors) - 1


def pack(source, target, animations=(), drop=None, drop_materials=None, texture=1024, attributes=("POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"),
         quality=82, pictures=True, rename=None):
    model = source if isinstance(source, Model) else Model(source)
    j, out = model.json, Writer()
    result = {"asset": {"version": "2.0", "generator": "brat animator pack_models.py"}, "scene": 0, "scenes": j["scenes"][:1]}
    result["nodes"] = json.loads(json.dumps(j["nodes"]))
    drop = re.compile(drop) if drop else None
    drop_materials = re.compile(drop_materials) if drop_materials else None
    done = {}

    def once(index, key, build):
        if (index, key) not in done:
            done[(index, key)] = build()
        return done[(index, key)]

    used = set()
    meshes = {}
    result["meshes"] = []
    for node in result["nodes"]:
        if "mesh" not in node:
            continue
        if drop and drop.search(node.get("name") or ""):
            node.pop("mesh"), node.pop("skin", None)
            continue
        old = node["mesh"]
        if old not in meshes:
            primitives = []
            for p in j["meshes"][old]["primitives"]:
                name = j["materials"][p["material"]].get("name", "") if "material" in p else ""
                if drop_materials and drop_materials.search(name):
                    continue
                new = {"attributes": {}, "mode": p.get("mode", 4)}
                if "material" in p:
                    new["material"] = p["material"]
                    used.add(p["material"])
                for key in attributes:
                    if key not in p["attributes"]:
                        continue
                    index = p["attributes"][key]
                    info = j["accessors"][index]

                    def build(index=index, key=key, info=info):
                        v = model.accessor(index)
                        if key == "NORMAL" and v.dtype == np.float32:
                            return out.array(np.round(v * 127).astype(np.int8), "VEC3", True, target=34962)
                        if key.startswith("TEXCOORD") and v.dtype == np.float32 and v.min() >= 0 and v.max() <= 1:
                            return out.array(np.round(v * 65535).astype(np.uint16), "VEC2", True, target=34962)
                        if key == "WEIGHTS_0" and v.dtype == np.float32:
                            return out.array(np.round(v * 65535).astype(np.uint16), "VEC4", True, target=34962)
                        if key == "JOINTS_0":
                            return out.array(v.astype(np.uint8) if v.max() < 256 else v, "VEC4", target=34962)
                        return out.array(v, info["type"], info.get("normalized", False), key == "POSITION", 34962)
                    new["attributes"][key] = once(index, key, build)
                if "indices" in p:
                    def indices(index=p["indices"]):
                        v = model.accessor(index)
                        return out.array(v.astype(np.uint16) if v.max() < 65535 else v.astype(np.uint32), "SCALAR", target=34963)
                    new["indices"] = once(p["indices"], "index", indices)
                primitives.append(new)
            if primitives:
                result["meshes"].append({"name": j["meshes"][old].get("name", ""), "primitives": primitives})
                meshes[old] = len(result["meshes"]) - 1
            else:
                meshes[old] = None
        if meshes[old] is None:
            node.pop("mesh")
        else:
            node["mesh"] = meshes[old]
    if j.get("skins"):
        result["skins"] = []
        for skin in j["skins"]:
            skin = dict(skin)
            if "inverseBindMatrices" in skin:
                skin["inverseBindMatrices"] = out.array(model.accessor(skin["inverseBindMatrices"]), "MAT4")
            result["skins"].append(skin)
    kept = [a for a in j.get("animations", []) if a.get("name") in animations]
    if kept:
        result["animations"] = []
        for a in kept:
            samplers = []
            for s in a["samplers"]:
                values = model.accessor(s["output"])
                info = j["accessors"][s["output"]]
                still = len(values) > 2 and s.get("interpolation") != "CUBICSPLINE" and np.abs(values - values[0]).max() < 1e-4
                times = model.accessor(s["input"])
                if still:
                    values, times = values[[0, -1]], times[[0, -1]]
                samplers.append({"interpolation": s.get("interpolation", "LINEAR"),
                                 "input": out.array(times, "SCALAR", bounds=True), "output": out.array(values, info["type"], info.get("normalized", False))})
            result["animations"].append({"name": a["name"], "samplers": samplers, "channels": a["channels"]})

    # materials, textures, pictures
    result["materials"] = json.loads(json.dumps(j.get("materials", [])))
    for m in result["materials"]:
        if m.get("extensions"):
            m["extensions"].pop("KHR_materials_variants", None)
    if pictures and j.get("textures"):
        wanted = set()

        def scan(item):
            if isinstance(item, dict):
                for key, value in item.items():
                    if key.endswith("Texture") and isinstance(value, dict) and "index" in value:
                        wanted.add(value["index"])
                    scan(value)
            elif isinstance(item, list):
                for value in item:
                    scan(value)
        scan([m for i, m in enumerate(result["materials"]) if i in used])
        pictures_out, textures = [], []
        order = {}
        for index, t in enumerate(j["textures"]):
            image = t.get("extensions", {}).get("EXT_texture_webp", {}).get("source", t.get("source"))
            if index not in wanted:
                textures.append({"sampler": 0, "source": 0})
                continue
            if image not in order:
                picture = model.image(image)
                picture = picture.convert("RGBA" if "A" in picture.getbands() or picture.mode == "P" else "RGB")
                if max(picture.size) > texture:
                    k = texture / max(picture.size)
                    picture = picture.resize((max(1, round(picture.width * k)), max(1, round(picture.height * k))), Image.LANCZOS)
                data = io.BytesIO()
                picture.save(data, "WEBP", quality=quality, method=6)
                order[image] = len(pictures_out)
                pictures_out.append({"mimeType": "image/webp", "bufferView": out.add(data.getvalue())})
            item = {"extensions": {"EXT_texture_webp": {"source": order[image]}}}
            if "sampler" in t:
                item["sampler"] = t["sampler"]
            textures.append(item)
        for t in textures:
            if "source" in t:
                t.clear()
                t["extensions"] = {"EXT_texture_webp": {"source": 0}}
        result["textures"], result["images"] = textures, pictures_out
        if j.get("samplers"):
            result["samplers"] = j["samplers"]
    elif not pictures:
        for m in result["materials"]:
            for key in ("baseColorTexture", "metallicRoughnessTexture"):
                m.get("pbrMetallicRoughness", {}).pop(key, None)
            for key in ("normalTexture", "occlusionTexture", "emissiveTexture"):
                m.pop(key, None)
    result["accessors"], result["bufferViews"] = out.accessors, out.views
    text = json.dumps(result)
    names = sorted(set(re.findall(r'"((?:KHR|EXT)_[A-Za-z_]+)"', text)) | {"KHR_mesh_quantization"})
    result["extensionsUsed"] = names
    result["extensionsRequired"] = [n for n in ("KHR_mesh_quantization", "EXT_texture_webp") if n in names]
    save(result, out.blob, target)


def save(result, blob, target):
    while len(blob) % 4:
        blob.append(0)
    result["buffers"] = [{"byteLength": len(blob)}]
    text = json.dumps(result, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)))
        f.write(struct.pack("<I4s", len(text), b"JSON") + text)
        f.write(struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    print(f"{os.path.getsize(target) / 1024:8.0f} KB  {target}")


def merge(paths, target, picture, size=1024):
    """Several small props that share one picture, as named parts of one file."""
    out = Writer()
    result = {"asset": {"version": "2.0", "generator": "brat animator pack_models.py"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": []}
    for name, path in paths:
        model = Model(path)
        primitives = []

        def walk(index, parent):
            node = model.json["nodes"][index]
            if "matrix" in node:
                local = np.array(node["matrix"]).reshape(4, 4).T
            else:
                x, y, z, w = node.get("rotation", [0, 0, 0, 1])
                r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                              [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
                local = np.eye(4)
                local[:3, :3] = r * np.array(node.get("scale", [1, 1, 1]))
                local[:3, 3] = node.get("translation", [0, 0, 0])
            world = parent @ local
            if "mesh" in node:
                for p in model.json["meshes"][node["mesh"]]["primitives"]:
                    a = p["attributes"]
                    pos = (model.accessor(a["POSITION"]) @ world[:3, :3].T + world[:3, 3]).astype(np.float32)
                    nor = model.accessor(a["NORMAL"]) @ np.linalg.inv(world[:3, :3])
                    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
                    uv = np.clip(model.accessor(a["TEXCOORD_0"]), 0, 1)
                    primitives.append({"attributes": {"POSITION": out.array(pos, "VEC3", bounds=True, target=34962),
                                                      "NORMAL": out.array(np.round(nor * 127).astype(np.int8), "VEC3", True, target=34962),
                                                      "TEXCOORD_0": out.array(np.round(uv * 65535).astype(np.uint16), "VEC2", True, target=34962)},
                                       "indices": out.array(model.accessor(p["indices"]).astype(np.uint16), "SCALAR", target=34963), "material": 0})
            for child in node.get("children", []):
                walk(child, world)
        for root in model.json["scenes"][0]["nodes"]:
            walk(root, np.eye(4))
        result["meshes"].append({"name": name, "primitives": primitives})
        result["nodes"].append({"name": name, "mesh": len(result["meshes"]) - 1})
        result["scenes"][0]["nodes"].append(len(result["nodes"]) - 1)
    image = Image.open(picture).convert("RGB")
    image.thumbnail((size, size), Image.LANCZOS)
    data = io.BytesIO()
    image.save(data, "WEBP", quality=90, method=6)
    result["images"] = [{"mimeType": "image/webp", "bufferView": out.add(data.getvalue())}]
    result["textures"] = [{"extensions": {"EXT_texture_webp": {"source": 0}}}]
    result["materials"] = [{"name": "props", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.85}}]
    result["accessors"], result["bufferViews"] = out.accessors, out.views
    result["extensionsUsed"] = result["extensionsRequired"] = ["EXT_texture_webp", "KHR_mesh_quantization"]
    save(result, out.blob, target)


def bundle(path, target):
    """A model that is already light: the same data in a single file."""
    model, out = Model(path), Writer()
    result = model.json
    views = [out.add(model.view(i)[0], v.get("target")) for i, v in enumerate(result["bufferViews"])]
    for i, v in enumerate(result["bufferViews"]):
        if "byteStride" in v:
            out.views[views[i]]["byteStride"] = v["byteStride"]
    for image in result.get("images", []):
        if "uri" in image:
            data = open(os.path.join(model.dir, image.pop("uri")), "rb").read()
            image["bufferView"] = out.add(data)
    result["bufferViews"] = out.views
    save(result, out.blob, target)


def radiance(source, target, width):
    """Shrinks a Radiance .hdr panorama."""
    data = open(source, "rb").read()
    head, rest = data.split(b"\n\n", 1)
    line, body = rest.split(b"\n", 1)
    _, h, _, w = line.split()
    h, w = int(h), int(w)
    raw = np.frombuffer(body, np.uint8)
    rows, at = np.zeros((h, w, 4), np.uint8), 0
    for y in range(h):
        assert raw[at] == 2 and raw[at + 1] == 2
        at += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(raw[at]); at += 1
                if n > 128:
                    rows[y, x:x + n - 128, c] = raw[at]; at += 1; x += n - 128
                else:
                    rows[y, x:x + n, c] = raw[at:at + n]; at += n; x += n
    light = rows[..., :3].astype(np.float64) * np.where(rows[..., 3:] > 0, 2.0 ** (rows[..., 3:].astype(np.int32) - 136), 0)
    k = w // width
    small = light[:h // k * k, :width * k].reshape(h // k, k, width, k, 3).mean((1, 3))
    top = small.max(-1)
    mantissa, exponent = np.frexp(np.maximum(top, 1e-32))
    scale = np.where(top > 1e-32, mantissa * 256 / np.maximum(top, 1e-32), 0)
    rgbe = np.dstack([np.clip(small * scale[..., None], 0, 255), np.where(top > 1e-32, exponent + 128, 0)]).astype(np.uint8)
    out = bytearray(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n" % rgbe.shape[:2])
    for row in rgbe:
        out += bytes([2, 2, width >> 8, width & 255])
        for c in range(4):
            x, line = 0, row[:, c]
            while x < width:
                run = 1
                while x + run < width and run < 127 and line[x + run] == line[x]:
                    run += 1
                if run > 3:
                    out += bytes([128 + run, line[x]]); x += run
                    continue
                start = x
                while x < width and x - start < 128 and not (x + 3 < width and line[x] == line[x + 1] == line[x + 2] == line[x + 3]):
                    x += 1
                out += bytes([x - start]) + line[start:x].tobytes()
    open(target, "wb").write(out)
    print(f"{len(out) / 1024:8.0f} KB  {target}")


def surface(folder, target, size, parts=("diff", "nor", "arm")):
    for part in parts:
        image = Image.open(os.path.join(folder, part + ".jpg")).convert("RGB").resize((size, size), Image.LANCZOS)
        path = f"{target}-{part}.webp"
        image.save(path, "WEBP", quality=84 if part == "diff" else 80, method=6)
        print(f"{os.path.getsize(path) / 1024:8.0f} KB  {path}")


if __name__ == "__main__":
    site, kaykit, khronos = sys.argv[1:4]
    home = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
    out = lambda name: os.path.normpath(os.path.join(home, name))
    people = kaykit + "/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures"
    autumn = kaykit + "/kaykit-halloween-bits-1.0/addons/kaykit_halloween_bits/Assets/gltf"
    moves = ("Sit_Floor_Idle", "Sit_Floor_Pose", "Sit_Chair_Idle", "Idle", "Interact", "Use_Item", "Cheer", "Unarmed_Idle")
    hands = r"Knife|Crossbow|Throwable|Sword|Shield|Axe|Mug|Wand|Staff|Spellbook|Badge|Offhand|1H_|2H_"
    for who in ("Rogue", "Mage"):
        pack(f"{people}/Characters/gltf/{who}.glb", out(f"models/{who.lower()}.glb"), moves, hands, texture=1024, quality=92)
    names = ["tree_pine_orange_large", "tree_pine_orange_medium", "tree_pine_orange_small", "tree_pine_yellow_large", "tree_pine_yellow_medium", "tree_pine_yellow_small",
             "tree_dead_medium", "post_lantern", "lantern_standing", "pumpkin_orange", "pumpkin_yellow", "pumpkin_orange_small", "pumpkin_yellow_small", "bench", "path_A", "path_B", "path_D", "fence", "fence_broken"]
    merge([(n, f"{autumn}/{n}.gltf") for n in names], out("models/autumn.glb"), autumn + "/halloweenbits_texture.png")
    merge([("mug", people + "/Assets/gltf/mug_full.gltf")], out("models/mug.glb"), people + "/Assets/gltf/barbarian_texture.png", 256)
    pack(khronos + "/Models/CarConcept/glTF-WEBP/CarConcept.gltf", out("models/car.glb"), drop=r"Engine|HoodUnder|HoodInterior|Pedal|Emblem|License|Underside$|RearHatch|Wipers$|SeatsFrame|InteriorDoor|InteriorRearPanels|InteriorMid|HandleL|HandleR|Axles", texture=512, quality=80)
    for source, name in (("desk_lamp_arm_01", "lamp"), ("potted_plant_04", "plant"), ("boombox", "boombox")):
        pack(f"{site}/gioco/asset/modelli/{source}.glb", out(f"models/{name}.glb"), texture=512, quality=84)
    pond = site + "/assets/lago/"
    bundle(pond + "papera.gltf", out("models/duck.glb"))
    bundle(pond + "arbusto.gltf", out("models/shrub.glb"))
    pebbles = Image.open(pond + "sassi.jpg").convert("RGB")
    pebbles.save(out("textures/pebbles.webp"), "WEBP", quality=84, method=6)
    for i in (1, 2, 3):
        for part in ("", "-nor"):
            Image.open(f"{pond}ninfea-{i}{part}.webp").save(out(f"textures/lily-{i}{part}.webp"), "WEBP", quality=88, method=6)
    for name in ("interno-caldo", "notte"):
        radiance(f"{site}/gioco/asset/hdr/{name}.hdr", out(f"models/{ {'interno-caldo': 'workshop', 'notte': 'night'}[name] }.hdr"), 512)
    for source, name, size in (("mattoni", "bricks", 1024), ("legno-scuro", "planks", 1024), ("cemento", "concrete", 1024), ("parquet", "parquet", 1024)):
        surface(f"{site}/gioco/asset/texture/{source}", out(f"textures/{name}"), size)
