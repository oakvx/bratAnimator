/* Instruments modelled for these scenes: acoustic and electric guitar,
 * amplifier, drum kit, microphone. Original shapes, no brands. */
export function createProps(kit) {
    const { THREE, dice } = kit;
    const physical = values => new THREE.MeshPhysicalMaterial(values), standard = values => new THREE.MeshStandardMaterial(values);
    const chrome = standard({ color: 0xdfe3ea, metalness: 1, roughness: 0.16 }), brass = standard({ color: 0xd9a441, metalness: 1, roughness: 0.24 });
    const black = standard({ color: 0x0b0b0c, roughness: 0.45 }), string = standard({ color: 0xe9e2d2, metalness: 1, roughness: 0.3 });
    const add = (parent, geometry, material, at = [0, 0, 0], turn = [0, 0, 0]) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(...at); mesh.rotation.set(...turn); mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (r, h, r2 = r, n = 32) => new THREE.CylinderGeometry(r, r2, h, n);
    const rod = (parent, material, a, b, r) => {
        const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), mesh = add(parent, tube(r, from.distanceTo(to), r, 12), material);
        mesh.position.copy(from).lerp(to, 0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
        return mesh;
    };
    const outline = points => new THREE.Shape(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal").getPoints(90).slice(0, -1).map(p => new THREE.Vector2(p.x, p.y)));
    const mirror = points => [...points, ...points.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    const plate = (shape, depth, bevel, steps = 5) => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: 32 }); g.translate(0, 0, bevel); return g; };
    /* Wood grain drawn once; coordinates of flat plates run over the shape. */
    const grain = (light, dark, seed, lines = 90) => {
        const map = kit.drawing(512, 512, (c, w, h) => {
            const roll = dice(seed);
            c.fillStyle = light; c.fillRect(0, 0, w, h);
            for (let i = 0; i < lines; i++) { const x = roll(0, w), bend = roll(-14, 14); c.strokeStyle = dark; c.globalAlpha = roll(0.05, 0.3); c.lineWidth = roll(0.6, 3.4); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + bend, h * 0.3, x - bend, h * 0.7, x + roll(-6, 6), h); c.stroke(); }
        });
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        return map;
    };
    const spruce = grain("#d9964e", "#8a4a1c", 5), rosewood = grain("#5a2f1c", "#1c0b06", 8, 140), maple = grain("#c98f52", "#7d4a22", 3);

    function neck(parent, { from, length, width, z, frets = 14, head }) {
        const board = new THREE.Shape();
        board.moveTo(-width * 0.56, 0); board.lineTo(width * 0.56, 0); board.lineTo(width * 0.42, length); board.lineTo(-width * 0.42, length);
        const back = add(parent, new THREE.CapsuleGeometry(width * 0.5, length - width * 0.4, 6, 20).scale(1, 1, 0.8), standard({ map: maple, roughness: 0.5 }), [0, from + length / 2, z - width * 0.12]);
        back.castShadow = true;
        add(parent, plate(board, width * 0.24, 0.004, 1), standard({ map: rosewood, roughness: 0.55 }), [0, from, z]);
        for (let i = 1; i <= frets; i++) {
            const y = from + length - length * 1.32 * (1 - Math.pow(2, -i / 12));
            if (y < from + 0.02) break;
            add(parent, box(width * 0.98, 0.005, 0.006), chrome, [0, y, z + width * 0.25]);
            if ([3, 5, 7, 9, 12].includes(i)) add(parent, tube(width * 0.09, 0.003, width * 0.09, 16), standard({ color: 0xf5efe0, roughness: 0.3 }), [0, y + 0.02, z + width * 0.245], [Math.PI / 2, 0, 0]);
        }
        const top = new THREE.Group();
        top.position.set(0, from + length, z + width * 0.05); top.rotation.x = -0.2;
        parent.add(top);
        add(top, plate(outline(mirror([[0, -0.02], [width * 0.5, 0], [width * 0.82, 0.07], [width * 0.86, 0.22], [width * 0.6, 0.27], [0, 0.255]])), width * 0.32, 0.006, 2), head);
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
            const y = 0.07 + i * 0.065;
            add(top, tube(0.009, 0.05, 0.009, 10), chrome, [side * width * 0.5, y, width * 0.4], [Math.PI / 2, 0, 0]);
            add(top, new THREE.SphereGeometry(0.017, 12, 8).scale(1.2, 0.8, 0.5), chrome, [side * width * 1.12, y, width * 0.14]);
        }
    }
    const strings = (parent, a, b, spread, z1, z2) => { for (let i = 0; i < 6; i++) rod(parent, string, [(i / 5 - 0.5) * spread, a, z1], [(i / 5 - 0.5) * spread * 0.78, b, z2], 0.0022 + (5 - i) * 0.0003); };

    /* About 1.9 tall; the origin is the middle of the body, front towards +z. */
    function acoustic() {
        const g = new THREE.Group(), body = outline(mirror([[0, -0.46], [0.24, -0.43], [0.385, -0.24], [0.355, -0.02], [0.262, 0.12], [0.275, 0.30], [0.17, 0.44], [0, 0.465]]));
        add(g, plate(body, 0.2, 0.012), physical({ map: rosewood, roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }), [0, 0, -0.1]);
        const face = add(g, plate(body, 0.012, 0.004, 2), physical({ map: spruce, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.15 }), [0, 0, 0.096]);
        face.scale.set(0.985, 0.985, 1);
        add(g, new THREE.CircleGeometry(0.1, 48), standard({ color: 0x080403, roughness: 1 }), [0, 0.1, 0.1095]);
        for (const [r, w, c] of [[0.108, 0.006, 0x1c0b06], [0.119, 0.005, 0xf0dcae], [0.129, 0.005, 0x1c0b06]]) add(g, new THREE.TorusGeometry(r, w, 6, 64).scale(1, 1, 0.3), standard({ color: c, roughness: 0.4 }), [0, 0.1, 0.109]);
        add(g, plate(outline([[0.1, 0.05], [0.13, 0.13], [0.19, 0.07], [0.24, -0.06], [0.2, -0.16], [0.13, -0.12], [0.12, -0.02]]), 0.005, 0.002, 1), physical({ color: 0x160805, roughness: 0.2, clearcoat: 1 }), [0, 0, 0.108]);
        add(g, box(0.27, 0.05, 0.022), standard({ map: rosewood, roughness: 0.5 }), [0, -0.21, 0.118]);
        add(g, box(0.16, 0.007, 0.03), standard({ color: 0xf5efe0 }), [0, -0.2, 0.121]);
        neck(g, { from: 0.17, length: 0.86, width: 0.105, z: 0.108, head: physical({ map: rosewood, roughness: 0.3, clearcoat: 0.8 }) });
        strings(g, -0.21, 1.04, 0.078, 0.138, 0.142);
        return g;
    }
    function electric(paint) {
        const g = new THREE.Group(), skin = physical({ color: paint, roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06 });
        const body = outline([[0.02, -0.42], [0.22, -0.4], [0.35, -0.24], [0.31, -0.03], [0.225, 0.1], [0.265, 0.25], [0.34, 0.41], [0.25, 0.42], [0.13, 0.27], [0, 0.22], [-0.12, 0.29], [-0.23, 0.5], [-0.345, 0.5], [-0.3, 0.27], [-0.225, 0.1], [-0.3, -0.04], [-0.35, -0.22], [-0.2, -0.4]]);
        add(g, plate(body, 0.11, 0.022), skin, [0, 0, -0.055]);
        add(g, plate(outline([[0.05, 0.2], [0.19, 0.2], [0.17, 0.05], [0.25, -0.1], [0.24, -0.24], [0.13, -0.26], [0.1, -0.1], [-0.1, -0.06], [-0.16, 0.08], [-0.12, 0.22]]), 0.008, 0.003, 1), physical({ color: 0xf3efe6, roughness: 0.3, clearcoat: 0.6 }), [0, 0, 0.053]);
        for (const y of [0.1, -0.12]) { add(g, box(0.15, 0.072, 0.022), black, [0, y, 0.066]); for (let i = 0; i < 6; i++) add(g, tube(0.007, 0.004, 0.007, 10), chrome, [(i / 5 - 0.5) * 0.085, y, 0.078], [Math.PI / 2, 0, 0]); }
        add(g, box(0.13, 0.04, 0.03), chrome, [0, -0.215, 0.07]); add(g, box(0.15, 0.03, 0.024), chrome, [0, -0.275, 0.068]);
        for (const [x, y] of [[0.175, -0.165], [0.215, -0.235], [0.15, -0.235]]) add(g, tube(0.02, 0.03, 0.023, 24), chrome, [x, y, 0.072], [Math.PI / 2, 0, 0]);
        neck(g, { from: 0.17, length: 0.95, width: 0.1, z: 0.055, frets: 20, head: skin });
        strings(g, -0.275, 1.13, 0.072, 0.09, 0.092);
        return g;
    }
    /* Cabinet and head; the origin is on the floor, front towards +z. */
    function amplifier(accent) {
        const g = new THREE.Group(), hide = kit.drawing(256, 256, (c, w, h) => { const roll = dice(4); c.fillStyle = "#808080"; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = roll(60, 200) | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.arc(roll(0, w), roll(0, h), roll(1, 3.4), 0, 7); c.fill(); } }, { color: false });
        hide.wrapS = hide.wrapT = THREE.RepeatWrapping; hide.repeat.set(4, 4);
        const skin = standard({ color: 0x121214, roughness: 0.6, bumpMap: hide, bumpScale: 0.6 });
        const cloth = kit.drawing(256, 256, (c, w, h) => { c.fillStyle = "#17171a"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { c.fillStyle = (x / 8 + y / 8) % 2 ? "#2d2d33" : "#0b0b0d"; c.fillRect(x + 1, y + 1, 6, 6); } });
        cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(9, 7);
        const shell = (w, h, d, y, frame) => {
            const s = new THREE.Shape(), r = 0.05, a = w / 2, b = h / 2;
            s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
            const hole = new THREE.Path(); hole.moveTo(-a + frame, -b + frame); hole.lineTo(-a + frame, b - frame); hole.lineTo(a - frame, b - frame); hole.lineTo(a - frame, -b + frame); hole.closePath(); s.holes.push(hole);
            add(g, plate(s, d, 0.018, 3), skin, [0, y + b, -d / 2]);
            add(g, box(w - frame, h - frame, 0.02), black, [0, y + b, -d / 2 + 0.03]);
        };
        shell(1.25, 1.12, 0.52, 0, 0.055); shell(1.25, 0.4, 0.44, 1.14, 0.045);
        const grille = add(g, box(1.15, 1.02, 0.02), standard({ map: cloth, roughness: 0.95 }), [0, 0.56, 0.21]);
        const piping = brass; for (const [x, y, w, h] of [[0, 0.06, 1.12, 0.01], [0, 1.06, 1.12, 0.01], [-0.56, 0.56, 0.01, 1], [0.56, 0.56, 0.01, 1]]) add(g, box(w, h, 0.014), piping, [x, y, 0.226]);
        add(g, box(1.15, 0.12, 0.02), standard({ color: 0xc9a45a, metalness: 1, roughness: 0.32 }), [0, 1.24, 0.19]);
        for (let i = 0; i < 7; i++) { add(g, tube(0.028, 0.035, 0.033, 24), black, [-0.36 + i * 0.12, 1.24, 0.215], [Math.PI / 2, 0, 0]); add(g, box(0.004, 0.024, 0.004), standard({ color: 0xffffff }), [-0.36 + i * 0.12, 1.25, 0.235]); }
        add(g, box(1.15, 0.2, 0.016), standard({ map: cloth, roughness: 0.95 }), [0, 1.41, 0.18]);
        const lamp = add(g, new THREE.SphereGeometry(0.018, 16, 12), new THREE.MeshBasicMaterial({ color: accent, toneMapped: false }), [0.5, 1.24, 0.21]);
        for (const x of [-0.625, 0.625]) for (const y of [0.05, 1.07]) add(g, new THREE.SphereGeometry(0.05, 12, 10), chrome, [x * 0.965, y, 0.235]).scale.set(1, 1, 0.5);
        add(g, new THREE.TorusGeometry(0.12, 0.016, 8, 24, Math.PI).scale(1, 0.45, 1), black, [0, 1.53, 0]);
        return { group: g, grille, lamp };
    }
    function drums(paint) {
        const g = new THREE.Group(), shell = physical({ color: paint, roughness: 0.2, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }), skin = standard({ color: 0xf2eee4, roughness: 0.55 });
        const moving = {};
        const drum = (r, h, at, turn, name) => {
            const d = new THREE.Group(); d.position.set(...at); d.rotation.set(...turn); g.add(d);
            add(d, tube(r, h, r, 56), shell);
            for (const s of [-1, 1]) { add(d, new THREE.TorusGeometry(r * 1.012, 0.018, 10, 64).rotateX(Math.PI / 2), chrome, [0, s * h / 2, 0]); const head = add(d, new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.012, 56), skin, [0, s * (h / 2 + 0.002), 0]); if (s > 0) moving[name] = head; }
            for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(d, tube(0.013, h * 0.9, 0.013, 10), chrome, [Math.cos(a) * (r + 0.024), 0, Math.sin(a) * (r + 0.024)]); add(d, box(0.04, 0.09, 0.04), chrome, [Math.cos(a) * (r + 0.012), 0, Math.sin(a) * (r + 0.012)], [0, -a, 0]); }
            return d;
        };
        drum(0.56, 0.72, [0, 0.58, 0], [Math.PI / 2, 0, 0], "kick");
        drum(0.27, 0.36, [-0.33, 1.42, -0.12], [0.42, 0, 0.12], "tomA"); drum(0.3, 0.4, [0.35, 1.42, -0.12], [0.42, 0, -0.12], "tomB");
        drum(0.38, 0.62, [1.02, 0.66, -0.42], [0.06, 0, -0.05], "floor"); drum(0.34, 0.2, [-0.9, 0.86, -0.42], [0.10, 0, 0.05], "snare");
        const cymbal = (r, at, turn, name) => {
            const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push(new THREE.Vector2(Math.max(0.001, t * r), t < 0.2 ? 0.055 * Math.cos(t / 0.2 * Math.PI / 2) + 0.03 : 0.03 * (1 - (t - 0.2) / 0.8))); }
            const swing = new THREE.Group(); swing.position.set(...at); swing.rotation.set(...turn); g.add(swing);
            const metal = standard({ color: 0xe0ac45, metalness: 1, roughness: 0.26, side: THREE.DoubleSide, bumpMap: rings, bumpScale: 0.35 });
            add(swing, new THREE.LatheGeometry(p, 72), metal);
            rod(g, chrome, at, [at[0] * 1.08, 0.02, at[2] - 0.1], 0.016);
            for (const a of [0.4, 2.5, 4.6]) rod(g, chrome, [at[0] * 1.08, 0.36, at[2] - 0.1], [at[0] * 1.08 + Math.cos(a) * 0.3, 0.01, at[2] - 0.1 + Math.sin(a) * 0.3], 0.012);
            moving[name] = swing;
        };
        const rings = kit.drawing(8, 512, (c, w, h) => { const roll = dice(9); for (let y = 0; y < h; y++) { const v = roll(90, 175) | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, w, 1); } }, { color: false });
        cymbal(0.5, [-1.15, 1.98, -0.05], [0.34, 0, 0.2], "crash"); cymbal(0.56, [1.22, 1.86, -0.15], [0.30, 0, -0.18], "ride"); cymbal(0.34, [-1.42, 1.22, -0.35], [0.05, 0, 0], "hat");
        rod(g, chrome, [-0.33, 1.2, -0.2], [-0.1, 1.05, -0.05], 0.022); rod(g, chrome, [0.33, 1.2, -0.2], [0.1, 1.05, -0.05], 0.022);
        for (const s of [-1, 1]) rod(g, chrome, [s * 0.5, 0.5, 0.2], [s * 0.72, 0.02, 0.42], 0.015);
        return { group: g, moving };
    }
    /* A classic stage microphone on its stand. The origin is on the floor. */
    function microphone(height = 1.6) {
        const g = new THREE.Group(), head = new THREE.Group();
        const mesh = kit.drawing(256, 128, (c, w, h) => { c.fillStyle = "#202020"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 1.6; for (let i = -h; i < w + h; i += 7) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } });
        mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping; mesh.repeat.set(3, 2);
        add(g, tube(0.2, 0.03, 0.22, 48), black, [0, 0.015, 0]); add(g, tube(0.013, height, 0.013, 16), chrome, [0, height / 2, 0]); add(g, tube(0.02, height * 0.42, 0.02, 16), black, [0, height * 0.24, 0]);
        head.position.set(0, height, 0); head.rotation.x = 1.05; g.add(head);
        add(head, new THREE.SphereGeometry(0.068, 32, 24), standard({ map: mesh, metalness: 0.9, roughness: 0.35, bumpMap: mesh, bumpScale: 0.8 }), [0, 0.2, 0]);
        add(head, new THREE.TorusGeometry(0.068, 0.008, 10, 40).rotateX(Math.PI / 2), chrome, [0, 0.2, 0]);
        add(head, tube(0.05, 0.2, 0.028, 32), standard({ color: 0x1a1a1d, metalness: 0.6, roughness: 0.4 }), [0, 0.08, 0]); add(head, tube(0.034, 0.05, 0.034, 24), black, [0, 0.03, 0]);
        return g;
    }
    return { acoustic, electric, amplifier, drums, microphone, rod, add, plate, outline, mirror, grain, materials: { chrome, brass, black, rosewood, spruce, maple } };
}

