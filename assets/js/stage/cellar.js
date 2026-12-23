/* Cantina punk: a rehearsal room in a brick basement. The drums play alone and
 * the words are thrown on the floor in front of them.
 * Bricks, concrete, wood and boombox from Poly Haven (CC0); instruments, lights
 * and posters are made here. */
import { createProps } from "./props.js";

export default async function cellar(kit) {
    const { THREE, clamp, mix, smooth, out, dice } = kit;
    const [bricks, floor, planks, radioFile, environment] = await Promise.all([kit.surface("bricks", [5, 2.4], { color: 0x9a8880 }), kit.surface("concrete", [4, 4], { color: 0x7d7a78 }), kit.surface("planks", [1, 5], { color: 0x5b4636 }), kit.model("boombox"), kit.light("workshop")]);
    const props = createProps(kit), { add, rod, materials } = props, roll = dice(77);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), set = new THREE.Group(), color = new THREE.Color(), holder = new THREE.Object3D();
    scene.add(set);
    scene.environment = environment; scene.environmentIntensity = 0.13;
    scene.fog = new THREE.FogExp2(0x0a0706, 0.045);
    const standard = values => new THREE.MeshStandardMaterial(values), physical = values => new THREE.MeshPhysicalMaterial(values);

    /* -------------------------------------------------------------- room */
    const plain = (w, h, material, at, turn) => { const m = add(set, new THREE.PlaneGeometry(w, h), material, at, turn); m.castShadow = false; return m; };
    const BACK = -3.9, side = bricks.clone();
    for (const name of ["map", "normalMap", "roughnessMap"]) { side[name] = bricks[name].clone(); side[name].repeat.set(6, 2.4); }
    plain(12, 5.6, bricks, [0, 2.8, BACK]); plain(14, 5.6, side, [-5.4, 2.8, 2], [0, Math.PI / 2, 0]); plain(14, 5.6, side, [5.4, 2.8, 2], [0, -Math.PI / 2, 0]);
    plain(12, 16, floor, [0, 0, 3], [-Math.PI / 2, 0, 0]);
    plain(12, 16, standard({ color: 0x120d0b, roughness: 1 }), [0, 5.2, 3], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) add(set, new THREE.BoxGeometry(11, 0.34, 0.24), planks, [0, 5.0, BACK + 0.8 + i * 1.7]);
    const iron = standard({ color: 0x5a5553, metalness: 0.8, roughness: 0.5 }), copper = standard({ color: 0x9a5c3a, metalness: 0.9, roughness: 0.42 });
    for (const [y, z, r, m] of [[4.55, BACK + 0.22, 0.1, iron], [4.3, BACK + 0.16, 0.05, copper], [4.18, BACK + 0.16, 0.05, copper]]) { rod(set, m, [-5.4, y, z], [5.4, y, z], r); for (let x = -4.6; x < 5; x += 1.9) add(set, new THREE.TorusGeometry(r * 1.05, 0.018, 8, 24).rotateY(Math.PI / 2), iron, [x, y, z]); }
    rod(set, iron, [4.6, 0, BACK + 0.2], [4.6, 4.55, BACK + 0.22], 0.1); rod(set, copper, [-4.75, 0, BACK + 0.16], [-4.75, 4.3, BACK + 0.16], 0.05);

    // Photocopied flyers and paint on the wall.
    const accentPaint = [];
    const flyer = (w, h, x, y, z, turn, paint, tinted) => {
        const map = kit.drawing(512, Math.round(512 * h / w), paint), material = standard({ map, roughness: 0.85, transparent: true });
        if (tinted) accentPaint.push(material);
        const m = plain(w, h, material, [x, y, z], [0, 0, turn]); m.receiveShadow = true; return m;
    };
    const rough = (c, w, h, seed, amount = 0.16) => { const r = dice(seed); c.globalCompositeOperation = "source-atop"; for (let i = 0; i < 900; i++) { c.globalAlpha = r(0.02, amount); c.fillStyle = r() < 0.5 ? "#000" : "#fff"; c.fillRect(r(0, w), r(0, h), r(1, 5), r(1, 5)); } c.globalAlpha = 1; };
    const big = '"Brat Scene Tall", Impact, sans-serif', fat = '"Brat Scene Wide", "Arial Black", sans-serif';
    flyer(0.95, 1.3, -2.55, 2.95, BACK + 0.012, 0.05, (c, w, h) => { c.fillStyle = "#e9e5da"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.textAlign = "center"; c.font = `210px ${big}`; c.fillText("STASERA", w / 2, 230, w - 50); c.fillRect(30, 262, w - 60, 250); c.fillStyle = "#e9e5da"; c.beginPath(); c.moveTo(285, 280); c.lineTo(170, 410); c.lineTo(250, 410); c.lineTo(215, 500); c.lineTo(350, 370); c.lineTo(265, 370); c.fill(); c.fillStyle = "#111"; c.font = `96px ${big}`; c.fillText("ORE 22 · IN CANTINA", w / 2, 620, w - 60); rough(c, w, h, 1); });
    flyer(0.95, 1.3, 2.75, 3.0, BACK + 0.012, -0.06, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#161616"; for (let i = 0; i < 9; i++) c.fillRect(0, 60 + i * 62, w, 30); c.save(); c.translate(w / 2, h / 2); c.rotate(-0.18); c.fillStyle = "#fff"; c.fillRect(-w, -95, w * 2, 190); c.fillStyle = "#161616"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `130px ${fat}`; c.fillText("RUMORE", 0, 8, w - 30); c.restore(); rough(c, w, h, 2); }, true);
    flyer(0.8, 1.06, 3.75, 2.35, BACK + 0.012, 0.08, (c, w, h) => { c.fillStyle = "#d8d3c5"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.beginPath(); c.arc(w / 2, 270, 170, 0, 7); c.fill(); c.fillStyle = "#d8d3c5"; for (const x of [-62, 62]) { c.beginPath(); c.arc(w / 2 + x, 240, 40, 0, 7); c.fill(); } c.fillRect(w / 2 - 80, 340, 160, 14); for (let i = -3; i <= 3; i++) c.fillRect(w / 2 + i * 24 - 4, 322, 8, 50); c.fillStyle = "#111"; c.textAlign = "center"; c.font = `150px ${big}`; c.fillText("LIVE", w / 2, 610); rough(c, w, h, 3); });
    flyer(0.8, 1.06, -3.6, 2.5, BACK + 0.012, -0.09, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#101010"; c.textAlign = "center"; c.font = `250px ${big}`; ["TRE", "ACCORDI"].forEach((t, i) => c.fillText(t, w / 2, 250 + i * 250, w - 60)); c.fillRect(40, 540, w - 80, 60); rough(c, w, h, 4); }, true);
    flyer(3.2, 1.25, 0.05, 3.55, BACK + 0.016, 0.03, (c, w, h) => { c.lineCap = "round"; c.strokeStyle = "#fff"; c.lineJoin = "round"; c.shadowColor = "#fff"; c.shadowBlur = 7; c.lineWidth = 15; const line = p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }; line([[70, 150], [125, 40], [170, 150], [52, 82], [186, 78], [70, 150]]); c.font = `italic 118px ${fat}`; c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText("brat", w * 0.56, 142); line([[400, 175], [215, 180]]); line([[455, 30], [420, 88], [462, 84], [430, 145]]); c.shadowBlur = 0; const r = dice(5); for (const x of [104, 260, 330, 440]) c.fillRect(x, 120, 4, r(35, 80)); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 500; i++) { c.globalAlpha = r(0.1, 0.5); c.fillRect(r(0, w), r(0, h), r(1, 6), r(1, 4)); } }, true);

    /* ------------------------------------------------------- instruments */
    const rug = add(set, new THREE.CircleGeometry(2.0, 64).rotateX(-Math.PI / 2), standard({ roughness: 1, map: kit.drawing(1024, 1024, (c, w) => { c.fillStyle = "#4a1418"; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); for (let k = 0; k < 11; k++) { c.strokeStyle = ["#c9a15a", "#1c2438", "#8f2b2b", "#e0cfa8"][k % 4]; c.lineWidth = [10, 26, 14, 5][k % 4]; const r = 490 - k * 44; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); for (let i = 0; i < 40; i++) { c.save(); c.rotate(i / 40 * Math.PI * 2 + k); c.fillStyle = ["#c9a15a", "#e0cfa8", "#1c2438"][(i + k) % 3]; c.fillRect(r - 24, -5, 13, 10); c.restore(); } } }) }), [0, 0.012, -1.85]);
    rug.castShadow = false; rug.scale.set(1.15, 1, 0.92);
    const paint = new THREE.Color(0xb01020), drums = props.drums(paint); drums.group.position.set(0, 0.02, -2.0); set.add(drums.group);
    const shells = []; drums.group.traverse(o => { if (o.isMesh && o.material.clearcoat === 1) shells.push(o.material); });
    const kick = add(drums.group, new THREE.CircleGeometry(0.53, 64), standard({ roughness: 0.5, transparent: true, map: kit.drawing(512, 512, (c, w) => { c.fillStyle = "#e9e4d8"; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); c.fillStyle = "#141414"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `italic 150px ${fat}`; c.save(); c.translate(w / 2, w / 2); c.rotate(-0.12); c.fillText("brat", 0, 0, w * 0.82); c.fillRect(-150, 82, 300, 14); c.restore(); }) }), [0, 0.58, 0.372]);
    kick.castShadow = false;
    const amps = [[-2.75, -2.35, 0.42], [2.75, -2.35, -0.42], [-3.95, -1.5, 0.75], [3.95, -1.5, -0.75]].map(([x, z, turn]) => { const a = props.amplifier(0xff3030); a.group.position.set(x, 0, z); a.group.rotation.y = turn; a.group.scale.setScalar(1.12); set.add(a.group); return a; });
    const guitar = props.electric(0xe8e2d2); guitar.position.set(-1.78, 0.80, -1.35); guitar.rotation.set(-0.26, 0.35, 0.06); guitar.scale.setScalar(1.12); set.add(guitar);
    const bass = props.electric(0x16181c); bass.position.set(3.0, 0.86, -1.15); bass.rotation.set(-0.26, -0.4, -0.05); bass.scale.setScalar(1.16); set.add(bass);
    for (const g of [guitar, bass]) { const p = g.position; for (const a of [-0.3, 0.3]) rod(set, materials.black, [p.x + a, 0.01, p.z + 0.18], [p.x, 0.5, p.z - 0.12], 0.016); rod(set, materials.black, [p.x, 0.01, p.z - 0.42], [p.x, 0.8, p.z - 0.16], 0.016); }
    const mic = props.microphone(1.52); mic.position.set(1.42, 0, -0.35); mic.rotation.y = 2.6; set.add(mic);
    const radio = radioFile.scene.clone(true); kit.shadows(radio);
    { const b = new THREE.Box3().setFromObject(radio), size = b.getSize(new THREE.Vector3()), s = 0.95 / size.x; radio.scale.multiplyScalar(s); radio.position.set(2.72, 1.73 - b.min.y * s, -2.36); radio.rotation.y = -0.3; set.add(radio); }
    // Pedals in front, one of them lit.
    const lit = new THREE.MeshBasicMaterial({ toneMapped: false });
    [[-1.25, 2.35, 0.25, 0xd2401e], [-0.82, 2.5, 0.12, 0x1f7a6a], [-0.40, 2.52, 0.02, 0xe0a823], [0.95, 2.45, -0.2, 0x2c3f8f]].forEach(([x, z, turn, tone], i) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; set.add(g);
        add(g, new THREE.BoxGeometry(0.30, 0.12, 0.46), physical({ color: tone, roughness: 0.42, metalness: 0.3, clearcoat: 0.6 }), [0, 0.07, 0], [0.07, 0, 0]);
        for (const k of [-0.08, 0.08]) add(g, new THREE.CylinderGeometry(0.036, 0.04, 0.06, 24), materials.black, [k, 0.17, -0.13], [0.07, 0, 0]);
        add(g, new THREE.CylinderGeometry(0.032, 0.036, 0.07, 24), materials.chrome, [0, 0.15, 0.12]); add(g, new THREE.SphereGeometry(0.014, 12, 8), i % 2 ? materials.black : lit, [0, 0.142, -0.02]).castShadow = false;
    });
    // Cables on the floor.
    const wire = standard({ color: 0x0c0c0d, roughness: 0.6 });
    for (const [a, b, seed] of [[[-2.6, -1.95], [-1.75, -1.2], 1], [[2.6, -1.95], [3.0, -1.0], 2], [[1.42, -0.35], [3.6, -1.0], 3], [[-3.7, -1.1], [-1.25, 2.1], 4], [[-0.4, 2.28], [0.95, 2.2], 5], [[-0.82, 2.72], [-0.4, 2.76], 6], [[0.95, 2.7], [3.4, 4.2], 7]]) {
        const r = dice(seed + 40), points = Array.from({ length: 9 }, (_, i) => { const t = i / 8, w = Math.sin(t * Math.PI) * 0.5; return new THREE.Vector3(mix(a[0], b[0], t) + r(-w, w), 0.022, mix(a[1], b[1], t) + r(-w, w)); });
        add(set, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 120, 0.017, 8), wire);
    }

    /* ------------------------------------------------------------- light */
    const cans = [[-2.7, 0.50, 0], [-0.95, -0.35, 1], [0.95, 0.35, 1], [2.7, -0.50, 0]].map(([x, lean, white]) => {
        const g = new THREE.Group(); g.position.set(x, 4.55, -1.0); set.add(g);
        add(g, new THREE.CylinderGeometry(0.2, 0.24, 0.42, 40, 1, true), materials.black, [0, 0, 0]); add(g, new THREE.SphereGeometry(0.2, 32, 12, 0, 7, 0, Math.PI / 2), materials.black, [0, 0.2, 0]);
        const glass = add(g, new THREE.CircleGeometry(0.21, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), [0, -0.19, 0]); glass.castShadow = false;
        rod(set, materials.black, [x, 4.6, -1.0], [x, 5.1, -1.0], 0.03);
        const light = new THREE.SpotLight(0xffffff, 0, 16, 0.42, 0.7, 1.3); light.position.set(x, 4.4, -1.0); scene.add(light, light.target);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.75, 5.2, 48, 1, true).translate(0, -2.6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
            uniforms: { uColor: { value: new THREE.Color() }, uTime: { value: 0 } }, vertexShader: "varying vec3 vN, vE, vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 e=modelViewMatrix*vec4(position,1.); vE=normalize(-e.xyz); gl_Position=projectionMatrix*e; }",
            fragmentShader: `varying vec3 vN, vE, vP; uniform vec3 uColor; uniform float uTime; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); } float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z); }
                void main(){ float e=pow(abs(dot(normalize(vN),normalize(vE))),1.8), down=-vP.y/5.2, smoke=.35+.9*n(vP*1.5+vec3(uTime*.25,uTime*.12,0.))*n(vP*3.4-vec3(0.,uTime*.3,uTime*.1)); gl_FragColor=vec4(uColor*e*smoke*pow(1.-down,1.5)*smoothstep(0.,.03,down),0.); }` }));
        beam.frustumCulled = false; g.add(beam);
        return { g, x, lean, white, glass, light, beam };
    });
    const key = new THREE.SpotLight(0xffe7cf, 90, 20, 0.6, 0.8, 1.5); key.position.set(-2.4, 4.6, 5.2); key.target.position.set(0.2, 0.8, 0.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.03; key.shadow.bias = -0.0006; key.shadow.radius = 5;
    const bulbLight = new THREE.PointLight(0xffb060, 16, 11, 1.7), strobe = new THREE.PointLight(0xffffff, 0, 16, 1.4); strobe.position.set(0, 3.6, -3.1);
    scene.add(key, key.target, bulbLight, strobe, new THREE.HemisphereLight(0x55454c, 0x120a08, 0.55));
    const pendulum = new THREE.Group(); pendulum.position.set(0.9, 5.0, 0.4); set.add(pendulum);
    rod(pendulum, wire, [0, 0, 0], [0, -1.05, 0], 0.012); add(pendulum, new THREE.CylinderGeometry(0.035, 0.045, 0.1, 20), materials.black, [0, -1.08, 0]);
    const bulb = add(pendulum, new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshBasicMaterial({ toneMapped: false }), [0, -1.18, 0]); bulb.castShadow = false;

    const air = new THREE.Scene();
    const motes = kit.specks(110, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); p=vec3((a-.5)*8.,.1+4.2*fract(b+uFlow*(.015+.03*c)),-3.2+6.*c); p.x+=sin(uTime*.3+aId)*.3; vA=(.15+.85*uAmount)*(.3+.7*h(aId+91.)); size=.008+.014*c;`, "c=uInk*smoothstep(1.,.1,r);");
    air.add(motes);

    /* -------------------------------------------------------------- words */
    const uSide = { value: new THREE.Color() };
    const ink = physical({ roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 2 });
    ink.onBeforeCompile = shader => {                    // white faces, coloured thickness
        shader.uniforms.uSide = uSide;
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vFace;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvFace=objectNormal.z;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFace; uniform vec3 uSide;").replace("#include <color_fragment>", "#include <color_fragment>\nfloat facing=smoothstep(.35,.75,vFace); diffuseColor.rgb=mix(uSide,diffuseColor.rgb,facing);").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(uSide*.34,diffuseColor.rgb*.10,facing);");
    };
    const words = kit.pool(scene, ink, 60), shape = { depth: 0.30, bevel: 0.022 };

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, cam = o.camera, tall = f.aspect < 0.8, wide = f.aspect > 1.3, glow = 0.5 + 0.5 * o.glow;
        const accent = new THREE.Color().setRGB(...colors.accent);
        set.visible = !f.transparent;
        for (const m of shells) m.color.copy(accent).multiplyScalar(0.85);
        for (const m of accentPaint) m.color.copy(accent).lerp(color.set(0xffffff), 0.1);
        scene.fog.color.setRGB(...colors.bg).multiplyScalar(0.5);

        /* The kit is hit by the song. */
        const { moving } = drums, rattle = (speed, power) => Math.sin(time * speed) * power;
        kick.scale.setScalar(1 + 0.035 * s.bass); kick.position.z = 0.372 + 0.03 * s.bass;
        moving.crash.rotation.set(0.34 + rattle(17, 0.16 * s.hit), 0, 0.2 + rattle(13, 0.12 * s.hit)); moving.ride.rotation.set(0.30 + rattle(19, 0.10 * s.high), 0, -0.18 + rattle(15, 0.08 * s.high)); moving.hat.rotation.set(0.05 + rattle(23, 0.06 * s.high), 0, rattle(21, 0.05 * s.high));
        moving.snare.position.y = 0.102 - 0.02 * s.mid; moving.tomA.position.y = 0.182 - 0.02 * s.mid;
        drums.group.position.y = 0.02 + 0.012 * s.bass;
        amps.forEach((a, i) => { a.grille.position.z = 0.21 + 0.018 * s.bass; a.lamp.material.color.copy(accent).multiplyScalar(2 + 5 * s.level); lit.color.copy(a.lamp.material.color); a.group.position.y = 0.006 * s.bass * Math.abs(Math.sin(time * 31 + i)); });

        /* ---------------------------------------------------------- light */
        const step = Math.floor(s.flow), snap = Math.max(s.hit, 0.25 * s.bass), flick = f.noise(step, "st") > 0.45 ? 1 : 0;
        cans.forEach((c, i) => {
            const wave = Math.sin(s.flow * 0.8 + i * 1.7), on = c.white ? snap * (0.4 + 0.8 * ((step + i) % 2)) : 0.35 + 0.65 * s.level + 0.6 * s.bass * ((step + (i >> 1)) % 2);
            c.g.rotation.set(-0.42 + 0.30 * Math.sin(time * 0.5 + i * 2), 0, c.lean + 0.38 * wave * (0.4 + 0.6 * s.level));
            c.g.updateMatrixWorld(true);
            c.light.target.position.set(0, -4, 0).applyMatrix4(c.g.matrixWorld);
            const tint = c.white ? color.set(0xfff2e2) : color.copy(accent); c.light.color.copy(tint); c.light.intensity = on * 170 * glow;
            c.glass.material.color.copy(tint).multiplyScalar(0.4 + 7 * on); c.beam.material.uniforms.uColor.value.copy(tint).multiplyScalar(on * (c.white ? 0.26 : 0.40) * o.glow); c.beam.material.uniforms.uTime.value = time + s.flow * 0.3;
        });
        strobe.intensity = 130 * Math.pow(s.hit, 2) * flick * glow; strobe.color.copy(accent).lerp(color.set(0xffffff), 0.65);
        pendulum.rotation.set(0.05 * Math.sin(time * 1.1), 0, 0.16 * Math.sin(time * 1.35 + 0.4) * (0.5 + 0.8 * s.level));
        bulb.getWorldPosition(bulbLight.position); const hum = 0.86 + 0.14 * Math.sin(time * 47) * Math.sin(time * 5.3); bulbLight.intensity = 17 * hum; bulb.material.color.setRGB(9, 5.4, 2.2).multiplyScalar(hum);
        key.intensity = 78 + 46 * s.hit;
        motes.material.uniforms.uTime.value = time; motes.material.uniforms.uFlow.value = s.flow; motes.material.uniforms.uAmount.value = f.transparent ? 0 : s.high; motes.material.uniforms.uInk.value.copy(accent).lerp(color.set(0xffffff), 0.4).multiplyScalar(0.8);

        /* ---------------------------------------------------------- words */
        ink.color.setRGB(...colors.ink).multiplyScalar(0.62); uSide.value.copy(accent);
        const shake = (k, power) => (Math.sin(time * (31 + k * 7)) * 0.6 + Math.sin(time * (53 + k * 11)) * 0.4) * power;
        const hold = 0.35 + 0.65 * cam, eye = [0.5 * Math.sin(time * 0.31) * cam + shake(0, 0.030 * s.bass * cam), (tall ? 1.55 : 1.42) + 0.14 * Math.sin(time * 0.23) * cam + shake(1, 0.030 * s.bass * cam), (tall ? 5.75 : wide ? 5.6 : 6.1) - 0.35 * cam * (0.5 + 0.5 * Math.sin(time * 0.17)) - 0.10 * s.bass * hold], look = [0.10 * Math.sin(time * 0.27) * cam, tall ? 1.60 : 1.56, -0.8];
        const font = f.font("tall"), at = tall ? 1.6 : 1.35, away = eye[2] - at, view = f.view(away, 0.4452), box = { width: view.width * (wide ? 0.72 : 0.88), height: view.height * (tall ? 0.34 : 0.56), max: view.short * 0.44 };
        words.start();
        for (const cue of f.near(0.12, 0.6)) {
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, shape).width, box), low = Math.min(...place.items.map(i => i.y)), after = time - cue.end + 0.02;
            place.items.forEach((item, i) => {
                const word = item.word, throwTime = Math.min(0.17, Math.max(0.07, (word.end - word.start) * 0.6)), age = time - (word.start - throwTime * 0.6);
                if (age < 0) return;
                const fly = clamp(age / throwTime), land = age - throwTime, a = f.noise(cue.index + ":" + i, "a") - 0.5, b = f.noise(cue.index + ":" + i, "b") - 0.5, jolt = land > 0 ? Math.exp(-land * 9) * Math.sin(land * 46) : 0;
                const mesh = words.next(kit.letters.get(word.text, font, shape).geometry);
                if (!mesh) return;
                const base = item.size * 0.40 + 0.03, home = base + (item.y - low) + (tall ? 0.12 : 0.06) - o.offsetY * 4.5;
                let x = item.x, y = home, z = at, rx = -0.03, ry = a * 0.16, rz = b * 0.075, size = item.size * (1 + 0.035 * s.hit);
                const far = Math.pow(1 - fly, 2); z += far * 4.2; y += far * 0.6; rx += far * a * 2.4; rz += far * b * 3; ry += far * b * 1.6;
                y += jolt * 0.05 * item.size; rz += jolt * 0.05 * a; x += shake(i + 3, 0.012 * s.bass);
                if (after > 0) {                          // knocked back by the next ones
                    const t = after + 0.02 * i, back = t * (3.4 + 1.5 * Math.abs(a)); y = Math.max(item.size * 0.14, y + 0.9 * t - 7.5 * t * t); rx -= Math.min(1.45, t * 5); rz += t * b * 5; x += t * a * 5; z -= back; size *= 1 - smooth((t - 0.30) / 0.28);
                }
                mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.scale.setScalar(size);
            });
        }
        words.end();
        kit.aim(camera, f, eye, look, { field: 51, roll: (0.018 * Math.sin(time * 0.37) + shake(2, 0.006 * s.bass)) * cam });
        return { scene, camera, over: air, back: 0x050304, sharp: away - 0.7, focus: away + 0.9, aperture: 0.5, blur: tall ? 0.006 : 0.008, shade: 0.85, reach: 0.6,
            look: { film: 1.12, bloom: 0.17 + 0.10 * s.hit, vignette: 0.5, shift: 0.05 + 0.35 * s.hit, cut: 1.2, flash: 0.05 * s.hit * flick } };
    } };
}
