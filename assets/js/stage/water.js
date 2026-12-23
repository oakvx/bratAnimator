/* The water of the pond on the author's own site (oakvx.github.io), for videos.
 * There the ripples come from a simulation that follows the cursor; here every
 * ripple is worked out from the moment a letter fell, so any frame can be drawn
 * on its own and an exported video always matches the preview. */
import * as THREE from "../../vendor/three/three.module.min.js";

const NOISE = `uniform sampler2D uNoise; float fbm(vec2 p){ return texture(uNoise,p*.03125).r; } float vnoise(vec2 p){ return texture(uNoise,p*.03125).g; }`;
const HASH = `float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }`;

/* A ripple: a packet of waves that leaves the point and fades. Same numbers
 * here and in the shader, so what floats moves with the water it is drawn on. */
export const RINGS = 48;
const SPEED = 1.65, TIGHT = 9.5;
export function ripple(rings, x, z) {
    let height = 0, sx = 0, sz = 0;
    for (const [rx, rz, age, force] of rings) {
        const dx = x - rx, dz = z - rz, r = Math.hypot(dx, dz), d = r - SPEED * age, w = 0.30 + 0.24 * age;
        if (Math.abs(d) > w * 2.6) continue;
        const h = force * Math.exp(-age * 1.05 - d * d / (w * w)) / Math.sqrt(1 + 1.4 * r), slope = -h * TIGHT * Math.sin(TIGHT * d) / (r + 0.12);
        height += h * Math.cos(TIGHT * d); sx += slope * dx; sz += slope * dz;
    }
    return { height, sx, sz };
}

// Three long waves and seven short ones that break up the reflections.
const FIXED = (() => {
    const list = [[0.8, 0.6, 2.1, 1, 0.008], [-0.5, 0.86, 3.3, 1.5, 0.005], [0.95, -0.3, 6.1, 2.3, 0.0025]], n = v => v.toFixed(6);
    for (let i = 0; i < 7; i++) { const a = i * 2.399 + 0.4; list.push([Math.cos(a), Math.sin(a), 7 + i * 2.3, 2.2 + i * 0.37, 0.0022 / (1 + i * 0.25)]); }
    return list.map(([x, y, k, s, a]) => `g+=vec2(${n(x * k * a)},${n(y * k * a)})*cos(dot(p,vec2(${n(x * k)},${n(y * k)}))+uTime*${n(s)});`).join("\n");
})();

/* The light at four moments of the day, as on the site. */
const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); };
const MOMENTS = {
    night: { dir: unit([0.10, 0.90, -0.62]), lamp: hex("#ffd9a0"), lampPower: 1, sun: hex("#bcd2f0"), sunPower: 1.7, low: [0.16, 0.3, 0.5], high: [0.025, 0.06, 0.15], cloud: [0.22, 0.3, 0.42], stars: 0.95, deep: [0.012, 0.07, 0.15],
        sky: hex("#9bbbe0"), ground: hex("#0b2426"), skyPower: 0.95, belowSky: hex("#a9d6ea"), belowGround: hex("#0f323c"), belowPower: 1.2, belowSun: hex("#d6e4ff"), belowSunPower: 0.9, back: hex("#041a22"), exposure: 1.12, flies: 1, glow: 0.9 },
    day: { dir: unit([0.22, 1, -0.42]), lamp: hex("#fff6e6"), lampPower: 1.1, sun: hex("#fff3df"), sunPower: 2.8, low: [0.66, 0.8, 0.93], high: [0.3, 0.52, 0.84], cloud: [0.94, 0.96, 0.98], stars: 0, deep: [0.01, 0.27, 0.42],
        sky: hex("#d4ecff"), ground: hex("#1d3a33"), skyPower: 1.3, belowSky: hex("#e2f6ff"), belowGround: hex("#1f4a4c"), belowPower: 2.5, belowSun: hex("#fff1d8"), belowSunPower: 2.4, back: hex("#0b3038"), exposure: 1.2, flies: 0, glow: 0.35 },
    sunset: { dir: unit([0.6, 0.68, -0.5]), lamp: hex("#ffb070"), lampPower: 1, sun: hex("#ffa45e"), sunPower: 2.3, low: [1, 0.56, 0.32], high: [0.32, 0.24, 0.5], cloud: [0.95, 0.6, 0.5], stars: 0.1, deep: [0.035, 0.075, 0.14],
        sky: hex("#ffc9a6"), ground: hex("#1e2a30"), skyPower: 1.05, belowSky: hex("#ffe4c8"), belowGround: hex("#1f3640"), belowPower: 1.4, belowSun: hex("#ffcf98"), belowSunPower: 1.25, back: hex("#0f2228"), exposure: 1.18, flies: 0.8, glow: 1 }
};
const blend = (a, b, t) => typeof a === "number" ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t);
/* The background colour chooses the hour: light is day, warm is sunset, dark is
 * night; then it tints the sky that the water mirrors. */
