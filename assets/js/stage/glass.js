/* A fogged window on a rainy night. Beyond it there is a real city: a 360°
 * photograph with its true brightness, already seen through a lens focused on
 * the glass, so that every light is a disc (scripts/pack_night.py). On the pane
 * there is real water (rain.js): each drop bends the light and shows the city
 * upside down. Words are drawn with a finger in the fog; the water pushed aside
 * stays in beads along the strokes and trickles down from the foot of letters. */
import { follow, stopsOf } from "./follow.js";
import { createRain, along, track, trickle } from "./rain.js";

const AHEAD = 5010 / 8192;                                                         // where the window looks, as a part of the panorama
const VIEW = [3700 / 8192, 1148 / 4096, 2600 / 8192, 1800 / 4096];                  // what the pictures of the lights cover
const EDGE = 0.371;                                                                // height of the field at the edge of a drop
const LONG = 13;                                                                   // seconds for a track to fog up again

const CITY = `uniform sampler2D uBase, uOne, uTwo; uniform vec3 uGain;
vec3 open(vec3 c){ c=pow(c,vec3(2.2)); return min(c/(2.*(1.004-c)),vec3(20.)); }
vec2 onto(vec2 a){ vec2 q=vec2(${AHEAD.toFixed(6)}+a.x/6.2831853,.5-a.y/3.1415927); q=(q-vec2(${VIEW[0].toFixed(6)},${VIEW[1].toFixed(6)}))/vec2(${VIEW[2].toFixed(6)},${VIEW[3].toFixed(6)}); return vec2(q.x,1.-q.y); }
vec3 city(vec2 uv){ return open(texture(uBase,uv).rgb)*uGain.x+open(texture(uOne,uv).rgb)*uGain.y+open(texture(uTwo,uv).rgb)*uGain.z; }`;

/* Water adds up as a smooth field: where it is high enough there is a drop, so neighbours join. */
const DROP_VS = `in vec4 aDrop; in vec3 aShape; out vec2 vAt; out vec3 vShape; out float vR; uniform float uPixel;
void main(){ vShape=aShape; float r=max(aDrop.z,uPixel*.55); vR=r; vAt=vec2(position.x*1.7,position.y>0.?1.7*(1.+aDrop.w):-1.7); gl_Position=projectionMatrix*viewMatrix*vec4(aDrop.xy+vAt*r,0.,1.); vShape.z=aDrop.w; }`;
const DROP_FS = `precision highp float; in vec2 vAt; in vec3 vShape; in float vR; out vec4 frag;
void main(){ vec2 q=vAt; if(q.y>0.){ float up=q.y/(1.+vShape.z); q.x*=1.+.55*vShape.z*up*step(.05,vShape.z)*.6; q.y=up; }
  float a=atan(q.y,q.x), m=1.+vShape.y*(.60*sin(2.*a+vShape.x)+.40*sin(3.*a+vShape.x*2.3)); float d=length(q)/(1.6*m), t=max(0.,1.-d*d); t*=t; frag=vec4(t,t*vR,0.,0.); }`;
const TRACK_VS = `in vec4 aLine; in vec2 aWide; out vec2 vAt; out float vLong, vClear; void main(){ vec2 d=aLine.zw-aLine.xy; float n=max(length(d),1e-5); d/=n; vec2 s=vec2(-d.y,d.x); vLong=n/aWide.x; vAt=vec2(position.x*1.3,(position.y*.5+.5)*(vLong+2.6)-1.3); vClear=aWide.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(aLine.xy+(s*vAt.x+d*vAt.y)*aWide.x,0.,1.); }`;
const TRACK_FS = `precision highp float; in vec2 vAt; in float vLong, vClear; out vec4 frag; void main(){ float d=length(vec2(vAt.x,vAt.y-clamp(vAt.y,0.,vLong))); frag=vec4(0.,0.,0.,vClear*(1.-smoothstep(.62,1.12,d))); }`;

