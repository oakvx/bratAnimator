/* The six reactive 3D scenes. Each one draws a whole frame from the helpers
 * in scene3d.js and keeps nothing between frames. Movement comes from three
 * places: the clock, signal.flow (time that runs faster when the music is
 * louder) and the current cue (the words being sung).
 */
(function (root) {
    "use strict";
    const Engine = root.BratScene3D || (typeof require === "function" ? require("./scene3d.js") : null);
    if (!Engine) return;
    const TAU = Math.PI * 2;

    // Entrance time: never longer than the word itself, so rap stays readable.
    const entry = (cue, longest) => Math.min(longest, Math.max(0.06, (cue.end - cue.start) * 0.7));
    // Words of a whole-line cue appear one at a time; short groups together.
    function revealed(cue, time) {
        return cue.words.map(word => time - word.start);
    }

    /* ------------------------------------------------------------ chrome --
       Swollen liquid-metal words that bounce in, get squashed by the kick
       and shoot past the camera, among floating metal drops and rings. */
    Engine.register("chrome", g => {
        const { M, ease, signal: s, options: o, colors, time, noise } = g;
        const cam = o.camera;
        const eye = [Math.sin(s.flow * 0.6) * 1.1 * cam, Math.sin(s.flow * 0.43 + 1) * 0.6 * cam, 7 - s.hit * 0.45 * cam];
        g.camera(eye, [0, 0, 0], { roll: Math.sin(s.flow * 0.37) * 0.07 * cam });
        g.backdrop("chrome-bg", `in vec2 vUv; out vec4 frag; void main(){
            vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.));
            vec2 q=p*1.7+vec2(uFlow*.08,-uFlow*.05);
            vec2 w=vec2(fbm(q+3.1),fbm(q+7.7+uFlow*.07));
            float f=fbm(q*1.3+w*2.4);
            float lines=.5+.5*sin(f*26.+uFlow*1.1);
            vec3 c=uBg*(1.12-.55*dot(p,p));
            c*=1.+(lines-.5)*(.10+.34*uMid);
            c=mix(c,uAccent,smoothstep(.62,.9,f)*.35);
            float ring=length(p)-(.25+(1.-uHit)*1.15); c+=mix(uBg,vec3(1),.3)*exp(-ring*ring*420.)*uHit*.35;
            frag=vec4(c,1.); }`);

        // Drops: orbit, breathe with their own frequency band, jump on hits.
        const drops = 16;
        for (let i = 0; i < drops; i++) {
            const a = noise("drop", i) * TAU + s.flow * (0.18 + 0.3 * noise("speed", i)) * (i % 2 ? 1 : -1);
            const radius = 2.5 + 2.6 * noise("radius", i) + s.hit * 0.5;
            const size = (0.12 + 0.34 * Math.pow(noise("size", i), 2)) * (0.75 + 0.9 * s.bands[(i * 5) % 24]);
            let y = (noise("height", i) - 0.5) * 5.4 + Math.sin(s.flow * 0.9 + i) * 0.35;
            const x = Math.cos(a) * radius, z = Math.sin(a) * radius * 0.8 - 1.2;
            // Whatever drifts in front of the word goes over or under it.
            y += (y < 0 ? -1 : 1) * 1.7 * ease.smooth((z + 0.9) / 1.4) * ease.smooth((2.1 - Math.abs(y)) / 1.2);
            g.solid(g.sphere(24), M.chain(M.translate(x, y, z), M.scale(size * (1 + s.hit * 0.25), size * (1 - s.hit * 0.2), size)),
                { color: i % 4 === 0 ? colors.accent : colors.ink, metal: i % 4 === 0 ? 0.55 : 1 });
        }
        for (let i = 0; i < 2; i++) {
            const size = 2.75 + i * 0.75 + s.bass * 0.35;
            g.solid(g.torus(0.022 + 0.02 * s.bass), M.chain(M.translate(0, 0, -1.4 - i), M.rotateZ(s.flow * 0.3 * (i ? -1 : 1)),
                M.rotateX(1.1 + Math.sin(s.flow * 0.5 + i * 2) * 0.5), M.scale(size)), { color: i ? colors.accent : colors.ink, metal: 1 });
        }

        for (const cue of g.near(0, 0.3)) {
            const out = Math.max(0, time - cue.end) / 0.3;
            const view = g.view(7);
            const place = g.layout(cue, "wide", { width: view.width * 0.76, height: view.height * 0.5, max: 2.1 });
            const ages = revealed(cue, time);
            const span = entry(cue, 0.55);
            place.items.forEach((item, index) => {
                if (ages[index] < 0) return;
                const p = ages[index] / span;
                const pop = ease.elastic(p);
                const spin = noise(cue.index + ":" + index, "spin") - 0.5;
                const tilt = (1 - ease.out(p)) * spin;
                const side = noise(cue.index, "exit") > 0.5 ? 1 : -1;
                const gone = ease.in(out);
                const squash = 1 + s.hit * 0.13, flat = 1 - s.hit * 0.1;
                g.word(item.word.text, "wide", M.chain(
                    M.translate(item.x * (1 + gone * 1.5), item.y + o.offsetY * -view.height + Math.sin(s.flow * 1.3 + index) * 0.05 + ease.out(out) * side * view.height * 0.42, gone * 5.4 + s.hit * 0.25),
                    M.rotateY(Math.sin(s.flow * 0.8 + index * 0.4) * 0.22 * (0.4 + cam) + tilt * 3.4 + gone * side * 0.9),
                    M.rotateX(Math.sin(s.flow * 0.63) * 0.12 - tilt * 1.6 + gone * 0.5), M.rotateZ(tilt * 0.9 + gone * side * 0.4),
                    M.scale(item.size * pop * squash, item.size * pop * flat, item.size * Math.max(0.01, pop))),
                { color: colors.ink, side: colors.ink, metal: 1, depth: 0.34, bevel: 1.5 });
            });
        }
        return { bloom: 0.3 + 0.2 * s.high, shift: 0.05 + 0.1 * s.hit, vignette: 0.45, flash: s.hit * 0.05, cut: 1.1 };
    });

    /* ------------------------------------------------------------ tunnel --
       A flight through rings of light; each segment is one slice of the
       spectrum. Words rush in from the far end and pass over the shoulder. */
    const TUNNEL_VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; uniform mat4 uVP; uniform float uTravel, uBend;
        out vec3 vPos, vNormal; flat out float vRing, vSeg; out float vFar;
        void main(){ int ring=gl_InstanceID/28, seg=gl_InstanceID%28; float gap=1.55; float base=floor(uTravel/gap);
          float r=base+float(ring); float along=r*gap; vRing=r; vSeg=float(seg);
          float a=(float(seg)+.5)/28.*6.28318+r*.045+uFlow*.16;
          float square=.5+.5*sin(r*.12); float sup=mix(1.,1./max(abs(cos(a)),abs(sin(a))),square*.8);
          float band=uBands[int(mod(float(seg<14?seg:27-seg)*1.7+r,24.))];
          float radius=3.1*sup*(1.+.10*sin(r*.5+uFlow*2.)*uBass)-band*.55;
          vec3 p=aPos*vec3(.05+.10*band,.52*radius/3.1*(.55+.45*band),.09+.55*band*uHit+.05);
          vec3 n=aNormal; float c=cos(a), s=sin(a); p.x+=radius; p.xy=mat2(c,s,-s,c)*p.xy; n.xy=mat2(c,s,-s,c)*n.xy;
          vec2 curve=vec2(sin(along*.085),cos(along*.063))*uBend;
          vec3 w=vec3(p.xy+curve,-along+p.z); vPos=w; vNormal=n; vFar=(along-uTravel)/64.; gl_Position=uVP*vec4(w,1.); }`;
    const TUNNEL_FS = `in vec3 vPos, vNormal; flat in float vRing, vSeg; in float vFar; out vec4 frag;
        void main(){ float band=uBands[int(mod((vSeg<14.?vSeg:27.-vSeg)*1.7+vRing,24.))];
          float wave=exp(-abs(fract(vRing*.045-uFlow*.55)-.5)*14.);
          vec3 c=mix(uAccent,uInk,smoothstep(.2,1.,.5+.5*sin(vRing*.35+uFlow*.6)));
          float light=(.10+1.9*band*band+1.7*wave*(.35+uLevel)+1.4*uHit*step(.72,h11(vRing*3.1+vSeg)))*uGlow;
          float fade=smoothstep(1.,.35,vFar)*smoothstep(0.,.03,vFar);
          frag=vec4(mix(uBg*.5,c*light+uBg*.2,fade),1.); }`;
    const STREAK_VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; uniform mat4 uVP; uniform float uTravel, uBend; out float vA; flat out float vId;
        void main(){ float id=float(gl_InstanceID); vId=id; float a=h11(id)*6.28318, r=1.5+1.4*h11(id+9.); float len=1.2+3.*h11(id+3.)+3.*uHit;
          float along=uTravel+fract(h11(id+5.)-uTravel*(.012+.02*h11(id+7.)))*58.; vec2 curve=vec2(sin(along*.085),cos(along*.063))*uBend;
          vec3 w=vec3(vec2(cos(a),sin(a))*r+curve+aPos.xy*.018,-along+aPos.z*len); vA=smoothstep(58.,20.,along-uTravel); gl_Position=uVP*vec4(w,1.); }`;
    const STREAK_FS = `in float vA; flat in float vId; out vec4 frag; void main(){ frag=vec4(mix(uInk,uAccent,step(.5,h11(vId+2.)))*(.25+1.6*uHigh)*vA*uGlow,0.); }`;
    Engine.register("tunnel", g => {
        const { M, ease, signal: s, options: o, colors, time, noise } = g;
        const travel = s.flow * 9 + 40;
        const bend = 1.9 * o.camera;
        const path = along => [Math.sin(along * 0.085) * bend, Math.cos(along * 0.063) * bend, -along];
        const eye = path(travel), ahead = path(travel + 8);
        const shake = s.hit * 0.05 * o.camera;
        eye[0] += (noise(Math.floor(time * 30), "x") - 0.5) * shake;
        eye[1] += (noise(Math.floor(time * 30), "y") - 0.5) * shake;
        g.camera(eye, ahead, { roll: Math.sin(s.flow * 0.31) * 0.35 * o.camera });
        g.backdrop("tunnel-bg", `in vec2 vUv; out vec4 frag; void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.));
            frag=vec4(uBg*(.5+.5*uLevel)+mix(uAccent,uInk,.3)*exp(-dot(p,p)*26.)*(.10+.35*uBass)*uGlow,1.); }`);
        g.state();
        g.use("tunnel", TUNNEL_VS, TUNNEL_FS, { uTravel: travel, uBend: bend });
        g.draw(g.cube(), { instances: 28 * 42 });
        g.state({ blend: "add", write: false });
        g.use("streaks", STREAK_VS, STREAK_FS, { uTravel: travel, uBend: bend });
        g.draw(g.cube(), { instances: 160 });
        g.state();

        const DISTANCE = 7.6;
        for (const cue of g.near(0, 0.3)) {
            const out = Math.max(0, time - cue.end) / 0.3;
            const view = g.view(DISTANCE);
            const place = g.layout(cue, "tall", { width: view.width * 0.66, height: view.height * 0.46, max: 2.3 });
            const ages = revealed(cue, time), span = entry(cue, 0.4);
            const hold = g.clamp((time - cue.start) / Math.max(0.2, cue.end - cue.start));
            const turn = (noise(cue.index, "turn") - 0.5) * 0.5;
            place.items.forEach((item, index) => {
                if (ages[index] < 0) return;
                const p = ease.out(ages[index] / span);
                const away = g.mix(30, DISTANCE, p) - hold * 1.1 - s.hit * 0.35 - ease.in(out) * 8.4;
                if (away < 0.25) return;
                const at = path(travel + away), look = Math.atan2(at[0] - eye[0], -(at[2] - eye[2]));
                const base = M.chain(M.translate(...at), M.rotateY(-look), M.rotateZ(-Math.sin(s.flow * 0.31) * 0.35 * o.camera + turn * (1 - p) * 5));
                g.word(item.word.text, "tall", M.chain(base, M.translate(item.x, item.y - o.offsetY * view.height, 0),
                    M.rotateY(Math.sin(s.flow + index) * 0.16 + turn * (1 - hold)), M.scale(item.size * (1 + s.hit * 0.07))),
                { color: colors.ink, side: colors.accent, emit: 0.16, sideEmit: 1.1 * o.glow, depth: 0.42, bevel: 0.9 });
            });
        }
        return { bloom: 0.45 + 0.25 * s.hit, shift: 0.15 + 0.5 * s.hit, vignette: 0.6, cut: 0.9 };
    });

    /* --------------------------------------------------------- particles --
       Every word is thousands of points. They swirl from one word to the
       next, burst on the kick and settle into a planet when nobody sings. */
    const POINTS = 128;         // 128 × 128 points
    function cloud(g, cue) {
        const { options: o, noise } = g;
        const view = g.view(7);
        const box = { width: view.width * 0.78, height: view.height * 0.5, max: 2.7 };
        const key = "cloud|" + [cue ? cue.text : "", cue ? cue.words.length : 0, o.font, o.fontFamily, o.size, g.width, g.height].join("|");
        return g.remember(key, 24, () => {
            const data = new Float32Array(POINTS * POINTS * 4);
            // Deterministic generator: the same word always lands the same way.
            let state = 1 + Math.floor(noise(cue ? cue.text : "planet", "cloud") * 1e9);
            const random = () => {
                state = state + 0x6D2B79F5 | 0;
                let t = Math.imul(state ^ state >>> 15, 1 | state);
                t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
                return ((t ^ t >>> 14) >>> 0) / 4294967296;
            };
            if (!cue) {
                for (let i = 0; i < POINTS * POINTS; i++) {
                    const y = 1 - 2 * (i + 0.5) / (POINTS * POINTS), a = i * 2.399963;
                    const r = Math.sqrt(1 - y * y), size = i % 5 === 0 ? 2.5 + random() * 0.9 : 1.65;
                    if (i % 5 === 0) data.set([Math.cos(a) * size, (random() - 0.5) * 0.1, Math.sin(a) * size, 1], i * 4);
                    else data.set([Math.cos(a) * r * size, y * size, Math.sin(a) * r * size, 0], i * 4);
                }
            } else {
                const place = g.layout(cue, "tall", box);
                const parts = place.items.map(item => {
                    const mark = g.glyph(item.word.text, "tall");
                    const inside = [], edge = [];
                    for (let k = 0; k < mark.field.length; k++) {
                        if (mark.field[k] > 2) (mark.field[k] < 5.5 ? edge : inside).push(k);
                    }
                    return { item, mark, inside, edge, area: (inside.length + edge.length) * item.size * item.size / (mark.pixels * mark.pixels) };
                }).filter(part => part.area > 0);
                const total = parts.reduce((sum, part) => sum + part.area, 0) || 1;
                for (let i = 0; i < POINTS * POINTS; i++) {
                    let pick = random() * total, part = parts[parts.length - 1];
                    for (const candidate of parts) { if ((pick -= candidate.area) <= 0) { part = candidate; break; } }
                    if (!part) break;
                    // Outlines get extra points so letters read crisply.
                    const list = part.edge.length && (random() < 0.5 || !part.inside.length) ? part.edge : part.inside.length ? part.inside : part.edge;
                    const k = list[Math.floor(random() * list.length)];
                    const x = k % part.mark.fieldWidth + random() - 0.5, y = Math.floor(k / part.mark.fieldWidth) + random() - 0.5;
                    data.set([part.item.x + part.mark.toX(x) * part.item.size, part.item.y + part.mark.toY(y) * part.item.size,
                        (random() - 0.5) * 0.13 * part.item.size, list === part.edge ? 1 : 0], i * 4);
                }
            }
            return g.texture({ width: POINTS, height: POINTS, internal: g.gl.RGBA32F, format: g.gl.RGBA, type: g.gl.FLOAT, data, filter: g.gl.NEAREST });
        }, handle => g.gl.deleteTexture(handle));
    }
    const POINT_VS = `uniform mat4 uVP; uniform sampler2D uFrom, uTo; uniform float uMorph, uFromPlanet, uToPlanet, uScale, uLift; out vec3 vColor; out float vAlpha;
        vec3 planet(vec3 p, float on){ if(on<.5) return p; float a=uFlow*.5; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
          float l=length(p); int band=int(mod(atan(p.z,p.x)*3.8197+36.,24.)); p*=1.+uBands[band]*.38*step(l,2.)+uBass*.1; p.yz=mat2(.94,-.34,.34,.94)*p.yz; return p; }
        vec3 swirl(vec3 p){ return vec3(sin(p.y*1.7+uFlow*1.3)+cos(p.z*2.1+uFlow),sin(p.z*1.9+uFlow*1.1)+cos(p.x*1.6-uFlow*.9),sin(p.x*1.8+uFlow*.8)+cos(p.y*2.2+uFlow*1.2)); }
        void main(){ ivec2 at=ivec2(gl_VertexID%128,gl_VertexID/128); vec4 a=texelFetch(uFrom,at,0), b=texelFetch(uTo,at,0);
          float id=float(gl_VertexID), r=h11(id*.013), r2=h11(id*.021+4.); vec3 from=planet(a.xyz,uFromPlanet), to=planet(b.xyz,uToPlanet);
          float m=clamp((uMorph-r*.32)/.68,0.,1.); m=m*m*(3.-2.*m); vec3 p=mix(from,to,m); float fly=sin(m*3.14159);
          p+=swirl(p*.8+r)*fly*(.55+.5*r2); p.z+=fly*(r-.5)*3.;
          vec3 dir=normalize(vec3(p.xy*.55,(r2-.5)*2.2)+vec3(r-.5,r2-.5,.01)); float kick=uHit*(.025*r2+pow(r2,12.)*1.6); p+=dir*kick;
          p+=swirl(p*2.3+r*7.)*(.004+.010*uMid); p.y+=uLift;
          gl_Position=uVP*vec4(p,1.); float d=gl_Position.w; gl_PointSize=clamp(uScale*(.45+.55*r+.6*uHigh*r2+.25*b.w)/d,1.,40.);
          vColor=mix(uInk,uAccent,clamp(fly*.9+kick*1.4+step(.86,r)*.7*(1.-b.w),0.,1.)); vAlpha=(.34+.5*b.w+.5*fly*uGlow+kick)*smoothstep(.3,1.5,d); }`;
    const POINT_FS = `in vec3 vColor; in float vAlpha; out vec4 frag; uniform float uSolid; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard;
          float a=min(1.,(1.-d)*(1.+uSolid))*vAlpha; frag=vec4(vColor*a,uSolid*min(1.,a)); }`;
    const DISC_VS = `uniform mat4 uVP; uniform float uScale; out float vA; flat out float vMix; void main(){ int ring=gl_VertexID/160, k=gl_VertexID%160; float r=1.+float(ring)*.2; float a=float(k)/160.*6.28318+float(ring)*.02+uFlow*.05;
          float band=uBands[int(mod(float(ring),24.))]; float y=-2.35+band*.9*(.6+.4*sin(a*6.+uFlow*2.+float(ring)*.6)); vec4 w=uVP*vec4(cos(a)*r*1.35,y,sin(a)*r*1.35-.6,1.); gl_Position=w; gl_PointSize=clamp(uScale*.55*(.5+band)/w.w,1.,16.);
          vA=(.10+.75*band)*smoothstep(7.2,1.5,r); vMix=step(.5,h11(float(ring))); }`;
    const DISC_FS = `in float vA; flat in float vMix; uniform float uSolid; out vec4 frag; void main(){ vec2 p=gl_PointCoord*2.-1.; if(dot(p,p)>1.) discard; frag=vec4(mix(uInk,uAccent,vMix)*vA,uSolid*vA); }`;
    Engine.register("particles", g => {
        const { M, ease, signal: s, options: o, time, cues, current, luminance, colors } = g;
        const cam = o.camera;
        g.camera([Math.sin(s.flow * 0.5) * 1.9 * cam, 0.5 * cam + Math.sin(s.flow * 0.31) * 0.6 * cam, 7 - 0.5 * s.hit * cam], [0, 0, 0], { roll: Math.sin(s.flow * 0.27) * 0.06 * cam });
        g.backdrop("dust-bg", `in vec2 vUv; out vec4 frag; void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.));
            float f=fbm(p*2.6+vec2(uFlow*.05,-uFlow*.03)+fbm(p*2.+uFlow*.06)*1.4);
            vec3 c=uBg*(.75+.35*uLevel); c+=mix(uInk,uBg,.35)*pow(f,3.)*(.22+.7*uBass)*uGlow*.32*(1.-dot(p,p)); frag=vec4(c,1.); }`);
        // Points glow on dark backgrounds and turn into ink on light ones.
        const solid = luminance(colors.bg) > 0.35 && !g.transparent ? 1 : 0;
        const points = g.shape("points", () => { const vao = g.gl.createVertexArray(); return { vao, count: POINTS * POINTS, indexed: false }; });
        const scale = Math.min(g.width, g.height) * 0.036;

        // Which two shapes are we between? Words stay up through short pauses.
        const cue = cues[current] || null;
        const next = cues[current + 1];
        const rest = cue ? cue.end + 0.45 : 0;
        const pause = cue && (!next || next.start - cue.end > 0.9) && time > rest;
        let from = null, to = null, morph = 1;
        if (pause) { from = cue; morph = (time - rest) / 0.9; }
        else if (cue) {
            const before = cues[current - 1];
            from = before && cue.start - before.end <= 0.9 + 0.45 ? before : null;
            to = cue;
            morph = (time - cue.start) / Math.min(0.45, Math.max(0.1, (cue.end - cue.start) * 0.55));
        }
        g.state({ depth: false, blend: solid ? "over" : "add" });
        g.use("disc", DISC_VS, DISC_FS, { uScale: scale, uSolid: solid });
        g.gl.bindVertexArray(points.vao);
        g.gl.drawArrays(g.gl.POINTS, 0, 160 * 30);
        g.use("points", POINT_VS, POINT_FS, { uFrom: cloud(g, from), uTo: cloud(g, to), uMorph: Math.min(1.0, ease.out(morph) * 1.0), uFromPlanet: from ? 0 : 1,
            uToPlanet: to ? 0 : 1, uScale: scale, uSolid: solid, uLift: -o.offsetY * g.view(7).height });
        g.gl.bindVertexArray(points.vao);
        g.gl.drawArrays(g.gl.POINTS, 0, POINTS * POINTS);
        g.state();
        return { bloom: solid ? 0.05 : 0.5 + 0.35 * s.hit, shift: 0.05 + 0.22 * s.hit, vignette: 0.55, cut: 0.7 };
    });

    /* ------------------------------------------------------------- ferro --
       A ball of magnetic fluid grows spikes with the bass. The words of the
       line ride around it; the one being sung swings to the front. */
    const FERRO_COMMON = `uniform float uAmp;
        float cells(vec3 p){ vec3 i=floor(p), f=p-i; float d=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z); vec3 c=o+.5+(h33(i+o)-.5)*.62-f; d=min(d,dot(c,c)); } return sqrt(d); }
        float bump(vec3 n){ vec3 q=n*2.7+vec3(uFlow*.11,uFlow*.07,-uFlow*.09); float c=cells(q);
          float reach=.5+.5*sin(n.x*2.3+uFlow*.9)*cos(n.y*2.1-uFlow*.6); reach=mix(.35,1.,reach);
          float spike=pow(max(0.,1.-c*1.12),2.1); float low=.07*sin(n.x*3.+uFlow*1.7)*sin(n.y*2.6-uFlow*1.3)*sin(n.z*2.8+uFlow);
          return low*(.6+uMid)+spike*(.10+1.15*uBass*reach+.22*uHit)*uAmp; }`;
    const FERRO_VS = `layout(location=0) in vec3 aPos; uniform mat4 uVP, uModel; out vec3 vPos, vNormal; out float vSpike; ` + FERRO_COMMON + `
        void main(){ vec3 n=normalize(aPos); vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), b=cross(n,t); float e=.018;
          float h=bump(n); vec3 p0=n*(1.+h); vec3 nt=normalize(n+t*e), nb=normalize(n+b*e); vec3 p1=nt*(1.+bump(nt)), p2=nb*(1.+bump(nb));
          vec3 nn=normalize(cross(p1-p0,p2-p0)); if(dot(nn,n)<0.) nn=-nn; vec4 w=uModel*vec4(p0,1.); vPos=w.xyz; vNormal=mat3(uModel)*nn; vSpike=h; gl_Position=uVP*w; }`;
    const FERRO_FS = `in vec3 vPos, vNormal; in float vSpike; out vec4 frag; void main(){ vec3 n=normalize(vNormal), v=normalize(uCam-vPos), r=reflect(-v,n);
          float fres=pow(1.-clamp(dot(n,v),0.,1.),3.5); vec3 c=vec3(.004)+studio(r)*studio(r)*(.07+.5*fres);
          c+=mix(uAccent,uBg,.5)*(fres*(.25+.8*uBass)+smoothstep(.5,1.2,vSpike)*.25*uGlow); frag=vec4(c,1.); }`;
    Engine.register("ferro", g => {
        const { M, ease, signal: s, options: o, colors, time, cues, noise } = g;
        const cam = o.camera;
        g.camera([Math.sin(s.flow * 0.42) * 0.9 * cam, 0.9 + Math.sin(s.flow * 0.3) * 0.4 * cam, 7.2 - s.hit * 0.3 * cam], [0, -0.15, 1.3], { roll: Math.sin(s.flow * 0.23) * 0.05 * cam });
        g.backdrop("ferro-bg", `in vec2 vUv; out vec4 frag; void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.)); float d=length(p);
            vec3 c=uBg*(1.15-.9*d); float a=atan(p.y,p.x); float at=abs(a)*7.3; int band=int(at); float power=mix(uBands[band],uBands[min(23,band+1)],smoothstep(0.,1.,fract(at)));
            for(int i=0;i<3;i++){ float k=float(i); float line=abs(d-.36-.09*k-(.20-.03*k)*power); c+=mix(uAccent,uInk,k*.35)*(.0035/(line+.004))*(.18+.7*power)*uGlow; } c*=1.+.12*sin(d*46.-uFlow*5.)*uBass*smoothstep(.2,.6,d); frag=vec4(c,1.); }`);
        const body = g.shape("ico6", () => {
            // Subdivided icosahedron: even triangles, no pinched poles.
            const t = (1 + Math.sqrt(5)) / 2;
            const points = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => g.V.unit(p));
            let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
            const middle = new Map();
            const half = (a, b) => {
                const key = a < b ? a * 1e6 + b : b * 1e6 + a;
                if (!middle.has(key)) { middle.set(key, points.length); points.push(g.V.unit(g.V.add(points[a], points[b]))); }
                return middle.get(key);
            };
            for (let i = 0; i < 6; i++) {
                const next = [];
                for (const [a, b, c] of faces) { const x = half(a, b), y = half(b, c), z = half(c, a); next.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
                faces = next;
            }
            return g.mesh(new Float32Array(points.flat()), [[0, 3]], new Uint32Array(faces.flat()));
        });
        const size = 1.32 * (1 + s.bass * 0.12);
        g.use("ferro", FERRO_VS, FERRO_FS, { uAmp: 1, uModel: M.chain(M.translate(0, 0.45, 0), M.rotateY(s.flow * 0.35), M.rotateX(s.flow * 0.22), M.scale(size * (1 + s.hit * 0.05))) });
        g.draw(body);
        for (let i = 0; i < 10; i++) {
            // Drops torn off by the kick fall back on their own orbit.
            const a = noise("f", i) * TAU + s.flow * (0.5 + noise("fs", i) * 0.7), lift = 1.75 + s.bands[(i * 2) % 24] * 1.5 + s.hit * 0.5;
            const tilt = (noise("ft", i) - 0.5) * 2.6;
            const r = 0.05 + 0.10 * noise("fr", i) + 0.05 * s.bass;
            g.solid(g.sphere(16), M.chain(M.translate(0, 0.45, 0), M.rotateZ(tilt), M.rotateY(a), M.translate(lift, 0, 0), M.scale(r)), { color: [0.02, 0.02, 0.02], metal: 0.4 });
        }

        // Carousel: the line's cues sit on a circle; the current one is in front.
        const cue = g.cue;
        if (cue) {
            const radius = 2.55;
            const line = cues.filter(item => item.line === cue.line);
            const step = Math.min(TAU / Math.max(5, line.length), 1.05);
            const slide = cue.position - 1 + ease.back((time - cue.start) / entry(cue, 0.34));
            const turn = cue.position === 0 ? 0 : slide;
            const arrive = ease.out((time - line[0].start) / 0.4);
            const leave = ease.in((time - line[line.length - 1].end) / 0.45);
            if (leave < 1) for (const item of line) {
                const offset = item.position - turn;
                const angle = offset * step;
                if (Math.abs(angle) > Math.PI) continue;
                const front = Math.max(0, 1 - Math.abs(offset));
                const lead = item.index === cue.index;
                const view = g.view(7.2 - radius);
                const place = g.layout(item, "wide", { width: view.width * 0.72, height: view.height * 0.32, max: 1.2 });
                const shrink = 0.42 + 0.58 * ease.smooth(front);
                const pop = item.position <= cue.position ? 1 : 0.85;
                const x = Math.sin(angle) * radius * (1.12 + leave * 2), z = Math.cos(angle) * radius;
                const y = -0.5 * Math.cos(angle) - 0.05 - o.offsetY * view.height * 1.4 + (1 - arrive) * -4 + leave * (item.position % 2 ? 4 : -4);
                place.items.forEach((word, index) => {
                    if (lead && time < word.word.start) return;
                    g.word(word.word.text, "wide", M.chain(M.translate(x, y, z), M.rotateY(angle * 0.85), M.rotateX(-0.12 + Math.sin(s.flow * 0.9 + item.position) * 0.05),
                        M.scale(shrink * pop * (1 + front * s.hit * 0.09)), M.translate(word.x, word.y, 0), M.scale(word.size)),
                    { color: g.V.mix(g.V.mix(colors.ink, colors.bg, 0.55), colors.ink, ease.smooth(front)), side: colors.accent, emit: 0.22 * front, sideEmit: 0.9 * front * o.glow, depth: 0.3, bevel: 1, metal: 0.12 });
                });
            }
        }
        return { bloom: 0.35 + 0.25 * s.hit, shift: 0.05 + 0.16 * s.hit, vignette: 0.55, cut: 1 };
    });

    /* -------------------------------------------------------------- city --
       The spectrum as a skyline. The camera flies down the avenue while the
       words rise from the wet road as buildings of their own. */
    const CITY_VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; uniform mat4 uVP; uniform float uTravel; uniform vec4 uClear; out vec3 vPos, vNormal, vLocal; flat out float vId, vBand, vTall; out float vFar;
        void main(){ int col=gl_InstanceID%16, row=gl_InstanceID/16; float side=col<8?-1.:1.; float c=float(col%8), gap=1.75; float r=floor(uTravel/gap)+float(row); float id=r*16.+float(col); vId=id;
          float band=uBands[int(mod(c*3.+r*5.,24.))]; vBand=band; float x=side*(2.35+c*1.62+(h11(id)-.5)*.35), along=r*gap; float ahead=along-uTravel;
          float tall=(.5+2.6*h11(id+3.)*h11(id+3.)+c*.22)*(.42+1.35*band)+.12*uHit;
          float seen=(abs(x)-.8)*uClear.y/max(ahead,.5); float cover=smoothstep(uClear.x+1.3,uClear.x+.5,seen)*smoothstep(uClear.y+1.4,uClear.y+.6,ahead);
          tall*=mix(1.,.07,cover*uClear.w); tall*=mix(1.,.62,smoothstep(uClear.x+1.,uClear.x,seen)*uClear.w); vTall=tall;
          vec3 s=vec3(1.05+.35*h11(id+7.),tall,1.05+.4*h11(id+8.)); vec3 w=vec3(x,0.,-along)+vec3(aPos.x,aPos.y+.5,aPos.z)*s; vPos=w; vNormal=aNormal; vLocal=vec3(aPos.x*s.x,(aPos.y+.5)*tall,aPos.z*s.z); vFar=ahead/60.; gl_Position=uVP*vec4(w,1.); }`;
    const CITY_FS = `in vec3 vPos, vNormal, vLocal; flat in float vId, vBand, vTall; in float vFar; out vec4 frag; uniform float uDim; uniform vec3 uHaze;
        void main(){ vec3 c=uBg*.35*(.4+.6*max(dot(vNormal,normalize(vec3(.3,.7,.5))),0.));
          if(abs(vNormal.y)<.5){ vec2 q=vec2(abs(vNormal.x)>.5?vLocal.z:vLocal.x,vLocal.y)*vec2(6.5,5.); vec2 cell=floor(q), f=fract(q); float on=step(.42,h21(cell+vId*.37)); float lit=smoothstep(vTall*.15,0.,vLocal.y-vTall*(.25+.9*vBand));
            float pane=smoothstep(.12,.2,f.x)*smoothstep(.12,.2,1.-f.x)*smoothstep(.2,.3,f.y)*smoothstep(.12,.2,1.-f.y);
            vec3 tone=mix(uInk,uAccent,step(.45,h11(vId+1.))); c+=tone*pane*on*(.05+.75*lit*(.2+vBand)+.6*uHit*step(.86,h21(cell+floor(uFlow*3.))))*uGlow; }
          float cap=smoothstep(.07,.0,vTall-vLocal.y); c+=uAccent*cap*(.2+1.5*vBand)*uGlow;
          c=mix(c,uHaze,smoothstep(.25,1.,vFar)); frag=vec4(c*uDim,1.); }`;
    Engine.register("city", g => {
        const { M, ease, signal: s, options: o, colors, time, noise } = g;
        const cam = o.camera;
        const travel = s.flow * 4.4 + 100;
        const eye = [Math.sin(s.flow * 0.35) * 0.75 * cam, 1.35 + Math.sin(s.flow * 0.27) * 0.35 * cam + s.hit * 0.06, -travel];
        const DISTANCE = 7.4;
        const target = [Math.sin(s.flow * 0.22) * 0.5 * cam, 1.75, -travel - DISTANCE];
        const roll = Math.sin(s.flow * 0.29) * 0.06 * cam;
        g.camera(eye, target, { roll });
        const haze = g.V.mix(colors.bg, colors.accent, 0.13);
        g.backdrop("city-sky", `in vec2 vUv; out vec4 frag; void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.)); float y=p.y+.02;
            vec3 c=mix(mix(uBg,uAccent,.20),uBg*.7,smoothstep(-.05,.42,y)); vec2 q=p-vec2(0.,.16); float d=length(q); float disc=smoothstep(.005,-.005,d-.185-.03*uBass);
            float cuts=smoothstep(-.02,.02,sin(q.y*70.-uFlow*2.)+.55+q.y*7.); c+=mix(uAccent,uInk,smoothstep(-.16,.24,q.y)*.55)*(disc*cuts*(.62+.25*uLevel)+.13*exp(-d*5.)*(.6+uBass))*uGlow;
            c+=uInk*step(.9975,h21(floor(vUv*uSize/3.)))*smoothstep(.1,.5,y)*(.3+.7*uHigh); frag=vec4(c,1.); }`);

        // The skyline ducks around the words so nothing covers them.
        const cues = g.near(0.2, 0.3);
        const box = { width: g.view(DISTANCE).width * 0.7, height: g.view(DISTANCE).height * 0.4, max: 2.3 };
        const clear = [0, DISTANCE - 0.6, 0, 0];
        for (const cue of cues) {
            const half = Math.max(...g.layout(cue, "tall", box).items.map(item => Math.abs(item.x) + item.width / 2));
            const amount = ease.smooth((time - cue.start + 0.2) / 0.24) * (1 - ease.smooth((time - cue.end) / 0.3));
            clear[0] = Math.max(clear[0], half * amount);
            clear[3] = Math.max(clear[3], amount);
        }
        const scene = mirror => {
            g.camera(eye, target, { roll, mirror });
            g.use("city", CITY_VS, CITY_FS, { uTravel: travel, uClear: clear, uDim: mirror ? 0.5 : 1, uHaze: haze });
            g.draw(g.cube(), { instances: 16 * 34 });
            for (const cue of cues) {
                const view = g.view(DISTANCE);
                const out = Math.max(0, time - cue.end) / 0.3;
                const place = g.layout(cue, "tall", box);
                const ages = revealed(cue, time), span = entry(cue, 0.5);
                const hold = g.clamp((time - cue.start) / Math.max(0.25, cue.end - cue.start));
                place.items.forEach((item, index) => {
                    if (ages[index] < 0) return;
                    const rise = ease.elastic(ages[index] / span);
                    const bottom = 0.1 + (place.rows - 1) * 0.56 * 1.12 * item.size;
                    const cap = g.glyph(item.word.text, "tall").cap * item.size;
                    const y = bottom + cap / 2 + item.y - o.offsetY * view.height;
                    const z = -travel - DISTANCE + hold * 0.9 + ease.in(out) * 7.6;
                    g.word(item.word.text, "tall", M.chain(M.translate(target[0] + item.x, g.mix(-cap * 1.4, y, rise) + ease.in(out) * 1.4, z), M.rotateY(Math.sin(s.flow * 0.7 + index) * 0.13 + (noise(cue.index, "c") - 0.5) * 0.35 * (1 - hold)),
                        M.scale(item.size * (1 + s.hit * 0.03), item.size * (1 + s.hit * 0.10), item.size)),
                    { color: colors.ink, side: colors.accent, emit: 0.14, sideEmit: 0.8 * o.glow, depth: 0.55, bevel: 0.6, floor: 0, fog: mirror ? 0.45 : 0, fogColor: g.V.mix(haze, [0, 0, 0], 0.4) });
                });
            }
        };
        scene(true);
        // Wet road: mostly mirror, a little of its own colour, lane marks.
        g.camera(eye, target, { roll });
        g.state({ blend: "over", write: true });
        g.use("road", `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform float uTravel; out vec3 vPos; void main(){ vPos=vec3((aPos.x-.5)*40.,0.,-uTravel+4.-aPos.y*66.); gl_Position=uVP*vec4(vPos,1.); }`,
            `in vec3 vPos; out vec4 frag; uniform float uTravel; uniform vec3 uHaze; void main(){ float ahead=-vPos.z-uTravel; float a=mix(.58,.97,smoothstep(3.,38.,ahead)); a+=.12*(vnoise(vPos.xz*vec2(3.,1.2))-.5);
              vec3 c=mix(uBg*.16,uHaze*.7,smoothstep(8.,55.,ahead)); float lane=smoothstep(.05,.03,abs(vPos.x))*step(.5,fract(vPos.z*.55)); float curb=smoothstep(.05,.02,abs(abs(vPos.x)-1.62));
              c+=uInk*lane*.5+uAccent*curb*(.35+1.6*uBands[int(mod(floor(-vPos.z*1.4),24.))])*uGlow; a=clamp(max(a,max(lane*.6,curb)),0.,1.); frag=vec4(c*a,a); }`,
            { uTravel: travel, uHaze: haze });
        g.draw(g.quad());
        g.state();
        scene(false);
        return { bloom: 0.42 + 0.25 * s.hit, shift: 0.08 + 0.2 * s.hit, vignette: 0.45, cut: 0.9 };
    });

    /* ----------------------------------------------------------- windows --
       Every phrase opens a glass window in space, stacked like Flip 3D.
       The pile breathes with the bass and collapses when the line ends. */
    const PANE_W = 640, PANE_H = 420, SHADOW = 28;
    function pane(g, cue, shown) {
        const { options: o, noise } = g;
        const words = cue.words.slice(0, shown).map(word => word.text);
        const kind = [0, 2, 1, 0, 3, 2][cue.index % 6];
        const key = "pane|" + [cue.index, shown, words.join(" "), kind, o.bg, o.ink, o.accent, o.font, o.fontFamily, o.size].join("|");
        return g.remember(key, 28, () => {
            const board = g.board;
            const pen = board.getContext("2d");
            board.width = PANE_W + SHADOW * 2; board.height = PANE_H + SHADOW * 2;
            pen.translate(SHADOW, SHADOW);
            const round = (x, y, w, h, r) => { pen.beginPath(); pen.moveTo(x + r, y); pen.arcTo(x + w, y, x + w, y + h, r); pen.arcTo(x + w, y + h, x, y + h, r); pen.arcTo(x, y + h, x, y, r); pen.arcTo(x, y, x + w, y, r); pen.closePath(); };
            pen.save(); pen.shadowColor = "rgba(0,0,0,.55)"; pen.shadowBlur = SHADOW * 0.8; pen.shadowOffsetY = 6; pen.fillStyle = "#24435f"; round(2, 2, PANE_W - 4, PANE_H - 4, 14); pen.fill(); pen.restore();
            pen.save(); round(0, 0, PANE_W, PANE_H, 14); pen.clip(); pen.clearRect(0, 0, PANE_W, PANE_H);
            const glass = pen.createLinearGradient(0, 0, PANE_W, PANE_H); glass.addColorStop(0, "rgba(196,222,246,.86)"); glass.addColorStop(0.35, "rgba(126,170,212,.72)"); glass.addColorStop(1, "rgba(158,196,230,.82)");
            pen.fillStyle = glass; pen.fillRect(0, 0, PANE_W, PANE_H);
            const gloss = pen.createLinearGradient(0, 0, 0, 26); gloss.addColorStop(0, "rgba(255,255,255,.75)"); gloss.addColorStop(1, "rgba(255,255,255,.12)"); pen.fillStyle = gloss; pen.fillRect(0, 0, PANE_W, 24);
            pen.restore();
            pen.strokeStyle = "rgba(20,40,60,.85)"; pen.lineWidth = 2; round(1, 1, PANE_W - 2, PANE_H - 2, 13); pen.stroke();
            pen.strokeStyle = "rgba(255,255,255,.75)"; pen.lineWidth = 2; round(3.5, 3.5, PANE_W - 7, PANE_H - 7, 11); pen.stroke();
            const title = ["brat.exe", "lyrics.txt", "C:\\brat\\", "bass.wav"][kind];
            pen.font = '600 21px "Segoe UI", "Selawik", system-ui, sans-serif'; pen.textBaseline = "middle"; pen.textAlign = "left"; pen.shadowColor = "#fff"; pen.shadowBlur = 12; pen.fillStyle = "#0b1a28"; pen.fillText(title, 20, 27); pen.shadowBlur = 0;
            const button = (x, w, top, bottom, mark) => {
                const face = pen.createLinearGradient(0, 4, 0, 34); face.addColorStop(0, top); face.addColorStop(0.5, bottom); face.addColorStop(1, top); pen.fillStyle = face; pen.fillRect(x, 3, w, 30); pen.strokeStyle = "rgba(20,30,45,.65)"; pen.lineWidth = 1.5; pen.strokeRect(x, 3, w, 30);
                pen.strokeStyle = "#fff"; pen.lineWidth = 3.4; pen.beginPath(); const c = x + w / 2; if (mark === "x") { pen.moveTo(c - 6, 12); pen.lineTo(c + 6, 24); pen.moveTo(c + 6, 12); pen.lineTo(c - 6, 24); } else if (mark === "o") pen.rect(c - 6, 12, 12, 11); else { pen.moveTo(c - 7, 23); pen.lineTo(c + 7, 23); } pen.stroke();
            };
            button(PANE_W - 172, 42, "rgba(230,240,250,.8)", "rgba(140,175,205,.8)", "_"); button(PANE_W - 129, 42, "rgba(230,240,250,.8)", "rgba(140,175,205,.8)", "o"); button(PANE_W - 86, 66, "#e79a86", "#b8331c", "x");
            // Contents: note, brat square, console, dialog.
            const x = 14, y = 48, w = PANE_W - 28, h = PANE_H - 62;
            const paper = [o.accent, "#ffffff", "#0a0a0a", "#f4f7fb"][kind];
            const readable = hex => g.luminance(Engine.toLinear(hex)) > 0.3 ? "#101010" : "#ffffff";
            pen.fillStyle = paper; pen.fillRect(x, y, w, h); pen.strokeStyle = "rgba(20,40,60,.7)"; pen.lineWidth = 1.5; pen.strokeRect(x, y, w, h);
            const area = { x: x + 26, y: y + (kind === 1 ? 40 : kind === 2 ? 48 : 18), w: w - 52, h: h - (kind === 1 ? 58 : kind === 2 ? 70 : kind === 3 ? 92 : 36) };
            if (kind === 1) { pen.fillStyle = "#eef2f8"; pen.fillRect(x, y, w, 30); pen.fillStyle = "#33475b"; pen.font = '18px "Segoe UI", system-ui, sans-serif'; pen.fillText("File    Edit    View    ?", x + 14, y + 16); }
            if (kind === 3) {
                pen.fillStyle = "#e6ecf4"; pen.fillRect(x, y + h - 62, w, 62); const ok = pen.createLinearGradient(0, y + h - 48, 0, y + h - 14); ok.addColorStop(0, "#fafdff"); ok.addColorStop(1, "#b9d9f2");
                pen.fillStyle = ok; pen.fillRect(x + w - 146, y + h - 48, 128, 34); pen.strokeStyle = "#3c7fb1"; pen.lineWidth = 2; pen.strokeRect(x + w - 146, y + h - 48, 128, 34); pen.fillStyle = "#10253a"; pen.textAlign = "center"; pen.font = '600 18px "Segoe UI", system-ui, sans-serif'; pen.fillText("OK", x + w - 82, y + h - 30);
            }
            if (kind === 2) { pen.fillStyle = "#9fd89f"; pen.font = '700 24px Consolas, "Courier New", monospace'; pen.textAlign = "left"; pen.fillText("C:\\brat>", x + 18, y + 28); }
            const family = o.font === "project" ? "700 {s}px " + o.fontFamily : ['400 {s}px "Arial Narrow", "Brat Scene Tall", "Brat Scene Wide", Arial, sans-serif', '700 {s}px "Segoe UI", system-ui, Arial, sans-serif', '700 {s}px Consolas, "Courier New", monospace', '700 {s}px "Segoe UI", system-ui, Arial, sans-serif'][kind];
            const label = words;
            const all = cue.words.map(word => word.text);
            pen.font = family.replace("{s}", 100);
            const wide = text => pen.measureText(text).width / 100;
            const fit = Engine.layoutWords(all.map(text => ({ text })), word => wide(word.text), { width: area.w, height: area.h, max: 190 * Math.min(1.3, o.size) });
            pen.font = family.replace("{s}", Math.max(8, fit.size)); pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = kind === 2 ? "#e8ffe8" : readable(paper);
            fit.items.slice(0, label.length).forEach(item => pen.fillText(item.word.text, area.x + area.w / 2 + item.x, area.y + area.h / 2 - item.y));
            const gl = g.gl, handle = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, handle); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, board); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return handle;
        }, handle => g.gl.deleteTexture(handle));
    }
    const PANE_VS = `layout(location=0) in vec2 aPos; uniform mat4 uVP, uModel; uniform vec2 uHalf; out vec2 vUv; out vec3 vPos; void main(){ vUv=vec2(aPos.x,1.-aPos.y); vec4 w=uModel*vec4((aPos*2.-1.)*uHalf,0.,1.); vPos=w.xyz; gl_Position=uVP*w; }`;
    const PANE_FS = `in vec2 vUv; in vec3 vPos; out vec4 frag; uniform sampler2D uTex; uniform float uAlpha, uLight, uFade; void main(){ vec4 t=texture(uTex,vUv); vec3 c=pow(t.a>0.?t.rgb/t.a:vec3(0),vec3(2.2))*uLight;
          float shine=exp(-pow((vUv.x+vUv.y*.6-1.6+3.*fract(uFlow*.11))*5.,2.)); c+=shine*.16*vec3(1.); float a=t.a*uAlpha*mix(1.,smoothstep(1.15,.35,1.-vUv.y),uFade); frag=vec4(c*a,a); }`;
    Engine.register("windows", g => {
        const { M, ease, signal: s, options: o, time, cues, current, noise } = g;
        g.board = g.shape("board", () => ({ canvas: root.document.createElement("canvas") })).canvas;
        const cam = o.camera, tall = g.aspect < 0.9;
        g.camera([-0.9 * cam + Math.sin(s.flow * 0.4) * 0.9 * cam, 0.35 + Math.sin(s.flow * 0.33) * 0.4 * cam, 7 - 0.25 * s.hit * cam], [0.15, 0.1, -0.6], { roll: Math.sin(s.flow * 0.25) * 0.045 * cam });
        g.backdrop("aero", `in vec2 vUv; out vec4 frag; void main(){ vec2 p=(vUv-.5)*vec2(max(uAspect,1.),max(1./uAspect,1.)); vec3 c=mix(uBg*1.25,uBg*.32,smoothstep(.0,.95,length(p-vec2(-.1,.08))));
            for(int i=0;i<4;i++){ float k=float(i); float y=.16*sin(p.x*(2.1+k*.7)+uFlow*(.35+.11*k)+k*1.9)+.07*sin(p.x*5.-uFlow*.6+k)-.12+.10*k; float d=abs(p.y-y); float b=uBands[int(k)*5+2]; c+=mix(uInk,uAccent,k*.3)*(.009*(.5+2.*b)/(d+.012))*(.35+.5*b)*uGlow; c+=mix(uInk,uBg,.5)*.07*smoothstep(.3,.0,y-p.y)*step(p.y,y)*(.4+b); }
            float a=atan(p.y+.55,p.x); c+=uInk*.05*pow(.5+.5*sin(a*22.+uFlow*.4),4.)*(.3+uMid)*smoothstep(-.6,.5,p.y); frag=vec4(c,1.); }`);

        const view = g.view(7);
        const halfW = Math.min(view.width * (tall ? 0.42 : 0.37), 2.9), halfH = halfW * (PANE_H + SHADOW * 2) / (PANE_W + SHADOW * 2);
        const list = [];
        if (current >= 0) {
            const now = cues[current];
            for (let i = current; i >= 0 && i > current - 10; i--) {
                const cue = cues[i];
                const last = cues.findLast(item => item.line === cue.line);
                const next = cues[last.index + 1];
                // The pile drops when the next line starts, or after a pause.
                const fallAt = Math.min(next ? next.start : Infinity, last.end + 0.7);
                const fall = time - fallAt - (last.index - cue.index) * 0.035;
                if (fall > 1.1) continue;
                const depth = Math.min(cue.line === now.line ? current - i : last.index - i, 9);
                const push = cue.line === now.line && i !== current ? ease.out((time - now.start) / entry(now, 0.3)) - 1 : 0;
                list.push({ cue, depth: Math.max(0, depth + push), fall: Math.max(0, fall), newest: i === current });
            }
        }
        const floor = -view.height * 0.36;
        const show = mirror => {
            for (const item of [...list].reverse()) {
                const { cue, fall } = item;
                const p = ease.back((time - cue.start) / entry(cue, 0.36)), k = item.depth;
                const spread = 1 + s.bass * 0.35, side = noise(cue.index, "side") - 0.5;
                const settle = ease.smooth(k);
                const x = -0.28 - k * (tall ? 0.24 : 0.52) * -1 * spread + side * 0.3, y = k * (tall ? 0.62 : 0.36) * spread + (noise(cue.index, "lift") - 0.5) * 0.25 - o.offsetY * view.height;
                const turn = -0.10 - 0.42 * settle * (tall ? 0.6 : 1) + Math.sin(s.flow * 0.8 + cue.index) * 0.06;
                const drop = 7.5 * fall * fall;
                const model = M.chain(mirror ? M.chain(M.translate(0, 2 * floor, 0), M.scale(1, -1, 1)) : M.identity(),
                    M.translate(x + side * fall * 3, y - drop + (1 - Math.min(1, p)) * -0.7, -k * 0.95 * spread + (1 - p) * 1.6 + (item.newest ? s.hit * 0.28 : 0)),
                    M.rotateY(turn + (1 - p) * 0.7 * Math.sign(side || 1)), M.rotateX(-0.04 + (1 - p) * -0.35 + fall * 1.6), M.rotateZ(side * 0.10 + fall * side * 5 + Math.sin(s.flow * 1.1 + cue.index) * 0.012),
                    M.scale(Math.max(0.05, 0.55 + 0.45 * p) * (item.newest ? 1 + s.hit * 0.035 : 1)));
                const shown = cue.words.filter(word => word.start <= time + 1e-6).length || 1;
                const alpha = Math.min(1, (time - cue.start) / 0.08) * Math.max(0, 1 - Math.max(0, k - 6.5) / 2.5) * Math.max(0, 1 - fall * 0.9);
                g.use("pane", PANE_VS, PANE_FS, { uModel: model, uHalf: [halfW, halfH], uTex: pane(g, cue, shown), uAlpha: alpha * (mirror ? 0.28 : 1), uLight: mirror ? 0.6 : 1 - Math.min(0.45, k * 0.055), uFade: mirror ? 1 : 0 });
                g.draw(g.quad());
            }
        };
        g.state({ depth: false, blend: "over" });
        show(true);
        show(false);
        g.state();
        return { bloom: 0.22 + 0.2 * s.hit, shift: 0.04 + 0.22 * s.hit, vignette: 0.45, cut: 1.02, flash: s.hit * 0.04 };
    });
})(typeof globalThis !== "undefined" ? globalThis : window);
