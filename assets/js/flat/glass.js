/* A window on a rainy night: the words are written with a finger on the fogged
 * glass, and through them the lights of the city are sharp again. Drops run
 * down, more with the high notes; the lights breathe with the music. The camera
 * leans towards each word as it is sung: pane, drops and town lie at different
 * depths, so they slide over one another. */
import { open, clamp, css, blend, TAU } from "./kit.js";
import { follow, stopsOf } from "../stage/follow.js";
export const faces = ["hand"];

const FRAGMENT = `
uniform sampler2D uTown, uMarks; uniform float uClear, uMove, uRain; uniform vec3 uEye, uLook; uniform float uRoll;
// Still drops on a grid, each one born and dried at its own time.
vec3 beads(vec2 p, float size, float seed, float amount){
  vec2 q=p/size, id=floor(q), f=fract(q)-.5; vec3 sum=vec3(0.);
  float a=h21(id+seed), b=h21(id*1.7+seed+9.1), c=h21(id*2.3+seed+4.7);
  if(c>amount) return sum;
  float life=fract(uTime*(.03+.05*b)+a), r=(.12+.26*b*b)*smoothstep(0.,.08,life)*(1.-smoothstep(.85,1.,life));
  vec2 o=f-(vec2(a,b)-.5)*(.9-2.*r); o.y*=.86; o.x*=1.+.25*(c-.2);
  float l=length(o), k=1.-smoothstep(r*.86,r,l);
  return vec3(o/max(r,1e-3),1.)*k;
}
// Running drops: they stop, gather and slip down their own column.
vec3 runner(vec2 p, float size, float seed, out float trail){
  float col=floor(p.x/size); float a=h11(col+seed), b=h11(col*1.31+seed+3.7);
  float span=2.6+2.*b, t=uTime*(.10+.16*a)*(.6+.7*uRain)+b*span*3.; float turn=floor(t); float u=fract(t);
  float slip=u+.055*sin(u*37.+a*20.)*(1.-u)+.03*sin(u*71.+b*9.);
  float x0=(col+.5+(h11(col+turn*7.3+seed)-.5)*.55)*size;
  float wob=.006*sin(p.y*23.+a*50.)+.004*sin(p.y*57.+b*30.);
  float y=-1.35+slip*3.1; trail=0.;
  if(h11(col*3.1+turn+seed)>.62) return vec3(0.);
  float r=size*(.13+.08*a), dx=p.x-x0-wob, dy=p.y-y;
  trail=(1.-smoothstep(r*.45,r*.95,abs(dx)))*smoothstep(-.9,-.02,dy)*step(dy,0.);
  // What the drop leaves behind breaks up into beads.
  vec2 q=vec2(dx,mod(p.y,.05)-.025); float bead=r*.42*h11(floor(p.y/.05)+col)*smoothstep(-1.,-.1,dy)*step(dy,-r);
  vec3 left=vec3(q/max(bead,1e-3),1.)*(1.-smoothstep(bead*.8,bead,length(q)));
  vec2 o=vec2(dx,dy*(dy<0.?.62:.95)); float l=length(o), k=1.-smoothstep(r*.86,r,l);
  return k>0.?vec3(o/r,1.)*k:left;
}
const float REST=1.35, FAR=1.5;
void main(){
  vec2 s=side(), q=(vUv-.5)*s; float cr=cos(uRoll), sr=sin(uRoll); q=mat2(cr,sr,-sr,cr)*q;
  // One ray for each point of the picture, through the pane and on to the town.
  vec3 fw=normalize(uLook-uEye), rt=normalize(cross(vec3(0.,-1.,0.),fw)), dn=cross(rt,fw);
  rt=normalize(rt); vec3 ray=fw*REST+rt*q.x+dn*q.y;
  vec2 p=uEye.xy-ray.xy*uEye.z/ray.z, wetSide=uEye.xy-ray.xy*(uEye.z+.035)/ray.z;
  vec2 beyond=(uEye.xy-ray.xy*(uEye.z+FAR)/ray.z)*REST/(REST+FAR);
  vec2 uv=p/s+.5, tv=beyond/s*.80+.5;
  vec4 marks=texture(uMarks,uv); vec2 px=1./uSize;
  float wet=marks.r, thick=textureLod(uMarks,uv,3.).r;
  // Edges of the finger marks stand up a little and bend the light.
  vec2 e=px*uSize.y/360.; vec2 slope=vec2(textureLod(uMarks,uv+vec2(e.x,0),1.5).r-textureLod(uMarks,uv-vec2(e.x,0),1.5).r,
    textureLod(uMarks,uv+vec2(0,e.y),1.5).r-textureLod(uMarks,uv-vec2(0,e.y),1.5).r);
  float t1,t2; vec3 d1=runner(wetSide,.115,1.3,t1), d2=runner(wetSide+vec2(.04,.3),.073,7.7,t2);
  mat2 turn=mat2(.82,.57,-.57,.82); vec2 pt=turn*wetSide;
  vec3 b1=beads(pt,.061,2.,.24+.3*uRain), b2=beads(pt.yx+.013,.029,5.,.30+.3*uRain);
  b1.xy=b1.xy*turn; b2.xy=b2.yx*turn;
  // The finger has wiped the drops away along with the fog.
  float dry=1.-smoothstep(.05,.35,thick); b1*=dry; b2*=dry; d2*=dry; t2*=dry;
  vec3 drop=d1.z>0.?d1:d2.z>0.?d2:b1.z>0.?b1:b2; float body=drop.z;
  float open_=clamp(max(wet,max(t1,t2*.8)),0.,1.);
  vec2 bend=-drop.xy*body*(.10+.05*dot(drop.xy,drop.xy))+slope*.035;
  vec2 at=tv+bend/s*vec2(1.,1.);
  vec3 sharp=textureLod(uTown,at,mix(1.2,.0,body)).rgb;
  // Fog: the town as a soft glow, plus the pale film itself.
  vec3 haze=textureLod(uTown,tv,5.).rgb*.55+textureLod(uTown,tv,3.1).rgb*.45;
  float film=.80+.20*fbm(p*2.6+vec2(3.,uTime*.006))+.05*(vnoise(p*190.)-.5);
  vec3 bg=dsp(uBg), fog=haze*1.08+(bg*.50+vec3(.07,.08,.10))*film*.62*(.75+.35*uLevel);
  // Breath: denser towards the edges of the pane.
  fog+=(.05+.05*bg)*smoothstep(.2,.9,length(p));
  vec3 clear=sharp*1.12;
  // Through the words the town is seen at its brightest.
  vec3 near=textureLod(uTown,at,1.8).rgb; clear=mix(clear,1.-(1.-near*1.25)*(1.-dsp(uInk)*(.52+.16*uLevel)),wet);
  vec3 col=mix(fog,clear,open_);
  if(body>0.){
    vec3 lens=textureLod(uTown,vec2(.5)+(tv-.5)*.6-drop.xy/s*.30,1.5).rgb; float edge=dot(drop.xy,drop.xy);
    vec3 water=mix(lens*1.35,col,.30)+vec3(.6)*smoothstep(.16,.0,length(drop.xy-vec2(-.33,-.42)));
    water*=1.-.45*smoothstep(.45,1.,edge)*smoothstep(.5,-.6,drop.y); water+=lens*.5*smoothstep(.3,1.,drop.y)*edge;
    col=mix(col,water,body*.92);
  }
  // Light caught by the wet rim of each stroke.
  float rim=clamp(length(slope)*1.7,0.,1.);
  vec3 ink=dsp(uInk); float lit=dot(normalize(slope+1e-4),normalize(vec2(.5,.8)));
  col+=ink*rim*(.10+.30*max(lit,0.))*(.7+.6*uHit)-rim*.12*max(-lit,0.);
  col+=ink*(.05+.09*uHit)*thick*(1.-wet)*uGlow;
  col*=1.-.30*dot(q,q); col+=(h21(gl_FragCoord.xy+floor(uTime*24.))-.5)*.018;
  float alpha=1.; if(uClear>.5){ alpha=clamp(wet*.92+rim,0.,1.); col=mix(ink,vec3(1.),.3)*(1.-.4*rim); }
  frag=vec4(lin(col*alpha),alpha);
}`;