const PANE_VS = `out vec3 vAt; void main(){ vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const PANE = `precision highp float; precision highp sampler2D; in vec3 vAt; out vec4 frag;
uniform sampler2D uAround, uMist, uWater, uOver, uFine, uMarks; uniform vec4 uRect; uniform vec3 uEye, uFog, uInk, uTint; uniform vec2 uSize; uniform float uTime, uTall, uClear, uLevel, uHit, uGlow, uExposure;
${CITY}
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .55*vnoise(p)+.29*vnoise(p*2.1+7.3)+.16*vnoise(p*4.3+1.7); }
vec4 mark(vec2 p, float lod){ vec2 q=(p-uRect.xy)/(uRect.zw-uRect.xy); if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) return vec4(0.); return textureLod(uMarks,q,lod); }
float height(vec2 f){ return f.x<${EDGE}?0.:f.y/f.x*.66*sqrt(min(1.,(f.x-${EDGE})/${(1 - EDGE).toFixed(3)})); }
void main(){
  vec2 p=vAt.xy, at=gl_FragCoord.xy/uSize; vec3 ray=normalize(vAt-uEye); vec2 look=vec2(atan(ray.x,-ray.z),asin(ray.y)); float e=1./uTall;

  /* What is wiped: letters, which fog up again in patches, and tracks of drops. */
  float shape=mark(p,0.).r, soft=mark(p,2.5).r, patch_=fbm(p*17.+3.)*.7+vnoise(p*90.)*.3;
  float word=smoothstep(.06,.52,shape-.42*patch_*smoothstep(1.,.35,mark(p,1.).g)*step(.001,shape));
  float way=texture(uWater,at).a; way=smoothstep(.05,.62,way-(.12+.34*patch_)*(1.-way)-.22*patch_*patch_);
  float dry=smoothstep(.02,.30,soft), clear=max(word,way);

  /* Water: what stands on the glass, the fine beads of the fog, and what has been pushed aside. */
  vec2 one=1./uSize, tile=p/.5; float room=(1.-uClear)*(1.-dry)*(1.-smoothstep(.0,.25,way)), much=.62+.75*fbm(p*3.1+11.); vec2 f[3]; vec2 step_[3]; step_[0]=vec2(0.); step_[1]=vec2(1.,0.); step_[2]=vec2(0.,1.);
  for(int i=0;i<3;i++){ vec2 o=step_[i]; f[i]=texture(uWater,at+o*one).rg*(1.-dry)+texture(uOver,at+o*one).rg+texture(uFine,tile+o*e/.5).rg*room*much; }
  float h=height(f[0]); vec2 slope=vec2(height(f[1])-h,height(f[2])-h)/e; slope/=1.+.28*length(slope);
  float w=max(fwidth(f[0].x)*.8,.02), body=smoothstep(${EDGE}-w,${EDGE}+w,f[0].x), rim=clamp((f[0].x-${EDGE})/${(1 - EDGE).toFixed(3)},0.,1.), r=f[0].y/max(f[0].x,1e-4);

  /* The city: sharp discs where the glass is clean, a milky glow through the fog. The
     colour of the fog and of the words are the chosen ones; the photograph lights them. */
  vec2 uv=onto(look); vec3 all=textureLod(uMist,vec2(.5,.52),9.).rgb*uTint; float mean=dot(all,vec3(.3,.55,.15))+1e-3;
  vec3 out_=city(uv)*uTint/mean, mist=texture(uMist,uv).rgb*uTint/mean; mist=max(mix(vec3(dot(mist,vec3(.3,.55,.15))),mist,1.45),0.); out_=out_/(1.+.16*out_); mist=mist/(1.+.10*mist);
  float grain=.5*vnoise(p*uTall*.55)+.5*h21(floor(p*uTall*.8)), streak=vnoise(vec2(p.x*46.+2.*vnoise(p*6.),p.y*2.6))*.6+.4*vnoise(vec2(p.x*120.,p.y*5.));
  float dense=(.80+.34*fbm(p*2.3+4.))*(.90+.16*streak)*(.90+.20*grain);
  vec3 fog=uFog*(.24+.72*mist)*dense*(.92+.20*uLevel)+.045*mist*mist*dense;
  float light_=clamp(dot(uInk,vec3(.3,.55,.15)),0.,1.);
  vec3 seen=uFog*.10+out_*mix(.085,.035,light_), drawn=mix(uInk*.55+min(out_,vec3(3.2))*.050,uInk*(.24+.36*min(out_,vec3(2.4))),smoothstep(.02,.45,light_))+uInk*.10*uHit*uGlow;
  // Whatever light is behind, a letter stays well apart from the fog around it.
  vec3 weigh=vec3(.3,.55,.15); float a_=dot(uFog*(.24+.72*mist),weigh), b_=max(dot(drawn,weigh),1e-3); drawn*=mix(min(1.,.42*a_/b_),max(1.,1.9*a_/b_),step(dot(uFog,weigh),light_));
  vec3 col=mix(fog,mix(seen,drawn,word),clear);
  // A film of water is left where the finger went, and light catches its edge.
  vec2 g=vec2(mark(p+vec2(e*1.5,0.),1.).r-mark(p-vec2(e*1.5,0.),1.).r,mark(p+vec2(0.,e*1.5),1.).r-mark(p-vec2(0.,e*1.5),1.).r); float lip=clamp(length(g)*1.5,0.,1.);
  col*=1.-.40*lip*clamp(.5+.8*dot(normalize(g+1e-5),vec2(.35,.93)),0.,1.); col+=fog*lip*.55*clamp(-dot(normalize(g+1e-5),vec2(.35,.93)),0.,1.);

  /* Each drop is a small thick lens: the city turns upside down in it. */
  if(body>0.){
    vec3 n=normalize(vec3(-slope,1.)); vec2 to=look+vec2(atan(slope.x*1.15),atan(slope.y*1.15)); float lod=clamp(log2(190.*e/max(r,e)),0.,6.);
    vec3 lens=open(textureLod(uAround,vec2(${AHEAD.toFixed(6)}+to.x/6.2831853,.5+clamp(to.y,-1.5,1.5)/3.1415927),lod).rgb)*uTint/mean; lens=lens/(1.+.22*lens)*(.15+.07*uGain.y);
    float turn=smoothstep(.02,.42,rim); vec3 water=(lens+uFog*.16)*mix(.16,1.2,turn);
    // The light of the room on its skin.
    water+=vec3(1.,.93,.84)*(.42*pow(max(dot(n,normalize(vec3(-.42,.62,.66))),0.),70.)+.05*pow(max(dot(n,normalize(vec3(.3,-.7,.6))),0.),9.))*smoothstep(1.5*e,5.*e,r);
    col=mix(col,water,body*mix(.55,1.,smoothstep(e,3.*e,r)));
  } else col*=1.-.20*smoothstep(${EDGE}*.45,${EDGE},f[0].x);                      // its small shadow on the fog
  col*=uExposure; col+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.006;
  if(uClear>.5){ float a=clamp(max(word*.94,body*.9),0.,1.); vec3 c=mix(uInk*(1.-.35*lip),vec3(1.)*(.55+.6*pow(max(slope.y*.5+.5,0.),2.)),body); frag=vec4(c*a,a); return; }
  frag=vec4(max(col,0.),1.);
}`;

export default async function glass(kit) {
    const { THREE, clamp, mix, smooth } = kit;
    const [base, one, two, around] = await Promise.all(["", "-one", "-two", "-around"].map(part => kit.picture("textures/night" + part + ".webp", { color: false })));
    around.wrapS = THREE.RepeatWrapping;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), color = new THREE.Color(), rest = new THREE.Color();
    const target = (w = 8, h = 8, extra) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
    const water = target(), over = target(), mists = [target(325, 225), target(325, 225, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })];

    /* Many small quads drawn at once: drops, or pieces of track. */
    const swarm = (most, names, vertexShader, fragmentShader, blending) => {
        const g = new THREE.InstancedBufferGeometry(), sets = names.map(([, size]) => new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage));
        g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
        names.forEach(([name], i) => g.setAttribute(name, sets[i]));
        const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uPixel: { value: 0 } }, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
        mesh.frustumCulled = false; let count = 0;
        const place = new THREE.Scene(); place.add(mesh);
        return { place, mesh, start() { count = 0; }, add(...values) { if (count >= most) return; let k = 0; sets.forEach(set => { for (let i = 0; i < set.itemSize; i++) set.array[count * set.itemSize + i] = values[k++]; }); count++; },
            end(pixel) { g.instanceCount = count; mesh.visible = count > 0; mesh.material.uniforms.uPixel.value = pixel; for (const set of sets) { set.clearUpdateRanges(); set.addUpdateRange(0, count * set.itemSize); set.needsUpdate = true; } } };
    };
    const DROP = [["aDrop", 4], ["aShape", 3]], drops = swarm(9000, DROP, DROP_VS, DROP_FS), pushed = swarm(4000, DROP, DROP_VS, DROP_FS), tracks = swarm(6000, [["aLine", 4], ["aWide", 2]], TRACK_VS, TRACK_FS);

    /* The finest beads of the fog: a tile made once. */
    const fine = target(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    {
        const next = kit.dice(5), flat = new THREE.OrthographicCamera(0, 0.5, 0.5, 0, -1, 1), put = [];
        for (let i = 0; i < 9000 && put.length < 2300; i++) {
            const x = next(0, 0.5), y = next(0, 0.5), r = 0.00085 * Math.pow(next(0.03, 1), -0.42);
            if (put.some(([a, b, c]) => { const dx = Math.abs(a - x), dy = Math.abs(b - y); return Math.hypot(Math.min(dx, 0.5 - dx), Math.min(dy, 0.5 - dy)) < (c + r) * 1.25; })) continue;
            put.push([x, y, r]);
        }
        drops.start(); for (const [x, y, r] of put) { const s = next(0, 6.28); for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) if (x + i > -0.01 && x + i < 0.51 && y + j > -0.01 && y + j < 0.51) drops.add(x + i, y + j, r, 0, s, 0.12, 0); }
        drops.end(0); flat.updateMatrixWorld();
        const before = kit.renderer.autoClear; kit.renderer.resetState(); kit.renderer.setClearColor(0, 0); kit.renderer.setRenderTarget(fine); kit.renderer.clear(); kit.renderer.render(drops.place, flat); kit.renderer.setRenderTarget(null); kit.renderer.autoClear = before; kit.renderer.resetState();
    }

    const lights = { uBase: base, uOne: one, uTwo: two, uGain: new THREE.Vector3(1, 1, 1) };
    const gather = kit.pass(CITY + ` void main(){ frag=vec4(min(city(vUv),vec3(3.)),1.); }`, lights);
    const spread = kit.pass(`uniform sampler2D uTex; uniform vec2 uWay; void main(){ vec3 s=vec3(0.); float a=0.; for(int i=-14;i<=14;i++){ float x=float(i), w=.7*exp(-x*x/36.)+.3*exp(-x*x/140.); s+=texture(uTex,vUv+uWay*x).rgb*w; a+=w; } frag=vec4(s/a,1.); }`, { uTex: null, uWay: null });

    const sheet = document.createElement("canvas"), pen = sheet.getContext("2d"), marks = new THREE.CanvasTexture(sheet);
    marks.generateMipmaps = true; marks.minFilter = THREE.LinearMipmapLinearFilter; marks.colorSpace = THREE.NoColorSpace;
    const uniforms = Object.fromEntries(Object.entries({ ...lights, uAround: around, uMist: mists[1].texture, uWater: water.texture, uOver: over.texture, uFine: fine.texture, uMarks: marks, uRect: new THREE.Vector4(), uEye: camera.position, uFog: new THREE.Color(), uInk: new THREE.Color(),
        uTint: new THREE.Color(), uSize: new THREE.Vector2(), uTime: 0, uTall: 1, uClear: 0, uLevel: 0, uHit: 0, uGlow: 1, uExposure: 1 }).map(([k, value]) => [k, { value }]));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: PANE_VS, fragmentShader: PANE }));
    scene.add(pane);

    const skies = new Map(), written = new Map();
    const remember = (map, key, most, make) => { if (!map.has(key)) { if (map.size >= most) map.delete(map.keys().next().value); map.set(key, make()); } return map.get(key); };
    /* Where a letter's edge is, and which way it faces: read from a small drawing of the word. */
    const probe = document.createElement("canvas"), scan = probe.getContext("2d", { willReadFrequently: true });
    function edges(text, css, bold, seed) {
        const S = 72, next = kit.dice(seed); scan.font = css.replace("{size}", S); const w = Math.ceil(scan.measureText(text).width + S), h = S * 2; probe.width = w; probe.height = h;
        scan.font = css.replace("{size}", S); scan.fillStyle = scan.strokeStyle = "#fff"; scan.lineWidth = S * bold; scan.lineJoin = scan.lineCap = "round"; scan.fillText(text, S / 2, S * 1.3); scan.strokeText(text, S / 2, S * 1.3);
        const data = scan.getImageData(0, 0, w, h).data, a = (x, y) => data[(y * w + x) * 4 + 3], found = [];
        for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (a(x, y) > 127 && (a(x - 1, y) <= 127 || a(x + 1, y) <= 127 || a(x, y - 1) <= 127 || a(x, y + 1) <= 127)) {
            const gx = a(x - 2, y) - a(x + 2, y), gy = a(x, y + 2) - a(x, y - 2), n = Math.hypot(gx, gy) || 1;
            found.push([(x - S / 2) / S, (S * 1.3 - y) / S, gx / n, gy / n]);
        }
        const beads = [], feet = [];
        for (const [x, y, nx, ny] of found) {
            // Gravity gathers the water on the lower edges.
            if (next() < 0.05 + 0.13 * clamp(-ny)) { const r = 0.0072 * Math.pow(next(0.05, 1), -0.42) * (0.75 + 0.6 * clamp(-ny)); beads.push([x + nx * r * next(0.2, 1.1), y + ny * r * next(0.2, 1.1), r, next(0, 6.28)]); }
            if (ny < -0.9) feet.push([x, y]);
        }
        const drips = []; for (let i = 0, n = Math.min(4, 1 + text.length * 0.4); i < n && feet.length; i++) { const spot = feet[Math.floor(next(0, feet.length))]; if (!drips.some(d => Math.abs(d[0] - spot[0]) < 0.25)) drips.push([...spot, next(0.35, 2.2), next(0.0062, 0.0092), Math.floor(next(1, 1e6))]); }
        return { beads, drips };
    }

    return { faces: ["hand"], frame(f) {
        const { time, signal: s, options: o, aspect, width, height } = f, cam = o.camera, tall = aspect < 0.87, wide = aspect > 1.15;
        const set = values => { for (const [name, value] of Object.entries(values)) uniforms[name].value = value; };
        const tint = (hex, from, into, power) => { color.set(hex); rest.set(from); return into.setRGB(...["r", "g", "b"].map(k => Math.pow(clamp((color[k] + 0.02) / (rest[k] + 0.02), 0.05, 5), power))); };
        // The colours of the photograph are the reference: the chosen ones lean away from them.
        tint(o.accent, "#ffb35c", uniforms.uTint.value, 0.5); uniforms.uInk.value.set(o.ink);
        color.set(o.bg); uniforms.uFog.value.setRGB(color.r + 0.012, color.g + 0.013, color.b + 0.015);

        /* ------------------------------------------------------------ light */
        const turn = (a, b) => 1 + 0.16 * Math.sin(time * a + b) * Math.sin(time * a * 0.43 + b * 2);
        lights.uGain.set(0.92 + 0.22 * s.level, (0.50 + 1.15 * s.bass) * turn(1.7, 1), (0.50 + 0.75 * s.high + 0.45 * s.mid) * turn(2.3, 4)); uniforms.uGain.value = lights.uGain;
        kit.run(gather, { uGain: lights.uGain }, mists[0]);
        for (const [k, d] of [[1.0, 0], [1.3, 1], [0.7, 0]]) { kit.run(spread, { uTex: mists[d].texture, uWay: new THREE.Vector2(k / 325, 0) }, mists[1 - d]); kit.run(spread, { uTex: mists[1 - d].texture, uWay: new THREE.Vector2(0, k / 225) }, mists[d]); }
        kit.run(spread, { uTex: mists[0].texture, uWay: new THREE.Vector2(1 / 325, 0) }, mists[1]);

        /* ----------------------------------------------------------- camera */
        const font = f.font("hand"), BOLD = 0.022, box = { width: aspect * (tall ? 0.80 : wide ? 0.62 : 0.76), height: tall ? 0.42 : 0.58, max: tall ? 0.150 : wide ? 0.25 : 0.21 }, mid = 0.03 + o.offsetY;
        const measure = word => { pen.font = font.css.replace("{size}", 100); return pen.measureText(font.upper ? word.text.toLocaleUpperCase() : word.text).width / 100; };
        const places = new Map(), layout = cue => { if (!places.has(cue)) places.set(cue, f.layout(cue.words, measure, box)); return places.get(cue); };
        const field = 46, away = 0.5 / Math.tan(field * Math.PI / 360), drift = [Math.sin(time * 0.31) * 0.050 + Math.sin(s.flow * 0.4) * 0.030, Math.cos(time * 0.27) * 0.034];
        const [lx, ly, near] = follow(stopsOf(f.cues, f.current, (word, cue, i) => { const item = layout(cue).items[i]; return [item.x, mid + item.y, 1]; }, [0, 0, 0], { back: 1.8, stay: 0.6 }), time, 0.24);
        kit.aim(camera, f, [(lx * 1.05 + drift[0]) * cam, (ly * 0.75 + drift[1]) * cam, away - (0.10 * near + 0.030 * s.hit) * cam], [lx * 0.42 * cam, ly * 0.40 * cam + 0.015, 0],
            { field: aspect >= 1 ? field : 2 * Math.atan(Math.tan(field * Math.PI / 360) * aspect) * 180 / Math.PI, roll: lx * 0.22 * cam, near: 0.05, far: 20 });

        /* --------------------------------------------------- finger and fog */
        const PIX = Math.min(1500, height * 1.1), rect = [-aspect * 0.5 - 0.02, mid - box.height / 2 - 0.12, aspect * 0.5 + 0.02, mid + box.height / 2 + 0.12], w = Math.round((rect[2] - rect[0]) * PIX), h = Math.round((rect[3] - rect[1]) * PIX);
        if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; marks.dispose(); }
        pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = "source-over"; pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h); pen.lineJoin = pen.lineCap = "round"; pen.textAlign = "left"; pen.textBaseline = "alphabetic";
        pushed.start(); tracks.start(); drops.start();
        for (let c = Math.max(0, f.current - 1); c <= f.current; c++) {
            const cue = f.cues[c], next = f.cues[c + 1], leave = next ? Math.min(cue.end + 0.9, next.start - 0.1) : cue.end + 1.2;
            const back = clamp((time - leave) / (next ? 0.55 : 2.2)), stay = 1 - back; if (!stay) continue;
            layout(cue).items.forEach((item, i) => {
                const text = font.upper ? item.word.text.toLocaleUpperCase() : item.word.text, long = measure(item.word), size = item.size, quick = clamp((item.word.end - item.word.start) * 0.85, 0.12, 0.7), p = clamp((time - item.word.start + 0.06) / quick);
                if (p <= 0) return;
                const x0 = item.x - long * size / 2, y0 = mid + item.y - size * 0.30 + (f.noise("up" + c, i) - 0.5) * size * 0.07, lean = (f.noise("lean" + c, i) - 0.5) * 0.06, seen = smooth(p) * (long + 0.40) - 0.20;
                pen.save(); pen.translate((x0 - rect[0]) * PIX, (rect[3] - y0) * PIX); pen.rotate(-lean); pen.scale(size * PIX / 100, size * PIX / 100);
                // A fingertip leaves a round, slanted end, not a straight cut.
                const tip = seen * 100; pen.beginPath(); pen.moveTo(-60, -190); pen.lineTo(tip + 14, -190); pen.quadraticCurveTo(tip + 16, -40, tip - 14, 90); pen.lineTo(-60, 90); pen.closePath(); pen.clip();
                // Red is the wiped shape; green says how fresh it still is.
                pen.fillStyle = pen.strokeStyle = `rgb(${Math.round(255 * Math.min(1, stay * 1.25))},${Math.round(255 * stay)},0)`; pen.font = font.css.replace("{size}", 100); pen.lineWidth = BOLD * 100; pen.fillText(text, 0, 0); pen.strokeText(text, 0, 0);
                pen.restore();
                const css = font.css, detail = remember(written, css + "|" + BOLD + "|" + text + "|" + i, 400, () => edges(text, css, BOLD, 17 + i * 31 + text.length * 7)), k = size / 0.15, cs = Math.cos(lean), sn = Math.sin(lean);
                const at = (x, y) => [x0 + (x * cs - y * sn) * size, y0 + (x * sn + y * cs) * size];
                for (const [x, y, r, seed] of detail.beads) if (x < seen) { const [bx, by] = at(x, y); pushed.add(bx, by, r * 0.15 * Math.min(1.2, Math.max(0.6, k)) * clamp((seen - x) * 6) * Math.sqrt(stay), 0, seed, 0.16, 0); }
                for (const [x, y, wait, r, seed] of detail.drips) {
                    const from = item.word.start + quick * clamp(x / long) + wait, age = time - from; if (age <= 0) continue;
                    const [dx, dy] = at(x, y), run = remember(written, "drip|" + seed + "|" + dx.toFixed(4) + "|" + dy.toFixed(4) + "|" + r, 400, () => trickle(dx, dy, r, 0, kit.dice, seed)), [hx, hy, hr, v] = along(run, age);
                    pushed.add(hx, hy, hr * 0.86 * Math.min(1, age * 5) * Math.sqrt(stay), Math.min(1.1, v * 3.4), run.seed, 0.08, 0);
                    track(run, age, LONG, (ax, ay, bx, by, wide_, old) => tracks.add(ax, ay, bx, by, wide_ * 0.62 * (1 - 0.4 * old / LONG), (1 - smooth(old / LONG)) * stay));
                }
            });
        }
        marks.needsUpdate = true;

        /* ------------------------------------------------------------- rain */
        const X = Math.round((aspect / 2 + 0.30) * 20) / 20, rain = remember(skies, X, 3, () => createRain(X, 0.80, kit.dice)); rain.until(Math.max(0, time));
        if (!f.transparent) for (const d of rain.still) if (d.born < time && d.dead > time) { const r = rain.size(d, time); if (r > 0.0004) drops.add(d.x, d.y, r, 0.10 + r * 9, d.seed, Math.min(0.16, 0.03 + r * 12), 0); }
        if (!f.transparent) for (const run of rain.runs) {
            if (run.born > time || run.born + run.path.length / 4 / 30 < time - LONG) continue;
            if (run.dead > time) { const [x, y, r, v] = along(run, time); pushed.add(x, y, r, Math.min(1.3, 0.18 + v * 2.6), run.seed, 0.07, 0); }
            track(run, time, LONG, (ax, ay, bx, by, wide_, old) => tracks.add(ax, ay, bx, by, wide_ * 0.80 * (1 - 0.45 * old / LONG), 1 - smooth(old / LONG)));
        }
        for (const all of [drops, pushed, tracks]) all.end(1 / height);
        if (water.width !== width || water.height !== height) { water.setSize(width, height); over.setSize(width, height); }
        const r = kit.renderer, auto = r.autoClear; r.setClearColor(0, 0); r.autoClear = false;
        r.setRenderTarget(water); r.clear(); r.render(drops.place, camera); r.render(tracks.place, camera);
        r.setRenderTarget(over); r.clear(); r.render(pushed.place, camera); r.autoClear = auto; r.setClearColor(0, f.transparent ? 0 : 1);

        uniforms.uRect.value.set(...rect); uniforms.uSize.value.set(width, height);
        set({ uTime: time, uTall: height, uClear: f.transparent ? 1 : 0, uLevel: s.level, uHit: s.hit, uGlow: o.glow, uExposure: 1.0 });
        return { scene, camera, back: 0x000000, shade: 0, look: { film: 1.0, bloom: 0.16, vignette: 0.30, shift: 0, cut: 1.1 } };
    } };
}
