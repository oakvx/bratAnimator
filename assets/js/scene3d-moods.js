/* Five more moods for the 3D video types, each one a place:
 *   gulf    sunset over the sea, a volcano and a small boat  (songwriters, blues)
 *   vinyl   a warm room, a record player, rain on the window (soul, jazz, lo-fi)
 *   silk    satin folds and polished lettering               (pop, r&b)
 *   cellar  a rehearsal cellar, amps, crowd, paper cut-outs  (punk, rock)
 *   drive   a night drive in the rain under neon signs       (trap, rap)
 * Same rules as the other scenes: nothing is remembered between frames.
 */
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
        const cues = g.near(0, 0.8);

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
                const out = clamp((time - cue.end) / 0.8);
                const place = g.layout(cue, "serif", { width: frame.width * (tall ? 0.86 : 0.74), height: frame.height * (tall ? 0.22 : 0.3), max: frame.short * 0.30 });
                place.items.forEach((item, index) => {
                    const age = time - item.word.start;
                    if (age < 0) return;
                    const p = age / entry(cue, 0.9), up = ease.out(p), [wh, wx] = waveAt(spot[0] + item.x, spot[2], swell, clock);
                    const y = spot[1] + item.y + wh * 0.8 - (1 - up) * 0.8 * item.size - ease.in(out) * 1.2;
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
                    vec2 cell=vec2(floor(a*130.),floor(y*150.)); float on=step(.80,h21(cell))*smoothstep(.055,.012,y); vec2 f=fract(vec2(a*130.,y*150.))-.5; land+=vec3(1.,.74,.36)*on*exp(-dot(f,f)*16.)*(.5+.9*uHigh+.5*sin(uTime*2.+h21(cell)*60.)); c=land; }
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

    /* ------------------------------------------------------------- vinyl --
       Late evening, one lamp on. The record really turns at 33 rpm, valves
       and needles follow the song, rain runs down the window behind. */
    const RECORD_FS = `in vec3 vPos, vNormal, vObj; out vec4 frag; uniform vec3 uLamp, uLampColor; uniform float uSpin; uniform sampler2D uLabel;
        void main(){ float r=length(vObj.xz); float s=sin(uSpin), c0=cos(uSpin); vec2 q=mat2(c0,s,-s,c0)*vObj.xz;
          if(r<.335){ vec2 uv=q/.335*.5+.5; vec3 t=pow(texture(uLabel,vec2(uv.x,1.-uv.y)).rgb,vec3(2.2)); vec3 l=uLamp-vPos; t*=uLampColor*.9/(.4+dot(l,l)*.12)+.10; t*=smoothstep(.012,.02,r); frag=vec4(t,1.); return; }
          vec3 v=normalize(uCam-vPos), l=uLamp-vPos; float fall=1./(.4+dot(l,l)*.10); l=normalize(l); vec3 h=normalize(l+v); vec3 t=normalize(vec3(-vObj.z,0.,vObj.x));
          float track=.55+.45*vnoise(vec2(r*46.,1.)); track*=.8+.2*vnoise(vec2(r*220.,atan(q.y,q.x)*3.)); for(int i=0;i<5;i++) track*=smoothstep(.0,.006,abs(r-(.45+.115*float(i))));
          float shine=exp(-pow(dot(h,t)*9.,2.))*.9+exp(-pow(dot(h,t)*2.6,2.))*.10; vec3 c=vec3(.006)+uLampColor*shine*track*fall*.55; vec3 h2=normalize(normalize(vec3(-1.5,1.6,-3.))+v); c+=vec3(.22,.32,.6)*exp(-pow(dot(h2,t)*8.,2.))*track*.16;
          for(int i=0;i<3;i++){ float w=fract(uFlow*.32+float(i)/3.); c+=mix(uAccent,uInk,.2)*exp(-pow((r-mix(.36,1.,w))*46.,2.))*(1.-w)*(.10+.85*uBass)*uGlow*.8; }
          float edge=smoothstep(.975,1.,r); c+=uLampColor*edge*.10*fall; float a=.80+.2*edge; frag=vec4(c,a); }`;
    const WOOD_FS = `in vec3 vPos, vNormal, vObj; out vec4 frag; uniform vec3 uLamp, uLampColor, uWood; uniform float uScale;
        void main(){ vec3 n=normalize(vNormal), v=normalize(uCam-vPos), l=uLamp-vPos; float d2=dot(l,l); l/=sqrt(d2); vec2 q=abs(n.y)>.5?vPos.xz:vPos.xy; q*=uScale; float ring=fbm(vec2(q.x*.7,q.y*7.)+fbm(q*1.3)*1.2); float fine=vnoise(vec2(q.x*5.,q.y*90.));
          vec3 c=uWood*(.45+.9*ring)*(.85+.25*fine); vec3 r=reflect(-v,n); float g=pow(max(dot(r,l),0.),26.); frag=vec4(c*(uLampColor*(max(dot(n,l),0.)*.9+.08)/(.4+d2*.12)+uBg*.35+.015)+uLampColor*g*.35/(.4+d2*.12),1.); }`;
    const ROOM = `in vec2 vUv; out vec4 frag; uniform vec2 uPan, uLampAt; uniform float uTall;
        void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.))+uPan; float lamp=exp(-length((p-uLampAt)*vec2(1.,.85))*3.1); vec3 wall=uBg*(.35+.12*step(.5,fract(p.x*11.)))+mix(uAccent,vec3(1.,.6,.3),.4)*lamp*.55*(1.+.12*uLevel);
          vec2 w=p-vec2(-.17,mix(.26,.34,uTall)), half_=vec2(.30,mix(.25,.33,uTall)); vec2 d=abs(w)-half_; float inside=step(max(d.x,d.y),0.); vec3 c=wall;
          if(inside>.5){ vec2 q=w; float col=floor(q.x*42.); float slide=fract(uTime*(.10+.16*h11(col))+h11(col+7.)); vec2 cell=vec2(fract(q.x*42.)-.5,(q.y+half_.y)/(half_.y*2.)-(1.-slide)); float drop=smoothstep(.34,.0,length(cell*vec2(1.,34.)))*step(.45,h11(col+3.)); float trail=smoothstep(.22,.0,abs(cell.x))*smoothstep(.0,.03,cell.y)*exp(-max(cell.y,0.)*7.)*step(.45,h11(col+3.));
            vec2 bead=floor(q*95.); float still=step(.90,h21(bead))*smoothstep(.42,.1,length(fract(q*95.)-.5)); q+=(drop+still*.6)*vec2(.05,-.09)+trail*.012;
            vec3 night=mix(vec3(.020,.032,.075),vec3(.05,.045,.09),smoothstep(.25,-.25,q.y)); for(int k=0;k<3;k++){ float z=6.+float(k)*4.; vec2 g=q*z+vec2(float(k)*3.7,float(k)*1.3); vec2 id=floor(g); vec2 f=fract(g)-.5-(vec2(h21(id+3.),h21(id+8.))-.5)*.5; float on=step(.50+.4*smoothstep(-.05,.22,q.y),h21(id+float(k)*11.)); float b=smoothstep(.30,.24,length(f))*(.55+.45*smoothstep(.10,.28,length(f))); vec3 tone=mix(mix(uAccent,vec3(1.,.75,.4),.4),h21(id+5.)>.72?vec3(.35,.6,1.):vec3(1.,.35,.25),step(.55,h21(id+6.))); night+=tone*b*on*(.13+.34*uHigh+.12*sin(uTime*(.5+h21(id))+h21(id)*40.))*(1.-.22*float(k)); }
            c=night+vec3(.55,.65,.85)*(drop*.13+trail*.03+still*.05); c+=vec3(.6,.7,1.)*step(.9985,h11(floor(uTime*3.)))*.25; }
          float frame=min(abs(d.x),abs(d.y)); float rim=step(max(d.x,d.y),.022)*(1.-inside)+inside*(step(abs(w.x),.008)+step(abs(w.y-.02),.007)); c=mix(c,uBg*.22+uAccent*lamp*.35+.012,clamp(rim,0.,1.)); float sill=step(abs(w.x),half_.x+.06)*step(abs(w.y+half_.y+.032),.014); c=mix(c,uBg*.5+uAccent*(.05+lamp*.5),sill); frag=vec4(c,1.); }`;
    Engine.register("vinyl", g => {
        const { M, ease, mix, clamp, signal: s, options: o, colors, time, noise } = g;
        const cam = o.camera, tall = g.aspect < 0.9, wide = g.aspect > 1.2, full = !g.transparent;
        const rest = [0, 2.35, 4.75], look = [0, tall ? 0.55 : 0.62, -0.35];
        const eye = [Math.sin(time * 0.13) * 0.8 * cam, rest[1] + Math.sin(time * 0.1 + 1) * 0.25 * cam, rest[2] + Math.sin(time * 0.08) * 0.2 * cam];
        const warm = g.V.mix(colors.accent, [1, 0.62, 0.3], 0.35), power = 1 + 0.1 * s.level + 0.015 * Math.sin(time * 40);
        const lampAt = [tall ? 1.3 : wide ? 2.9 : 1.72, 0, -2.0];
        const light = { uLamp: [lampAt[0] - 0.05, 1.75, lampAt[2] + 0.5], uLampColor: warm.map(v => v * 3.6 * power), uFill: colors.bg.map((v, i) => v * 0.8 + [0.012, 0.014, 0.03][i]) };
        const prop = props(g, light), TABLE = -0.52, spin = -time * TAU * 33.33 / 60;
        g.camera(eye, look, { near: 0.15, far: 60 });
        if (full) {
            g.backdrop("room", ROOM, { uPan: [eye[0] * 0.03, 0], uLampAt: [tall ? 0.27 : wide ? 0.58 : 0.36, tall ? 0.2 : 0.17], uTall: tall ? 1 : 0 });
            const wood = (model, tone, scale) => { g.use("wood", PROP_VS, WOOD_FS, { ...light, uModel: model, uWood: tone, uScale: scale }); g.draw(g.cube()); };
            wood(M.chain(M.translate(0, TABLE - 0.1, 0), M.scale(16, 0.2, 6.4)), [0.32, 0.13, 0.055], 0.8);
            wood(M.chain(M.translate(0.12, -0.28, 0), M.scale(4.05, 0.4, 3.3)), [0.20, 0.075, 0.032], 1.6);
            g.solid(g.cube(), M.chain(M.translate(0.12, -0.075, 0), M.scale(3.95, 0.02, 3.2)), { color: [0.03, 0.028, 0.03], metal: 0.15 });
            for (const [x, z] of [[-1.7, 1.45], [1.9, 1.45], [-1.7, -1.4], [1.9, -1.4]]) prop(cylinder(g, 20), M.chain(M.translate(x, TABLE, z), M.scale(0.16, 0.06, 0.16)), DARK);
            prop(cylinder(g, 64), M.chain(M.translate(-0.1, -0.075, 0), M.scale(1.56, 0.055, 1.56)), [0.55, 0.52, 0.5], { gloss: 1.2 });
        }
        const DIST = 3.9, frame = g.view(DIST), spot = g.place(g.V.mix(rest, eye, 0.7), look, DIST, 0, (tall ? 0.0 : 0.02) - o.offsetY);
        const words = mirror => {
            for (const cue of g.near(0, 0.7)) {
                const out = clamp((time - cue.end) / 0.7), gone = ease.in(out);
                const place = g.layout(cue, "slim", { width: frame.width * (tall ? 0.8 : 0.7), height: frame.height * (tall ? 0.24 : 0.36), max: frame.short * 0.42 });
                place.items.forEach((item, index) => {
                    const age = time - item.word.start;
                    if (age < 0) return;
                    // Words come up out of the grooves, turning with the record.
                    const p = ease.out(age / entry(cue, 1)), turn = (1 - p) * 1.5 - gone * 1.4;
                    const bob = Math.sin(s.flow * 1.4 + index * 0.8) * 0.03 + s.bass * 0.03;
                    g.word(item.word.text, "slim", M.chain(M.translate(spot[0], mix(-0.6, spot[1] + item.y + bob, p) - gone * 1.6, spot[2]), M.rotateY(turn), M.translate(item.x, 0, 0), M.rotateY(-turn * 0.4 + Math.sin(time * 0.4 + index) * 0.08 * cam), M.rotateX(-0.1), M.scale(item.size * (1 + s.hit * 0.02))),
                        { color: colors.ink, side: g.V.mix(colors.accent, DARK, 0.45), metal: 0.0, emit: 0.10, sideEmit: 0.1, depth: 0.2, bevel: 0.7, floor: full ? 0.004 : -99, fog: mirror ? 0.45 : 0, fogColor: DARK });
                });
            }
        };
        const place = M.chain(M.translate(-0.1, 0, 0), M.scale(1.5, 0.02, 1.5));
        const disc = g.shape("disc", () => { const out = []; for (let i = 0; i < 96; i++) for (const [t, r] of [[0, 0], [i + 1, 1], [i, 1]]) { const a = t / 96 * TAU; out.push(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 1, 0); } return g.mesh(new Float32Array(out), [[0, 3], [1, 3]]); });
        const label = g.picture("label|" + [o.accent, o.ink, o.bg].join("|"), 4, 512, 512, pen => {
            pen.fillStyle = o.accent; pen.fillRect(0, 0, 512, 512);
            pen.strokeStyle = o.bg; pen.lineWidth = 10; for (const r of [236, 120]) { pen.beginPath(); pen.arc(256, 256, r, 0, TAU); pen.stroke(); }
            pen.fillStyle = o.bg; pen.textAlign = "center"; pen.textBaseline = "middle";
            pen.font = '900 92px "Brat Scene Wide", Arial, sans-serif'; pen.fillText("brat", 256, 128);
            pen.font = '700 27px Arial, sans-serif'; pen.fillText("LATO A  ·  33 GIRI", 256, 344); pen.fillText("musica da finestra", 256, 384);
            pen.beginPath(); pen.moveTo(60, 256); pen.lineTo(170, 256); pen.moveTo(342, 256); pen.lineTo(452, 256); pen.stroke();
        });
        if (full) {
            g.state({ depth: false });
            g.solid(disc, place, { color: [0.004, 0.004, 0.005], metal: 0 });
            g.state();
            g.gl.clear(g.gl.DEPTH_BUFFER_BIT);
            g.camera(eye, look, { near: 0.15, far: 60, mirror: true });
            words(true);
            prop(cylinder(g, 40, 0.62), M.chain(M.translate(lampAt[0], 1.32, lampAt[2]), M.scale(0.62, 0.72, 0.62)), warm, { emit: 1.5 * power });
            g.camera(eye, look, { near: 0.15, far: 60 });
            g.state({ blend: "over", write: true });
            g.use("record", PROP_VS, RECORD_FS, { ...light, uModel: M.chain(M.rotateZ(Math.sin(spin) * 0.004), place), uSpin: spin, uLabel: label });
            g.draw(disc);
            g.state();
            prop(cylinder(g, 16), M.chain(M.translate(-0.1, 0, 0), M.scale(0.03, 0.09, 0.03)), [0.7, 0.68, 0.66], { gloss: 1.5 });

            // Tonearm: travels inward over about four minutes, then starts over.
            const pivot = [1.72, 0.2, -1.12], progress = (time % 240) / 240, r = mix(1.42, 0.62, progress), swing = 2.18;
            const toRecord = Math.hypot(pivot[0] + 0.1, pivot[2]), reach = Math.acos(clamp((swing * swing + toRecord * toRecord - r * r) / (2 * swing * toRecord), -1, 1));
            const facing = Math.atan2(-pivot[2], -0.1 - pivot[0]) - reach, ride = 0.035 + Math.sin(spin) * 0.005 + s.bass * 0.004;
            const needle = [pivot[0] + Math.cos(facing) * swing, ride, pivot[2] + Math.sin(facing) * swing], elbow = [mix(pivot[0], needle[0], 0.82), 0.2, mix(pivot[2], needle[2], 0.82)];
            prop(cylinder(g, 30), M.chain(M.translate(pivot[0], -0.07, pivot[2]), M.scale(0.27, 0.14, 0.27)), [0.05, 0.05, 0.055], { gloss: 0.8 });
            prop(cylinder(g, 24), M.chain(M.translate(...pivot), M.translate(0, -0.13, 0), M.scale(0.1, 0.2, 0.1)), [0.6, 0.58, 0.56], { gloss: 1.4 });
            prop(cylinder(g, 14), between(g, pivot, elbow, 0.026), [0.75, 0.73, 0.7], { gloss: 1.8 });
            prop(cylinder(g, 14), between(g, elbow, [needle[0], needle[1] + 0.07, needle[2]], 0.026), [0.75, 0.73, 0.7], { gloss: 1.8 });
            prop(cylinder(g, 24), between(g, [mix(pivot[0], needle[0], -0.17), 0.21, mix(pivot[2], needle[2], -0.17)], [mix(pivot[0], needle[0], -0.07), 0.205, mix(pivot[2], needle[2], -0.07)], 0.1), [0.08, 0.08, 0.085], { gloss: 1 });
            prop(g.cube(), M.chain(M.translate(needle[0], needle[1] + 0.055, needle[2]), M.rotateY(-facing), M.scale(0.3, 0.05, 0.13)), colors.accent, { gloss: 0.6 });

            // Valve amplifier: four glowing tubes, two needles.
            const ax = tall ? -0.95 : wide ? -2.7 : -1.35, az = -2.35, amp = M.chain(M.translate(ax, TABLE, az), M.rotateY(0.16));
            prop(g.cube(), M.chain(amp, M.translate(0, 0.27, 0), M.scale(1.9, 0.54, 0.95)), [0.62, 0.55, 0.47], { gloss: 0.7 });
            for (let i = 0; i < 4; i++) {
                const v = s.bands[2 + i * 5], tube = M.chain(amp, M.translate(-0.66 + i * 0.44, 0.54, -0.12));
                prop(cylinder(g, 20), M.chain(tube, M.scale(0.13, 0.07, 0.13)), DARK);
                g.solid(g.sphere(16), M.chain(tube, M.translate(0, 0.3, 0), M.scale(0.045, 0.17, 0.045)), { color: [1, 0.36, 0.07], emit: (0.8 + 3.4 * v) * o.glow });
            }
            g.state({ write: false, blend: "add" });
            for (let i = 0; i < 4; i++) {
                const v = s.bands[2 + i * 5];
                g.use("glass", PROP_VS, `in vec3 vPos, vNormal, vObj; out vec4 frag; uniform float uHeat; void main(){ vec3 v=normalize(uCam-vPos); float rim=pow(1.-abs(dot(normalize(vNormal),v)),2.2); frag=vec4(vec3(1.,.42,.12)*(.05+uHeat*.20)*uGlow+vec3(.8,.75,.7)*rim*.22,0.); }`,
                    { uModel: M.chain(amp, M.translate(-0.66 + i * 0.44, 0.84, -0.12), M.scale(0.155, 0.29, 0.155)), uHeat: v });
                g.draw(g.sphere(20));
            }
            g.state();
            for (const x of [-0.42, 0.42]) {
                const dial = M.chain(amp, M.translate(x, 0.3, 0.482)), swingTo = mix(0.85, -0.85, clamp((x < 0 ? s.bass * 0.7 + s.level * 0.4 : s.high * 0.6 + s.mid * 0.5)));
                g.solid(g.cube(), M.chain(dial, M.scale(0.62, 0.34, 0.015)), { color: [1, 0.78, 0.45], emit: 0.35 + 0.25 * s.level });
                g.solid(g.cube(), M.chain(dial, M.translate(0, -0.14, 0.014), M.rotateZ(swingTo), M.translate(0, 0.13, 0), M.scale(0.014, 0.26, 0.008)), { color: [0.3, 0.02, 0.02] });
            }

            // Lamp, cup of coffee, and somebody asleep on the window sill.
            prop(cylinder(g, 28), M.chain(M.translate(lampAt[0], TABLE, lampAt[2]), M.scale(0.34, 0.07, 0.34)), [0.45, 0.28, 0.12], { gloss: 1.2 });
            prop(cylinder(g, 14), M.chain(M.translate(lampAt[0], TABLE, lampAt[2]), M.scale(0.04, 1.95, 0.04)), [0.45, 0.28, 0.12], { gloss: 1.2 });
            prop(cylinder(g, 40, 0.62), M.chain(M.translate(lampAt[0], 1.32, lampAt[2]), M.scale(0.62, 0.72, 0.62)), g.V.mix(warm, [1, 0.8, 0.55], 0.5), { emit: 0.95 * power, gloss: 0 });
            const cup = [wide ? -2.75 : tall ? -1.25 : -1.62, TABLE, tall ? 2.3 : 1.95];
            prop(cylinder(g, 32), M.chain(M.translate(...cup), M.scale(0.36, 0.03, 0.36)), [0.8, 0.74, 0.66], { gloss: 0.5 });
            prop(cylinder(g, 32, 1.25), M.chain(M.translate(cup[0], cup[1] + 0.03, cup[2]), M.scale(0.18, 0.28, 0.18)), [0.85, 0.79, 0.7], { gloss: 0.5 });
            prop(cylinder(g, 32), M.chain(M.translate(cup[0], cup[1] + 0.29, cup[2]), M.scale(0.205, 0.022, 0.205)), [0.09, 0.035, 0.015], { gloss: 0.4 });
            g.state({ write: false, blend: "add" });
            g.use("steam", `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec3 uAt; out vec2 vUv; void main(){ vUv=aPos; vec4 w=uVP*vec4(uAt+vec3(0.,aPos.y*1.25,0.),1.); w.x+=(aPos.x-.5)*.75*min(1.,1./uAspect)*1.2; gl_Position=w; }`,
                `in vec2 vUv; out vec4 frag; void main(){ vec2 q=vUv; float bend=.16*sin(q.y*6.-uTime*1.2)*q.y+.07*sin(q.y*13.-uTime*1.9); float d=abs(q.x-.5-bend); float w=fbm(vec2(q.x*5.,q.y*4.-uTime*.7)); float a=smoothstep(.15+.10*q.y,.0,d)*w*smoothstep(0.,.12,q.y)*smoothstep(1.,.35,q.y); frag=vec4(vec3(1.,.86,.7)*a*(.16+.12*uMid),0.); }`, { uAt: [cup[0], cup[1] + 0.3, cup[2]] });
            g.draw(g.quad());
            g.use("dust", `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec3 uLamp; out vec2 vUv; out float vA; void main(){ float id=float(gl_InstanceID), a=h11(id+2.), b=h11(id+13.), c=h11(id+31.); vec3 p=vec3((a-.5)*7.,fract(b+uTime*(.008+.012*c))*3.4-.3,(c-.5)*4.5); p.x+=.25*sin(uTime*.25+id); p.z+=.2*cos(uTime*.21+id*2.); vec3 l=uLamp-p; vA=(.25+.75*pow(.5+.5*sin(uTime*(.4+a)+id*3.),2.))/(.5+dot(l,l)*.35); vUv=aPos*2.-1.; vec4 w=uVP*vec4(p,1.); w.xy+=vUv*vec2(min(1.,1./uAspect),min(1.,uAspect))*(.012+.02*a); gl_Position=w; }`,
                `in vec2 vUv; in float vA; out vec4 frag; void main(){ frag=vec4(mix(uAccent,vec3(1.,.85,.6),.6)*vA*smoothstep(1.,.2,length(vUv))*(.55+.9*uHigh),0.); }`, light);
            g.draw(g.quad(), { instances: 90 });
            g.state();
        }
        words(false);
        return { bloom: 0.34 + 0.08 * s.bass, shift: 0.02, vignette: 0.62, cut: 0.95 };
    });

    /* -------------------------------------------------------------- silk --
       A wall of satin that breathes. Folds travel across it with the bass,
       a spotlight wanders, petals fall; the lettering is polished metal. */
    const CLOTH = `float fold(vec2 p){ float t=uFlow*.42; vec2 q=p; q.x+=.55*sin(p.y*.62+t*.7)+.22*sin(p.y*1.7-t*.9); q.y+=.35*sin(p.x*.55-t*.6);
          float a=sin(q.x*1.55+q.y*.75+t); float b=sin(q.x*3.1-q.y*1.25-t*1.2+a*1.1); float c=sin(q.x*.8+q.y*2.1+t*.8+b*.7); float d=sin(q.x*6.3+q.y*2.2+t*1.7+c*1.6);
          return (.46*a+.24*(1.-abs(b))*1.6+.22*c+.075*d)*(.70+.55*uBass)+.05*uHit*sin(length(p)*5.-uTime*9.); }`;
    Engine.register("silk", g => {
        const { M, ease, mix, clamp, signal: s, options: o, colors, time, noise } = g;
        const cam = o.camera, tall = g.aspect < 0.9, full = !g.transparent;
        const eye = [Math.sin(time * 0.21) * 0.75 * cam, Math.sin(time * 0.17 + 1) * 0.4 * cam, 6.2 + Math.sin(time * 0.13) * 0.3 * cam - s.hit * 0.08 * cam];
        g.camera(eye, [0, 0, 0], { roll: Math.sin(time * 0.15) * 0.05 * cam });
        const spot = [Math.sin(s.flow * 0.33) * 2.4, 1.3 + Math.sin(s.flow * 0.27) * 1.2, 3.2];
        if (full) {
            const sheet = g.shape("cloth", () => { const out = [], n = 110; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) out.push((i + a) / n * 2 - 1, (j + b) / n * 2 - 1); return g.mesh(new Float32Array(out), [[0, 2]]); });
            const reach = g.view(9);
            g.use("silk", `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec2 uReach; out vec3 vPos; out vec2 vP; ${CLOTH} void main(){ vP=aPos*uReach; vPos=vec3(vP,fold(vP)*.62-1.5); gl_Position=uVP*vec4(vPos,1.); }`,
                `in vec3 vPos; in vec2 vP; out vec4 frag; uniform vec3 uSpot; ${CLOTH} void main(){ float e=.012, h=fold(vP); vec3 n=normalize(vec3(-(fold(vP+vec2(e,0))-h)/e*.62,-(fold(vP+vec2(0,e))-h)/e*.62,1.)); vec3 v=normalize(uCam-vPos), l=uSpot-vPos; float d2=dot(l,l); l/=sqrt(d2); vec3 hv=normalize(l+v);
                  float diff=max(dot(n,l),0.), nh=max(dot(n,hv),0.), nv=max(dot(n,v),0.); float fall=1./(.35+d2*.075); vec3 base=uBg; vec3 c=base*(.055+.72*diff*fall); vec3 sheen=mix(uBg*1.6,uAccent,.45); c+=sheen*pow(nh,9.)*.62*fall*(.8+.4*uMid); c+=mix(sheen,vec3(1.),.55)*pow(nh,70.)*.75*fall; c+=mix(uAccent,uBg,.4)*pow(1.-nv,2.6)*.55; vec3 back=normalize(vec3(-.8,-.3,.5)); c+=uAccent*pow(max(dot(n,normalize(back+v)),0.),16.)*.30;
                  c*=mix(.35,1.,smoothstep(-.75,.35,h)); vec2 weave=vP*vec2(190.,230.); c*=1.+.035*sin(weave.x)*sin(weave.y); frag=vec4(c,1.); }`, { uReach: [reach.width * 0.62, reach.height * 0.62], uSpot: spot });
            g.draw(sheet);
        }
        const DIST = 5.9, frame = g.view(DIST);
        const each = draw => {
            for (const cue of g.near(0, 0.7)) {
                const out = clamp((time - cue.end) / 0.7);
                const place = g.layout(cue, "script", { width: frame.width * (tall ? 0.84 : 0.76), height: frame.height * (tall ? 0.4 : 0.56), max: frame.short * 0.46 });
                place.items.forEach((item, index) => {
                    const age = time - item.word.start;
                    if (age < 0) return;
                    const p = ease.out(age / entry(cue, 1.1)), gone = ease.smooth(out), side = noise(cue.index + ":" + index, "silk") - 0.5;
                    draw(item, index, p, gone, side);
                });
            }
        };
        const model = (item, index, p, gone, side, z = 0) => M.chain(M.translate(item.x + side * 0.8 * (1 - p) + gone * side * 1.4, item.y - o.offsetY * frame.height + (1 - p) * -0.5 + gone * 0.55 + Math.sin(s.flow * 0.9 + index * 1.1) * 0.05, z + (1 - p) * 0.9 + s.bass * 0.08),
            M.rotateY(Math.sin(s.flow * 0.55 + index * 0.7) * 0.2 * (0.35 + cam) + (1 - p) * 1.2 + gone * -0.9), M.rotateX(Math.sin(s.flow * 0.4) * 0.08), M.scale(item.size * (1 + s.hit * 0.015)));
        if (full) {
            // Soft shadow of the lettering on the cloth.
            g.state({ depth: false, blend: "over" });
            each((item, index, p, gone, side) => {
                const glyph = g.glyph(item.word.text, "script");
                g.use("silk-shadow", `layout(location=0) in vec2 aPos; uniform mat4 uVP, uModel; uniform vec4 uRect; out vec2 vUv; void main(){ vUv=vec2(aPos.x,1.-aPos.y); vec4 w=uModel*vec4(mix(uRect.xy,uRect.zw,aPos),0.,1.); gl_Position=uVP*w; }`,
                    `in vec2 vUv; out vec4 frag; uniform sampler2D uField; uniform float uA; void main(){ float d=texture(uField,vUv).r; frag=vec4(0.,0.,0.,smoothstep(-.085,.045,d)*uA); }`,
                    { uModel: M.chain(M.translate(-spot[0] * 0.09 + 0.03, -0.17 - spot[1] * 0.03, -0.75), model(item, index, p, gone, side)), uRect: glyph.rect, uField: glyph.texture, uA: 0.5 * p * (1 - gone) });
                g.draw(g.quad());
            });
            g.state();
        }
        g.state({ blend: "over", write: true });
        each((item, index, p, gone, side) => g.word(item.word.text, "script", model(item, index, p, gone, side), { color: colors.ink, side: colors.ink, metal: 0.72, emit: 0.16, sideEmit: 0.05, depth: 0.12, bevel: 1.1, alpha: Math.min(1, p * 1.6) * (1 - gone) }));
        g.state();
        if (full) {
            g.use("petal", `layout(location=0) in vec2 aPos; uniform mat4 uVP; out vec2 vUv; out vec3 vN; void main(){ float id=float(gl_InstanceID), a=h11(id+4.), b=h11(id+15.), c=h11(id+33.); float life=fract(b+uFlow*(.022+.022*a)); vec3 p=vec3((a-.5)*10.+.9*sin(life*9.+id),5.2-life*10.4,-.7+2.9*c); vec2 q=aPos*2.-1.; vUv=q; vec3 o=vec3(q.x*.62,q.y,.35*q.x*q.x-.25*q.y*q.y)*(.10+.10*b);
                  float r=uTime*(.5+a)+id*3., t=uTime*(.35+.5*b)+id; mat2 A=mat2(cos(r),sin(r),-sin(r),cos(r)), B=mat2(cos(t),sin(t),-sin(t),cos(t)); vec3 n=vec3(-q.x*.6,q.y*.4,1.); o.xy=A*o.xy; n.xy=A*n.xy; o.yz=B*o.yz; n.yz=B*n.yz; vN=n; gl_Position=uVP*vec4(p+o,1.); }`,
                `in vec2 vUv; in vec3 vN; out vec4 frag; void main(){ float d=length(vUv*vec2(1.,.92))+.10*vUv.y; if(d>.95) discard; vec3 n=normalize(vN); float l=.35+.65*abs(dot(n,normalize(vec3(.3,.6,.75)))); vec3 c=mix(uAccent,uBg,.35)*l*(.85+.3*vUv.y)+vec3(.3)*pow(l,12.); frag=vec4(c,1.); }`);
            g.draw(g.quad(), { instances: 26 });
            g.state({ write: false, blend: "add" });
            g.use("glint", `layout(location=0) in vec2 aPos; uniform mat4 uVP; out vec2 vUv; out float vA; void main(){ float id=float(gl_InstanceID), a=h11(id+1.), b=h11(id+21.), c=h11(id+51.); vec3 p=vec3((a-.5)*10.,(b-.5)*9.,-1.+3.4*c); p.x+=.4*sin(uTime*.2+id); p.y+=.35*sin(uTime*.16+id*2.); vA=pow(.5+.5*sin(uTime*(.8+1.8*a)+id*5.),12.)*(.4+2.*uHigh+uHit); vUv=aPos*2.-1.; vec4 w=uVP*vec4(p,1.); w.xy+=vUv*vec2(min(1.,1./uAspect),min(1.,uAspect))*(.05+.07*c); gl_Position=w; }`,
                `in vec2 vUv; in float vA; out vec4 frag; void main(){ vec2 q=abs(vUv); float star=.012/(q.x*q.y*26.+.012)*smoothstep(1.,.0,length(q)); frag=vec4(mix(uInk,vec3(1.),.4)*(star*.75+.6*exp(-dot(vUv,vUv)*60.))*vA*uGlow,0.); }`);
            g.draw(g.quad(), { instances: 60 });
            g.state();
        }
        return { bloom: 0.34 + 0.15 * s.high, shift: 0.03, vignette: 0.5, cut: 1.0 };
    });
})(typeof globalThis !== "undefined" ? globalThis : window);
