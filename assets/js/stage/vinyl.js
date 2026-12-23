/* Giradischi: a record player on a sideboard at night. The words rise out of
 * the grooves, the meters of the amplifier follow the song.
 * Desk lamp and plant from Poly Haven (CC0); the hi-fi is modelled here. */
import { RoundedBoxGeometry } from "../../vendor/three/RoundedBoxGeometry.js";
import { createProps } from "./props.js";

export default async function vinyl(kit) {
    const { THREE, clamp, mix, smooth, out, dice } = kit;
    const [lampFile, plantFile, environment, top] = await Promise.all([kit.model("lamp"), kit.model("plant"), kit.light("workshop"), kit.surface("planks", [2.4, 1.9], { color: 0x8a6a50, roughness: 0.8 })]);
    const props = createProps(kit), { add, rod, plate, grain } = props, roll = dice(33);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), set = new THREE.Group(), color = new THREE.Color(), other = new THREE.Color();
    scene.add(set);
    scene.environment = environment; scene.environmentIntensity = 0.24; scene.environmentRotation.y = 2.2;
    const standard = values => new THREE.MeshStandardMaterial(values), physical = values => new THREE.MeshPhysicalMaterial(values);
    const steel = standard({ color: 0xc9ccd1, metalness: 1, roughness: 0.26 }), dark = physical({ color: 0x0c0c0e, roughness: 0.35, clearcoat: 0.4 });
    const brushed = kit.drawing(512, 64, (c, w, h) => { const r = dice(6); for (let y = 0; y < h; y++) for (let k = 0; k < 6; k++) { const v = r(110, 170) | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.globalAlpha = 0.6; c.fillRect(r(-w, w), y, r(w * 0.2, w), 1); } }, { color: false });
    const alloy = standard({ color: 0xd8d2c6, metalness: 1, roughness: 0.34, bumpMap: brushed, bumpScale: 0.25 });

    /* ------------------------------------------------------------- light */
    const key = new THREE.SpotLight(0xffc98a, 90, 14, 0.62, 0.55, 1.7);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 9; key.shadow.camera.near = 0.5;
    const front = new THREE.SpotLight(0xffe2bf, 34, 20, 0.6, 1, 1.5), cold = new THREE.SpotLight(0x88a8ff, 24, 18, 0.7, 1, 1.6);
    front.position.set(1.4, 4.4, 6.4); front.target.position.set(-0.2, 1.1, 0); cold.position.set(4.6, 3.6, -1.2); cold.target.position.set(0, 0.4, 0);
    scene.add(key, key.target, front, front.target, cold, cold.target, new THREE.HemisphereLight(0x6b5a70, 0x1a0e08, 0.55));

    /* --------------------------------------------------------- sideboard */
    const board = add(set, new THREE.BoxGeometry(14, 0.3, 8.4), top, [0, -0.15, 1.3]);
    board.castShadow = false;
    add(set, new THREE.BoxGeometry(14, 6, 0.2), standard({ color: 0x1a0f0a, roughness: 0.8 }), [0, -3.3, 5.4]);
    const wall = add(set, new THREE.PlaneGeometry(26, 14), standard({ roughness: 0.95 }), [0, 5, -3.1]);
    wall.castShadow = false;

    /* ------------------------------------------------------- record player */
    const deck = new THREE.Group(); set.add(deck);
    const walnut = grain("#8c5431", "#2e150a", 21, 170); walnut.repeat.set(1, 1); walnut.rotation = Math.PI / 2;
    add(deck, new RoundedBoxGeometry(3.7, 0.30, 2.85, 5, 0.05), physical({ map: walnut, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.12 }), [0, 0.27, 0]);
    add(deck, new RoundedBoxGeometry(3.62, 0.03, 2.77, 3, 0.012), physical({ color: 0x141315, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 }), [0, 0.43, 0]);
    add(deck, new RoundedBoxGeometry(3.66, 0.012, 2.81, 2, 0.005), props.materials.brass, [0, 0.415, 0]);
    for (const x of [-1.55, 1.55]) for (const z of [-1.12, 1.12]) { add(deck, new THREE.CylinderGeometry(0.17, 0.2, 0.09, 40), steel, [x, 0.08, z]); add(deck, new THREE.CylinderGeometry(0.2, 0.2, 0.035, 40), dark, [x, 0.02, z]); }
    const CENTER = [-0.46, 0], PIVOT = [1.33, -0.86], R = 1.17, FACE = 0.595;
    const platter = new THREE.Group(); platter.position.set(CENTER[0], 0, CENTER[1]); deck.add(platter);
    const profile = [[0, 0.45], [1.13, 0.45], [1.2, 0.462], [1.205, 0.475], [1.205, 0.555], [1.185, 0.572], [0, 0.572]].map(p => new THREE.Vector2(...p));
    add(platter, new THREE.LatheGeometry(profile, 160), steel);
    // Dots along the rim, seen by the little red lamp.
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 10, 8).scale(1, 1, 0.5), new THREE.MeshBasicMaterial({ toneMapped: false }), 288), holder = new THREE.Object3D();
    for (let i = 0; i < 288; i++) { const a = (i >> 1) / 144 * Math.PI * 2 + (i % 2) * 0.02; holder.position.set(Math.sin(a) * 1.206, 0.50 + (i % 2) * 0.03, Math.cos(a) * 1.206); holder.rotation.set(0, a, 0); holder.updateMatrix(); dots.setMatrixAt(i, holder.matrix); dots.setColorAt(i, color.set(0x555555)); }
    platter.add(dots);
    /* The record: grooves are circles, so light stretches across them in a bow
     * tie; the bands of the song light rings of them, and the words are mirrored. */
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.03, R, 220, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3,
        uniforms: Object.fromEntries(Object.entries({ uMirror: null, uScreen: new THREE.Vector2(1, 1), uKey: new THREE.Vector3(), uKeyColor: new THREE.Color(), uCold: new THREE.Vector3(), uColdColor: new THREE.Color(), uFront: new THREE.Vector3(), uFrontColor: new THREE.Color(), uGlow: new THREE.Color(), uBands: new Float32Array(24), uTurn: 0, uCenter: new THREE.Vector3(), uSee: 1 }).map(([k, value]) => [k, { value }])),
        vertexShader: "out vec3 vP, vW; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
        fragmentShader: `precision highp float; in vec3 vP, vW; out vec4 frag; uniform sampler2D uMirror; uniform vec2 uScreen; uniform vec3 uKey, uKeyColor, uCold, uColdColor, uFront, uFrontColor, uGlow, uCenter; uniform float uBands[24], uTurn, uSee;
            float h(float n){ return fract(sin(n*91.17)*4731.3); } float n1(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
            void main(){ vec3 d=vW-uCenter; float r=length(d.xz)/${R.toFixed(2)}, a=atan(d.z,d.x)-uTurn; vec3 T=normalize(vec3(-d.z,0.,d.x)), V=normalize(cameraPosition-vW), c=vec3(.0045);
                float groove=smoothstep(.375,.39,r)*smoothstep(.985,.975,r), song=min(abs(fract((r-.39)/.097)-.5)*2.,1.), gap=smoothstep(.93,.97,song), fine=n1(r*900.)*.5+n1(r*2300.)*.5, wob=.10*n1(r*62.+3.)+.05*sin(a*2.+r*30.);
                vec3 N=vec3(0.,1.,0.);
                vec3 l[3]; l[0]=uKey; l[1]=uCold; l[2]=uFront; vec3 q[3]; q[0]=uKeyColor; q[1]=uColdColor; q[2]=uFrontColor;
                for(int i=0;i<3;i++){ vec3 L=normalize(l[i]-vW), H=normalize(L+V); float th=dot(T,H)+wob*.05, across=sqrt(max(0.,1.-th*th)), s=pow(across,mix(900.,140.,fine))*max(L.y,0.); float side=dot(normalize(cross(N,T)),H); vec3 rainbow=.5+.5*cos(6.2831*(side*3.2+vec3(0.,.33,.67))); c+=q[i]*s*groove*(.30+.75*fine)*(1.-gap*.55)*mix(vec3(1.),rainbow,.16); c+=q[i]*pow(max(dot(N,H),0.),500.)*(1.-groove)*2.; }
                float band=clamp((r-.39)/.585,0.,.999)*24.; int k=int(band); float level=mix(uBands[k],uBands[min(k+1,23)],fract(band)); c+=uGlow*level*level*groove*(.4+.6*fine)*(.35+.65*pow(.5+.5*sin(a*1.+1.),2.))*.55;
                float fr=pow(1.-max(V.y,0.),4.); vec2 uv=gl_FragCoord.xy/uScreen; vec2 jag=(fine-.5)*vec2(d.x,-d.z)*.012*groove; vec4 m=vec4(0.); for(int i=-2;i<=2;i++) m+=texture(uMirror,uv+jag+vec2(0.,float(i)*.0035))*.2; c+=m.rgb*(.10+.75*fr)*uSee; c+=vec3(.010,.009,.012)*(.4+fr);
                c=mix(c,c*.25,smoothstep(.992,1.,r)); frag=vec4(c,1.); }` }));
    disc.position.set(0, FACE, 0); platter.add(disc);
    add(platter, new THREE.CylinderGeometry(R, R, 0.018, 160, 1, true), dark, [0, FACE - 0.009, 0]);
    let labelKey = "", label = null;
    const paper = standard({ roughness: 0.62, color: 0x7d7d7d }), sticker = add(platter, new THREE.RingGeometry(0.035, 0.4, 96).rotateX(-Math.PI / 2), paper, [0, FACE + 0.003, 0]);
    sticker.castShadow = false;
    add(platter, new THREE.CylinderGeometry(0.022, 0.026, 0.12, 24), steel, [0, FACE + 0.05, 0]);

    /* Tone arm: base, bent tube, head with its needle, weight behind. */
    add(deck, new THREE.CylinderGeometry(0.27, 0.29, 0.07, 64), steel, [PIVOT[0], 0.475, PIVOT[1]]); add(deck, new THREE.CylinderGeometry(0.15, 0.16, 0.16, 48), dark, [PIVOT[0], 0.58, PIVOT[1]]);
    const arm = new THREE.Group(), LENGTH = 1.84; arm.position.set(PIVOT[0], 0.745, PIVOT[1]); deck.add(arm);
    add(arm, new THREE.CylinderGeometry(0.10, 0.11, 0.12, 48), steel); add(arm, new RoundedBoxGeometry(0.1, 0.09, 0.26, 3, 0.02), dark, [0, 0.03, 0]);
    const tube = new THREE.CatmullRomCurve3([[0, 0.03, -0.2], [0, 0.03, 0.25], [0.05, 0.03, 0.75], [0.075, 0.02, 1.15], [0.02, 0.0, 1.5], [-0.02, -0.02, LENGTH - 0.22]].map(p => new THREE.Vector3(...p)));
    add(arm, new THREE.TubeGeometry(tube, 90, 0.023, 16), steel);
    add(arm, new THREE.CylinderGeometry(0.095, 0.095, 0.2, 48).rotateX(Math.PI / 2), steel, [0, 0.03, -0.30]); add(arm, new THREE.CylinderGeometry(0.098, 0.098, 0.05, 48).rotateX(Math.PI / 2), dark, [0, 0.03, -0.24]);
    const head = new THREE.Group(); head.position.set(-0.02, -0.035, LENGTH - 0.1); head.rotation.y = -0.3; arm.add(head);
    add(head, new RoundedBoxGeometry(0.13, 0.03, 0.26, 3, 0.01), dark); const cartridge = add(head, new RoundedBoxGeometry(0.1, 0.07, 0.15, 3, 0.012), physical({ roughness: 0.25, clearcoat: 1 }), [0, -0.045, 0.03]);
    add(head, new THREE.CylinderGeometry(0.006, 0.002, 0.05, 8), steel, [0, -0.09, 0.08], [0.35, 0, 0]); rod(head, steel, [0.06, 0.005, 0.08], [0.15, 0.035, 0.13], 0.007);
    add(deck, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 16), steel, [1.52, 0.56, 0.06]); add(deck, new RoundedBoxGeometry(0.1, 0.04, 0.04, 2, 0.01), dark, [1.5, 0.68, 0.06]);

    /* Buttons, speed slider, rim lamp. */
    add(deck, new RoundedBoxGeometry(0.34, 0.045, 0.24, 3, 0.012), steel, [-1.55, 0.46, 1.13]);
    const led = new THREE.MeshBasicMaterial({ toneMapped: false }), rim = new THREE.MeshBasicMaterial({ toneMapped: false });
    for (const [i, x] of [-1.18, -0.94].entries()) { add(deck, new RoundedBoxGeometry(0.17, 0.035, 0.1, 3, 0.01), steel, [x, 0.457, 1.2]); add(deck, new THREE.SphereGeometry(0.013, 12, 8), i ? dark : led, [x, 0.452, 1.1]); }
    add(deck, new RoundedBoxGeometry(0.16, 0.012, 1.0, 2, 0.005), dark, [1.55, 0.448, 0.74]); add(deck, new THREE.BoxGeometry(0.012, 0.004, 0.84), standard({ color: 0 }), [1.55, 0.456, 0.74]); const slider = add(deck, new RoundedBoxGeometry(0.13, 0.05, 0.09, 3, 0.012), steel, [1.55, 0.475, 0.74]);
    add(deck, new THREE.CylinderGeometry(0.06, 0.065, 0.15, 32), steel, [-1.6, 0.52, 0.52]); add(deck, new THREE.SphereGeometry(0.045, 20, 14), rim, [-1.558, 0.535, 0.49]);
    const redness = new THREE.PointLight(0xff3018, 0.5, 1.2, 2); redness.position.set(-1.5, 0.56, 0.46); deck.add(redness);

    /* ----------------------------------------- amplifier with two meters */
    const amp = new THREE.Group(); amp.position.set(0.86, 0, -2.2); amp.rotation.y = -0.05; set.add(amp);
    add(amp, new RoundedBoxGeometry(3.9, 1.16, 1.3, 5, 0.05), physical({ map: walnut, roughness: 0.4, clearcoat: 0.6 }), [0, 0.66, 0]);
    add(amp, new RoundedBoxGeometry(3.72, 0.98, 0.06, 3, 0.02), alloy, [0, 0.66, 0.655]);
    const dial = kit.drawing(512, 256, (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h * 1.05, 10, w / 2, h * 0.9, w * 0.62); g.addColorStop(0, "#fff3d2"); g.addColorStop(0.7, "#ffd58c"); g.addColorStop(1, "#d98a35"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.translate(w / 2, h * 1.12); c.lineCap = "round";
        c.strokeStyle = "#2b1406"; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 205, -Math.PI * 0.79, -Math.PI * 0.375); c.stroke(); c.strokeStyle = "#c4281a"; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 201, -Math.PI * 0.37, -Math.PI * 0.21); c.stroke();
        c.textAlign = "center"; c.font = "600 23px Georgia, serif";
        ["20", "10", "7", "5", "3", "1", "0", "1", "2", "3"].forEach((t, i) => { const a = -Math.PI * 0.79 + Math.PI * 0.58 * [0, 0.16, 0.27, 0.38, 0.51, 0.64, 0.72, 0.80, 0.9, 1][i]; c.strokeStyle = c.fillStyle = i > 6 ? "#c4281a" : "#2b1406"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(Math.cos(a) * 206, Math.sin(a) * 206); c.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); c.stroke(); c.fillText(t, Math.cos(a) * 241, Math.sin(a) * 241 + 6); });
        c.fillStyle = "#2b1406"; c.font = "italic 700 40px Georgia, serif"; c.fillText("VU", 0, -112);
    });
    const face = standard({ map: dial, emissiveMap: dial, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.6 }), needles = [];
    for (const x of [-1.18, 0.02]) {
        add(amp, new RoundedBoxGeometry(1.08, 0.62, 0.05, 3, 0.02), dark, [x, 0.74, 0.675]);
        add(amp, new THREE.PlaneGeometry(1, 0.54), face, [x, 0.74, 0.702]).castShadow = false;
        const needle = new THREE.Group(); needle.position.set(x, 0.445, 0.712); amp.add(needle);
        add(needle, new THREE.BoxGeometry(0.007, 0.46, 0.003), standard({ color: 0x120603 }), [0, 0.24, 0]).castShadow = false;
        add(amp, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 32).rotateX(Math.PI / 2), dark, [x, 0.468, 0.712]);
        needles.push(needle);
    }
    const knob = (x, y, r) => { const g = new THREE.Group(); g.position.set(x, y, 0.69); amp.add(g); add(g, new THREE.CylinderGeometry(r, r * 1.05, 0.13, 64).rotateX(Math.PI / 2), steel, [0, 0, 0.06]); add(g, new THREE.TorusGeometry(r * 1.05, 0.012, 8, 64), dark); add(g, new THREE.BoxGeometry(0.014, r * 0.6, 0.006), dark, [0, r * 0.62, 0.127]); return g; };
    const volume = knob(1.18, 0.74, 0.25); [0.8, 1.05, 1.3, 1.55].forEach((x, i) => { knob(x, 0.31, 0.055).rotation.z = [0.5, -0.4, 0.2, -0.9][i]; });
    [-1.5, -1.32, -1.14, -0.96, -0.78].forEach((x, i) => add(amp, new RoundedBoxGeometry(0.1, 0.075, 0.06, 2, 0.01), i === 1 ? led : steel, [x, 0.3, 0.7]));

    /* ------------------------------------------- sleeves, lamp and plant */
    const sleeves = [];
    for (let i = 0; i < 9; i++) {
        const map = kit.drawing(384, 384, (c, w, h) => {
            const r = dice(100 + i), tones = [["#e9d9b6", "#b5402a", "#20304a"], ["#1d2b3a", "#e8a33d", "#e9e1cf"], ["#c94f3d", "#f3dfb8", "#2a1a1f"], ["#2f4a3f", "#e7c46a", "#f2ead8"], ["#e6b34a", "#7c2230", "#26221f"], ["#3a2447", "#e98f6d", "#f2d9b9"]][i % 6];
            c.fillStyle = tones[0]; c.fillRect(0, 0, w, h);
            if (i % 3 === 0) for (let k = 7; k > 0; k--) { c.fillStyle = tones[1 + k % 2]; c.beginPath(); c.arc(w / 2, h * 0.58, k * 23, 0, 7); c.fill(); }
            else if (i % 3 === 1) for (let k = 0; k < 9; k++) { c.fillStyle = tones[1 + k % 2]; c.fillRect(w * 0.12, h * (0.2 + k * 0.075), w * r(0.25, 0.76), h * 0.042); }
            else { c.fillStyle = tones[1]; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.55, h * 0.3); c.lineTo(w, h * 0.8); c.lineTo(w, h); c.fill(); c.fillStyle = tones[2]; c.beginPath(); c.arc(w * 0.7, h * 0.27, 44, 0, 7); c.fill(); }
        });
        const g = add(set, new RoundedBoxGeometry(1.55, 1.55, 0.035, 2, 0.008), standard({ map, roughness: 0.6 }), [-2.35 - i * 0.035, 0.76, -1.75 - i * 0.055], [-0.16 - i * 0.012, 0.28 + roll(-0.04, 0.04), roll(-0.015, 0.015)]);
        sleeves.push(g);
    }
    const lamp = lampFile.scene.clone(true); kit.shadows(lamp); set.add(lamp);
    const size = new THREE.Box3().setFromObject(lamp), span = size.getSize(new THREE.Vector3());
    const plant = plantFile.scene.clone(true); kit.shadows(plant);
    { const b = new THREE.Box3().setFromObject(plant), s = 2.9 / (b.max.y - b.min.y); plant.scale.multiplyScalar(s); plant.position.set(3.35, -b.min.y * s, -1.5); set.add(plant); }
    { const s = 3.3 / span.y; lamp.scale.multiplyScalar(s); lamp.position.set(-2.35, -size.min.y * s, -0.95); lamp.rotation.y = -2.1; }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ toneMapped: false })); set.add(bulb);

    const wash = new THREE.SpotLight(0xff9a50, 60, 12, 1.05, 1, 1.4); wash.position.set(-0.9, 0.7, -1.7); wash.target.position.set(-0.4, 3.8, -3.2); scene.add(wash, wash.target);
    const gold = physical({ color: 0xffc35a, metalness: 1, roughness: 0.3, bumpMap: brushed, bumpScale: 0.1, side: THREE.DoubleSide });
    for (const [x, y, w, h, kind] of [[0.35, 4.05, 1.9, 2.1, 0], [-1.95, 3.75, 1.35, 1.35, 1], [2.5, 4.3, 1.35, 1.35, 2], [0.2, 6.6, 1.5, 1.5, 3], [-2.2, 5.9, 1.7, 1.9, 0], [2.6, 6.4, 1.7, 1.9, 0]]) {
        const g = new THREE.Group(); g.position.set(x, y, -3.04); set.add(g);
        add(g, new RoundedBoxGeometry(w, h, 0.09, 3, 0.02), dark); add(g, new THREE.PlaneGeometry(w - 0.12, h - 0.12), kind ? sleeves[kind + 1].material : standard({ color: 0x15100e, roughness: 0.9 }), [0, 0, 0.047]);
        if (!kind) { add(g, new THREE.LatheGeometry([[0.02, 0], [0.24, 0.004], [0.25, 0.012], [0.66, 0.012], [0.67, 0]].map(p => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2), gold, [0, 0.12, 0.06]); add(g, new THREE.PlaneGeometry(0.5, 0.13), standard({ color: 0x9a7434, metalness: 0.6, roughness: 0.55 }), [0, -h / 2 + 0.24, 0.05]); }
    }

    /* -------------------------------------------------------------- words */
    const steps = Array.from({ length: 7 }, () => physical({ roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.2, envMapIntensity: 1.6 }));
    const words = kit.pool(scene, steps[0], 60), shape = { depth: 0.22, bevel: 0.034, steps: 5 };
    const air = new THREE.Scene(), dust = kit.specks(120, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); p=vec3(-3.+5.4*a,.4+3.4*b,-1.6+3.6*c); p+=vec3(sin(uTime*(.05+.07*a)+aId),.6*sin(uTime*(.06+.05*b)+aId*2.),cos(uTime*(.05+.06*c)+aId*3.))*.5; vA=(.25+.75*pow(.5+.5*sin(uTime*(.3+.5*b)+aId*4.),2.))*uAmount; size=.009+.012*c;`, "c=uInk*.55*smoothstep(1.,.1,r);");
    air.add(dust);
    const mirrors = new Map();
    const mirrorOf = f => {
        const id = f.width + "x" + f.height;
        if (!mirrors.has(id)) { if (mirrors.size > 2) { const [old, value] = mirrors.entries().next().value; value.dispose(); mirrors.delete(old); } mirrors.set(id, new THREE.WebGLRenderTarget(Math.ceil(f.width / 2), Math.ceil(f.height / 2), { type: THREE.HalfFloatType })); }
        return mirrors.get(id);
    };
    const flip = new THREE.Group(); const cut = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -FACE)];

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, cam = o.camera, tall = f.aspect < 0.8, wide = f.aspect > 1.3, glow = 0.55 + 0.45 * o.glow;
        const accent = other.setRGB(...colors.accent).clone();
        set.visible = !f.transparent;
        wall.material.color.setRGB(...colors.bg).multiplyScalar(2.6).lerp(color.set(0x5a2c1c), 0.3);
        const turn = -time * (100 / 3) / 60 * Math.PI * 2 * 0.55;
        platter.rotation.y = turn;
        // The label takes the colours of the video.
        const id = [colors.bg, colors.ink, colors.accent].join("|");
        if (id !== labelKey) {
            labelKey = id; label?.dispose();
            const css = c => "#" + color.setRGB(...c).getHexString();
            label = kit.drawing(1024, 1024, (c, w) => {
                const m = w / 2; c.translate(m, m); c.fillStyle = css(colors.accent); c.fillRect(-m, -m, w, w); c.fillStyle = css(colors.ink); c.beginPath(); c.arc(0, 0, m, Math.PI, 0); c.fill();
                c.strokeStyle = css(colors.bg); c.lineWidth = 7; for (const r of [0.94, 0.90]) { c.beginPath(); c.arc(0, 0, m * r, 0, 7); c.stroke(); }
                c.fillStyle = css(colors.bg); c.textAlign = "center"; c.font = '900 92px "Brat Scene Wide", Arial'; c.fillText("LATO A", 0, -m * 0.42); c.font = '400 66px "Brat Scene Serif", Georgia'; c.fillText("33⅓ giri", 0, -m * 0.24);
                c.font = '700 40px Arial'; c.fillText("STEREO", -m * 0.55, m * 0.12); c.fillText("12″", m * 0.55, m * 0.12); c.font = 'italic 400 60px "Brat Scene Serif", Georgia'; c.fillText("brat animator", 0, m * 0.56);
                c.beginPath(); c.arc(0, 0, m * 0.2, 0, 7); c.lineWidth = 5; c.stroke();
            });
            paper.map = label; paper.needsUpdate = true;
        }
        // The needle walks slowly towards the middle; the arm rides the warp of the record.
        const groove = (1.03 - 0.5 * ((time / 200) % 1)) * 1.0, dx = CENTER[0] - PIVOT[0], dz = CENTER[1] - PIVOT[1], D = Math.hypot(dx, dz), open = Math.acos(clamp((D * D + LENGTH * LENGTH - groove * groove) / (2 * D * LENGTH), -1, 1));
        arm.rotation.set(0.012 + 0.006 * Math.sin(turn * 1) + 0.003 * s.bass, Math.atan2(dx, dz) + open, 0, "YXZ");
        slider.position.z = 0.74 + 0.05 * Math.sin(time * 0.13); volume.rotation.z = 0.7 - 0.25 * Math.sin(time * 0.1);
        cartridge.material.color.copy(accent);
        const blink = 0.55 + 0.45 * s.hit;
        led.color.copy(accent).multiplyScalar(1.2 + 3 * s.level); rim.color.set(0xff2a12).multiplyScalar(3.2 * blink); redness.intensity = 0.8 * blink;
        for (let i = 0; i < 288; i++) { const a = Math.atan2(Math.sin(i / 288 * Math.PI * 2 + turn), Math.cos(i / 288 * Math.PI * 2 + turn)), lit = Math.exp(-Math.pow((a + 1.05) / 0.30, 2)); dots.setColorAt(i, color.setRGB(0.10 + 1.6 * lit, 0.09 + 0.16 * lit, 0.09 + 0.08 * lit)); }
        dots.instanceColor.needsUpdate = true;
        needles.forEach((n, i) => { const v = clamp((i ? s.mid * 0.75 + s.level * 0.35 : s.bass * 0.7 + s.level * 0.4) * 0.92 + 0.012 * Math.sin(time * 9 + i)); n.rotation.z = mix(0.90, -0.90, v); });
        face.emissive.copy(color.setRGB(1, 0.93, 0.8)).lerp(accent, 0.25); face.emissiveIntensity = (0.42 + 0.25 * s.level) * glow;

        /* ---------------------------------------------------------- light */
        const spot = new THREE.Vector3(-1.62, 2.72, -0.52);
        bulb.position.copy(spot); bulb.material.color.setRGB(9, 6.2, 3.2).multiplyScalar(glow); bulb.visible = false;
        key.position.copy(spot); key.target.position.set(-0.2, 0.4, 0.25); key.color.setRGB(1, 0.66, 0.36).lerp(accent, 0.18); key.intensity = (88 + 16 * s.level) * glow;
        front.intensity = 62 + 10 * s.level; wash.intensity = (46 + 14 * s.level + 12 * s.bass) * glow; wash.color.setRGB(1, 0.55, 0.26).lerp(accent, 0.3); cold.intensity = 20 + 14 * s.high;
        const u = disc.material.uniforms, mirror = mirrorOf(f);
        disc.getWorldPosition(u.uCenter.value); u.uTurn.value = -turn; u.uKey.value.copy(key.position); u.uKeyColor.value.copy(key.color).multiplyScalar(0.85 * glow); u.uCold.value.copy(cold.position); u.uColdColor.value.copy(cold.color).multiplyScalar(0.30 + 0.25 * s.high); u.uFront.value.copy(front.position); u.uFrontColor.value.copy(front.color).multiplyScalar(0.16);
        u.uGlow.value.copy(accent).multiplyScalar(o.glow); u.uBands.value.set(s.bands); u.uMirror.value = mirror.texture; u.uScreen.value.set(f.width, f.height);
        dust.material.uniforms.uTime.value = time; dust.material.uniforms.uAmount.value = f.transparent ? 0 : 0.7 + 0.5 * s.high; dust.material.uniforms.uInk.value.copy(key.color);

        /* ---------------------------------------------------------- words */
        steps.forEach((m, i) => { const k = i / 6; m.color.setRGB(...colors.ink).lerp(accent, k * 0.75); m.emissive.copy(m.color); m.emissiveIntensity = 0.05 + (0.35 + 0.35 * o.glow) * k; });
        const swing = Math.sin(time * 0.09), eye = [0.55 * cam * swing + 0.25, (tall ? 3.3 : 2.45) + 0.18 * cam * Math.sin(time * 0.13), (tall ? 5.6 : wide ? 5.0 : 5.5) - 0.3 * cam * (0.5 + 0.5 * Math.sin(time * 0.07))], look = [-0.05, tall ? 1.62 : 1.3, -0.1];
        const font = f.font("serif"), at = 0.75, away = Math.hypot(eye[1] - 1.3, eye[2] - at), view = f.view(away, 0.4189), box = { width: view.width * (wide ? 0.62 : 0.84), height: view.height * (tall ? 0.24 : 0.38), max: view.short * 0.24 };
        words.start();
        for (const cue of f.near(0.2, 0.7)) {
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, shape).width, box), rows = Math.max(...place.items.map(i => i.y)), low = Math.min(...place.items.map(i => i.y));
            place.items.forEach((item, i) => {
                const word = item.word, born = word.start - 0.16, rise = clamp((time - born) / Math.min(0.62, Math.max(0.24, (word.end - word.start) + 0.12)));
                if (time < born) return;
                const row = (item.y - low) / Math.max(0.01, item.size * 1.12), quick = cue.room < 0.6, gone = smooth(quick ? (time - cue.leave) / cue.room : (time - cue.end + 0.10 - 0.06 * (rows - item.y) / item.size) / 0.55);
                if (gone >= 1) return;
                const up = 1 + 2.1 * Math.pow(rise - 1, 3) + 1.1 * Math.pow(rise - 1, 2), shine = clamp(1 - (time - word.end) / 0.6), base = FACE + (tall ? 0.62 : 0.5) + item.size * 0.42;
                const mesh = words.next(kit.letters.get(word.text, font, shape).geometry, steps[Math.round(shine * 6)]);
                if (!mesh) return;
                const full = base + (item.y - low) + 0.018 * Math.sin(time * 1.2 + i * 1.7) + 0.03 * s.bass * item.size - o.offsetY * 4;
                mesh.position.set(item.x * mix(0.72, 1, up) - 0.05, mix(FACE - item.size * 0.75, full, up) - gone * (full - FACE + item.size * 0.8), at - row * 0.02);
                mesh.rotation.set(-0.10, (1 - up) * -1.5 + gone * 1.1 + 0.05 * Math.sin(time * 0.5 + i), 0);
                mesh.scale.setScalar(item.size * mix(0.7, 1, up));
            });
        }
        words.end();
        kit.aim(camera, f, eye, look, { field: 48, roll: 0.008 * cam * Math.sin(time * 0.12) });
        const { renderer } = kit;
        return { scene, camera, over: air, back: 0x0c0605, sharp: away - 0.75, focus: away + 0.5, aperture: 0.95, blur: tall ? 0.009 : 0.013, shade: 0.7, reach: 0.4,
            before() {
                // What the shiny record mirrors: words, arm, lamp and meters.
                const shadows = renderer.shadowMap.autoUpdate, state = [disc.visible, board.visible, wall.visible, deck.visible];
                disc.visible = false; deck.visible = false; board.visible = false;
                scene.matrixAutoUpdate = false; scene.matrix.makeTranslation(0, 2 * FACE, 0).multiply(new THREE.Matrix4().makeScale(1, -1, 1)); scene.matrixWorldNeedsUpdate = true;
                renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), FACE)];
                const back = renderer.getClearColor(new THREE.Color()).clone(), alpha = renderer.getClearAlpha();
                renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, camera); renderer.setClearColor(back, alpha);
                renderer.clippingPlanes = []; scene.matrix.identity(); scene.matrixWorldNeedsUpdate = true; scene.matrixAutoUpdate = true;
                [disc.visible, board.visible, wall.visible, deck.visible] = state; renderer.shadowMap.autoUpdate = shadows;
                scene.updateMatrixWorld(true);
            },
            look: { film: 1.0, bloom: 0.22 + 0.06 * s.bass, vignette: 0.45, shift: 0.02, cut: 1.3 } };
    } };
}
