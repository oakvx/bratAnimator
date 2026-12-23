/* The gulf at sunset: a volcano, a small boat, words floating on the waves.
 * Same rules as the other scenes: nothing is remembered between frames. */
(function (root) {
    "use strict";
    const Engine = root.BratScene3D || (typeof require === "function" ? require("./scene3d.js") : null);
    if (!Engine) return;
    const TAU = Math.PI * 2;
    const DARK = [0.012, 0.01, 0.012];
    const entry = (cue, longest) => Math.min(longest, Math.max(0.08, (cue.end - cue.start) * 0.7));

    // Matte lighting for props: one warm lamp, one cool fill, optional glow.
    const PROP_VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; uniform mat4 uVP, uModel; out vec3 vPos, vNormal, vObj;
        void main(){ vec4 w=uModel*vec4(aPos,1.); vPos=w.xyz; vObj=aPos; vNormal=mat3(transpose(inverse(uModel)))*aNormal; gl_Position=uVP*w; }`;
    const PROP_FS = `in vec3 vPos, vNormal, vObj; out vec4 frag; uniform vec3 uColor, uLamp, uLampColor, uFill; uniform float uEmit, uGloss;
        void main(){ vec3 n=normalize(vNormal), v=normalize(uCam-vPos), l=uLamp-vPos; if(dot(n,v)<0.) n=-n; float d2=dot(l,l); l/=sqrt(d2); vec3 r=reflect(-v,n);
          vec3 light=uLampColor*(max(dot(n,l),0.)*.9+.1)/(.4+d2*.12)+uFill*(.6+.4*n.y);
          vec3 c=uColor*light+uLampColor*pow(max(dot(r,l),0.),40.)*uGloss/(.4+d2*.12)+studio(r)*uGloss*.10*(.2+pow(1.-max(dot(n,v),0.),3.)); frag=vec4(c+uColor*uEmit,1.); }`;
    // y-axis cylinder, radius 1, height 1, closed.
    const cylinder = (g, sides = 40, top = 1) => g.shape("cylinder" + sides + ":" + top, () => {
        const out = [];
        for (let i = 0; i < sides; i++) {
            const a = i / sides * TAU, b = (i + 1) / sides * TAU;
            const p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], n = t => [Math.cos(t), 0, Math.sin(t)];
            for (const [t, r, y] of [[a, 1, 0], [b, 1, 0], [b, top, 1], [a, 1, 0], [b, top, 1], [a, top, 1]]) out.push(...p(t, r, y), ...n(t));
            out.push(0, 1, 0, 0, 1, 0, ...p(a, top, 1), 0, 1, 0, ...p(b, top, 1), 0, 1, 0, 0, 0, 0, 0, -1, 0, ...p(b, 1, 0), 0, -1, 0, ...p(a, 1, 0), 0, -1, 0);
        }
        return g.mesh(new Float32Array(out), [[0, 3], [1, 3]]);
    });
    // A rod between two points.
    function between(g, from, to, radius) {
        const { M, V } = g, axis = V.sub(to, from), length = Math.hypot(...axis), y = axis.map(v => v / length);
        const x = V.unit(V.cross(Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y)), z = V.cross(x, y);
        return new Float32Array([...x.map(v => v * radius), 0, ...axis, 0, ...z.map(v => v * radius), 0, ...from, 1]);
    }
    const props = (g, light) => (mesh, model, color, { emit = 0, gloss = 0.3 } = {}) => {
        g.use("prop", PROP_VS, PROP_FS, { ...light, uModel: model, uColor: color, uEmit: emit, uGloss: gloss });
        g.draw(mesh);
    };

    /* -------------------------------------------------------------- gulf --
       The sun goes down behind a volcano. The boat rides the same waves the
       water is drawn with, and the words float on them. */
    const SEA = `vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 low=mix(uAccent,vec3(1.,.62,.30),.35)*1.15, high=uBg;
          vec3 mid=mix(uAccent,uBg,.42)*vec3(1.05,.72,1.18); vec3 c=mix(low,mid,smoothstep(0.,.20,y)); c=mix(c,high*1.25,smoothstep(.10,.58,y));
          float a=d.x/max(-d.z,.2); vec2 s=vec2(a-uSun.x,d.y-uSun.y); float r=length(s); c+=vec3(1.,.72,.38)*(exp(-r*5.5)*.75+.22*exp(-r*1.8))*(1.+.35*uBass);
          vec2 q=vec2(a*1.5+uTime*.006,d.y*9.); float cloud=smoothstep(.48,.8,fbm(q+fbm(q*1.7+3.)*.6))*smoothstep(.02,.12,d.y)*smoothstep(.75,.25,d.y); c=mix(c,mix(low*1.15,uAccent*.55+uBg*.3,smoothstep(.05,.3,d.y)),cloud*.62); return c; }
        vec3 wave(vec2 p){ float h=0.; vec2 g=vec2(0.); float a=.085*uSwell, k=.55, w=.62; vec2 dir=vec2(.86,.5); for(int i=0;i<6;i++){ float f=dot(p,dir)*k+uSeaTime*w; h+=a*sin(f); g+=a*k*cos(f)*dir; a*=.60; k*=1.72; w*=1.29; dir=mat2(.28,.96,-.96,.28)*dir; } return vec3(h,g); }`;
    // The same six waves on the CPU, for whatever floats.
    function waveAt(x, z, swell, clock) {
        let h = 0, gx = 0, gz = 0, a = 0.085 * swell, k = 0.55, w = 0.62, dx = 0.86, dz = 0.5;
        for (let i = 0; i < 6; i++) {
            const f = (x * dx + z * dz) * k + clock * w;
            h += a * Math.sin(f); gx += a * k * Math.cos(f) * dx; gz += a * k * Math.cos(f) * dz;
            a *= 0.6; k *= 1.72; w *= 1.29; [dx, dz] = [0.28 * dx - 0.96 * dz, 0.96 * dx + 0.28 * dz];
        }
        return [h, gx, gz];
    }
    const HULL = g => g.shape("hull", () => {
        const out = [], long = 22, round = 10, at = (u, v) => {
            const t = u * 2 - 1, taper = Math.pow(1 - Math.pow(Math.abs(t), 2.6), 0.62), a = (v - 0.5) * Math.PI;
            return [t * 1.25, Math.pow(Math.abs(t), 2.4) * 0.27 + 0.26 - Math.cos(a) * 0.36 * (0.45 + 0.55 * taper), Math.sin(a) * 0.42 * taper];
        };
        const quad = (a, b, c, d, flip) => { const e = [b, c].map(p => p.map((v, i) => v - a[i])); let n = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l * flip); for (const p of [a, b, c, a, c, d]) out.push(...p, ...n); };
        for (let i = 0; i < long; i++) for (let j = 0; j < round; j++) quad(at(i / long, j / round), at((i + 1) / long, j / round), at((i + 1) / long, (j + 1) / round), at(i / long, (j + 1) / round), 1);
        return g.mesh(new Float32Array(out), [[0, 3], [1, 3]]);
    });
    Engine.register("gulf", g => {
        const { M, ease, mix, clamp, signal: s, options: o, colors, time, noise } = g;
        const cam = o.camera, tall = g.aspect < 0.9, swell = 0.75 + 0.95 * s.bass * 0.5 + 0.25 * s.level, clock = time * 1.15 + s.flow * 0.35;
        const rest = [0, 1.55, 6.2], look = [0, tall ? 1.35 : 1.2, -4];
        const eye = [Math.sin(time * 0.12) * 0.8 * cam, rest[1] + Math.sin(time * 0.35) * 0.1 * cam, rest[2]], roll = Math.sin(time * 0.31) * 0.018 * cam;
        const sun = [tall ? -0.1 : -0.17, 0.05 - 0.035 * Math.min(1, time / 240)];
        const sea = { uSwell: swell, uSeaTime: clock, uSun: sun };
        const scenery = { uLamp: [-9, 3.4, -26], uLampColor: g.V.mix(colors.accent, [1, 0.6, 0.3], 0.5).map(v => v * 95), uFill: g.V.mix(colors.bg, colors.accent, 0.35).map(v => v * 0.75) };
        const prop = props(g, scenery);
        const DIST = 4.6, frame = g.view(DIST);
        const spot = g.place(g.V.mix(rest, eye, 0.7), look, DIST, 0, (tall ? -0.12 : -0.17) - o.offsetY);
        const cues = g.near(0, 0.42);

        const floaters = mirror => {
            g.camera(eye, look, { roll, mirror, near: 0.15, far: 120 });
            // Boat: hull, thwarts, mast with a lantern, a sleepy fisherman's hat.
            const bx = tall ? 0.95 : g.aspect > 1.2 ? 3.6 : 2.0, bz = tall ? -2.6 : -3.4, [h, gx, gz] = waveAt(bx, bz, swell, clock);
            const boat = M.chain(M.translate(bx + Math.sin(time * 0.1) * 0.25, h - 0.05, bz), M.rotateY(0.42 + Math.sin(time * 0.17) * 0.12), M.rotateZ(gx * 1.3), M.rotateX(-gz * 1.6), M.scale(tall ? 0.85 : 1.05));
            prop(HULL(g), boat, g.V.mix(colors.accent, [0.02, 0.09, 0.22], 0.86), { gloss: 0.5 });
            prop(HULL(g), M.chain(boat, M.translate(0, 0.045, 0), M.scale(0.93, 0.93, 0.9)), [0.42, 0.2, 0.09]);
            for (const x of [-0.5, 0.05, 0.6]) prop(g.cube(), M.chain(boat, M.translate(x, 0.24, 0), M.scale(0.16, 0.035, 0.66)), [0.5, 0.26, 0.12]);
            prop(cylinder(g, 10), M.chain(boat, M.translate(0.42, 0.18, 0), M.scale(0.022, 1.05, 0.022)), [0.3, 0.15, 0.07]);
            const swing = M.chain(boat, M.translate(0.42, 1.2, 0), M.rotateZ(-gx * 2 + Math.sin(time * 1.7) * 0.08), M.translate(0.1, -0.13, 0));
            prop(g.sphere(12), M.chain(swing, M.scale(0.065, 0.085, 0.065)), [1, 0.7, 0.3], { emit: (1.6 + 2.4 * s.level) * o.glow });
            prop(cylinder(g, 10), M.chain(swing, M.translate(0, 0.075, 0), M.scale(0.05, 0.03, 0.05)), [0.05, 0.03, 0.03]);
            const oar = Math.sin(time * 0.9) * 0.12;
            for (const side of [-1, 1]) prop(cylinder(g, 8), M.chain(boat, between(g, [-0.2, 0.32, side * 0.36], [-0.55 + oar, 0.02, side * 1.05], 0.018)), [0.46, 0.25, 0.12]);

            for (const cue of cues) {
                const out = clamp((time - cue.leave) / Math.min(0.42, cue.room));
                const place = g.layout(cue, "serif", { width: frame.width * (tall ? 0.86 : 0.74), height: frame.height * (tall ? 0.22 : 0.3), max: frame.short * 0.30 });
                place.items.forEach((item, index) => {
                    const age = time - item.word.start;
                    if (age < 0) return;
                    const p = age / entry(cue, 0.9), up = ease.out(p), [wh, wx] = waveAt(spot[0] + item.x, spot[2], swell, clock);
                    const y = spot[1] + item.y + wh * 0.8 - (1 - up) * 0.8 * item.size - ease.in(out) * 1.5;
                    g.word(item.word.text, "serif", M.chain(M.translate(spot[0] + item.x, y, spot[2] - (1 - up) * 0.4), M.rotateZ(wx * 0.7 + (1 - up) * 0.18 * (index % 2 ? 1 : -1)), M.rotateX(-0.04 + Math.sin(time * 0.8 + index) * 0.05), M.rotateY(Math.sin(time * 0.5 + index * 0.9) * 0.10 * (0.3 + cam)), M.scale(item.size * (1 + s.hit * 0.012))),
                        { color: colors.ink, side: g.V.mix(colors.ink, colors.accent, 0.55), emit: 0.12, sideEmit: 0.2, depth: 0.16, bevel: 0.8, floor: mirror ? 0 : -0.35, fog: mirror ? 0.35 : 0, fogColor: g.V.mix(colors.accent, colors.bg, 0.5) });
                });
            }
        };
        const full = !g.transparent;
        if (full) {
            // Sky, coast and volcano share one picture; lava breathes with the bass.
            g.camera(eye, look, { roll, near: 0.15, far: 120 });
            const forward = g.V.unit(g.V.sub(look, eye)), right = g.V.unit(g.V.cross(forward, [Math.sin(roll), Math.cos(roll), 0])), up = g.V.cross(right, forward), span = g.view(1);
            g.backdrop("gulf-sky", `in vec2 vUv; out vec4 frag; uniform vec3 uF, uR, uU; uniform vec2 uSun, uSpan; uniform float uSwell, uSeaTime; ${SEA}
                float ridge(float x){ float v=.200*exp(-pow(abs(x-.20)*3.6,1.3))+.085*exp(-pow(abs(x-.52)*4.6,1.5)); v-=.034*exp(-pow((x-.20)*19.,2.)); return v+.012*fbm(vec2(x*16.,3.))+.016+.018*smoothstep(.2,1.4,abs(x)); }
                void main(){ vec3 d=normalize(uF+uR*(vUv.x-.5)*uSpan.x+uU*(vUv.y-.5)*uSpan.y); vec3 c=sky(d); float a=d.x/max(-d.z,.2), y=d.y;
                  float r=length(vec2(a,y)-uSun); c=mix(c,vec3(1.,.80,.46)*1.9,smoothstep(.062,.058,r)*smoothstep(-.02,.004,y));
                  for(int i=0;i<3;i++){ float k=float(i); float seed=floor(uTime*.03+k*.37); vec2 b=vec2(fract(uTime*.03+k*.37)*2.6-1.3,.26+.09*k+.03*sin(uTime*.5+k*2.)); vec2 q=(vec2(a,y)-b)/(.020-.003*k); q.x*=k==1.?-1.:1.; float flap=.45+.75*sin(uTime*(5.+k)+k*2.); float w=abs(q.x); float line=abs(q.y-flap*(w-.55*w*w)); c=mix(c,uBg*.12,smoothstep(.16,.05,line)*step(w,1.)); }
                  float h=ridge(a); float smoke=smoothstep(.3,.75,fbm(vec2((a-.20-(y-.2)*.35)*7.-uTime*.03,(y-uTime*.02)*8.)))*exp(-pow((a-.20-(y-.2)*.35)/(.03+max(y-.19,0.)*.35),2.))*smoothstep(.18,.23,y)*smoothstep(.62,.25,y); c=mix(c,uBg*.55+uAccent*.22,smoke*.75); c+=mix(uAccent,vec3(1.,.25,.05),.6)*.9*exp(-length((vec2(a-.20,y-.205))*vec2(14.,22.)))*(.15+uBass)*uGlow;
                  if(y<.0) c=uBg*.20+uAccent*.03; else if(y<h){ vec3 land=mix(uBg*.26,mix(uAccent,uBg,.55)*.55,smoothstep(.0,.22,y)); land+=uAccent*.10*fbm(vec2(a*20.,y*50.)); float lava=exp(-pow((a-.20-.02*sin(y*60.))*70.,2.))*smoothstep(.03,.19,y); land+=vec3(1.,.28,.05)*lava*(.25+1.1*uBass)*uGlow;
                    vec2 cell=vec2(floor(a*130.),floor(y*150.)); float on=step(.80,h21(cell))*smoothstep(.055,.012,y); vec2 f=fract(vec2(a*130.,y*150.))-.5-.6*(vec2(h21(cell+3.),h21(cell+9.))-.5); land+=mix(vec3(1.,.66,.28),vec3(1.,.90,.70),h21(cell+17.))*(.35+.9*h21(cell+5.))*on*exp(-dot(f,f)*26.)*(.5+.9*uHigh+.5*sin(uTime*2.+h21(cell)*60.)); c=land; }
                  frag=vec4(c,1.); }`, { ...sea, uF: forward, uR: right, uU: up, uSpan: [span.width, span.height] });
        }
        g.gl.clear(g.gl.DEPTH_BUFFER_BIT);
        if (full) floaters(true);
        g.camera(eye, look, { roll, near: 0.15, far: 120 });
        if (full) {
            g.state({ blend: "over", write: true });
            const water = g.shape("sea", () => {
                const out = [], columns = 90, rows = 110;
                const at = (i, j) => { const t = j / rows, z = 5.6 - 62 * Math.pow(t, 2.1), half = 3.5 + (6 - z) * 1.25; return [(i / columns * 2 - 1) * half, z]; };
                for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) out.push(...at(i + a, j + b));
                return g.mesh(new Float32Array(out), [[0, 2]]);
            });
            g.use("sea", `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform float uSwell, uSeaTime; uniform vec2 uSun; out vec3 vPos; ${SEA} void main(){ vec3 w=wave(aPos); vPos=vec3(aPos.x,w.x*smoothstep(-50.,-20.,aPos.y),aPos.y); gl_Position=uVP*vec4(vPos,1.); }`,
                `in vec3 vPos; out vec4 frag; uniform float uSwell, uSeaTime; uniform vec2 uSun; ${SEA}
                void main(){ vec3 w=wave(vPos.xz); float far=length(uCam-vPos); vec2 rip=(vec2(vnoise(vPos.xz*vec2(5.,9.)+uTime*vec2(.6,.9)),vnoise(vPos.xz*vec2(6.,10.)-uTime*vec2(.5,.8)+9.))-.5)*(.16+.26*uHigh)*smoothstep(38.,2.,far); vec3 n=normalize(vec3(-w.y-rip.x,1.,-w.z-rip.y)); vec3 v=normalize(uCam-vPos), r=reflect(-v,n); r.y=abs(r.y);
                  float f=.03+.97*pow(1.-max(dot(n,v),0.),4.2); vec3 deep=mix(uBg*.42,uAccent*.18,.25)+uBg*.35*max(w.x*4.,0.); vec3 c=mix(deep,sky(r),f); vec2 s=vec2(r.x/max(-r.z,.2),r.y)-uSun; c+=vec3(1.,.66,.32)*exp(-dot(s,s)*vec2(90.).x)*1.7*(.5+.8*uHigh+.5*uLevel); float foam=smoothstep(.72,.95,vnoise(vPos.xz*3.+uTime*.3)*(.5+w.x*5.)); c+=vec3(.9)*foam*.10;
                  float a=mix(.62,1.,clamp(f*1.3+smoothstep(6.,30.,far)*.8,0.,1.)); frag=vec4(c*a,a); }`, sea);
            g.draw(water);
            g.state();
        }
        floaters(false);
        return { bloom: 0.30 + 0.1 * s.bass, shift: 0.02, vignette: 0.42, cut: 1.0 };
    });
})(typeof globalThis !== "undefined" ? globalThis : window);