export function lightOf([r, g, b]) {
    const soft = (low, high, v) => { v = Math.max(0, Math.min(1, (v - low) / (high - low))); return v * v * (3 - 2 * v); };
    const luminance = r * 0.2126 + g * 0.7152 + b * 0.0722, day = soft(0.05, 0.26, luminance), warm = soft(0.04, 0.24, r - Math.max(b, g * 0.72)) * soft(0.02, 0.09, luminance);
    const light = {};
    for (const key of Object.keys(MOMENTS.day)) light[key] = blend(blend(MOMENTS.night[key], MOMENTS.day[key], day), MOMENTS.sunset[key], warm);
    light.dir = unit(light.dir);
    const top = Math.max(r, g, b, 0.02), tint = [r / top, g / top, b / top];
    const dye = (color, amount) => { const l = Math.max(...color); return color.map((v, i) => v + (tint[i] * l - v) * amount); };
    light.low = dye(light.low, 0.55); light.high = dye(light.high, 0.6); light.cloud = dye(light.cloud, 0.25); light.deep = dye(light.deep, 0.35); light.back = dye(light.back, 0.4);
    return light;
}

export function createWater(kit, { floor }) {
    const { renderer } = kit;
    const float = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
    const type = float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const sheet = (width, height, extra) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)), { type, depthBuffer: false, ...extra });
    // Without float textures the values are squeezed between 0 and 1.
    const pack = float ? "v" : "(v*vec4(1.6,1.6,.5,.35)+vec4(.5,.5,0.,.16))", open = float ? "v" : "((v-vec4(.5,.5,0.,.16))/vec4(1.6,1.6,.5,.35))";

    const noise = sheet(512, 512, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const maker = kit.pass(`${HASH} float value(vec2 p,float turn,float seed){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
            return mix(mix(hash(mod(i,turn)+seed),hash(mod(i+vec2(1.,0.),turn)+seed),u.x),mix(hash(mod(i+vec2(0.,1.),turn)+seed),hash(mod(i+1.,turn)+seed),u.x),u.y); }
        void main(){ vec2 p=vUv*32.; frag=vec4(value(p,32.,7.)*.5+value(p*2.,64.,91.)*.25+value(p*4.,128.,173.)*.125+value(p*8.,256.,311.)*.0625,value(p,32.,503.),0.,1.); }`, {});
    kit.run(maker, {}, noise);
    maker.dispose();

    // Shallow by the banks, where the pebbles show; dark in the middle.
    const depth = sheet(256, 256), depthPass = kit.pass(`${NOISE} uniform vec4 uRect; uniform vec2 uBasin;
        void main(){ vec2 p=uRect.xy+vUv*uRect.zw, q=abs(p)/uBasin; frag=vec4((mix(1.6,.5,smoothstep(.55,1.05,max(q.x,q.y)))+(fbm(p*.5)-.5)*.4)*.5,0.,0.,1.); }`, { uNoise: noise.texture, uRect: null, uBasin: null });
    // Slope of the water (rg), light gathered on the bottom (b) and by the ripples (a).
    const wavePass = kit.pass(`${NOISE} ${HASH} uniform vec4 uRect, uRings[${RINGS}]; uniform int uCount; uniform float uTime, uStir;
        float cell(vec2 p,float t){ vec2 i=floor(p), f=fract(p); float a=64., b=64.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), r=g+.5+.42*sin(t*.8+6.2831*hash2(i+g))-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
        float caustics(vec2 p,float t){ p+=.35*vec2(vnoise(p*.6+t*.07),vnoise(p*.6-t*.06+5.)); float a=1.-smoothstep(0.,.2,cell(p*.85,t)), b=1.-smoothstep(0.,.24,cell(p*1.3+vec2(3.1,1.7),t*1.25)); return (a*a*.8+b*b*.5)*(.35+.65*smoothstep(.25,.75,vnoise(p*.22+t*.02))); }
        void main(){ vec2 p=uRect.xy+vUv*uRect.zw, g=vec2(0.); float gather=0.;
            ${FIXED}
            g*=1.+uStir;
            for(int i=0;i<uCount;i++){ vec4 q=uRings[i]; vec2 d=p-q.xy; float r=length(d), e=r-${SPEED}*q.z, w=.30+.24*q.z; if(abs(e)>w*2.6) continue;
                float h=q.w*exp(-q.z*1.05-e*e/(w*w))/sqrt(1.+1.4*r); g-=d*(h*${TIGHT}*sin(${TIGHT}*e)/(r+.12)); gather+=h*cos(${TIGHT}*e); }
            vec4 v=vec4(g,caustics(p*.9,uTime),clamp(gather*9.,-.45,2.4)); frag=${pack}; }`, { uNoise: noise.texture, uRect: null, uRings: null, uCount: 0, uTime: 0, uStir: 0 });

    const uniforms = Object.fromEntries(Object.entries({ uNoise: noise.texture, uBelow: null, uWaves: null, uDepthMap: depth.texture, uMirror: null, uScreen: new THREE.Vector2(), uRect: new THREE.Vector4(), uTime: 0, uFloor: floor, uLeaves: 1,
        uLamp: new THREE.Vector3(), uLampColor: new THREE.Vector3(), uLampPower: 1, uLow: new THREE.Vector3(), uHigh: new THREE.Vector3(), uCloud: new THREE.Vector3(), uDeep: new THREE.Vector3(), uStars: 0, uVP: new THREE.Matrix4(), uLight: 1, uClear: 1 }).map(([k, value]) => [k, { value }]));
    const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms,
        vertexShader: `out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `precision highp float; in vec3 vW; out vec4 frag; uniform sampler2D uBelow, uWaves, uDepthMap, uMirror; uniform vec2 uScreen; uniform vec4 uRect; uniform float uTime, uFloor, uLeaves, uLampPower, uStars, uLight, uClear; uniform vec3 uLamp, uLampColor, uLow, uHigh, uCloud, uDeep; uniform mat4 uVP;
            ${NOISE} ${HASH}
            vec2 place(vec2 p){ return (p-uRect.xy)/uRect.zw; } float deep(vec2 p){ return texture(uDepthMap,place(p)).r*2.; } vec4 wave(vec2 p){ vec4 v=texture(uWaves,place(p)); return ${open}; }
            // What hangs over the pond, seen in the mirror: sky, stars, lamp, leaves.
            vec3 sky(vec3 R){ float e=clamp(R.y,0.,1.); vec3 c=mix(uLow,uHigh,pow(e,.7)); vec2 q=R.xz/(R.y+.3); float cloud=smoothstep(.5,.85,fbm(q*1.4+vec2(uTime*.012,0.))); c=mix(c,uCloud,cloud*.45);
                if(uStars>.01){ vec2 s=floor(q*70.); c+=step(.996,hash(s))*(.55+.45*sin(uTime*1.7+hash(s+3.)*40.))*.9*(1.-cloud)*uStars; }
                float l=max(dot(R,uLamp),0.); c+=uLampColor*uLampPower*(pow(l,3000.)*1.5+pow(l,60.)*.1);
                float side=smoothstep(.18,.7,length(R.xz)), leaf=fbm(q*2.4+3.)+fbm(q*7.)*.25, crown=smoothstep(.5,.56,leaf+side*.45-.18)*side*uLeaves;
                return mix(c,vec3(.008,.025,.018)+vec3(.02,.05,.025)*vnoise(q*30.),crown); }
            void main(){ vec4 top=wave(vW.xz); vec3 n=normalize(vec3(-top.x,1.,-top.y)), V=normalize(cameraPosition-vW);
                // The ray enters the water (Snell) and goes down to the bottom.
                vec3 T=refract(-V,n,.75); float ty=max(-T.y,.25); vec3 B=vW+T*(deep(vW.xz)/ty); B=vW+T*(deep(B.xz)/ty);
                vec4 c4=uVP*vec4(vW+T*(-uFloor/ty),1.); vec3 below=texture(uBelow,clamp(c4.xy/c4.w*.5+.5,.001,.999)).rgb;
                vec4 low=wave(B.xz); below*=.6+low.b*uLight+low.a;
                // Red goes first: the deeper, the bluer.
                vec3 clear=exp(-vec3(.62,.19,.06)*length(B-vW)*uClear), body=below*clear+uDeep*(1.-clear);
                vec3 R=reflect(-V,n), mirror=sky(R); vec4 o=texture(uMirror,clamp(gl_FragCoord.xy/uScreen+n.xz*vec2(.08,-.08),.001,.999)); mirror=mix(mirror,o.rgb*.7,o.a*.85);
                float k=1.-max(dot(n,V),0.), k2=k*k, fresnel=clamp((.02+.98*k2*k2*k)*1.6+.03,0.,1.);
                vec3 c=mix(body,mirror,fresnel)+uLampColor*uLampPower*pow(max(dot(R,uLamp),0.),6000.)*1.4;
                frag=vec4(c,1.); }` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
    mesh.frustumCulled = false; mesh.renderOrder = -1;
    const rings = Array.from({ length: RINGS }, () => new THREE.Vector4());
    const sizes = new Map();

    /* The three pictures the water needs, kept for the last few frame sizes. */
    function sheets(width, height, rx, rz) {
        const key = [width, height, rx.toFixed(2), rz.toFixed(2)].join("|");
        let item = sizes.get(key);
        if (item) return item;
        if (sizes.size >= 3) { const [old, value] = sizes.entries().next().value; value.below.dispose(); value.mirror.dispose(); value.waves.dispose(); value.depth.dispose(); sizes.delete(old); }
        const cell = Math.max(0.021, Math.sqrt(4 * rx * rz / 620000));
        item = { below: sheet(width, height, { depthBuffer: true, samples: 0 }), mirror: sheet(width / 2, height / 2, { depthBuffer: true }), waves: sheet(rx * 2 / cell, rz * 2 / cell), depth: sheet(256, 256), fresh: true };
        sizes.set(key, item);
        return item;
    }
    return {
        mesh,
        light(light) {
            uniforms.uLamp.value.set(...light.dir); uniforms.uLampColor.value.set(...light.lamp); uniforms.uLampPower.value = light.lampPower; uniforms.uStars.value = light.stars;
            uniforms.uLow.value.set(...light.low); uniforms.uHigh.value.set(...light.high); uniforms.uCloud.value.set(...light.cloud); uniforms.uDeep.value.set(...light.deep); uniforms.uLeaves.value = 0.55 + 0.45 * light.stars; uniforms.uClear.value = 0.8 + 0.2 * light.stars;
        },
        /* rx, rz: half sizes of the water; list: ripples [x, z, age, force]. */
        prepare({ width, height, time, rx, rz, list, stir, glow, camera, below, mirror }) {
            const item = sheets(width, height, rx, rz), rect = uniforms.uRect.value.set(-rx, -rz, rx * 2, rz * 2);
            if (item.fresh) { kit.run(depthPass, { uRect: rect, uBasin: new THREE.Vector2(rx / 1.1, rz / 1.1) }, item.depth); item.fresh = false; }
            mesh.scale.set(rx * 2, 1, rz * 2);
            list.slice(0, RINGS).forEach((ring, i) => rings[i].set(...ring));
            kit.run(wavePass, { uRect: rect, uRings: rings, uCount: Math.min(RINGS, list.length), uTime: time, uStir: stir }, item.waves);
            below(item.below); mirror(item.mirror);
            uniforms.uBelow.value = item.below.texture; uniforms.uMirror.value = item.mirror.texture; uniforms.uWaves.value = item.waves.texture; uniforms.uDepthMap.value = item.depth.texture;
            uniforms.uScreen.value.set(width, height); uniforms.uTime.value = time; uniforms.uLight.value = glow;
            uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        },
        noise: noise.texture
    };
}
