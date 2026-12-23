/* Seventies: the outline of the words echoes outwards in bands of colour, like
 * a record sleeve. One phrase melts into the next, the bands flow with the
 * music and the bass bends the whole sheet. */
import { open, clamp } from "./kit.js";
export const faces = ["groovy", "block"];

const FRAGMENT = `
uniform sampler2D uNow, uOld; uniform float uTurn, uBeat, uClear, uMove, uEmpty, uSeed; uniform vec2 uKick;
vec3 band(float n, vec3 a, vec3 b, vec3 c){
  float i=mod(n,5.);
  vec3 deep=a*.42, warm=mix(b,a,.45);
  return i<1.?a:i<2.?mix(c,vec3(1.),.06):i<3.?b:i<4.?warm:deep;
}
float words(vec2 at, vec2 s){
  vec2 safe=clamp(at,.004,.996); float beyond=length((at-safe)*s);
  float a=texture(uOld,safe).r-beyond, b=texture(uNow,safe).r-beyond;
  // The two outlines meet halfway like drops: a soft union while they change.
  float swing=sin(uTurn*3.14159), k=.09*swing+1e-3, h=clamp(.5+.5*(b-a)/k,0.,1.);
  return mix(mix(a,b,uTurn),mix(a,b,h)+k*h*(1.-h),.35*swing);
}
void main(){
  vec2 s=side(), p=(vUv-.5)*s; float t=uFlow;
  vec2 q=p;
  float swell=.010+.022*uBass+.010*uHit;
  q+=uMove*swell*vec2(sin(q.y*7.+t*1.1+uSeed),cos(q.x*6.-t*.9+uSeed));
  q+=uMove*.006*vec2(sin(q.y*19.-t*1.7),cos(q.x*17.+t*1.3));
  q*=1.-.035*uHit*uMove;
  vec2 at=q/s+.5;
  float d=words(at,s), block=d;
  // The block shadow of the lettering, longer on the beat.
  vec2 reach=vec2(.0032,.0042)*(1.+.35*uHit*uMove);
  for(int i=1;i<9;i++) block=max(block,words(at-reach*float(i)/s,s)-.0004*float(i));
  float ring=length(p-vec2(0.,.02))*.8-.12; d=mix(d,-ring,uEmpty); block=mix(block,-ring,uEmpty);
  float w=max(fwidth(d),1e-4);
  float inside=clamp(d/w+.5,0.,1.)*(1.-uEmpty);
  vec3 bg=dsp(uBg), ink=dsp(uInk), ac=dsp(uAccent);
  // Bands grow wider away from the letters and never stop travelling out.
  float far=max(-block,0.), width=.040+.010*uMid;
  float n=pow(far/width,.86)*(1.+.10*uGlow*uBass)-t*.55; float i=floor(n), f=fract(n), wn=max(fwidth(n),1e-4);
  vec3 col=mix(band(i+100.,bg,ac,ink),band(i+101.,bg,ac,ink),wn<.7?smoothstep(1.-wn,1.,f):.5);
  // First band round the letters is always dark, so they can be read.
  vec3 edge=bg*.22; float rim=.009+.003*uBass;
  col=mix(col,edge,(1.-smoothstep(rim-w,rim+w,far))*(1.-uEmpty));
  vec3 face=mix(ink,vec3(1.),.12);
  col=mix(col,face,inside);
  // Old print: grain, faded inks, a worn centre fold.
  vec2 px=gl_FragCoord.xy; float g=vnoise(p*420.)*.6+vnoise(p*130.)*.4;
  col=mix(col,col*.90+.055,.7); col+=(g-.5)*.055*uGlow;
  col*=1.-.20*dot(p,p);
  float alpha=1.;
  if(uClear>.5){ alpha=max(inside,(1.-smoothstep(rim*3.-w,rim*3.+w,far))*(1.-uEmpty)); }
  frag=vec4(lin(col*alpha),alpha);
}`;

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k;
    const now = g.cue, old = g.cues[g.current - 1] || null, project = g.options.font + g.options.fontFamily + g.options.size + g.options.offsetY;
    const small = 340 / 1000, w = Math.round(W * small), h = Math.round(H * small);
    const shape = cue => {
        const tilt = cue ? (g.noise("tilt", cue.index) - 0.5) * 0.16 : 0;
        return g.field("groovy|" + w + "x" + h + "|" + project + "|" + (cue ? cue.index + "|" + cue.text : ""), 6, w, h, pen => {
            if (!cue) return;
            pen.scale(w / W, h / H); pen.textAlign = "center";
            const items = k.fit(cue.words, "groovy", { x: 0, y: 0, w: W * 0.8, h: H * 0.6, max: 400 });
            pen.translate(W / 2, H * (0.5 - g.options.offsetY)); pen.rotate(tilt);
            for (const item of items) {
                pen.font = k.font("groovy", item.size);
                pen.fillText(item.text, item.x, item.y + items.base);
            }
        });
    };
    const turn = now ? ease.smooth((time - now.start) / Math.min(0.30, (now.end - now.start) * 0.5)) : 0;
    const closing = now ? clamp((time - now.end - 0.6) / 0.8) : 1;
    k.finish("groovy", FRAGMENT, { uNow: shape(now), uOld: shape(old), uTurn: old ? turn : now ? 1 : 0, uSeed: now ? now.index * 0.7 : 0,
        uEmpty: !now ? 1 : Math.max(ease.smooth(closing), old || turn >= 1 ? 0 : 1 - turn) });
    return { exact: true, bloom: 0, vignette: 0 };
}
