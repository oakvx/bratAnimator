/* Falò: two friends by a fire in an autumn wood, for acoustic and indie songs.
 * Characters, trees and props by Kay Lousberg (KayKit, CC0). */
import { createProps, reach } from "./props.js";

export default async function campfire(kit) {
    const { THREE, clamp, mix, smooth, out, dice } = kit;
    const [rogueFile, mageFile, autumn, mugFile, environment] = await Promise.all([kit.model("rogue"), kit.model("mage"), kit.model("autumn"), kit.model("mug"), kit.light("night")]);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const set = new THREE.Group();                      // everything hidden on a transparent background
    scene.add(set);
    scene.environment = environment;
    scene.environmentIntensity = 0.22;
    scene.fog = new THREE.FogExp2(0x0c1220, 0.034);

    /* ------------------------------------------------------------- light */
    const fire = new THREE.PointLight(0xff8a3c, 60, 26, 1.7);
    fire.castShadow = true;
    fire.shadow.mapSize.set(1024, 1024); fire.shadow.bias = -0.004; fire.shadow.normalBias = 0.05; fire.shadow.radius = 5; fire.shadow.camera.near = 0.3; fire.shadow.camera.far = 18;
    const moon = new THREE.DirectionalLight(0x8fb2ff, 1.1);
    moon.position.set(-7, 10, -7);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048); moon.shadow.normalBias = 0.05; moon.shadow.bias = -0.0008; moon.shadow.radius = 4;
    Object.assign(moon.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 });
    const key = new THREE.SpotLight(0xffd9b0, 46, 22, 0.62, 0.9, 1.6);      // a warm bounce for faces and words
    key.position.set(1.5, 4.6, 8.6); key.target.position.set(0, 0.7, 0.6);
    scene.add(fire, moon, key, key.target, new THREE.HemisphereLight(0x33456f, 0x2a1a10, 0.75));

    /* --------------------------------------------------------------- sky */
    const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uTime: { value: 0 }, uHighs: { value: 0 } },
        vertexShader: "varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec3 vD; uniform vec3 uLow, uHigh; uniform float uTime, uHighs;
            float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
            float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
            void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uLow,uHigh,smoothstep(0.,.55,y)); vec2 q=vec2(atan(d.x,-d.z)*8.,d.y*14.);
                for(int k=0;k<2;k++){ vec2 g=q*(4.+3.*float(k)), i=floor(g), f=fract(g)-.5; float s=h(i+float(k)*17.); vec2 o=(vec2(h(i+3.),h(i+7.))-.5)*.7; float t=.55+.45*sin(uTime*(1.+s*2.)+s*90.); c+=vec3(.85,.92,1.)*step(.86,s)*exp(-dot(f-o,f-o)*260.)*(t+.8*uHighs)*(1.6-float(k)*.7)*smoothstep(.02,.25,y); }
                vec3 m=normalize(vec3(.27,.275,-1.)); float r=distance(d,m); c+=vec3(1.,.95,.82)*(smoothstep(.053,.0505,r)*1.9*(.82+.18*n(d.xy*46.))+.20*exp(-r*7.)); c+=vec3(.5,.6,.9)*.05*smoothstep(.45,.75,n(q*.55+vec2(uTime*.02,0.))*.6+n(q*1.3)*.4)*smoothstep(.0,.3,y); gl_FragColor=vec4(c,1.); }` }));
    set.add(sky);

    /* ------------------------------------------------------------- ground */
    const roll = dice(11);
    const hills = (x, z) => { const r = Math.hypot(x, z); return Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6) * 0.16 * smooth((r - 2.6) / 4) + smooth((r - 8) / 14) * 2.2; };
    const plate = new THREE.PlaneGeometry(64, 64, 128, 128).rotateX(-Math.PI / 2);
    {
        const p = plate.attributes.position, tint = [], dirt = new THREE.Color(0x6b4a34), grass = new THREE.Color(0x4f5a2c), deep = new THREE.Color(0x343f24), c = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
            const x = p.getX(i) + Math.sin(i * 12.9) * 0.1, z = p.getZ(i) + Math.sin(i * 7.7) * 0.1, r = Math.hypot(x, z * 1.15) + Math.sin(x * 2.1 + z) * 0.35;
            p.setXYZ(i, x, hills(x, z), z);
            c.copy(dirt).lerp(grass, smooth((r - 2.3) / 1.4)).lerp(deep, smooth((r - 6) / 8)).multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(i * 78.233)));
            tint.push(c.r, c.g, c.b);
        }
        plate.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
        plate.computeVertexNormals();
    }
    const ground = new THREE.Mesh(plate, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    ground.receiveShadow = true;
    set.add(ground);

    const sway = { value: 0 };
    const instanced = (geometry, material, items, cast = false) => {
        const mesh = new THREE.InstancedMesh(geometry, material, items.length), o = new THREE.Object3D(), c = new THREE.Color();
        items.forEach((item, i) => {
            o.position.set(...item.at); o.rotation.set(...(item.turn || [0, 0, 0])); o.scale.set(...(Array.isArray(item.size) ? item.size : [item.size, item.size, item.size])); o.updateMatrix();
            mesh.setMatrixAt(i, o.matrix); if (item.color) mesh.setColorAt(i, c.set(item.color));
        });
        mesh.castShadow = cast; mesh.receiveShadow = true; mesh.frustumCulled = false;
        return mesh;
    };
    // Grass blades that lean with the wind.
    const blade = new THREE.BufferGeometry();
    blade.setAttribute("position", new THREE.Float32BufferAttribute([-0.028, 0, 0, 0.028, 0, 0, -0.018, 0.16, 0.02, 0.018, 0.16, 0.02, 0, 0.32, 0.08], 3));
    blade.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6], 3));
    blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const grass = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    grass.onBeforeCompile = shader => {
        shader.uniforms.uSway = sway;
        shader.vertexShader = "uniform float uSway;\n" + shader.vertexShader.replace("#include <begin_vertex>", `vec3 transformed=position; vec3 root=instanceMatrix[3].xyz; transformed.x+=sin(uSway*1.7+root.x*1.3+root.z)*position.y*position.y*1.1; transformed.z+=cos(uSway*1.3+root.z*1.7)*position.y*position.y*.7;`);
    };
    const blades = [];
    while (blades.length < 5200) {
        const a = roll(0, Math.PI * 2), r = 2.5 + Math.pow(roll(), 0.7) * 9.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (z > 2.2 && Math.abs(x) < 3.4 && roll() < 0.8) continue;          // room for the words
        blades.push({ at: [x, hills(x, z) - 0.02, z], turn: [0, roll(0, 6.3), 0], size: roll(0.6, 1.5) * (0.6 + 0.4 * smooth((r - 2.4) / 2)), color: ["#6f7a35", "#5a6a30", "#8a7d36", "#4b5c2b", "#a5843b"][Math.floor(roll(0, 5))] });
    }
    set.add(instanced(blade, grass, blades));

    /* ------------------------------------------- trees, lanterns, pumpkins */
    const part = name => autumn.scene.getObjectByName(name);
    const props = part("tree_pine_orange_large").material;
    const leafy = props.clone();
    leafy.onBeforeCompile = shader => {
        shader.uniforms.uSway = sway;
        shader.vertexShader = "uniform float uSway;\n" + shader.vertexShader.replace("#include <begin_vertex>", `vec3 transformed=position; vec4 stem=modelMatrix*vec4(0.,0.,0.,1.); transformed.x+=sin(uSway*.9+stem.x*2.+stem.z)*position.y*position.y*.006; transformed.z+=cos(uSway*.7+stem.z*2.)*position.y*position.y*.004;`);
    };
    const put = (name, x, z, size = 1, turn = 0, parent = set, material = null) => {
        const mesh = part(name).clone();
        mesh.position.set(x, hills(x, z), z); mesh.rotation.y = turn; mesh.scale.setScalar(size);
        mesh.castShadow = mesh.receiveShadow = true;
        if (material) mesh.material = material;
        parent.add(mesh);
        return mesh;
    };
    const kinds = ["orange_large", "yellow_large", "orange_medium", "yellow_medium", "orange_small", "yellow_small"];
    for (const [x, z, k, size] of [[-5.4, -2.9, 2, 0.72], [-7.3, -4.9, 0, 0.8], [-4.6, -7.0, 1, 0.66], [5.0, -5.4, 3, 0.74], [6.6, -3.6, 0, 0.74], [5.4, -1.3, 4, 0.85], [-5.3, 0.2, 5, 0.9],
        [-8.5, -1.6, 1, 0.8], [8.6, -5.8, 1, 0.8], [-10.2, -7.4, 0, 0.9], [-7.4, -10.4, 1, 0.85], [7.4, -10.2, 0, 0.8], [10.4, -9, 0, 0.9], [8.6, -0.9, 2, 0.85], [-8.4, 2.2, 0, 0.75], [9.0, 2.6, 1, 0.75]])
        put("tree_pine_" + kinds[k], x, z, size * roll(0.92, 1.08), roll(0, 6), set, leafy);
    for (let i = 0; i < 34; i++) { const a = roll(-2.9, -0.2), r = roll(15, 25), open = 1 - 0.5 * Math.exp(-Math.pow((a + 1.35) / 0.35, 2)); put("tree_pine_" + kinds[Math.floor(roll(0, 6))], Math.cos(a) * r, Math.sin(a) * r, roll(0.8, 1.15) * open, roll(0, 6), set, leafy).castShadow = false; }
    put("tree_dead_medium", 3.05, -3.3, 0.95, 0.5);
    put("pumpkin_orange", 3.35, 0.75, 0.62, -0.5); put("pumpkin_yellow_small", 3.75, 1.2, 0.8, 1); put("pumpkin_orange_small", -3.6, 1.1, 0.9, 2); put("pumpkin_yellow", -3.35, -1.5, 0.6, 0.7);
    put("path_A", 0.6, 3.2, 0.55, 0.4).position.y = -0.03;
    for (const [x, z, turn] of [[-3.05, -2.25, 0.7], [3.9, -1.9, 2.5]]) put("post_lantern", x, z, 0.92, turn);
    const lamp = new THREE.PointLight(0xffa851, 5, 7, 1.8);
    lamp.position.set(-2.8, 1.7, -2.05);
    set.add(lamp);

    /* Garland between the trees: every bulb is a slice of the music. */
    const bulbs = [], wire = [];
    for (const [a, b, sag, count] of [[[-5.0, 3.5, -2.5], [0.2, 3.65, -4.2], 0.95, 12], [[0.2, 3.65, -4.2], [5.3, 3.3, -1.5], 0.95, 12]]) for (let i = 0; i <= count; i++) {
        const t = i / count, p = new THREE.Vector3(mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t));
        wire.push(p); if (i < count) bulbs.push(new THREE.Vector3(mix(a[0], b[0], t + 0.5 / count), mix(a[1], b[1], t + 0.5 / count) - sag * 4 * (t + 0.5 / count) * (1 - t - 0.5 / count) - 0.09, mix(a[2], b[2], t + 0.5 / count)));
    }
    set.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 120, 0.012, 5), new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 0.8 })));
    const garland = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 14, 10).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length);
    const holder = new THREE.Object3D(), color = new THREE.Color();
    garland.frustumCulled = false;
    set.add(garland);

    /* ------------------------------------------------------------ the fire */
    const hearth = new THREE.Group();
    scene.add(hearth);
    const rock = new THREE.IcosahedronGeometry(0.2, 1), rp = rock.attributes.position;
    for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i), k = 0.86 + 0.2 * Math.sin(v.x * 31 + v.y * 17 + v.z * 23); rp.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k); }
    rock.computeVertexNormals();
    hearth.add(instanced(rock, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), Array.from({ length: 13 }, (_, i) => {
        const a = i / 13 * Math.PI * 2; return { at: [Math.cos(a) * 0.74, 0.07, Math.sin(a) * 0.74], turn: [roll(0, 6), roll(0, 6), 0], size: roll(0.82, 1.18), color: ["#7d7f86", "#6b6d75", "#8d8a88"][i % 3] };
    }), true));
    const bark = new THREE.MeshStandardMaterial({ color: 0x6a4128, roughness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: 0xd49a5f, roughness: 0.75 });
    const log = (from, to, radius, parent) => {
        const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), l = a.distanceTo(b), g = new THREE.CylinderGeometry(radius * 0.92, radius, l, 14, 6);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const k = 1 + 0.06 * Math.sin(p.getY(i) * 9 + i); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, [bark, wood, wood]);
        mesh.position.copy(a).lerp(b, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    };
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; log([Math.cos(a) * 0.52, 0.05, Math.sin(a) * 0.52], [Math.cos(a + 0.5) * 0.07, 0.62, Math.sin(a + 0.5) * 0.07], 0.068, hearth).castShadow = false; }
    const embers = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uHeat: { value: 1 } },
        vertexShader: "varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec2 vP; uniform float uTime, uHeat; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
            void main(){ float r=length(vP)/.58, c=n(vP*17.)*.6+n(vP*39.)*.4, glow=smoothstep(.42,.75,c+.16*sin(uTime*1.7+c*19.)); gl_FragColor=vec4(mix(vec3(.035,.02,.016),vec3(5.,1.15,.16)*uHeat,glow*(1.-r*.7)),smoothstep(1.,.72,r)); }` }));
    embers.position.y = 0.045;
    hearth.add(embers);
    // Flames: three crossed sheets that always face the camera.
    const flame = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uPower: { value: 1 }, uKick: { value: 0 }, uGlow: { value: 1 } },
        vertexShader: "attribute float aSeed; varying vec2 vUv; varying float vS; void main(){ vUv=uv; vS=aSeed; vec4 c=modelViewMatrix*vec4(0.,position.y,aSeed*.10-.10,1.); c.x+=position.x; gl_Position=projectionMatrix*c; }",
        fragmentShader: `varying vec2 vUv; varying float vS; uniform float uTime, uPower, uKick, uGlow; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fbm(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17; }
            void main(){ vec2 p=vec2((vUv.x-.5)*2.,vUv.y); float t=uTime*(1.55+.14*vS); p.x+=(fbm(vec2(p.x*1.6+vS*9.,p.y*2.1-t*1.25))-.5)*1.25*p.y; float tongue=fbm(vec2(p.x*3.1+vS*5.,p.y*2.3-t*1.9)); float height=(.60+.24*uPower+.16*uKick)*(1.-.17*vS);
                float body=(1.-p.y/height)*(.52-.12*vS)+ (tongue-.52)*.62*smoothstep(0.,.35,p.y); float w=abs(p.x)*(.62+.5*p.y); float d=body-w; float a=smoothstep(0.,.13,d)*smoothstep(0.,.07,p.y+.02); if(a<.004) discard; float heat=smoothstep(.02,.46,d);
                vec3 c=mix(vec3(1.7,.16,.012),vec3(3.2,.86,.07),smoothstep(0.,.42,heat)); c=mix(c,vec3(4.6,2.9,.78),smoothstep(.38,1.,heat)); gl_FragColor=vec4(c*a*(.50+.32*uGlow),a*.62); }` });
    {
        const g = new THREE.BufferGeometry(), pos = [], uv = [], seed = [];
        for (let k = 0; k < 3; k++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push((x - 0.5) * 1.75, y * 2.35 + 0.04, 0); uv.push(x, y); seed.push(k); }
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
        const mesh = new THREE.Mesh(g, flame);
        mesh.frustumCulled = false; mesh.renderOrder = 5;
        hearth.add(mesh);
    }
    // Sparks and fireflies know their own path from the time.
    const air = new THREE.Scene();
    const sparks = kit.specks(90, `float a=h(aId+1.), b=h(aId+17.), c=h(aId+39.), life=fract(b+uFlow*(.16+.17*a)); p=vec3((a-.5)*.5,.5+life*(3.1+2.3*c),(c-.5)*.5); p.x+=sin(life*9.+aId)*.45*life+life*.35; p.z+=cos(life*7.+aId*2.)*.4*life; vA=(1.-life)*smoothstep(0.,.05,life)*step(h(aId+77.),.35+uAmount*.65); size=(.013+.020*c)*(1.-life*.5);`,
        "c=vec3(5.,1.9,.4)*smoothstep(1.,.15,r);");
    const flies = kit.specks(34, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); p=vec3((a-.5)*13.,.35+1.9*b,-5.5+8.*c); p+=vec3(sin(uTime*(.21+.2*a)+aId),.4*sin(uTime*(.33+.2*b)+aId*2.),cos(uTime*(.24+.2*c)+aId*3.))*.8; vA=pow(.5+.5*sin(uTime*(.7+.8*b)+aId*4.),4.)*(.5+uAmount); size=.085;`,
        "c=vec3(1.5,1.35,.35)*(exp(-r*r*40.)*2.6+exp(-r*r*5.)*.16)*smoothstep(1.,.7,r);");
    air.add(sparks, flies);

    const leafShape = new THREE.Shape(); leafShape.moveTo(0, -0.1); leafShape.quadraticCurveTo(0.085, -0.02, 0, 0.12); leafShape.quadraticCurveTo(-0.085, -0.02, 0, -0.1);
    const leaf = new THREE.ShapeGeometry(leafShape, 5), tones = ["#e2772b", "#f0a23a", "#c9502a", "#d98f2f", "#a63f24"];
    const litter = [];
    for (let i = 0; i < 620; i++) { const a = roll(0, 6.283), r = 1.2 + Math.pow(roll(), 0.6) * 9, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < 3 || roll() < 0.6) litter.push({ at: [x, hills(x, z) + 0.018 + roll(0, 0.03), z], turn: [-Math.PI / 2 + roll(-0.4, 0.4), roll(-0.4, 0.4), roll(0, 6)], size: roll(0.6, 1.25), color: tones[i % 5] }); }
    const paper = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 });
    set.add(instanced(leaf, paper, litter));
    const flying = instanced(leaf, paper, Array.from({ length: 26 }, (_, i) => ({ at: [0, 0, 0], size: 1, color: tones[i % 5] })), true);
    set.add(flying);

    /* ------------------------------------------------------- tent and seats */
    const tent = new THREE.Group();
    {
        const w = 1.55, h = 1.75, l = 2.5, g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], nx = 18, nz = 18;
        for (const side of [-1, 1]) { const base = pos.length / 3; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const t = i / nx, q = k / nz * 2 - 1, sag = Math.sin(t * Math.PI) * 0.11 * (1 + 0.5 * Math.cos(q * Math.PI)), ridge = 0.12 * (1 - q * q); pos.push(side * (t * w - sag), h * (1 - t) - ridge * (1 - t) - sag * 0.4, q * l / 2 * (1 + 0.06 * (1 - t))); uv.push(q, t); } for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = base + i * (nz + 1) + k; idx.push(a, a + nz + 1, a + 1, a + 1, a + nz + 1, a + nz + 2); } }
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        const canvas = new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xff9a45, emissiveIntensity: 0.10 });
        const cloth = new THREE.Mesh(g, canvas); cloth.castShadow = cloth.receiveShadow = true; tent.add(cloth);
        for (const z of [-l / 2, l / 2]) for (const s of [-1, 1]) log([s * w * 1.02, -0.05, z * 1.04], [-s * 0.16, h * 1.13, z * 1.05], 0.035, tent);
        const rug = new THREE.Mesh(new THREE.BoxGeometry(w * 1.5, 0.06, l * 0.9), new THREE.MeshStandardMaterial({ color: 0xa8432f, roughness: 0.95 })); rug.position.y = 0.03; rug.receiveShadow = true; tent.add(rug);
        const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12).scale(1.2, 0.45, 0.8), new THREE.MeshStandardMaterial({ color: 0xe9dcc3, roughness: 0.9 })); pillow.position.set(0.1, 0.18, -0.5); tent.add(pillow);
        const glow = new THREE.PointLight(0xffa552, 3.6, 4, 1.6); glow.position.set(0, 0.9, 0); tent.add(glow);
    }
    tent.position.set(-3.5, 0, -3.6); tent.rotation.y = 0.72;
    set.add(tent);
    const seats = new THREE.Group();
    scene.add(seats);
    log([-2.75, 0.2, 1.05], [-1.85, 0.2, -1.05], 0.24, seats);
    log([1.95, 0.2, -1.05], [2.85, 0.2, 1.05], 0.24, seats);

    /* -------------------------------------------------------------- friends */
    const friend = (file, x, z, turn) => {
        const root = file.scene;
        kit.shadows(root);
        root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material.roughness = 0.72; o.material.metalness = 0; } });
        root.position.set(x, 0, z); root.rotation.y = turn; root.scale.setScalar(0.78);
        scene.add(root);
        const bones = {};
        root.traverse(o => { if (o.isBone || o.name) bones[o.name.replace(/[.]/g, "")] = o; });
        return { root, bones, actor: kit.actor(file, root) };
    };
    const rogue = friend(rogueFile, -1.72, 0.35, 1.02), mage = friend(mageFile, 1.80, 0.35, -1.02);
    const mug = mugFile.scene; kit.shadows(mug);
    mug.position.set(-0.95, 0.02, 1.15); mug.scale.setScalar(0.62); mug.rotation.y = 0.8;
    scene.add(mug);
    const guitar = createProps(kit).acoustic();
    guitar.scale.setScalar(0.92);
    scene.add(guitar);
    const stick = new THREE.Group();
    log([0, -0.18, 0], [0, 1.25, 0], 0.021, stick);
    const mallow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.15, 18, 1), new THREE.MeshPhysicalMaterial({ color: 0xfff6ea, roughness: 0.6, sheen: 0.6 }));
    mallow.position.y = 1.24; mallow.castShadow = true; stick.add(mallow);
    (mage.bones.handslotr || mage.root).add(stick);

    /* ---------------------------------------------------------------- words */
    const face = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 });
    const words = kit.pool(scene, face);

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, cam = o.camera, tall = f.aspect < 0.9;
        set.visible = flies.visible = !f.transparent;
        sway.value = time * 0.9 + s.flow * 0.3;
        sky.material.uniforms.uLow.value.setRGB(...colors.bg).lerp(color.setRGB(...colors.accent), 0.14).multiplyScalar(1.15);
        sky.material.uniforms.uHigh.value.setRGB(...colors.bg).multiplyScalar(0.34);
        sky.material.uniforms.uTime.value = time; sky.material.uniforms.uHighs.value = s.high;
        scene.fog.color.copy(sky.material.uniforms.uLow.value).multiplyScalar(0.75);

        const flicker = 0.88 + 0.08 * Math.sin(time * 11.3) + 0.06 * Math.sin(time * 17.9 + 1.3) + 0.05 * Math.sin(time * 5.1);
        fire.intensity = (38 + 20 * s.level + 26 * s.bass) * flicker * (0.55 + 0.45 * o.glow);
        fire.position.set(Math.sin(time * 7.1) * 0.05, 1.02 + Math.sin(time * 9.7) * 0.05 + 0.1 * s.bass, Math.cos(time * 8.3) * 0.05);
        fire.color.setRGB(...colors.accent).lerp(color.set(0xff9a50), 0.4);
        Object.assign(flame.uniforms.uTime, { value: time + s.flow * 0.35 }); flame.uniforms.uPower.value = s.level; flame.uniforms.uKick.value = s.bass; flame.uniforms.uGlow.value = o.glow;
        embers.material.uniforms.uTime.value = time; embers.material.uniforms.uHeat.value = 0.6 + 0.7 * s.bass;
        for (const item of [sparks, flies]) { item.material.uniforms.uTime.value = time; item.material.uniforms.uFlow.value = time * 0.75 + s.flow * 0.55; item.material.uniforms.uAmount.value = item === sparks ? s.mid + s.hit * 0.5 : s.high; }
        bulbs.forEach((p, i) => {
            const v = s.bands[i % 24];
            holder.position.set(p.x + Math.sin(time * 0.8 + i) * 0.02, p.y, p.z); holder.rotation.set(0, 0, 0); holder.scale.setScalar(0.92 + 0.35 * v); holder.updateMatrix();
            garland.setMatrixAt(i, holder.matrix);
            garland.setColorAt(i, color.setHSL([0.085, 0.13, 0.02, 0.10][i % 4], 1, 0.6).multiplyScalar((0.7 + 3.6 * v) * (0.4 + 0.6 * o.glow)));
        });
        garland.instanceMatrix.needsUpdate = garland.instanceColor.needsUpdate = true;
        for (let i = 0; i < 26; i++) {
            const a = f.noise(i, "la"), b = f.noise(i, "lb"), c = f.noise(i, "lc"), life = (b + time * (0.035 + 0.03 * a)) % 1;
            holder.position.set((a - 0.5) * 12 + Math.sin(life * 14 + i) * 0.7, 5.6 * (1 - life), -5 + 8.5 * c); holder.rotation.set(time * (0.8 + a) + i, time * (0.5 + b), Math.sin(time * 1.3 + i) * 0.9); holder.scale.setScalar(0.9 + 0.5 * c); holder.updateMatrix();
            flying.setMatrixAt(i, holder.matrix);
        }
        flying.instanceMatrix.needsUpdate = true;

        /* What the two of them do. Everything repeats on its own rhythm. */
        const every = (period, from, length, shift = 0) => { const t = (time + shift) % period; return smooth((t - from) / 0.5) * smooth((from + length - t) / 0.5); };
        const beat = Math.sin(s.flow * Math.PI) * (0.25 + 0.75 * s.level), sung = f.near(0, 0.1).some(cue => cue.words.some(word => time >= word.start && time < word.end + 0.08)) ? 1 : 0;
        const look = every(11, 2, 4.4), poke = every(9, 1, 3.2), glance = every(11, 3.1, 3.6);
        rogue.actor.pose({ Sit_Floor_Idle: { time } });
        mage.actor.pose({ Sit_Floor_Idle: { time: time * 0.93 + 1.7 } });
        const bend = (who, name, x = 0, y = 0, z = 0) => { const bone = who.bones[name]; if (bone) { bone.rotateX(x); bone.rotateY(y); bone.rotateZ(z); } };
        bend(rogue, "head", 0.12 + beat * 0.05 + sung * 0.05 * Math.sin(time * 14), -look * 0.55 + 0.1 * Math.sin(time * 0.4), beat * 0.05);
        bend(rogue, "chest", beat * 0.02, 0, beat * 0.04);
        bend(mage, "head", beat * 0.05 + poke * 0.08, glance * 0.5 + 0.12 * Math.sin(time * 0.33 + 2), -beat * 0.05);
        bend(mage, "chest", 0, 0, -beat * 0.035);
        // The guitar rests on the lap; one hand strums with the song, the other changes chord.
        const strum = Math.sin(s.flow * Math.PI * 2) * (0.03 + 0.10 * s.level), chord = Math.floor(s.flow / 4), slide = mix(f.noise(chord - 1, "ch"), f.noise(chord, "ch"), smooth((s.flow / 4 - chord) * 5));
        rogue.root.updateMatrixWorld(true);
        guitar.position.set(0.02, 0.62, 0.52).applyMatrix4(rogue.root.matrixWorld);
        guitar.rotation.set(-0.12, rogue.root.rotation.y, 0, "YXZ"); guitar.rotateZ(-1.18 + beat * 0.02);
        guitar.updateMatrixWorld(true);
        const spot = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(guitar.matrixWorld), near = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(rogue.root.matrixWorld), b = rogue.bones;
        reach(THREE, b.upperarmr, b.lowerarmr, b.wristr, spot(-0.10 - strum, -0.12, 0.24), near(-1.4, 0.7, 0.1));
        reach(THREE, b.upperarml, b.lowerarml, b.wristl, spot(0.03, 0.52 + slide * 0.2, 0.17), near(1.4, 0.2, 0.3));

        /* Words stand in front of the fire, dropped one by one on the leaves. */
        face.color.setRGB(...colors.ink);
        face.emissive.setRGB(...colors.ink).lerp(color.setRGB(...colors.accent), 0.3); face.emissiveIntensity = 0.16 + 0.12 * o.glow;
        const eye = [Math.sin(time * 0.11) * 1.15 * cam, (tall ? 2.25 : 1.95) + Math.sin(time * 0.17) * 0.18 * cam, (tall ? 8.9 : f.aspect > 1.3 ? 7.6 : 8.2) - 0.35 * cam * (0.5 + 0.5 * Math.sin(time * 0.09))];
        const aim = [0, tall ? 1.72 : 1.06, 0.1], wide = f.aspect > 1.3, away = tall ? 4.3 : wide ? 3.7 : 4.0, size = f.view(away, 0.4189);
        words.start();
        for (const cue of f.near(0, 0.6)) {
            const gone = smooth((time - cue.leave) / Math.min(0.6, cue.room)), font = f.font("serif");
            const box = { width: size.width * (wide ? 0.8 : 0.9), height: size.height * (tall ? 0.21 : wide ? 0.19 : 0.23), max: size.short * (wide ? 0.19 : 0.23) };
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, { depth: 0.24, bevel: 0.03 }).width, box);
            const low = Math.min(...place.items.map(item => item.y - item.size * 0.62));
            place.items.forEach((item, i) => {
                const age = time - item.word.start;
                if (age < 0) return;
                const land = clamp(age / Math.min(0.42, Math.max(0.12, (cue.end - cue.start) * 0.5))), fall = (1 - land * land) * 1.7, hop = Math.exp(-Math.max(0, age - 0.42) * 7) * Math.abs(Math.sin(Math.max(0, age - 0.42) * 17)) * 0.10, twist = f.noise(cue.index + ":" + i, "w") - 0.5;
                const mesh = words.next(kit.letters.get(item.word.text, font, { depth: 0.24, bevel: 0.03 }).geometry);
                if (!mesh) return;
                const depth = eye[2] - away;
                mesh.position.set(item.x, item.y - low + (fall + hop) * item.size + 0.02 * Math.sin(time * 1.1 + i) - gone * 1.1 - o.offsetY * 3, depth);
                mesh.rotation.set(-0.06 + (1 - land) * 0.5, twist * 0.16 + (1 - land) * twist * 1.4, twist * 0.05 + (1 - land) * twist * 0.8);
                mesh.scale.setScalar(item.size * (1 + 0.02 * s.hit) * (1 - gone * 0.3));
            });
        }
        words.end();
        key.intensity = 34 + 10 * s.level;
        kit.aim(camera, f, eye, aim, { field: 48, roll: Math.sin(time * 0.13) * 0.012 * cam });
        return { scene, camera, over: air, back: 0x0a0f1c, sharp: away - 0.5, focus: 8.4, aperture: 0.62, blur: tall ? 0.008 : 0.011, shade: 0.75, reach: 0.55,
            look: { film: 1.0, bloom: 0.20 + 0.06 * s.bass, vignette: 0.42, shift: 0.02, cut: 1.35 } };
    } };
}
