/* Notte in macchina: a sports car on a wet city road. The words are signs over
 * the road: their letters light up as they are sung, then the car passes under.
 * Car: "Car Concept" by Eric Chadwick / Darmstadt Graphics Group (CC BY 4.0),
 * from the Khronos glTF sample assets, without its logos. */
export default async function drive(kit) {
    const { THREE, clamp, mix, smooth, dice } = kit;
    const [file, environment] = await Promise.all([kit.model("car"), kit.light("night")]);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), set = new THREE.Group(), color = new THREE.Color(), holder = new THREE.Object3D(), roll = dice(19);
    scene.add(set);
    scene.environment = environment; scene.environmentIntensity = 0.5;
    const standard = values => new THREE.MeshStandardMaterial(values), physical = values => new THREE.MeshPhysicalMaterial(values), basic = () => new THREE.MeshBasicMaterial({ toneMapped: false });
    const uTravel = { value: 0 }, uAccent = { value: new THREE.Color() }, uInk = { value: new THREE.Color() }, uFog = { value: new THREE.Color() }, uLevel = { value: 0 }, uBands = { value: new Float32Array(24) };
    const NOISE = `float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y); }`;

    /* --------------------------------------------------------------- car */
    const car = new THREE.Group(), body = file.scene, wheels = [], paint = [], brakes = new THREE.MeshBasicMaterial({ toneMapped: false }), beams = basic(), glass = physical({ color: 0x05070a, roughness: 0.16, clearcoat: 0.18, clearcoatRoughness: 0.14, transparent: true, opacity: 0.86, specularIntensity: 0.35, envMapIntensity: 2.4 });
    body.traverse(o => {
        if (/^Wheel(Front|Rear)[LR]$/.test(o.name)) wheels.push(o);
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        const name = o.material.name || "";
        if (/^Paint 1/.test(name)) { if (!paint.length) { o.material = physical({ metalness: 0.75, roughness: 0.30, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 }); paint.push(o.material); } o.material = paint[0]; }
        else if (/^Paint 2/.test(name)) o.material = file.trim ??= physical({ color: 0x0b0c0f, metalness: 0.5, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 });
        else if (name === "Glass") o.material = glass;
        else if (name === "Brakelight") o.material = brakes;
        else if (name === "Headlight") o.material = beams;
    });
    {
        const b = new THREE.Box3().setFromObject(body), size = b.getSize(new THREE.Vector3()), middle = b.getCenter(new THREE.Vector3()), s = 4.6 / Math.max(size.x, size.z);
        body.scale.multiplyScalar(s); body.position.set(-middle.x * s, -b.min.y * s, -middle.z * s);
        car.add(body); set.add(car); car.updateMatrixWorld(true);
    }
    const lampBox = new THREE.Box3().setFromObject(body.getObjectByName("BodyHeadlights"));
    const facing = lampBox.getCenter(new THREE.Vector3()).z > 0 ? Math.PI : 0;     // drives towards -z
    const spin = wheels.map(w => ({ w, turn: w.quaternion.clone() }));

    /* -------------------------------------------------------------- road */
    const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 190).rotateX(-Math.PI / 2).translate(0, 0, -72), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3,
        uniforms: { uTravel, uAccent, uInk, uFog, uLevel, uMirror: { value: null }, uScreen: { value: new THREE.Vector2(1, 1) }, uBrake: { value: 1 }, uCar: { value: new THREE.Vector2() }, uLamp: { value: new THREE.Color(1, 0.55, 0.24) }, uTime: { value: 0 } },
        vertexShader: "out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
        fragmentShader: `precision highp float; in vec3 vW; out vec4 frag; uniform sampler2D uMirror; uniform vec2 uScreen, uCar; uniform vec3 uAccent, uInk, uFog, uLamp; uniform float uTravel, uLevel, uBrake, uTime; ${NOISE}
            void main(){ vec2 p=vec2(vW.x,vW.z-uTravel); float far=length(cameraPosition-vW), detail=exp(-far*.05), side=smoothstep(6.6,7.0,abs(vW.x));
                float grit=vn(p*38.)*.6+vn(p*91.)*.4, wet=smoothstep(.36,.66,vn(p*vec2(.42,.16))*.62+vn(p*vec2(1.3,.5)+7.)*.38+.05*sin(vW.x*3.3)); wet=mix(wet,.35,side);
                vec3 c=vec3(.010,.011,.014)*(.5+grit*detail);
                float dash=step(fract(p.y/8.),.42)*smoothstep(.085,.065,abs(abs(vW.x)-1.95)), edge=smoothstep(.09,.07,abs(abs(vW.x)-5.7)), paint=(dash+edge)*(.45+.55*smoothstep(.25,.6,vn(p*9.)))*(1.-side);
                float dz=mod(p.y+12.,24.)-12.; vec2 a=vec2(vW.x-6.1,dz), b=vec2(vW.x+6.1,dz); float pool=exp(-dot(a,a)*.045)+exp(-dot(b,b)*.045);
                vec2 q=vW.xz-uCar; float cone=smoothstep(-2.,-4.2,q.y)*exp(-pow(abs(q.x)-.55,2.)/(.25+.012*q.y*q.y))*exp((q.y+4.)*.075);
                vec3 light=uLamp*pool*1.5+vec3(.95,.97,1.1)*cone*5.+uAccent*.10;
                c+=light*(.020+.030*grit)*mix(1.,.55,wet)+paint*(light*.42+.02);
                vec3 V=normalize(cameraPosition-vW); float fr=mix(.05,1.,pow(1.-max(V.y,0.),4.6));
                vec2 uv=gl_FragCoord.xy/uScreen, bump=(vec2(vn(p*vec2(13.,5.)),vn(p*vec2(11.,6.)+9.))-.5)*mix(.013,.003,wet)*(.35+detail); float rough=mix(.105,.012,wet), jitter=h1(gl_FragCoord.xy)-.5; vec3 m=vec3(0.); float sum=0.;
                for(int i=-5;i<=5;i++){ float t=(float(i)+jitter)/5., w=exp(-t*t*2.); vec2 s=uv+bump+vec2(t*rough*.10,t*rough); m+=min(texture(uMirror,clamp(s,.001,.999)).rgb,vec3(9.))*w; sum+=w; } m/=sum;
                c+=m*fr*mix(.34,1.05,wet)*mix(1.,.5,side);
                vec2 back=vec2(q.x,q.y-2.2); c+=vec3(1.,.035,.02)*uBrake*exp(-back.x*back.x*.55-back.y*back.y*.32)*smoothstep(-.5,.5,back.y+.4)*(.030+.055*grit)*(1.-.4*wet);
                float shade=smoothstep(.75,1.15,length(q/vec2(1.05,2.35))); c*=mix(.12,1.,shade);
                c=mix(uFog,c,exp(-pow(far*.0135,2.))); frag=vec4(c,1.); }` }));
    road.frustumCulled = false; set.add(road);

    /* --------------------------------------------------- sky and skyline */
    const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uFog, uAccent, uInk, uTop: { value: new THREE.Color() }, uTime: { value: 0 } },
        vertexShader: "varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec3 vD; uniform vec3 uFog, uAccent, uInk, uTop; uniform float uTime; ${NOISE} void main(){ vec3 d=normalize(vD); float y=abs(d.y); vec3 c=mix(uFog,uTop,smoothstep(0.,.55,y)); float cl=vn(d.xz/(y+.18)*1.6+uTime*.01)*.6+vn(d.xz/(y+.18)*3.7)*.4; c+=uFog*.55*smoothstep(.45,.85,cl)*smoothstep(.02,.25,y)*(1.-y); c+=mix(uAccent,uInk,.5)*.05*exp(-y*7.); gl_FragColor=vec4(c,1.); }` }));
    sky.frustumCulled = false; sky.renderOrder = -2; set.add(sky);
    const COUNT = 150, SPAN = 180, tower = new THREE.InstancedBufferGeometry(), cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    tower.index = cube.index; for (const name of ["position", "normal"]) tower.setAttribute(name, cube.attributes[name]);
    {
        const at = [], seed = [];
        for (let i = 0; i < COUNT; i++) { const s = i % 2 ? 1 : -1, row = i % 6 < 3 ? 0 : 1, w = roll(5, 9.5); at.push(s * (11.5 + row * 12 + w / 2 + roll(0, 2.5)), roll(0, SPAN), w, row ? roll(16, 46) : roll(6, 24)); seed.push(roll(0, 100)); }
        tower.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); tower.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(seed), 1)); tower.instanceCount = COUNT;
    }
    const city = new THREE.Mesh(tower, new THREE.ShaderMaterial({ uniforms: { uTravel, uFog, uAccent, uInk, uBands, uLevel }, vertexShader: `attribute vec4 aAt; attribute float aSeed; uniform float uTravel; varying vec3 vP, vN, vW; varying float vS, vH; void main(){ float z=mod(aAt.y+uTravel,${SPAN}.)-${SPAN - 14}.; vec3 size=vec3(aAt.z,aAt.w,aAt.z*1.2); vP=position*size; vN=normal; vS=aSeed; vH=aAt.w; vec4 w=modelMatrix*vec4(vP+vec3(aAt.x,0.,z),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `varying vec3 vP, vN, vW; varying float vS, vH; uniform vec3 uFog, uAccent, uInk; uniform float uBands[24], uLevel; ${NOISE} void main(){ vec2 u=vec2(abs(vN.x)>.5?vP.z:vP.x,vP.y); vec2 cell=vec2(.72+.8*fract(vS*5.13),1.05+.6*fract(vS*9.71)), id=floor(u/cell+vS*13.), f=fract(u/cell+vS*13.); float far=length(cameraPosition-vW);
            float window=step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.80)*step(abs(vN.y),.5), on=step(.60,h1(id+vS))*step(.22,h1(vec2(id.y,vS))); vec3 warm=mix(vec3(1.,.62,.28),vec3(.62,.80,1.),step(.72,h1(id.yx+vS*3.))); vec3 c=vec3(.007,.008,.013)+uFog*.10; c+=warm*window*on*(.20+.55*h1(id+7.));
            // Some towers are meters of the song.
            float meter=step(.62,fract(vS*7.31)), k=mod(floor(u.x/cell.x+vS*13.),24.), level=uBands[int(k)]; float full=step(vP.y/vH,level*1.05); c=mix(c,c*.25+mix(uAccent,uInk,vP.y/vH)*window*(full*1.25+.02),meter*step(abs(vN.y),.5));
            float edge=smoothstep(.12,.0,abs(vP.y-vH+.12))*step(.80,fract(vS*3.17)); c+=mix(uInk,uAccent,step(.5,fract(vS*11.)))*edge*(1.2+2.*uLevel);
            c=mix(uFog,c,exp(-pow(far*.0125,2.))); gl_FragColor=vec4(c,1.); }` }));
    city.frustumCulled = false; set.add(city);

    /* ------------------------------------------- lamps, rails, traffic */
    const iron = standard({ color: 0x2a2d33, metalness: 0.8, roughness: 0.4 }), LAMPS = 16, STEP = 24;
    const batch = (geometry, material, count) => { const m = new THREE.InstancedMesh(geometry, material, count); m.frustumCulled = false; set.add(m); return m; };
    const arc = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 4.6, 0], [-0.25, 5.7, 0], [-1.1, 6.15, 0], [-2.0, 6.2, 0]].map(p => new THREE.Vector3(...p)));
    const poles = batch(new THREE.TubeGeometry(arc, 40, 0.065, 10), iron, LAMPS), heads = batch(new THREE.BoxGeometry(0.85, 0.09, 0.26).translate(-2.1, 6.16, 0), basic(), LAMPS);
    const rails = [];
    for (const x of [-7.35, 7.35]) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 190), standard({ color: 0x3c4048, metalness: 0.85, roughness: 0.42 })); g.position.set(x, 0.68, -72); set.add(g); rails.push(g); }
    const posts = batch(new THREE.BoxGeometry(0.1, 0.7, 0.12).translate(0, 0.35, 0), iron, 96), eyes = batch(new THREE.BoxGeometry(0.03, 0.10, 0.05), basic(), 96);
    const traffic = Array.from({ length: 12 }, (_, i) => ({ side: i % 3 === 0 ? 1 : -1, at: roll(0, 170), speed: i % 3 === 0 ? roll(3, 6) : roll(26, 40), lane: roll() < 0.5 ? 0 : 1 }));
    const lights = batch(new THREE.SphereGeometry(0.085, 12, 8).scale(1.5, 0.8, 1), basic(), traffic.length * 2), hulls = batch(new THREE.BoxGeometry(1.7, 0.95, 3.6).translate(0, 0.72, 0), standard({ color: 0x07080a, roughness: 0.3, metalness: 0.4 }), traffic.length);

    /* -------------------------------------------------- light on the car */
    const passing = [0, 1].map(() => { const l = new THREE.PointLight(0xffa050, 0, 18, 1.5); scene.add(l); return l; });
    const sign = new THREE.PointLight(0xffffff, 0, 26, 1.3), rim = new THREE.SpotLight(0x9fb8ff, 60, 24, 0.7, 1, 1.4); rim.position.set(-7.5, 6.5, 2.5); rim.target.position.set(0, 0.6, 0);
    scene.add(sign, rim, rim.target, new THREE.HemisphereLight(0x3a4468, 0x0a0a10, 0.7));

    /* -------------------------------------------------- signs with words */
    const uSide = { value: new THREE.Color(0x0a0a0e) };
    const lit = Array.from({ length: 6 }, () => { const m = standard({ color: 0x050507, roughness: 0.35, metalness: 0.2 }); m.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vFace;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvFace=objectNormal.z;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFace;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.10+.90*smoothstep(.30,.85,vFace);");
    }; return m; });
    const words = kit.pool(scene, lit[0], 60), shape = { depth: 0.22, bevel: 0.03 };
    const frames = Array.from({ length: 4 }, () => {
        const g = new THREE.Group(); set.add(g);
        const beam = y => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10).rotateZ(Math.PI / 2), iron); m.position.y = y; g.add(m); return m; };
        const legs = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1, 14).translate(0, 0.5, 0), iron); g.add(m); return m; });
        const lattice = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), iron, 40); lattice.frustumCulled = false; g.add(lattice);
        const tubes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).rotateZ(Math.PI / 2), basic()); g.add(m); return m; });
        return { g, top: beam(0), low: beam(0), legs, lattice, tubes };
    });
    const air = new THREE.Scene(), rain = kit.specks(260, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); float fall=fract(b-uTime*(1.1+.5*a)); p=vec3((a-.5)*13.,fall*7.,mod(c*22.+uFlow,22.)-15.); vA=.30*uAmount; size=.012+.010*c;`, "c=uInk*.5*smoothstep(1.,.2,r);");
    air.add(rain);
    const mirrors = new Map(), mirrorOf = f => { const id = f.width + "x" + f.height; if (!mirrors.has(id)) { if (mirrors.size > 2) { const [old, value] = mirrors.entries().next().value; value.dispose(); mirrors.delete(old); } mirrors.set(id, new THREE.WebGLRenderTarget(Math.ceil(f.width / 2), Math.ceil(f.height / 2), { type: THREE.HalfFloatType })); } return mirrors.get(id); };
    const between = (mesh, a, b, r = 1) => { mesh.position.copy(a).lerp(b, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); mesh.scale.set(r, a.distanceTo(b), r); mesh.updateMatrix(); return mesh.matrix; };

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, cam = o.camera, tall = f.aspect < 0.8, wide = f.aspect > 1.3, glow = 0.5 + 0.5 * o.glow;
        const accent = uAccent.value.setRGB(...colors.accent), ink = uInk.value.setRGB(...colors.ink);
        set.visible = !f.transparent;
        const travel = time * 17 + s.flow * 7, drift = 0.34 * Math.sin(time * 0.31) * (0.4 + 0.6 * cam);
        uTravel.value = travel; uLevel.value = s.level; uBands.value.set(s.bands);
        uFog.value.setRGB(...colors.bg).lerp(color.copy(accent).lerp(ink, 0.5), 0.10).multiplyScalar(0.8); uFog.value.r += 0.004; uFog.value.b += 0.008;
        sky.material.uniforms.uTop.value.setRGB(...colors.bg).multiplyScalar(0.35); sky.material.uniforms.uTime.value = time;

        /* ------------------------------------------------------------ car */
        car.position.set(drift, 0.006 * Math.sin(time * 23) + 0.012 * s.bass * Math.sin(time * 41), 0);
        car.rotation.set(0.004 * Math.sin(time * 7) - 0.006 * s.bass, facing - 0.055 * Math.cos(time * 0.31) * cam, 0.006 * Math.sin(time * 5.1));
        spin.forEach(({ w, turn }) => { w.quaternion.copy(turn).multiply(holder.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -travel / 0.36)); });
        paint[0]?.color.copy(accent).lerp(color.set(0x06070c), 0.52);
        const brake = 1.1 + 3.4 * s.bass + 2 * s.hit; brakes.color.setRGB(2.6, 0.07, 0.04).multiplyScalar(brake * glow); beams.color.setRGB(4, 4.4, 5).multiplyScalar(1 + s.level);

        /* ---------------------------------------------- everything passes */
        const place = (mesh, i, x, y, z, turn = 0) => { holder.position.set(x, y, z); holder.rotation.set(0, turn, 0); holder.scale.setScalar(1); holder.updateMatrix(); mesh.setMatrixAt(i, holder.matrix); };
        const lampAt = i => { const z = (((Math.floor(i / 2) * STEP + 12 + travel) % (LAMPS / 2 * STEP)) + LAMPS / 2 * STEP) % (LAMPS / 2 * STEP) - (LAMPS / 2 * STEP - 24); return [i % 2 ? 8.1 : -8.1, z]; };
        const near = [];
        for (let i = 0; i < LAMPS; i++) { const [x, z] = lampAt(i); place(poles, i, x, 0, z, x > 0 ? 0 : Math.PI); place(heads, i, x, 0, z, x > 0 ? 0 : Math.PI); heads.setColorAt(i, color.setRGB(6, 3.2, 1.3).multiplyScalar(0.8 + 0.7 * s.level)); near.push([x > 0 ? 6 : -6, z]); }
        near.sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
        passing.forEach((l, i) => { l.position.set(near[i][0] * 0.7, 5.6, near[i][1]); l.intensity = 46; });
        for (let i = 0; i < 96; i++) { const x = i % 2 ? 7.42 : -7.42, z = ((((i >> 1) * 4 + travel) % 192) + 192) % 192 - 168; place(posts, i, x, 0, z); place(eyes, i, x * 0.986, 0.94, z); eyes.setColorAt(i, color.copy(i % 4 < 2 ? accent : ink).multiplyScalar(0.7 + 2.6 * s.bands[(i >> 1) % 24])); }
        traffic.forEach((t, i) => {
            const own = t.side > 0 ? -(t.speed) : t.speed, z = (((t.at + travel * (t.side > 0 ? 0.35 : 1.5) + time * own * 0.2) % 170) + 170) % 170 - 150, x = t.side > 0 ? 3.85 : -3.85 - (t.lane ? 0 : 0.15);
            place(hulls, i, x, 0, z);
            for (const k of [0, 1]) { place(lights, i * 2 + k, x + (k ? 0.62 : -0.62), 0.74, z + 1.82); lights.setColorAt(i * 2 + k, t.side > 0 ? color.setRGB(5, 0.16, 0.08) : color.setRGB(6.5, 6, 5)); }
        });
        for (const m of [poles, heads, posts, eyes, hulls, lights]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

        /* ------------------------------------------------- camera, signs */
        const eye = [drift * 0.45 + (tall ? 0.9 : 1.55) * Math.sin(time * 0.11 + 0.6) * cam, (tall ? 1.95 : 1.62) + 0.22 * Math.sin(time * 0.17) * cam + 0.006 * Math.sin(time * 37) * s.bass, (tall ? 7.9 : wide ? 6.3 : 6.9) - 0.35 * cam * (0.5 + 0.5 * Math.sin(time * 0.13)) - 0.10 * s.bass], look = [drift * 0.7, tall ? 2.35 : wide ? 1.55 : 1.75, -3];
        const font = f.font("wide"), HOLD = -4.6, away = eye[2] - HOLD, view = f.view(away, 0.4452), box = { width: view.width * (wide ? 0.60 : 0.84), height: view.height * (tall ? 0.24 : wide ? 0.34 : 0.32), max: view.short * 0.22 };
        lit.forEach((m, i) => m.emissive.copy(ink).multiplyScalar([0.012, 0.35, 1.0, 1.35, 1.9, 2.7][i] * (i ? glow : 1)));
        words.start(); let used = 0, shine = 0, shineZ = HOLD;
        for (const cue of f.near(0.9, 0.55)) {
            if (used >= frames.length) break;
            const lead = clamp((cue.end - cue.start) * 0.9 + 0.12, 0.42, 0.85), come = clamp((time - cue.start + lead) / lead), pass = clamp((time - cue.end + 0.12) / 0.55);
            if (pass >= 1) continue;
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, shape).width, box), high = Math.max(...place.items.map(i => i.y + i.size * 0.55)), low = Math.min(...place.items.map(i => i.y - i.size * 0.55)), half = Math.max(...place.items.map(i => Math.abs(i.x) + i.width / 2));
            // The sign creeps closer while it is read, but never so close or so far aside that a letter leaves the picture.
            const near = Math.min(Math.max(0, time - cue.start) * 0.35, Math.max(0, away - 2 * half * away / (0.86 * view.width))), gap = away - near, middle = mix(eye[0], look[0], gap / (eye[2] - look[2])), spare = Math.max(0, 0.43 * view.width * gap / away - half);
            const z = HOLD - 95 * Math.pow(1 - come, 2.6) + near * (come >= 1 ? 1 : 0) + pass * pass * (away + 6), base = (tall ? 2.75 : wide ? 2.05 : 2.2) - o.offsetY * 5, frame = frames[used++], x0 = middle + clamp(drift * 0.35 - middle, -spare, spare);
            frame.g.visible = true; frame.g.position.set(x0, base - low, z);
            const w = Math.max(half + 0.5, 6.75), t = high + 0.22, b = high + 0.62;
            frame.top.position.y = b; frame.low.position.y = t; frame.top.scale.x = frame.low.scale.x = w * 2;
            frame.legs.forEach((leg, i) => { leg.position.set((i ? 1 : -1) * w, -(base - low), -0.05); leg.scale.y = base - low + b + 0.1; });
            const count = Math.min(40, Math.round(w * 2 / 0.4)); for (let i = 0; i < count; i++) frame.lattice.setMatrixAt(i, between(holder, new THREE.Vector3(mix(-w, w, i / count), i % 2 ? b : t, 0), new THREE.Vector3(mix(-w, w, (i + 1) / count), i % 2 ? t : b, 0)));
            holder.quaternion.identity(); frame.lattice.count = count; frame.lattice.instanceMatrix.needsUpdate = true;
            frame.tubes.forEach((tube, i) => { tube.position.set(0, i ? low - 0.10 : t - 0.02, 0.10); tube.scale.x = half * 2 + 0.5; tube.material.color.copy(accent).multiplyScalar((1.5 + 2.6 * s.bass) * glow * (0.35 + 0.65 * come)); });
            place.items.forEach((item, i) => {
                const word = item.word, age = time - word.start, buzz = f.noise(Math.floor(time * 28), cue.index + "" + i);
                let k = 0;
                if (age >= -0.03) { k = age < 0.16 ? (buzz > 0.42 ? 5 : 1) : time < word.end + 0.05 ? 5 : Math.max(3, 5 - Math.floor((time - word.end) * 5)); if (k === 3 && buzz > 0.985) k = 2; shine += 1 / place.items.length; }
                const mesh = words.next(kit.letters.get(word.text, font, shape).geometry, lit[k]);
                if (!mesh) return;
                mesh.position.set(x0 + item.x, base - low + item.y, z + 0.16); mesh.scale.setScalar(item.size); mesh.castShadow = false;
            });
            if (come > 0.6 && pass < 0.9) shineZ = z;
        }
        for (let i = used; i < frames.length; i++) frames[i].g.visible = false;
        words.end();
        sign.position.set(drift, 3.2, Math.min(3, shineZ + 1.2)); sign.color.copy(ink); sign.intensity = 62 * Math.min(1, shine) * glow;
        rim.intensity = 52 + 50 * s.hit;
        const mirror = mirrorOf(f), u = road.material.uniforms; u.uMirror.value = mirror.texture; u.uScreen.value.set(f.width, f.height); u.uBrake.value = brake * 0.55; u.uCar.value.set(car.position.x, 0); u.uTime.value = time;
        rain.material.uniforms.uTime.value = time; rain.material.uniforms.uFlow.value = travel * 0.4; rain.material.uniforms.uAmount.value = f.transparent ? 0 : 1; rain.material.uniforms.uInk.value.set(0.75, 0.85, 1);
        kit.aim(camera, f, eye, look, { field: 51, roll: 0.02 * Math.sin(time * 0.31 + 1.2) * cam, far: 260 });
        const { renderer } = kit;
        return { scene, camera, over: air, back: uFog.value, sharp: 4.6, focus: 22, aperture: 0.35, blur: 0.006, shade: 0.6, reach: 0.5,
            before() {
                if (f.transparent) return;
                road.visible = false; const auto = renderer.shadowMap.autoUpdate;
                scene.matrixAutoUpdate = false; scene.matrix.makeScale(1, -1, 1); scene.matrixWorldNeedsUpdate = true;
                renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
                renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, camera);
                renderer.clippingPlanes = []; scene.matrix.identity(); scene.matrixWorldNeedsUpdate = true; scene.matrixAutoUpdate = true; road.visible = true; renderer.shadowMap.autoUpdate = auto; scene.updateMatrixWorld(true);
            },
            look: { film: 1.1, bloom: 0.36 + 0.10 * s.bass, vignette: 0.45, shift: 0.06 + 0.2 * s.hit, cut: 1.0 } };
    } };
}
