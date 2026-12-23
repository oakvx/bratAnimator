/* Runs the scenes made with professional 3D models. It shares the canvas and
 * the graphics context of the main engine: a scene is drawn here with physical
 * lights, shadows, contact shading and a camera lens, and the engine adds glow
 * and finishing. A frame depends only on the time that is asked for. */
import * as THREE from "../../vendor/three/three.module.min.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import { HDRLoader } from "../../vendor/three/HDRLoader.js";
import { clone } from "../../vendor/three/SkeletonUtils.js";
import { createLetters } from "./letters.js";

const ROOT = new URL("../../", import.meta.url);
const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const out = t => 1 - Math.pow(1 - clamp(t), 3);

/* The same list of pseudo-random numbers every time. */
export function dice(seed = 1) {
    let a = seed * 2654435761 >>> 0;
    const next = () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return (low = 0, high = 1) => low + next() * (high - low);
}

const QUAD = `out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const DEPTH = `uniform sampler2D uDepth; uniform vec2 uClip; float far(vec2 uv){ float d=texture(uDepth,uv).r; return uClip.x*uClip.y/(uClip.y-d*(uClip.y-uClip.x)); }`;

export function createHost({ gl, canvas, document }) {
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.info.autoReset = true;
    const letters = createLetters(document);
    const gltf = new GLTFLoader(), pictures = new THREE.TextureLoader();
    const files = new Map(), targets = new Map();
    const once = (key, build) => {
        if (!files.has(key)) files.set(key, build().catch(error => { files.delete(key); throw error; }));
        return files.get(key);
    };
    const url = path => new URL(path, ROOT).href;
    const uDepth = { value: null }, uScreen = { value: new THREE.Vector2() }, uClip = { value: new THREE.Vector2() };

    const kit = {
        THREE, renderer, letters, clamp, mix, smooth, out, dice, canvas,
        url,
        model: name => once("model|" + name, () => gltf.loadAsync(url("models/" + name + ".glb"))),
        clone,
        /* Soft light all around, taken from a panorama photograph. */
        light: name => once("light|" + name, async () => {
            const picture = await new HDRLoader().loadAsync(url("models/" + name + ".hdr"));
            renderer.resetState();     // the engine has drawn in the meantime
            picture.mapping = THREE.EquirectangularReflectionMapping;
            const maker = new THREE.PMREMGenerator(renderer);
            const map = maker.fromEquirectangular(picture).texture;
            maker.dispose(); picture.dispose(); renderer.resetState();
            return map;
        }),
        picture: (path, { color = true, repeat = 0 } = {}) => once("picture|" + path + color, () => pictures.loadAsync(url(path))).then(map => {
            map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            if (repeat) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.setScalar(repeat); }
            map.anisotropy = 8;
            return map;
        }),
        /* Photographed surface: colour, relief, roughness. */
        async surface(name, repeat = [1, 1], values = {}) {
            const [map, normalMap, arm] = await Promise.all([["diff", true], ["nor", false], ["arm", false]].map(([part, color]) =>
                kit.picture("textures/" + name + "-" + part + ".webp", { color })));
            const copy = map => { map = map.clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(...repeat); return map; };
            return new THREE.MeshStandardMaterial({ map: copy(map), normalMap: copy(normalMap), roughnessMap: copy(arm), roughness: 1, metalness: 0, ...values });
        },
        shadows(root, cast = true, receive = true) { root.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } }); return root; },
        /* A drawing made once with 2D canvas. */
        drawing(width, height, paint, { color = true } = {}) {
            const sheet = document.createElement("canvas");
            sheet.width = width; sheet.height = height;
            paint(sheet.getContext("2d"), width, height);
            const map = new THREE.CanvasTexture(sheet);
            map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            map.anisotropy = 8;
            return map;
        },
        /* A fixed number of meshes reused for the words of each frame. */
        pool(parent, material, size = 60) {
            const list = [];
            let used = 0;
            return {
                list,
                start() { used = 0; },
                next(geometry, own) {
                    let mesh = list[used];
                    if (!mesh) {
                        if (list.length >= size) return null;
                        mesh = new THREE.Mesh(geometry, own || material);
                        mesh.castShadow = mesh.receiveShadow = true;
                        mesh.frustumCulled = false;
                        list.push(mesh); parent.add(mesh);
                    }
                    used++;
                    mesh.geometry = geometry; mesh.material = own || material; mesh.visible = true;
                    mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
                    return mesh;
                },
                end() { for (let i = used; i < list.length; i++) list[i].visible = false; }
            };
        },
        /* Small lights in the air (sparks, fireflies, dust). Each one works out its
         * place from its number; they are drawn after the lens so they stay crisp,
         * and hide behind solid things by reading the depth picture. */
        specks(count, vertex, fragment, values = {}) {
            const g = new THREE.InstancedBufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
            g.setAttribute("aId", new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1));
            g.instanceCount = count;
            const uniforms = { uTime: { value: 0 }, uFlow: { value: 0 }, uAmount: { value: 1 }, uInk: { value: new THREE.Color(1, 1, 1) }, uDepth, uScreen, uClip };
            for (const [k, value] of Object.entries(values)) uniforms[k] = { value };
            const extra = Object.entries(values).map(([k, v]) => `uniform ${v?.isColor || v?.isVector3 ? "vec3" : "float"} ${k};`).join(" ");
            const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms,
                vertexShader: `attribute float aId; uniform float uTime, uFlow, uAmount; ${extra} varying vec2 vUv; varying float vA, vZ; float h(float n){ return fract(sin(n*127.1)*43758.5453); }
                    void main(){ vUv=position.xy; vec3 p=vec3(0.); float size=.02; vA=1.; ${vertex} vec4 v=modelViewMatrix*vec4(p,1.); v.xy+=position.xy*size; vZ=-v.z; gl_Position=projectionMatrix*v; }`,
                fragmentShader: `varying vec2 vUv; varying float vA, vZ; uniform sampler2D uDepth; uniform vec2 uScreen, uClip; uniform vec3 uInk; ${extra}
                    void main(){ float z=texture2D(uDepth,gl_FragCoord.xy/uScreen).r; z=uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x)); float r=length(vUv); vec3 c=vec3(0.); ${fragment} gl_FragColor=vec4(c*vA*smoothstep(-.02,.12,z-vZ),0.); }` }));
            mesh.frustumCulled = false;
            return mesh;
        },
        /* Poses a character at a time, blending its movements. */
        actor(file, root) {
            const mixer = new THREE.AnimationMixer(root), actions = new Map();
            // The mixer writes a joint only when its value changes, so what a scene bends
            // by hand must be undone first, or it would add up from frame to frame.
            const joints = [], clean = new Map();
            root.traverse(node => { if (node !== root) { joints.push(node); clean.set(node, node.quaternion.clone()); } });
            for (const clip of file.animations) {
                const action = mixer.clipAction(clip);
                action.play(); action.setEffectiveWeight(0);
                actions.set(clip.name, { action, length: clip.duration });
            }
            return {
                pose(moves) {
                    for (const joint of joints) joint.quaternion.copy(clean.get(joint));
                    for (const [name, { action, length }] of actions) {
                        const move = moves[name];
                        action.setEffectiveWeight(move ? move.weight ?? 1 : 0);
                        if (move) action.time = ((move.time % length) + length) % length;
                    }
                    mixer.update(0);
                    for (const joint of joints) clean.get(joint).copy(joint.quaternion);
                }
            };
        },
        /* Camera whose field of view is given on the short side of the frame. */
        aim(camera, f, eye, look, { field = 48, roll = 0, near = 0.1, far = 120 } = {}) {
            const half = Math.tan(field * Math.PI / 360);
            camera.fov = 2 * Math.atan(f.aspect >= 1 ? half : half / f.aspect) * 180 / Math.PI;
            camera.aspect = f.aspect; camera.near = near; camera.far = far;
            camera.position.set(...eye);
            camera.up.set(Math.sin(roll), Math.cos(roll), 0);
            camera.lookAt(...look);
            camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        }
    };

    const screen = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    sheet.frustumCulled = false;
    screen.add(sheet);
    const pass = (fragment, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: "precision highp float; in vec2 vUv; out vec4 frag;\n" + fragment,
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false });
    function run(material, values, target) {
        if (!drawing) renderer.resetState();      // while loading: the engine has drawn in the meantime
        for (const [key, value] of Object.entries(values)) material.uniforms[key].value = value;
        sheet.material = material;
        renderer.setRenderTarget(target);
        renderer.render(screen, flat);
        if (!drawing) { renderer.setRenderTarget(null); renderer.resetState(); }
    }
    let drawing = false;
    kit.pass = pass; kit.run = run;

    // Contact shading: how much of the sky each point can see, from the depth picture.
    const contact = pass(`${DEPTH} uniform vec2 uPixel, uLens; uniform float uReach;
        vec3 at(vec2 uv){ float z=far(uv); return vec3((uv*2.-1.)*uLens*z,z); }
        void main(){ vec3 p=at(vUv); if(p.z>uClip.y*.9){ frag=vec4(1.); return; }
            vec3 l=p-at(vUv-vec2(uPixel.x,0.)), r=at(vUv+vec2(uPixel.x,0.))-p, d=p-at(vUv-vec2(0.,uPixel.y)), u=at(vUv+vec2(0.,uPixel.y))-p;
            vec3 n=cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u); n=dot(n,n)>0.?normalize(n):vec3(0.,0.,1.); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, sum=0.; vec2 size=uReach/(p.z*uLens*2.);
            for(int i=0;i<14;i++){ float k=(float(i)+.5)/14.; a+=2.39996; vec3 v=at(vUv+vec2(cos(a),sin(a))*k*min(size,vec2(.16)))-p; float q=dot(v,v); sum+=max(0.,dot(v,-n)-.012*p.z)/(q+.02*uReach)*smoothstep(uReach*uReach*1.6,0.,q); }
            frag=vec4(clamp(1.-sum*uReach*.30,0.,1.)); }`, { uDepth: null, uClip: null, uPixel: null, uLens: null, uReach: 0.5 });
    // Lens: contact shading is blurred and applied, then out of focus points spread.
    const lens = pass(`${DEPTH} uniform sampler2D uColor, uContact; uniform vec2 uPixel; uniform float uSharp, uFocus, uAperture, uMost, uShade, uAspect;
        float blur(float z){ return z>uClip.y*.5?0.:clamp(max(uSharp-z,z-uFocus)/z*uAperture,0.,1.)*uMost; }
        float shade(vec2 uv,float z){ float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 o=(vec2(x,y)+.5)*uPixel*2.; float k=exp(-abs(far(uv+o)-z)*6.); s+=texture(uContact,uv+o).r*k; w+=k; } return mix(1.,(s+.001)/(w+.001),uShade); }
        void main(){ float z=far(vUv), c=blur(z); vec4 col=texture(uColor,vUv); float sh=uShade>0.?shade(vUv,z):1.; vec4 sum=vec4(col.rgb*sh,col.a); float w=1.;
            if(uAperture>0.){ float a=0., r=.35; for(int i=0;i<46;i++){ a+=2.39996323; r+=.5/r; float d=r/6.9*uMost; vec2 uv=vUv+vec2(cos(a),sin(a)*uAspect)*d; float zz=far(uv), cc=blur(zz); if(zz>z) cc=min(cc,c*2.); float m=smoothstep(d-uMost*.10,d+uMost*.10,cc); vec4 q=texture(uColor,uv); q.rgb=min(q.rgb,vec3(14.)); sum+=mix(sum/w,vec4(q.rgb*sh,q.a),m); w+=1.; } }
            frag=sum/w; }`, { uDepth: null, uClip: null, uColor: null, uContact: null, uPixel: null, uSharp: 5, uFocus: 5, uAperture: 0, uMost: 0.01, uShade: 0, uAspect: 1 });

    function target(width, height) {
        const key = width + "x" + height;
        if (targets.has(key)) return targets.get(key);
        if (targets.size >= 3) {
            const [old, item] = targets.entries().next().value;
            item.main.depthTexture.dispose(); item.main.dispose(); item.shade.dispose(); item.final.dispose(); targets.delete(old);
        }
        const type = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float") ? THREE.HalfFloatType : THREE.UnsignedByteType;
        const main = new THREE.WebGLRenderTarget(width, height, { type, samples: 4, depthTexture: new THREE.DepthTexture(width, height, THREE.UnsignedIntType) });
        const plain = (w, h, extra) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type, depthBuffer: false, ...extra });
        const item = { main, shade: plain(width / 2, height / 2, { type: THREE.UnsignedByteType }), final: plain(width, height) };
        targets.set(key, item);
        return item;
    }

    /* Draws one frame and returns the picture as a raw texture. */
    function render(stage, frame) {
        drawing = true;
        try { return paint(stage, frame); } finally { drawing = false; }
    }
    function paint(stage, frame) {
        renderer.resetState();
        const at = target(frame.width, frame.height);
        const shot = stage.frame(frame);
        const { scene, camera } = shot;
        renderer.setClearColor(shot.back ?? 0x000000, frame.transparent ? 0 : 1);
        shot.before?.(at);
        renderer.setRenderTarget(at.main);
        renderer.clear();
        renderer.render(scene, camera);
        let picture = at.main;
        const shade = shot.shade ?? 0, aperture = frame.transparent ? 0 : shot.aperture ?? 0;
        if (shade || aperture || shot.over) {
            const half = Math.tan(camera.fov * Math.PI / 360), clip = new THREE.Vector2(camera.near, camera.far), pixel = new THREE.Vector2(1 / frame.width, 1 / frame.height);
            if (shade) run(contact, { uDepth: at.main.depthTexture, uClip: clip, uPixel: pixel, uLens: new THREE.Vector2(half * camera.aspect, half), uReach: shot.reach ?? 0.5 }, at.shade);
            run(lens, { uDepth: at.main.depthTexture, uClip: clip, uColor: at.main.texture, uContact: at.shade.texture, uPixel: pixel, uSharp: shot.sharp ?? shot.focus ?? 5, uFocus: shot.focus ?? 5, uAperture: aperture,
                uMost: (shot.blur ?? 0.012) * Math.min(1, 1 / frame.aspect), uShade: shade, uAspect: frame.aspect }, at.final);
            picture = at.final;
            if (shot.over) {
                uDepth.value = at.main.depthTexture; uScreen.value.set(frame.width, frame.height); uClip.value.copy(clip);
                renderer.autoClear = false;
                renderer.setRenderTarget(at.final);
                renderer.render(shot.over, camera);
                renderer.autoClear = true;
            }
        }
        const texture = renderer.properties.get(picture.texture).__webglTexture;
        renderer.setRenderTarget(null);
        renderer.resetState();
        return { texture, look: shot.look || {} };
    }

    return {
        kit, render,
        build: async path => (await import(path)).default(kit),
        clearText: () => letters.clear(),
        dispose() {
            for (const item of targets.values()) { item.main.dispose(); item.shade.dispose(); item.final.dispose(); }
            letters.clear();
            renderer.dispose();
        }
    };
}
