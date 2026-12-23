/* Laghetto: the pond of the author's own site. The letters fall in, splash and
 * float; when the line is over they sink among the koi.
 * Rubber duck, shrub and pebbles from Poly Haven (CC0). */
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";
import { createWater, lightOf, ripple, RINGS } from "./water.js";

const FLOOR = -1.35;
const KOI = [["#f4efe6", "#e2401c", "#e2401c"], ["#f4efe6", "#e5481f", "#151515"], ["#ec8a1c", "#f6b23a", "#f6b23a"], ["#1a1a1a", "#e24a1e", "#f4efe6"], ["#f6efe0", "#f2c14a", "#f2c14a"], ["#e86a1a", "#f4efe6", "#e86a1a"]];
const JOINED = /[\u0590-\u08FF\u0900-\u0DFF]/;           // alphabets whose letters hold together

export default async function pond(kit) {
    const { THREE, clamp, mix, smooth, dice } = kit;
    const [duckFile, shrubFile, pebbles, ...lily] = await Promise.all([kit.model("duck"), kit.model("shrub"), kit.picture("textures/pebbles.webp", { repeat: 1 }),
        ...[1, 2, 3].flatMap(i => [kit.picture(`textures/lily-${i}.webp`), kit.picture(`textures/lily-${i}-nor.webp`, { color: false })])]);
    const roll = dice(71), color = new THREE.Color(), other = new THREE.Color(), holder = new THREE.Object3D();
    const scene = new THREE.Scene(), below = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), still = new THREE.PerspectiveCamera(), wider = new THREE.PerspectiveCamera();
    const floating = new THREE.Group(), set = new THREE.Group();       // floating: everything the water mirrors
    scene.add(floating); floating.add(set);
    const water = createWater(kit, { floor: FLOOR });
    scene.add(water.mesh);

    /* ------------------------------------------------------------- light */
    const sun = new THREE.DirectionalLight(0xffffff, 2.8), sky = new THREE.HemisphereLight(0xffffff, 0x1d3a33, 1.3);
    const lowSun = new THREE.DirectionalLight(0xffffff, 1.7), lowSky = new THREE.HemisphereLight(0xffffff, 0x1f4a4c, 1.9);
    scene.add(sun, sky); below.add(lowSun, lowSky);
    below.background = new THREE.Color(0x0b3038);
    {
        const room = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
            fragmentShader: "varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=mix(vec3(.62,.74,.86),vec3(.24,.42,.74),pow(max(d.y,0.),.6)); c=mix(vec3(.05,.12,.10),c,smoothstep(-.12,.06,d.y)); c+=vec3(1.,.95,.85)*(7.*smoothstep(.93,.98,dot(d,normalize(vec3(.4,.8,-.35))))+1.6*smoothstep(.7,.95,dot(d,normalize(vec3(-.6,.7,.6))))); gl_FragColor=vec4(c,1.); }" }));
        room.add(dome);
        const maker = new THREE.PMREMGenerator(kit.renderer);
        scene.environment = maker.fromScene(room, 0.03).texture;
        maker.dispose(); dome.geometry.dispose(); dome.material.dispose();
    }

    /* ------------------------------------------------ bottom and shadows */
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xcfdde0, map: pebbles }));
    bed.position.y = FLOOR; below.add(bed);
    const instanced = (geometry, material, count, fields) => {
        const g = new THREE.InstancedBufferGeometry();
        g.index = geometry.index;
        for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute);
        const arrays = {};
        for (const [name, width] of Object.entries(fields)) { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * width), width).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); arrays[name] = a; }
        const mesh = new THREE.Mesh(g, material);
        mesh.frustumCulled = false;
        return { mesh, arrays, count, use(n) { g.instanceCount = n; mesh.visible = n > 0; for (const a of Object.values(arrays)) a.needsUpdate = true; } };
    };
    const tile = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const shade = instanced(tile, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
        vertexShader: "attribute vec4 aSpot; varying vec2 vQ; varying float vF; void main(){ vQ=position.xz*2.; vF=aSpot.w; gl_Position=projectionMatrix*modelViewMatrix*vec4(aSpot.x+position.x*aSpot.z,0.,aSpot.y+position.z*aSpot.z,1.); }",
        fragmentShader: "varying vec2 vQ; varying float vF; void main(){ gl_FragColor=vec4(0.,0.,0.,max(0.,1.-length(vQ))*vF); }" }), 110, { aSpot: 4 });
    shade.mesh.position.y = FLOOR + 0.01; shade.mesh.renderOrder = 1; below.add(shade.mesh);

    /* --------------------------------------------------------------- koi */
    const body = new THREE.SphereGeometry(1, 28, 14), fins = new THREE.BufferGeometry();
    {
        const p = body.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (x + 1) / 2, w = 0.16 * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.75) * (0.3 + 0.7 * t); p.setXYZ(i, x * 0.5, p.getY(i) * w * 0.75, p.getZ(i) * w); }
        body.computeVertexNormals();
        const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(-0.14, 0.2, -0.3, 0.19); tail.quadraticCurveTo(-0.2, 0, -0.3, -0.19); tail.quadraticCurveTo(-0.14, -0.2, 0, 0);
        const fin = side => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.02, 0.13 * side, -0.12, 0.15 * side); s.quadraticCurveTo(-0.1, 0.04 * side, 0, 0); return s; };
        const parts = [new THREE.ShapeGeometry(tail, 8).translate(-0.47, 0, 0), new THREE.ShapeGeometry(fin(1), 6).translate(0.17, 0.06, 0), new THREE.ShapeGeometry(fin(-1), 6).translate(0.17, -0.06, 0)];
        fins.copy(mergeGeometries(parts.map(g => g.rotateX(-Math.PI / 2))));
    }
    const swimmers = Array.from({ length: 10 }, (_, i) => ({ colors: KOI[i % KOI.length].map(c => new THREE.Color(c)), size: roll(0.8, 1.3), y: roll(-0.95, -0.4), speed: roll(0.10, 0.17) * (i % 2 ? 1 : -1), a: roll(0, 6.28), b: roll(0, 6.28), ax: roll(0.45, 0.95), az: roll(0.4, 0.9), k: 1 + i % 3, seed: roll(0, 50) }));
    const koiShader = fin => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uNoise: { value: water.noise } }, ...(fin ? { transparent: true, depthWrite: false, side: THREE.DoubleSide } : {}),
        vertexShader: `in vec4 aSwim; in vec3 aA, aB, aC; out vec3 vP, vN, vA, vB, vC; out float vS; void main(){ vec3 p=position; float w=clamp(.45-p.x,0.,2.); p.z+=sin(p.x*7.+aSwim.x)*aSwim.y*w*w+aSwim.z*w*w*.35; vP=position; vA=aA; vB=aB; vC=aC; vS=aSwim.w; mat4 m=modelViewMatrix*instanceMatrix; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*m*vec4(p,1.); }`,
        fragmentShader: `precision highp float; in vec3 vP, vN, vA, vB, vC; in float vS; out vec4 frag; uniform sampler2D uNoise; float fbm(vec2 p){ return texture(uNoise,p*.03125).r; }
            void main(){ ${fin ? "frag=vec4(mix(vB,vA,.45)*1.08,.62);" : "vec3 c=mix(vA,vB,smoothstep(.47,.53,fbm(vP.xz*vec2(5.,8.)+vS))); c=mix(c,vC,smoothstep(.62,.66,fbm(vP.xz*vec2(9.,12.)+vS*3.7))); frag=vec4(c*(.5+.6*clamp(dot(normalize(vN),vec3(.249,.498,.83)),0.,1.)),1.);"} }` });
    const swim = new THREE.InstancedBufferAttribute(new Float32Array(swimmers.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const [shoal, shoalFins] = [body, fins].map((g, i) => {
        g.setAttribute("aSwim", swim);
        ["aA", "aB", "aC"].forEach((name, k) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(swimmers.flatMap(s => s.colors[k].toArray())), 3)));
        const m = new THREE.InstancedMesh(g, koiShader(i === 1), swimmers.length);
        m.frustumCulled = false; below.add(m);
        return m;
    });
    shoalFins.instanceMatrix = shoal.instanceMatrix;

    /* ---------------------------------------------------- lilies, petals */
    const pads = [0, 1, 2].map(i => new THREE.MeshStandardMaterial({ map: lily[i * 2], normalMap: lily[i * 2 + 1], normalScale: new THREE.Vector2(1.15, 1.15), color: 0xb9bdb5, alphaTest: 0.5, roughness: 0.36, side: THREE.DoubleSide }));
    const padShape = r => {
        const cut = roll(0.12, 0.26), from = roll(0, 6.28), seed = roll(0, 100), turns = 60, rows = 6, pos = [], uv = [], idx = [];
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= turns; i++) {
            const d = j / rows, open = cut * Math.sqrt(d), a = from + open / 2 + i / turns * (Math.PI * 2 - open), wave = 1 + Math.sin(a * 5 + seed) * 0.012 + Math.sin(a * 11 + seed * 2) * 0.006;
            pos.push(Math.cos(a) * d * r * wave, Math.pow(d, 7) * r * 0.08 + Math.sin(a * 3 + seed) * d * d * d * r * 0.012, Math.sin(a) * d * r * wave);
            uv.push(0.5 + Math.cos(a) * d * 0.5 * wave, 0.5 - Math.sin(a) * d * 0.5 * wave);
        }
        for (let j = 0; j < rows; j++) for (let i = 0; i < turns; i++) { const a = j * (turns + 1) + i, b = a + turns + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        return g;
    };
    const petalSkin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x4a2030, emissiveIntensity: 0.35 });
    const petal = (long, wide, cup, bend, tip, root) => {
        const g = new THREE.PlaneGeometry(1, 1, 4, 6), p = g.attributes.position, tint = [];
        for (let i = 0; i < p.count; i++) {
            const u = p.getX(i), v = p.getY(i) + 0.5, w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.04)), 0.75) * (1 - v * 0.35) * wide, k = Math.pow(v, 1.6);
            p.setXYZ(i, v * long, Math.pow(u * 2, 2) * cup * w + v * v * bend * long, u * w);
            tint.push(...root.map((c, n) => c + (tip[n] - c) * k));
        }
        g.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3)); g.computeVertexNormals();
        return g;
    };
    const flower = ({ root, tip }) => {
        const parts = [], lin = c => c.map(v => Math.pow(v, 2.2)), turn = new THREE.Matrix4(), lift = new THREE.Matrix4();
        const crown = (n, long, wide, up, cup, start, a, b) => { for (let i = 0; i < n; i++) { const g = petal(long * roll(0.92, 1.06), wide, cup, 0.12, lin(a), lin(b)); turn.makeRotationY(i / n * Math.PI * 2 + start + roll(-0.05, 0.05)); lift.makeRotationZ(up + roll(-0.06, 0.06)); parts.push(g.applyMatrix4(turn.multiply(lift))); } };
        crown(4, 0.2, 0.075, 0.08, 0.25, 0.4, [0.35, 0.45, 0.22], [0.55, 0.42, 0.4]);
        for (const [n, long, wide, up, cup, start] of [[10, 0.21, 0.07, 0.2, 0.35, 0], [10, 0.19, 0.064, 0.46, 0.4, 0.31], [9, 0.16, 0.057, 0.78, 0.45, 0.12], [7, 0.125, 0.048, 1.08, 0.5, 0.5]]) crown(n, long, wide, up, cup, start, tip, root);
        const dye = (g, c) => { const n = g.attributes.position.count; color.set(c); g.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [color.r, color.g, color.b][i % 3]), 3)); return g; };
        for (let i = 0; i < 34; i++) { const a = i * 2.399, r = 0.012 + i % 3 * 0.008; holder.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); holder.rotation.set(0, -a, 0); holder.scale.setScalar(1); holder.rotateZ(-0.35 - i % 3 * 0.15); holder.updateMatrix(); parts.push(dye(new THREE.CylinderGeometry(0.0035, 0.005, 0.07, 4, 1).translate(0, 0.035, 0).applyMatrix4(holder.matrix), "#f2b52a")); }
        return new THREE.Mesh(mergeGeometries(parts), petalSkin);
    };
    const TINTS = [{ root: [1, 0.95, 0.92], tip: [0.93, 0.42, 0.62] }, { root: [0.98, 0.72, 0.82], tip: [0.82, 0.22, 0.48] }, { root: [1, 1, 0.97], tip: [0.98, 0.86, 0.9] }];
    // Colonies near the banks: [across, along] from -1 to 1.
    const lilies = [];
    [[-0.86, -0.36], [0.84, -0.52], [-0.9, 0.82], [0.92, 0.70], [0.25, -0.86]].forEach((spot, c) => {
        for (let k = 0; k < 4; k++) {
            const r = k === 0 ? roll(0.42, 0.54) : roll(0.24, 0.4), g = new THREE.Group();
            g.add(new THREE.Mesh(padShape(r), pads[(c + k) % 3]));
            if (k === 0 || k === 2 && c % 2) { const f = flower(TINTS[(c + k) % 3]); f.scale.setScalar(r * 2.3); f.position.set(roll(-0.15, 0.15) * r, 0.012, roll(-0.15, 0.15) * r); g.add(f); }
            set.add(g);
            const a = k * 2.1 + roll(0, 0.7);
            lilies.push({ g, r, spot, dx: k ? Math.cos(a) * 0.62 : 0, dz: k ? Math.sin(a) * 0.62 : 0, turn: roll(0, 6.28), phase: roll(0, 6.28) });
        }
    });
    const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 7).scale(1, 0.62, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), 44);
    const drift = Array.from({ length: 44 }, (_, i) => { petals.setColorAt(i, color.set(["#f7c3d6", "#fbe4ec", "#e9a5c3", "#c9b3f0", "#f3d0e0"][i % 5])); return { u: roll(-1, 1), v: roll(-1, 1), turn: roll(0, 6.28), size: roll(0.7, 1.4), spin: roll(-0.2, 0.2) }; });
    petals.frustumCulled = false; set.add(petals);

    /* ------------------------------------------------ ducks and shrubs */
    const ducks = [[-0.52, -0.62, 2.9, 0.6], [0.50, -0.30, 2.4, 3.6], [0.60, 0.86, 2.6, 2.4]].map(([u, v, size, turn], i) => {
        const g = new THREE.Group(), inner = duckFile.scene.clone(true);
        inner.scale.setScalar(size); inner.position.y = -0.03 * size;
        g.add(inner); set.add(g);
        return { g, inner, u, v, size, turn, phase: i * 2.1 };
    });
    const wind = { value: 0 }, pieces = [];
    shrubFile.scene.updateMatrixWorld(true);
    shrubFile.scene.traverse(o => { if (o.isMesh) pieces.push(o); });
    for (const material of new Set(pieces.map(p => p.material))) material.onBeforeCompile = shader => {
        shader.uniforms.uWind = wind;
        shader.vertexShader = "uniform float uWind;\n" + shader.vertexShader.replace("#include <project_vertex>", `vec4 inWorld=modelMatrix*vec4(transformed,1.); vec3 root=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float phase=root.x*1.7+root.z*2.3, up=clamp(abs(inWorld.y-root.y)/2.,0.,1.), lean=up*up*.16, gust=.55+.45*sin(uWind*.61+phase)*sin(uWind*.23+phase*.5), rustle=sin(uWind*6.3+inWorld.x*9.+inWorld.z*7.)*.18;
            inWorld.x+=(sin(uWind*1.7+phase)*.5+.5+rustle)*gust*lean; inWorld.z+=(cos(uWind*1.3+phase*1.3)*.35+rustle)*gust*lean; vec4 mvPosition=viewMatrix*inWorld; gl_Position=projectionMatrix*mvPosition;`);
    };
    const shrubs = [[-1.02, 1.0, 0.95], [-0.7, 1.08, 0.62], [1.04, 0.98, 0.85], [0.78, 1.1, 0.55], [-1.06, 0.45, 0.7], [1.08, 0.3, 0.72], [-1.02, -0.3, 0.8], [1.02, -0.45, 0.85], [-0.95, -0.92, 1.1], [0.98, -0.95, 1.15], [-0.45, -1.06, 0.95], [0.42, -1.08, 1.0], [0, -1.12, 0.8], [-0.72, -1.04, 1.0], [0.72, -1.05, 1.0]].map(([u, v, size], i) => {
        const base = pieces[i % pieces.length], g = new THREE.Group(), m = new THREE.Mesh(base.geometry, base.material);
        m.applyMatrix4(base.matrixWorld); g.add(m); g.rotation.y = roll(0, 6.28); set.add(g);
        return { g, u, v, size };
    });

    /* ------------------------------------------------------------- splash */
    const crownShape = new THREE.PlaneGeometry(1, 1, 56, 8).translate(0.5, 0.5, 0);
    const crown = instanced(crownShape, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSky: { value: new THREE.Color() }, uSun: { value: new THREE.Color() } },
        vertexShader: `attribute vec4 aHit; attribute float aSeed; varying float vV, vT; varying vec3 vN, vE; float h(float n){ return fract(sin(n*12.9898+aSeed*78.2)*43758.5453); } float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(mod(i,17.)),h(mod(i+1.,17.)),f); }
            void main(){ float t=aHit.z/.62, a=uv.x*6.2831853, v=uv.y, spike=pow(n1(uv.x*17.),2.2), tall=aHit.w*(4.*t*(1.-t))*(.26+.95*spike*v), r=aHit.w*(.24+.36*pow(max(t,0.),.6))*(1.+.42*v*v*(.4+t)); vV=v; vT=t;
                vec3 p=vec3(aHit.x+cos(a)*r,tall*v,aHit.y+sin(a)*r); vN=normalize(normalMatrix*vec3(cos(a),.35,sin(a))); vec4 e=modelViewMatrix*vec4(p,1.); vE=normalize(-e.xyz); gl_Position=projectionMatrix*e; }`,
        fragmentShader: `varying float vV, vT; varying vec3 vN, vE; uniform vec3 uSky, uSun; void main(){ float rim=1.-abs(dot(normalize(vN),normalize(vE))), a=(.035+.55*rim*rim*rim+.34*smoothstep(.72,1.,vV))*smoothstep(1.,.5,vT)*smoothstep(0.,.06,vT); gl_FragColor=vec4(mix(uSky,uSun,.35+.5*rim)*1.2,a*.62); }` }), 18, { aHit: 4, aSeed: 1 });
    const foam = instanced(tile, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: { value: water.noise }, uSun: { value: new THREE.Color() } },
        vertexShader: "attribute vec4 aHit; attribute float aSeed; varying vec2 vQ; varying float vT, vS; void main(){ vQ=position.xz*2.; vT=aHit.z; vS=aSeed; gl_Position=projectionMatrix*modelViewMatrix*vec4(aHit.x+position.x*aHit.w*3.1,.012,aHit.y+position.z*aHit.w*3.1,1.); }",
        fragmentShader: `varying vec2 vQ; varying float vT, vS; uniform sampler2D uNoise; uniform vec3 uSun; float n(vec2 p){ return texture2D(uNoise,p*.03125).r; }
            void main(){ float r=length(vQ), front=.22+.62*(1.-exp(-vT*2.6)), band=exp(-pow((r-front)/(.07+.10*vT),2.)), inner=smoothstep(front,0.,r)*.55; float b=n(vQ*17.+vS*7.)*.7+n(vQ*47.+vS*3.)*.4; float a=(band*.8+inner*exp(-vT*3.))*smoothstep(.52+.14*vT,.70+.12*vT,b+band*.10)*smoothstep(1.3,.1,vT)*smoothstep(0.,.05,vT)*smoothstep(1.,.8,r); gl_FragColor=vec4(uSun,a*.55); }` }), 24, { aHit: 4, aSeed: 1 });
    crown.mesh.renderOrder = 4; foam.mesh.renderOrder = 2;
    scene.add(foam.mesh); floating.add(crown.mesh);
    const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ color: 0xe9f6ff, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.86, emissive: 0x9fc6dc, emissiveIntensity: 0.16 }), 460);
    drops.frustumCulled = false; floating.add(drops);

    /* ------------------------------------------------------------ letters */
    const steps = Array.from({ length: 7 }, () => new THREE.MeshPhysicalMaterial({ roughness: 0.27, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.55 }));
    const sunk = Array.from({ length: 7 }, () => new THREE.MeshLambertMaterial());   // paler and paler as they go down
    const top = kit.pool(floating, steps[0], 150), low = kit.pool(below, sunk[0], 150);
    const shape = { depth: 0.24, bevel: 0.05, steps: 5 };
    const air = new THREE.Scene();
    const pollen = kit.specks(46, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); p=vec3((a-.5)*11.,.2+2.6*b,-7.+10.5*c); p+=vec3(sin(uTime*(.17+.2*a)+aId),.4*sin(uTime*(.3+.2*b)+aId*2.),cos(uTime*(.2+.2*c)+aId*3.))*.7; vA=pow(.5+.5*sin(uTime*(.6+.9*b)+aId*4.),4.)*uAmount; size=.075;`,
        "c=vec3(1.5,1.3,.4)*(exp(-r*r*40.)*2.4+exp(-r*r*5.)*.15)*smoothstep(1.,.7,r);");
    air.add(pollen);
    const under = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.03)], mirrored = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];

    /* The camera and what it sees of the water, for each shape of the frame. */
    const views = new Map();
    function viewOf(f) {
        const key = f.aspect.toFixed(3);
        if (views.has(key)) return views.get(key);
        const tall = f.aspect < 0.8, tilt = (tall ? 33 : 40) * Math.PI / 180, far = 7.7, look = [0, 0, tall ? 0 : -0.1], eye = [0, far * Math.cos(tilt), look[2] + far * Math.sin(tilt)];
        kit.aim(still, f, eye, look, { field: 48 });
        const ground = (x, y) => { const p = new THREE.Vector3(x, y, 0.5).unproject(still).sub(still.position).normalize(); return p.multiplyScalar(-still.position.y / Math.min(-0.12, p.y)).add(still.position); };
        const a = ground(1, 1), b = ground(1, -1), half = Math.tan(24 * Math.PI / 180) * far, w = f.aspect >= 1 ? half * f.aspect : half, h = f.aspect >= 1 ? half : half / f.aspect;
        const view = { tall, tilt, eye, look, far, backZ: a.z, frontZ: b.z, backX: a.x, frontX: b.x, rx: Math.max(a.x, b.x) * 1.25, rz: Math.max(-a.z, b.z) * 1.35, w, h,
            // Across the pond from -1 to 1, along it from the far bank (-1) to the near one (1).
            at(u, v) { const z = v < 0 ? -v * a.z : v * b.z, half = a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z); return [u * half, z]; } };
        views.set(key, view);
        return view;
    }
    const LEAN = 24 * Math.PI / 180;

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, view = viewOf(f), cam = o.camera, light = lightOf(colors.bg);

        /* ---------------------------------------------- where letters are */
        const font = f.font("wide"), stretch = Math.cos(view.tilt - LEAN) / Math.cos(view.tilt), tallBox = view.tall ? 0.62 : f.aspect > 1.3 ? 1.02 : 0.92;
        const box = { width: view.w * 2 * (f.aspect > 1.3 ? 0.70 : 0.86), height: view.h * tallBox, max: Math.min(view.w, view.h) * 0.52 };
        const letters = [];
        for (const cue of f.near(0.75, 3.4)) {
            const whole = cue.words.some(word => JOINED.test(word.text));
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, shape).width, box);
            place.items.forEach((item, index) => {
                const word = item.word, parts = whole ? [{ ...kit.letters.get(word.text, font, shape), x: 0 }] : kit.letters.split(word.text, font, shape);
                const step = Math.min(0.055, Math.max(0.02, (word.end - word.start) * 0.55 / parts.length));
                parts.forEach((part, i) => {
                    const id = cue.index + ":" + index + ":" + i, impact = word.start + i * step;
                    // Letters lean out of the water: the tail of a q or a p would be under it.
                    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
                    const tail = Math.max(0, -part.geometry.boundingBox.min.y - 0.04) * item.size * Math.sin(LEAN);
                    letters.push({ tail, geometry: part.geometry, x: item.x + part.x * item.size, z: -item.y * stretch + 0.12 - o.offsetY * 9, size: item.size, impact, word, id, leave: Math.min(cue.leave, cue.end - Math.min(0.3, (cue.end - cue.start) * 0.35)) + f.noise(id, "go") * (cue.room < 1 ? 0.08 : 0.2), sink: cue.room < 1 ? 0.62 : 1.35, a: f.noise(id, "a") - 0.5, b: f.noise(id, "b") - 0.5 });
                });
            });
        }

        /* -------------------------------------------------------- ripples */
        const rings = [], hits = [];
        for (const l of letters) { const age = time - l.impact; if (age > 0 && age < 3.2) { rings.push([l.x, l.z, age, 0.046 * l.size]); hits.push({ ...l, age }); } }
        rings.sort((a, b) => a[2] - b[2]); rings.length = Math.min(rings.length, RINGS - 14); hits.sort((a, b) => a.age - b.age);
        const beat = Math.floor(s.flow), since = (s.flow - beat);
        for (let k = 0; k < 9 && s.level > 0.02; k++) {          // the song rains on the pond
            const n = beat - k, age = (since + k) * 0.42, [x, z] = view.at(f.noise(n, "rx") * 1.8 - 0.9, f.noise(n, "rz") * 1.8 - 0.9);
            if (age < 3) rings.push([x, z, age + 0.02, 0.012 * s.level * (0.6 + 0.8 * f.noise(n, "rf")) + 0.012 * s.bass * (k === 0 ? 1 : 0.4)]);
        }
        const wave = (x, z) => ripple(rings, x, z);

        /* ------------------------------------------- what lives in there */
        const spots = [], sx = light.dir[0] / light.dir[1], sz = light.dir[2] / light.dir[1];
        const cast = (x, y, z, size, force) => { if (spots.length < shade.count) { const d = y - FLOOR; spots.push([x - sx * d, z - sz * d, size, force]); } };
        for (const l of lilies) {
            const [x0, z0] = view.at(l.spot[0], l.spot[1]), x = x0 + l.dx + 0.06 * Math.sin(time * 0.31 + l.phase), z = z0 + l.dz + 0.05 * Math.cos(time * 0.27 + l.phase), w = wave(x, z);
            l.g.position.set(x, 0.015 + w.height * 0.8, z); l.g.rotation.set(-w.sz * 0.5, l.turn + 0.12 * Math.sin(time * 0.2 + l.phase), w.sx * 0.5);
            cast(x, 0, z, l.r * 2.3, 0.3);
        }
        for (const [i, p] of drift.entries()) {
            const [x, z] = view.at(((p.u + time * 0.006 + 1) % 2 + 2) % 2 - 1, p.v), w = wave(x, z);
            holder.position.set(x + 0.05 * Math.sin(time * 0.4 + i), 0.02 + w.height, z); holder.rotation.set(-w.sz * 0.6, p.turn + time * p.spin, w.sx * 0.6); holder.scale.setScalar(p.size); holder.updateMatrix();
            petals.setMatrixAt(i, holder.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
        for (const [i, d] of ducks.entries()) {
            const [x0, z0] = view.at(d.u, d.v), x = x0 + 0.28 * Math.sin(time * 0.23 + d.phase) * (0.4 + 0.6 * cam), z = z0 + 0.2 * Math.cos(time * 0.19 + d.phase), w = wave(x, z), nod = Math.sin(s.flow * Math.PI * 2 + d.phase) * s.level;
            d.g.position.set(x, w.height * 1.2 + 0.012 * Math.sin(time * 1.6 + d.phase) + 0.05 * s.hit * (i % 2 ? 0.5 : 1), z);
            d.g.rotation.set(-w.sz * 0.9 + nod * 0.07, d.turn + 0.5 * Math.sin(time * 0.17 + d.phase) + nod * 0.08, w.sx * 0.9 + 0.03 * Math.sin(time * 1.3 + d.phase));
            const squash = 1 + 0.07 * s.hit; d.inner.scale.set(d.size * squash, d.size / squash, d.size * squash);
            cast(x, 0, z, d.size * 0.36, 0.34);
        }
        for (const p of shrubs) { const [x, z] = view.at(p.u, p.v), k = p.size * (view.tall ? 0.82 : 1); p.g.position.set(x, 0.02, z); p.g.scale.set(12 * k, 9 * k, 12 * k); }
        wind.value = time + s.flow * 0.25;
        // Koi swim on closed curves and dart away from what falls in.
        const swimAt = (k, t) => {
            const [bx, bz] = view.at(k.ax * Math.sin(t * k.speed + k.a) * 0.92, 0.9 * k.az * Math.sin(t * k.speed * (0.63 + 0.17 * k.k) + k.b) - 0.06);
            let x = bx, z = bz;
            for (const h of hits) { const age = t - h.impact; if (age <= 0) continue; const dx = bx - h.x, dz = bz - h.z, q = dx * dx + dz * dz, push = 0.42 * Math.exp(-q / 1.1) * (1 - Math.exp(-age * 5)) * Math.exp(-age * 0.9) / (Math.sqrt(q) + 0.35); x += dx * push; z += dz * push; }
            return [x, z];
        };
        swimmers.forEach((k, i) => {
            const [x, z] = swimAt(k, time), [px, pz] = swimAt(k, time - 0.09), [qx, qz] = swimAt(k, time + 0.09), a = Math.atan2(-(qz - pz), qx - px), b = Math.atan2(-(z - pz), x - px), curve = Math.atan2(Math.sin(a - b), Math.cos(a - b)), quick = Math.hypot(qx - px, qz - pz) / 0.18;
            holder.position.set(x, k.y, z); holder.rotation.set(0, a, 0); holder.scale.setScalar(k.size); holder.updateMatrix();
            shoal.setMatrixAt(i, holder.matrix);
            swim.setXYZW(i, time * 5.5 + k.seed + s.flow * 2, 0.05 + Math.min(0.10, quick * 0.05) + 0.02 * s.bass, clamp(curve * 6, -1.2, 1.2), k.seed);
            cast(x, k.y, z, 0.75 * k.size, 0.35);
        });
        shoal.instanceMatrix.needsUpdate = swim.needsUpdate = true;

        /* -------------------------------------------------------- letters */
        steps.forEach((m, i) => { const k = i / (steps.length - 1); m.color.setRGB(...colors.ink).lerp(color.setRGB(...colors.accent), k); m.emissive.copy(m.color); m.emissiveIntensity = 0.05 + (0.10 + 0.12 * o.glow) * k; });
        sunk.forEach((m, i) => m.color.setRGB(...colors.ink).lerp(color.setRGB(...light.deep).multiplyScalar(0.5), i / 6));
        top.start(); low.start();
        for (const l of letters) {
            const age = time - l.impact, FALL = 0.58;
            if (age < -FALL) continue;
            const lying = -Math.PI / 2 + LEAN;
            let y, lost = 0, x = l.x, z = l.z, rx = lying, ry = l.b * 0.10, rz = l.a * 0.12, size = l.size * (1 + 0.02 * s.hit);
            if (age < 0) {
                const u = 1 + age / FALL;
                y = 0.05 + l.tail + 3.5 * (1 - u * u); rx += (1 - u) * (1.1 + l.a * 2.2); rz += (1 - u) * l.b * 3.4; ry += (1 - u) * l.a * 1.6; size *= smooth(u * 4);
            } else {
                const dip = Math.exp(-age * 3.1) * Math.sin(age * 7.4), w = wave(x, z), gone = (time - l.leave) / l.sink, still = clamp(age * 1.5);
                y = 0.05 - 0.50 * dip * Math.min(1, l.size * 1.3) + w.height * 0.9 * still + 0.012 * Math.sin(time * 1.5 + l.a * 9) + l.tail;
                rx += -w.sz * 0.35 * still - dip * 0.35 * (l.a + 0.3); rz += -w.sx * 0.30 * still + dip * l.b * 0.7;
                if (gone > 0) { if (gone > 1) continue; lost = smooth(gone); if (f.transparent) size *= 1 - lost; const g = gone * gone * (1.6 - 0.6 * gone); y -= 1.12 * g; rx += g * (0.5 + l.a); rz += g * l.b * 1.8; x += l.a * 0.5 * g; z += l.b * 0.4 * g; }
            }
            const shine = age < 0 ? 1 : clamp(1 - (time - Math.max(l.word.end, l.impact + 0.12)) / 0.5), material = steps[Math.round(shine * (steps.length - 1))];
            const put = mesh => { if (!mesh) return; mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz, "YXZ"); mesh.scale.setScalar(size); mesh.castShadow = mesh.receiveShadow = false; };
            if (y > -l.size * 0.62) put(top.next(l.geometry, material));
            if (y < l.size * 0.6) put(low.next(l.geometry, sunk[Math.round(lost * 6)]));
            if (y < 2.4) cast(x, Math.max(y, FLOOR + 0.1), z, l.size * (0.9 + Math.max(0, y) * 0.3), 0.42 * (1 - Math.max(0, y) / 2.4));
        }
        top.end(); low.end();
        spots.forEach((v, i) => shade.arrays.aSpot.setXYZW(i, ...v)); shade.use(spots.length);

        /* --------------------------------------------------------- splash */
        let c = 0, m = 0, n = 0;
        for (const h of hits) {
            const seed = f.noise(h.id, "seed"), force = h.size * (0.62 + 0.25 * s.level);
            if (h.age < 0.62 && c < crown.count) { crown.arrays.aHit.setXYZW(c, h.x, h.z, h.age, force); crown.arrays.aSeed.setX(c++, seed); }
            if (h.age < 1.5 && m < foam.count) { foam.arrays.aHit.setXYZW(m, h.x, h.z, h.age, h.size * 0.62); foam.arrays.aSeed.setX(m++, seed * 9); }
            if (h.age < 1.1) for (let i = 0; i < 15 && n < 460; i++) {
                const a = f.noise(h.id, "da" + i), b = f.noise(h.id, "db" + i), d = f.noise(h.id, "dc" + i), up = (1.5 + 2.7 * b * b) * Math.sqrt(h.size) * 1.15, out = (0.45 + 1.1 * d) * Math.sqrt(h.size), y = 0.04 + up * h.age - 5.6 * h.age * h.age;
                if (y < 0) continue;
                holder.position.set(h.x + Math.cos(a * 6.283) * (0.22 * h.size + out * h.age), y, h.z + Math.sin(a * 6.283) * (0.22 * h.size + out * h.age));
                holder.rotation.set(0, 0, 0); const r = (0.016 + 0.034 * a * d) * Math.min(1.1, h.size + 0.2), long = 1 + 0.35 * Math.abs(up - 11.2 * h.age) / 3; holder.scale.set(r / Math.sqrt(long), r * long, r / Math.sqrt(long)); holder.updateMatrix();
                drops.setMatrixAt(n++, holder.matrix);
            }
        }
        // Tiny drops jump where the song rains.
        for (let k = 0; k < 24 && s.high > 0.05; k++) {
            const q = Math.floor(s.flow * 1.5) - Math.floor(k / 8), age = (s.flow * 1.5 - Math.floor(s.flow * 1.5) + Math.floor(k / 8)) * 0.28, [x, z] = view.at(f.noise(q * 31 + k, "px") * 1.7 - 0.85, f.noise(q * 31 + k, "pz") * 1.7 - 0.85), y = (1.1 + 1.6 * s.bands[k]) * age - 5 * age * age;
            if (y <= 0 || n >= 460) continue;
            holder.position.set(x, y, z); holder.rotation.set(0, 0, 0); holder.scale.setScalar(0.014 + 0.022 * s.bands[k]); holder.updateMatrix(); drops.setMatrixAt(n++, holder.matrix);
        }
        crown.use(c); foam.use(m); drops.count = n; drops.visible = n > 0; drops.instanceMatrix.needsUpdate = true;

        /* ---------------------------------------------------------- light */
        water.light(light);
        const glow = 0.55 + 0.45 * o.glow, direct = new THREE.Vector3(...light.dir).multiplyScalar(10);
        sun.position.copy(direct); lowSun.position.copy(direct);
        sun.color.setRGB(...light.sun); sun.intensity = light.sunPower; lowSun.color.setRGB(...light.belowSun); lowSun.intensity = light.belowSunPower;
        sky.color.setRGB(...light.sky); sky.groundColor.setRGB(...light.ground); sky.intensity = light.skyPower;
        lowSky.color.setRGB(...light.belowSky); lowSky.groundColor.setRGB(...light.belowGround); lowSky.intensity = light.belowPower;
        below.background.setRGB(...light.back); scene.environmentIntensity = 0.2 + 0.5 * light.skyPower / 1.3 * (1 - light.stars * 0.6);
        crown.mesh.material.uniforms.uSky.value.setRGB(...light.low); crown.mesh.material.uniforms.uSun.value.setRGB(...light.lamp).lerp(other.setRGB(...light.sky), 0.5); foam.mesh.material.uniforms.uSun.value.copy(crown.mesh.material.uniforms.uSun.value).multiplyScalar(0.55 + 0.45 * (1 - light.stars));
        Object.assign(pollen.material.uniforms.uTime, { value: time }); pollen.material.uniforms.uAmount.value = (0.12 + light.flies) * (0.35 + 0.9 * s.high) * o.glow;
        set.visible = pollen.visible = water.mesh.visible = !f.transparent; foam.mesh.visible = foam.mesh.visible && !f.transparent;

        const swayX = Math.sin(time * 0.13) * 0.55 * cam, swayZ = Math.sin(time * 0.097 + 1) * 0.35 * cam, closer = 0.25 * cam * Math.sin(time * 0.07) - 0.10 * s.bass * cam;
        const pose = [[view.eye[0] + swayX, view.eye[1] + closer, view.eye[2] + swayZ], [view.look[0] + swayX * 0.12, 0, view.look[2]], { field: 48, roll: Math.sin(time * 0.11) * 0.012 * cam }];
        kit.aim(camera, f, ...pose); kit.aim(wider, f, pose[0], pose[1], { ...pose[2], field: 58 });
        const { renderer } = kit;
        return { scene, camera, over: air, back: below.background, sharp: view.far - 1.9, focus: view.far + 1.7, aperture: 0.55, blur: view.tall ? 0.006 : 0.008, shade: f.transparent ? 0 : 0.35, reach: 0.35,
            before() {
                if (f.transparent) return;
                bed.scale.set(view.rx * 2.6, 1, view.rz * 2.6); pebbles.repeat.set(view.rx * 2.6 / 3.2, view.rz * 2.6 / 3.2);
                water.prepare({ width: f.width, height: f.height, time, rx: view.rx, rz: view.rz, list: rings, stir: 0.7 * s.level + 0.8 * s.bass, glow: (0.75 + 0.7 * s.mid) * glow, camera: wider,
                    below(target) { renderer.clippingPlanes = under; renderer.setRenderTarget(target); renderer.clear(); renderer.render(below, wider); },
                    mirror(target) {
                        renderer.clippingPlanes = mirrored; floating.scale.y = -1; water.mesh.visible = false; const foamy = foam.mesh.visible; foam.mesh.visible = false;
                        const back = renderer.getClearColor(color).clone(), alpha = renderer.getClearAlpha();
                        renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
                        renderer.setClearColor(back, alpha); floating.scale.y = 1; water.mesh.visible = true; foam.mesh.visible = foamy; renderer.clippingPlanes = [];
                    } });
            },
            look: { film: light.exposure, bloom: 0.10 + 0.05 * s.bass, vignette: 0.42, shift: 0.02, cut: 1.5 } };
    } };
}
