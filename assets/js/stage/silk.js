/* Silk: a satin sheet that breathes with the song and polished lettering that
 * casts its shadow on it. Everything is modelled here; studio light from
 * Poly Haven (CC0). */
export default async function silk(kit) {
    const { THREE, clamp, mix, smooth, out, dice } = kit;
    const environment = await kit.light("workshop");
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), set = new THREE.Group(), color = new THREE.Color(), holder = new THREE.Object3D();
    scene.add(set);
    scene.environment = environment;

    /* ------------------------------------------------------------- cloth */
    const uFlow = { value: 0 }, uBass = { value: 0 }, uHit = { value: 0 }, uTime = { value: 0 }, uDeep = { value: new THREE.Color() }, WIDE = 18, HIGH = 22;
    const FOLD = `uniform float uFlow, uBass, uHit, uTime;
        float fold(vec2 p){ float t=uFlow*.30; vec2 q=p; q.x+=.60*sin(p.y*.42+t*.8)+.20*sin(p.y*1.1-t); q.y+=.45*sin(p.x*.36-t*.7);
          float a=sin(q.x*.95+q.y*.62+t), b=sin(q.x*1.75-q.y*.85-t*1.1+a*1.2), c=sin(q.x*.55+q.y*1.35+t*.7+b*.8), d=sin(q.x*3.3+q.y*1.3+t*1.5+c*2.1);
          float ridge=1.-sqrt(b*b+.035); ridge*=ridge;
          return (.40*a+.46*ridge+.24*c+.055*d)*(.82+.40*uBass)+.05*uHit*sin(length(p)*2.4-uTime*9.)*exp(-length(p)*.25); }`;
    const satin = new THREE.MeshPhysicalMaterial({ roughness: 0.36, metalness: 0.0, sheen: 1, sheenRoughness: 0.30, anisotropy: 0.75, anisotropyRotation: 0.5, specularIntensity: 1, envMapIntensity: 1 });
    satin.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { uFlow, uBass, uHit, uTime, uDeep });
        shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nvarying float vFold; ${FOLD}`)
            .replace("#include <beginnormal_vertex>", "float e=.03, h0=fold(position.xy); vec3 objectNormal=normalize(vec3(-(fold(position.xy+vec2(e,0.))-h0)/e*.8,-(fold(position.xy+vec2(0.,e))-h0)/e*.8,1.));")
            .replace("#include <begin_vertex>", "vFold=h0; vec3 transformed=vec3(position.xy,h0*.8);");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFold; uniform vec3 uDeep;")
            .replace("#include <color_fragment>", "#include <color_fragment>\nfloat valley=smoothstep(-.55,.45,vFold); diffuseColor.rgb*=mix(uDeep,vec3(1.),valley);")
            .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectSpecular*=.25+.75*valley; reflectedLight.indirectDiffuse*=.35+.65*valley;");
    };
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH, 340, 340), satin);
    cloth.receiveShadow = true; cloth.frustumCulled = false; cloth.position.z = -1.45; set.add(cloth);

    /* ------------------------------------------------------------- light */
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.62, 0.9, 1.3); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.03; spot.shadow.radius = 5; spot.shadow.intensity = 0.62;
    const edge = new THREE.DirectionalLight(0xffffff, 1.6), glow = new THREE.PointLight(0xffffff, 0, 14, 1.6);
    scene.add(spot, spot.target, edge, glow);

    /* ------------------------------------------------------------ petals */
    const PETALS = 30, petalShape = new THREE.PlaneGeometry(1, 1, 10, 12);
    {
        const p = petalShape.attributes.position;
        for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, wide = 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.84)), 0.62) * (0.62 + 0.55 * v); p.setXYZ(i, u * wide, v - 0.5 - 0.09 * (1 - u * u) * (v > 0.9 ? 0 : 0) - 0.05 * Math.pow(Math.max(0, 1 - Math.abs(u) * 2.4), 2) * smooth((v - 0.8) / 0.2), 0.34 * u * u * wide + 0.30 * Math.pow(v - 0.35, 2) + 0.02 * Math.sin(u * 7 + v * 5)); }
        petalShape.computeVertexNormals();
    }
    const petalPaint = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.55, sheen: 0.6, sheenRoughness: 0.4, envMapIntensity: 0.9 });
    const petals = new THREE.InstancedMesh(petalShape, petalPaint, PETALS); petals.castShadow = true; petals.frustumCulled = false; set.add(petals);
    const roll = dice(31), leaves = Array.from({ length: PETALS }, () => ({ x: roll(-4.6, 4.6), z: roll(-0.4, 3.0), at: roll(), speed: roll(0.020, 0.045), size: roll(0.16, 0.34), a: roll(0, 7), b: roll(0.4, 1.1), sway: roll(0.2, 0.7) }));

    const air = new THREE.Scene(), glints = kit.specks(70, `float a=h(aId+3.), b=h(aId+23.), c=h(aId+53.); p=vec3((a-.5)*8.,(b-.5)*8.,-.4+3.2*c); p.x+=.4*sin(uTime*.2+aId); p.y+=.35*sin(uTime*.16+aId*2.); vA=pow(.5+.5*sin(uTime*(.7+1.6*a)+aId*5.),10.)*(.25+1.3*uAmount); size=.010+.022*c;`, "c=uInk*(smoothstep(1.,.0,r)*.7+.8*exp(-r*r*14.));");
    air.add(glints);

    /* ------------------------------------------------------------- words */
    const metal = Array.from({ length: 5 }, () => new THREE.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 3.4 }));
    const words = kit.pool(scene, metal[0], 60), shape = { depth: 0.13, bevel: 0.030, steps: 5, weight: 0.045 };

    return { frame(f) {
        const { time, signal: s, options: o, colors } = f, cam = o.camera, tall = f.aspect < 0.8, wide = f.aspect > 1.3;
        const bg = new THREE.Color().setRGB(...colors.bg), ink = new THREE.Color().setRGB(...colors.ink), accent = new THREE.Color().setRGB(...colors.accent);
        const light = Math.max(bg.r, bg.g, bg.b);
        set.visible = !f.transparent;
        uFlow.value = s.flow + time * 0.35; uBass.value = s.bass; uHit.value = s.hit; uTime.value = time;
        satin.color.copy(bg).lerp(accent, 0.06); uDeep.value.set(0.34, 0.30, 0.34); satin.sheenColor.copy(bg).lerp(accent, 0.55).multiplyScalar(0.40 + 0.30 * s.mid); satin.specularColor.copy(accent).lerp(color.set(0xffffff), 0.35);
        satin.envMapIntensity = mix(0.55, 0.3, smooth(light * 1.4));
        scene.environmentRotation.set(0.25, 0.9 + 0.22 * Math.sin(time * 0.13), 0); scene.environmentIntensity = 0.62;
        const swing = s.flow * 0.22;
        spot.position.set(-1.7 + 1.3 * Math.sin(swing), 3.0 + 0.5 * Math.sin(swing * 0.8), 8.2); spot.target.position.set(0.5 * Math.sin(swing * 1.3), -0.3, -1.4); spot.color.copy(accent).lerp(color.set(0xffffff), 0.72); spot.intensity = (135 + 70 * s.level) * (0.6 + 0.4 * o.glow) * mix(1, 0.62, smooth(light * 1.2));
        edge.position.set(6, -2.4, 1.6); edge.color.copy(accent); edge.intensity = 1.0 + 1.3 * s.mid;
        glow.position.set(3 * Math.sin(time * 0.21 + 1), -2.2, 0.9); glow.color.copy(accent); glow.intensity = (5 + 16 * s.bass) * o.glow;

        petalPaint.color.copy(accent).lerp(bg, 0.28); petalPaint.sheenColor.copy(accent);
        const stretch = tall ? 0.62 : wide ? 1.3 : 0.9;
        leaves.forEach((l, i) => {
            const life = (l.at + time * l.speed + s.flow * 0.006) % 1, t = time * l.b + l.a;
            holder.position.set(l.x * stretch + l.sway * Math.sin(t * 0.7), 5.2 - 10.4 * life, l.z); holder.rotation.set(0.9 * Math.sin(t * 0.8) + l.a, t * 0.45, 0.8 * Math.sin(t * 0.6)); holder.scale.setScalar(l.size); holder.updateMatrix(); petals.setMatrixAt(i, holder.matrix);
        });
        petals.instanceMatrix.needsUpdate = true;
        glints.material.uniforms.uTime.value = time; glints.material.uniforms.uFlow.value = s.flow; glints.material.uniforms.uAmount.value = s.high + 0.5 * s.hit; glints.material.uniforms.uInk.value.copy(ink).multiplyScalar(f.transparent ? 0 : 1.1 * o.glow);

        /* Letters turn into place, ride the cloth and turn away. */
        const font = f.font("script"), eye = [0.85 * Math.sin(time * 0.21) * cam, 0.35 * Math.sin(time * 0.17 + 1) * cam + 0.1, (tall ? 7.4 : wide ? 6.6 : 7.0) + 0.3 * Math.sin(time * 0.13) * cam - 0.08 * s.hit * cam];
        const view = f.view(eye[2], 0.4452), box = { width: view.width * (tall ? 0.86 : 0.80), height: view.height * (tall ? 0.42 : 0.74), max: view.short * 0.50 };
        metal.forEach((m, i) => { m.color.copy(ink).lerp(accent, i * 0.05); m.emissive.copy(ink).multiplyScalar(0.20); });
        words.start();
        for (const cue of f.near(0, 0.55)) {
            const place = f.layout(cue.words, word => kit.letters.get(word.text, font, shape).width, box), leave = clamp((time - cue.leave) / Math.min(0.5, cue.room)), gone = leave * leave * (3 - 2 * leave);
            place.items.forEach((item, i) => {
                const word = item.word, age = time - word.start + 0.04;
                if (age < 0) return;
                const p = out(clamp(age / Math.min(0.9, Math.max(0.28, (cue.end - cue.start) * 0.7)))), side = f.noise(cue.index + ":" + i, "silk") - 0.5;
                const mesh = words.next(kit.letters.get(word.text, font, shape).geometry, metal[i % metal.length]);
                if (!mesh || gone >= 1) { if (mesh) mesh.visible = false; return; }
                const wave = Math.sin(uFlow.value * 0.7 + item.x * 0.5 + i), grow = mix(0.72, 1, p) * (1 - gone);
                mesh.position.set(item.x + side * 0.5 * (1 - p), item.y - o.offsetY * view.height - 0.35 * (1 - p) + 0.045 * wave + 0.25 * gone, 0.10 + 0.9 * (1 - p) + 0.10 * s.bass - 0.9 * gone);
                mesh.rotation.set(0.07 * Math.sin(uFlow.value * 0.4 + i) - 0.35 * gone, (1 - p) * 1.35 * (side < 0 ? -1 : 1) + 0.16 * Math.sin(uFlow.value * 0.5 + i * 0.7) * (0.4 + 0.6 * cam) - 0.9 * gone * (side < 0 ? -1 : 1), 0.02 * wave);
                mesh.scale.setScalar(Math.max(0.001, item.size * grow * (1 + 0.02 * s.hit)));
            });
        }
        words.end();
        kit.aim(camera, f, eye, [0, 0, 0], { field: 51, roll: 0.03 * Math.sin(time * 0.15) * cam });
        return { scene, camera, over: air, back: colors.bg.map(v => v * 0.25), sharp: eye[2] - 0.9, focus: eye[2] + 0.1, aperture: 0.55, blur: 0.006, shade: 0.7, reach: 0.5,
            look: { film: 1.12, bloom: 0.20 + 0.10 * s.high, vignette: 0.45, shift: 0.03, cut: 1.1 } };
    } };
}