/* Bends an arm so that the wrist reaches a point; `pole` is where the elbow looks. */
export function reach(THREE, upper, lower, wrist, goal, pole) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), p = new THREE.Quaternion();
    upper.updateWorldMatrix(true, true);
    upper.getWorldPosition(a); lower.getWorldPosition(b); wrist.getWorldPosition(c);
    const one = a.distanceTo(b), two = b.distanceTo(c), to = goal.clone().sub(a), d = Math.min(to.length(), (one + two) * 0.999);
    to.normalize();
    const side = pole.clone().sub(a); side.addScaledVector(to, -side.dot(to)).normalize();
    const x = (one * one - two * two + d * d) / (2 * d), y = Math.sqrt(Math.max(0, one * one - x * x));
    const elbow = a.clone().addScaledVector(to, x).addScaledVector(side, y), end = a.clone().addScaledVector(to, d);
    const swing = (bone, from, at, target) => {
        q.setFromUnitVectors(at.clone().sub(from).normalize(), target.clone().sub(from).normalize());
        bone.getWorldQuaternion(w); bone.parent.getWorldQuaternion(p);
        bone.quaternion.copy(p.invert().multiply(q.multiply(w)));
        bone.updateWorldMatrix(false, true);
    };
    swing(upper, a, b, elbow);
    lower.getWorldPosition(b); wrist.getWorldPosition(c);
    swing(lower, b, c, end);
}
