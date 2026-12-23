/* Halftone: the canvas is a grid of dots, and the words are simply where the
 * dots grow. Rings of sound run through the grid. */
import { open, clamp } from "./kit.js";
export const faces = ["block"];

const FRAGMENT = `
uniform sampler2D uType; uniform float uClear, uMove, uCell, uBeat; uniform vec2 uLean; uniform float uSince;
void main(){
  vec2 s=side(), p=(vUv-.5)*s; float t=uFlow;
  vec2 spot=uLean*s; float away=length(p-spot);
  // The sheet swells under the word, and each beat sends a ring outwards.
  vec2 q=p-(p-spot)*(.07*exp(-away*away*9.)*uMove); q+=normalize(p-spot+1e-4)*sin(away*22.-uTime*7.)*exp(-away*2.6)*.006*uHit*uMove;
  mat2 turn=mat2(.9239,-.3827,.3827,.9239); vec2 g=turn*q/uCell, i=floor(g)+.5, f=g-i;
  vec2 home=(transpose(turn)*i*uCell); vec2 at=home/s+.5;
  float lod=log2(uCell*uSize.y/max(s.y,1e-3))-.9;
  vec4 type=textureLod(uType,at,max(0.,lod)); float ink=smoothstep(.10,.80,type.a), hot=type.a>.01?type.r/type.a:0.;
  float r0=length(home-spot), band=uBands[int(clamp(r0*13.,0.,15.))];
  float ring=.5+.5*sin(r0*17.-t*2.4-uTime*1.2), field=.10+.10*ring*(.4+uLevel)+.34*band*(.35+.65*ring)+.13*uHit*exp(-pow((r0-uSince*2.2)*5.,2.));
  float size=mix(field*(.7+.3*uGlow),.60+.07*uBass+.05*ring*uLevel,ink);
  float d=length(f)-size, w=max(fwidth(d),1e-4)*.8, dot_=1.-smoothstep(-w,w,d);
  vec3 bg=dsp(uBg), a=dsp(uAccent), c=mix(mix(bg,a,.55+.45*ring),mix(dsp(uInk),mix(dsp(uInk),a,.0),hot),smoothstep(.25,.6,ink));
  float alpha=dot_*(uClear>.5?smoothstep(.2,.5,ink):1.);
  vec3 col=mix(bg,c,alpha); frag=uClear>.5?vec4(lin(c)*alpha,alpha):vec4(lin(col),1.);
}`;

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, layouts = new Map();
    const layout = cue => { if (!layouts.has(cue)) layouts.set(cue, k.fit(cue.words, "block", { x: W / 2, y: H * (0.5 - g.options.offsetY), w: W * 0.86, h: H * (k.wide ? 0.74 : 0.60), max: k.tall ? 400 : 360 })); return layouts.get(cue); };
    const lean = k.lean((word, cue, i) => { const item = layout(cue)[i]; return [item.x, item.y]; }, 0.14);
    const type = k.sheet("type", pen => {
        pen.textAlign = "center";
        for (const cue of g.near(0, 0.3)) {
            const items = layout(cue), gone = k.gone(cue, 0.25);
            for (const item of items) {
                const p = clamp((k.since(item.word) + 0.04) / k.quick(item.word, 0.16));
                if (p <= 0) continue;
                pen.globalAlpha = ease.smooth(p) * (1 - gone); pen.font = k.font("block", item.size * (0.9 + 0.1 * p)); pen.fillStyle = "#000";
                pen.lineWidth = item.size * 0.02; pen.strokeStyle = "#000";
                pen.fillText(item.text, item.x, item.y + items.base); pen.strokeText(item.text, item.x, item.y + items.base);
            }
        }
    }, { mips: true, scale: Math.min(1, 1100 / Math.min(g.width, g.height)) });
    const word = g.cue?.words.findLast(w => w.start <= time);
    // Finer dots when the letters are small.
    const small = g.cue ? layout(g.cue).size : 300;
    k.finish("dots", FRAGMENT, { uType: type, uCell: clamp(small * 0.043, 5.5, 14) / 1000, uLean: lean, uSince: word ? time - word.start : 0 });
    return { exact: true, bloom: 0, vignette: 0 };
}