/* The town beyond the glass, out of focus: lamps, windows, cars. */
function town(k, g, pen) {
    const { W, H } = k, { bg, accent, ink } = k.colors, s = g.signal;
    const sky = pen.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, css(blend(bg, [0, 0, 0], 0.55))); sky.addColorStop(0.62, css(blend(bg, accent, 0.10))); sky.addColorStop(1, css(blend(bg, [0, 0, 0], 0.72)));
    pen.fillStyle = sky; pen.fillRect(0, 0, W, H);
    const lamps = [accent, blend(accent, [255, 255, 255], 0.55), [255, 92, 78], [96, 190, 255], blend(bg, [160, 220, 255], 0.7), [255, 214, 140]];
    const disc = (x, y, r, color, power) => {
        const glow = pen.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, css(color, 0.62 * power)); glow.addColorStop(0.82, css(color, 0.50 * power)); glow.addColorStop(0.93, css(blend(color, [255, 255, 255], 0.35), 0.62 * power)); glow.addColorStop(1, css(color, 0));
        pen.fillStyle = glow; pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill();
    };
    pen.globalCompositeOperation = "lighter";
    // Buildings: columns of small windows, each floor listening to its own note.
    for (let i = 0; i < 46; i++) {
        const x = W * (0.02 + 0.96 * g.noise("wx", i)), y = H * (0.16 + 0.42 * g.noise("wy", i)), power = 0.38 + 0.8 * s.bands[(i * 5) % 24];
        disc(x, y, 20 + 26 * g.noise("wr", i), k.pick(lamps, "w", i), power);
    }
    // Street lamps in perspective.
    for (let i = 0; i < 11; i++) for (const sign of [-1, 1]) {
        const deep = (i + 0.4) / 11, near = Math.pow(1 - deep, 1.7);
        disc(W * 0.5 + sign * (40 + near * W * 0.62), H * 0.62 - near * H * 0.34, 14 + near * 84, lamps[0], 0.62 + 0.6 * s.bass);
    }
    // Cars: white ones come, red ones go.
    for (let i = 0; i < 9; i++) {
        const come = i % 2 === 0, trip = (time => time - Math.floor(time))(k.time * (0.05 + 0.04 * g.noise("cs", i)) * (0.4 + 0.6 * g.options.camera) + g.noise("cp", i));
        const near = Math.pow(come ? trip : 1 - trip, 2.4), x = W * 0.5 + (come ? -1 : 1) * (18 + near * W * 0.55), y = H * 0.64 + near * H * 0.30, r = 9 + near * 66;
        const fade = Math.min(1, trip * 8, (1 - trip) * 8);
        for (const wing of [-1, 1]) disc(x + wing * r * 1.25, y, r, come ? blend(ink, [255, 240, 205], 0.6) : [255, 52, 40], (0.75 + 0.5 * s.hit) * fade);
        // and their light on the wet street
        pen.fillStyle = css(come ? [255, 236, 200] : [255, 52, 40], 0.10 * fade); pen.fillRect(x - r * 1.9, y + r, r * 3.8, H * 0.2 * (0.3 + near));
    }
    pen.globalCompositeOperation = "source-over";
}

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k;
    const write = cue => k.fit(cue.words, "hand", { x: W / 2, y: H * (0.47 - g.options.offsetY), w: W * 0.80, h: H * (k.wide ? 0.62 : 0.54), max: k.tall ? 330 : 300 });
    const marks = k.sheet("marks", pen => {
        pen.fillStyle = pen.strokeStyle = "#fff"; pen.textAlign = "left";
        for (const cue of g.near(0, 1.6)) {
            const items = write(cue);
            const last = cue.index === g.current, breath = last ? clamp((time - cue.end - 0.5) / 1.6) : Math.max(k.gone(cue, 0.5), clamp((time - cue.end) / 0.35));
            const fade = 1 - ease.smooth(breath);
            if (fade <= 0) continue;
            items.forEach((item, i) => {
                const p = k.sung(item.word, 0.6), age = time - item.word.start;
                if (p <= 0) return;
                const lean = (g.noise("lean" + cue.index, i) - 0.5) * 0.07, wide = item.width + item.size * 0.3;
                pen.save();
                pen.globalAlpha = fade;
                pen.translate(item.x - item.width / 2, item.y + items.base + (g.noise("up" + cue.index, i) - 0.5) * item.size * 0.12); pen.rotate(lean);
                // The finger travels from left to right.
                pen.beginPath(); pen.rect(-item.size * 0.2, -item.size * 1.4, wide * ease.smooth(p) + item.size * 0.06, item.size * 2.4); pen.clip();
                pen.font = k.font("hand", item.size); pen.lineWidth = item.size * 0.052;
                pen.fillText(item.text, 0, 0); pen.strokeText(item.text, 0, 0);
                pen.restore();
                // Water gathers at the foot of the letters and runs.
                for (let j = 0; j < 1 + Math.min(3, item.text.length / 3); j++) {
                    const wait = 0.35 + g.noise("dw" + cue.index + "/" + i, j) * 1.5, go = clamp((age - wait) / 2.2);
                    if (!go) continue;
                    const x = item.x + item.width * (g.noise("dx" + cue.index + "/" + i, j) - 0.5) * 0.9, y = item.y + items.base - item.size * 0.05;
                    const long = item.size * (0.35 + 1.1 * g.noise("dl" + cue.index + "/" + i, j)) * ease.out(go), thick = item.size * 0.035;
                    pen.globalAlpha = fade * 0.9; pen.lineWidth = thick;
                    pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo(x + Math.sin(i * 3 + j) * thick, y + long / 2, x, y + long); pen.stroke();
                    pen.beginPath(); pen.arc(x, y + long, thick * 1.15, 0, TAU); pen.fill();
                }
            });
        }
    }, { mips: true });
    const view = k.sheet("town", pen => town(k, g, pen), { mips: true, scale: 0.5 });
    // Where to lean: the middle of the word, from the middle of the pane.
    const placed = new Map();
    const lean = follow(stopsOf(g.cues, g.current, (word, cue, i) => {
        if (!placed.has(cue)) placed.set(cue, write(cue));
        const item = placed.get(cue)[i];
        return [(item.x - W / 2) / 1000, (item.y - H / 2) / 1000, 1];
    }, [0, 0, 0]), time, 0.20);
    const m = g.options.camera, drift = [Math.sin(time * 0.31) * 0.05 + Math.sin(g.signal.flow * 0.4) * 0.03, Math.cos(time * 0.27) * 0.035];
    const [x, y, near] = lean;
    k.finish("glass", FRAGMENT, { uTown: view, uMarks: marks, uRain: clamp(0.35 + 0.9 * g.signal.high),
        uEye: [(x * 1.9 + drift[0]) * m, (y * 1.5 + drift[1]) * m, 1.35 - (0.10 * near + 0.035 * g.signal.hit) * m], uLook: [x * 0.30 * m, y * 0.34 * m, 0], uRoll: -x * 0.20 * m });
    return { exact: true, bloom: 0, vignette: 0 };
}
