/* Spiaggia: a real cove, photographed all around ("Secluded Beach", Poly Haven).
 * The photograph lies on the ground and on the sky, so the camera can move in
 * it. The words are dug in its wet sand with the photographed sun as light,
 * the sea of the picture moves, and a wave comes in to wash each line away.
 * Shell and starfish are scans of the Smithsonian collections.
 *
 * Units: 1 = the height of the camera (about 1.6 m). The ground is y = -1 and
 * the sea lies towards -z; in the shaders z grows towards the sea. */
import { follow, stopsOf } from "./follow.js";
import { layPage, pageAt, pagesOf } from "./pages.js";

const TURN = 207;                                         // where the camera looks, in degrees around the photograph
const SUN = [0.345, 0.530, -0.775];
// The edge of the water in the photograph: [x, z] pairs.
const EDGE = [[-3, 0.95], [-2.4, 1.05], [-1.5, 1.28], [-1, 1.42], [-0.5, 1.72], [0, 2.12], [1, 2.34], [2, 2.25], [3, 2.1]];
const FAR = 40;
// Where the high definition part lies in the panorama: left, bottom, right, top.
const NEAR = [159 / 360, 22 / 180, 287 / 360, 104 / 180].map(n => n.toFixed(6)).map(Number);

// A piece of the photographed shallows without rocks, in metres (x, z, width, depth), and how much its edges overlap to repeat without a seam.
const TILE = [0.42, 2.38, 1.75, 1.35, 0.55];
const SHALLOW = `uniform sampler2D uNear;
vec3 open(vec3 c){ c=pow(c,vec3(2.2)); return min(c/(1.004-c),vec3(40.)); }
vec3 at(vec2 p, float lod){ float u=${(TURN / 360).toFixed(5)}+atan(p.x,p.y)/6.2831853, v=.5-atan(1.,length(p))/3.1415927; vec2 q=(vec2(u,v)-vec2(${NEAR[0]},${NEAR[1]}))/vec2(${NEAR[2] - NEAR[0]},${NEAR[3] - NEAR[1]}); return open(textureLod(uNear,q,lod).rgb); }
void main(){
  vec2 size=vec2(${TILE[2]},${TILE[3]}), over=vec2(${TILE[4]}), q=vUv*size; vec3 sum=vec3(0.), mean=vec3(0.); float w2=0.;
  for(int i=0;i<25;i++) mean+=at(vec2(${TILE[0]},${TILE[1]})+(size+over)*(vec2(i%5,i/5)+.5)/5.,6.)/25.;
  for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 p=q+vec2(x,y)*size; if(p.x>size.x+over.x||p.y>size.y+over.y) continue;
    vec2 w=smoothstep(vec2(0.),over,p)*(1.-smoothstep(size,size+over,p)); float k=w.x*w.y; vec2 a=vec2(${TILE[0]},${TILE[1]})+p; vec3 around_=at(a,6.5);
    sum+=(at(a,0.)*mean/max(around_,mean*.3)-mean)*k; w2+=k*k; }
  frag=vec4(max(mean+sum/sqrt(max(w2,1e-4)),mean*.2),1.);
}`;

const COMMON = `precision highp float; precision highp sampler2D;
uniform sampler2D uPhoto, uNear, uWater, uGrain, uWaves, uFoam, uDug; uniform vec3 uEye, uSun, uTint, uSea, uInk; uniform float uTime, uFlow, uBass, uLevel, uHigh, uHit, uGlow, uClear, uMove;
in vec3 vAt; out vec4 frag;
const float PI=3.14159265;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .55*vnoise(p)+.29*vnoise(p*2.1+7.3)+.16*vnoise(p*4.3+1.7); }
vec2 around(vec3 d){ return vec2(${(TURN / 360).toFixed(5)}+atan(d.x,-d.z)/(2.*PI), .5+asin(clamp(d.y/length(d),-1.,1.))/PI); }
vec3 open(vec3 c){ c=pow(c,vec3(2.2)); return min(c/(1.004-c),vec3(40.)); }
// Smooth enlargement of a picture: four reads placed on a cubic curve.
vec3 smooth_(sampler2D image, vec2 uv, vec2 size){
  vec2 p=uv*size-.5, i=floor(p), f=p-i; vec2 f2=f*f, f3=f2*f, w0=f2-.5*(f3+f), w1=1.5*f3-2.5*f2+1., w3=.5*(f3-f2), w2=1.-w0-w1-w3;
  vec2 s=w1+w2, a=(i-.5)/size, b=(i+.5+w2/s)/size, c=(i+2.5)/size;
  vec3 r=textureLod(image,vec2(b.x,a.y),0.).rgb*s.x*w0.y+textureLod(image,vec2(a.x,b.y),0.).rgb*w0.x*s.y+textureLod(image,b,0.).rgb*s.x*s.y+textureLod(image,vec2(c.x,b.y),0.).rgb*w3.x*s.y+textureLod(image,vec2(b.x,c.y),0.).rgb*s.x*w3.y;
  return clamp(r/(s.x*w0.y+w0.x*s.y+s.x*s.y+w3.x*s.y+s.x*w3.y),0.,1.);
}
// The whole view, and over it the part seen from close in high definition. How fine the
// picture must be read (gx, gy) is worked out once, before any branch: inside one it is
// not defined, and the same frame would come out different from time to time.
vec3 photo(vec2 uv, vec2 gx, vec2 gy){
  vec2 q=(uv-vec2(${NEAR[0]},${NEAR[1]}))/vec2(${NEAR[2] - NEAR[0]},${NEAR[3] - NEAR[1]}), e=min(q,1.-q), one=vec2(textureSize(uPhoto,0)), two=vec2(textureSize(uNear,0));
  vec2 part=vec2(${NEAR[2] - NEAR[0]},${NEAR[3] - NEAR[1]}), g=(abs(gx)+abs(gy))*one, h=(abs(gx)+abs(gy))/part*two; float close_=smoothstep(0.,.03,min(e.x,e.y)); vec3 wide=vec3(0.), near=vec3(0.);
  if(close_<1.) wide=max(g.x,g.y)>.9?textureLod(uPhoto,uv,max(0.,log2(max(g.x,g.y)))).rgb:smooth_(uPhoto,uv,one);
  if(close_>0.) near=max(h.x,h.y)>.9?textureGrad(uNear,q,gx/part,gy/part).rgb:smooth_(uNear,q,two);
  return open(mix(wide,near,close_));
}
vec3 lightness(vec3 c){ return vec3(dot(c,vec3(.25,.6,.15))); }
// The photographed water really travels: two copies of it slide towards the shore, each
// one fading out before it has gone too far and starting again, never both at once.
const float TURN_=5.2;
vec2 flowing(float k){ float a=fract(uTime/TURN_+k); return vec2((a-.5)*TURN_,1.-abs(2.*a-1.)); }
vec3 travel(vec2 p, vec2 way, vec2 gx, vec2 gy){
  vec3 sum=vec3(0.), calm=open(textureLod(uPhoto,around(vec3(p.x,-1.,-p.y)),3.5).rgb); float w2=0.;
  for(int i=0;i<2;i++){ vec2 f=flowing(float(i)*.5), q=p+way*f.x; vec2 uv=around(vec3(q.x,-1.,-q.y)); if(textureLod(uWater,uv,0.).r<.6) uv=around(vec3(p.x,-1.,-p.y)); sum+=photo(uv,gx,gy)*f.y; w2+=f.y*f.y; }
  return max(calm+(sum-calm)/sqrt(w2),calm*.25);
}
// The sea of the photograph, set in motion. Music only lights it up.
vec3 sea(vec2 uv, vec2 p, float wet, vec2 gx, vec2 gy){
  float r=length(p); vec3 still_=photo(uv,gx,gy); if(r>30.) return still_;
  float swell=sin(p.y*1.5+uTime*.75+.9*sin(p.x*.45))*uMove; vec2 way=vec2(.02,.085+.022*r)*uMove;
  vec3 c=travel(p+vec2(0.,.030*swell),way,gx,gy), calm=open(textureLod(uPhoto,uv,3.5).rgb); c=mix(still_,c,wet*(1.-smoothstep(16.,30.,r)));
  c*=1.+.10*swell*wet; c=mix(c,c*mix(vec3(1.),uSea,.85),wet);
  // Glints catch more sun with the beat; the water itself is not moved by it.
  c+=max(c-calm,0.)*wet*(-.42+(.65*uLevel+.35*uBass+.40*uHigh)*uGlow);
  return c;
}
// Shallow water of the same photograph, for the wave that runs over the sand: x along the shore, d out to sea.
uniform sampler2D uShallow;
vec3 shallows(vec2 p, vec2 gx, vec2 gy){
  const vec2 k=1.55/vec2(${TILE[2].toFixed(2)},${TILE[3].toFixed(2)}); vec3 mean=textureLod(uShallow,vec2(.5),12.).rgb, sum=vec3(0.); float w2=0.;
  for(int i=0;i<2;i++){ vec2 f=flowing(float(i)*.5), q=p+vec2(.01,.055)*uMove*f.x+float(i)*vec2(.71,.43); sum+=(textureGrad(uShallow,q*k,gx*k,gy*k).rgb-mean)*f.y; w2+=f.y*f.y; }
  // Brighter glints are gathered in, or the water would turn to milk.
  vec3 c=max(mean+sum/sqrt(w2),mean*.2); return c/(1.+.16*max(c/mean-1.,0.));
}
`;

// The edge of the water and how far a wave comes. The beach has two stretches, left and
// right: each has its own wave, so one is washed while the other is written on.
const SHORE = `
uniform float uEdge[${EDGE.length}], uFront, uWetTo; uniform vec2 uMid, uSeed;
float pick(vec2 v, float x){ return mix(v.x,v.y,smoothstep(uMid.x,uMid.y,x)); }
float edge(float x){
  float r=uEdge[0];
  ${EDGE.slice(1).map(([x], i) => `r=mix(r,uEdge[${i + 1}],smoothstep(${EDGE[i][0].toFixed(2)},${x.toFixed(2)},x));`).join(" ")}
  return r;
}
// The side of a tongue of water is round and uneven, not a wall.
float bank(vec2 p){ return p.x+.42*(vnoise(vec2(p.y*2.1+3.7,uSeed.x*5.))-.5)+.13*(vnoise(vec2(p.y*6.3,uSeed.y*9.))-.5); }
float lobes(float x){ float s=pick(uSeed,x); return .20*(vnoise(vec2(x*.95+s*7.,s))-.5)+.09*(vnoise(vec2(x*2.7+s*3.,4.+uTime*.05))-.5)+.022*(vnoise(vec2(x*9.,s*5.+uTime*.10))-.5); }
float still(float x){ return edge(x)+.05-.075*uFront*(.75+.5*vnoise(vec2(x*.9+3.,uTime*.12)))+lobes(x)*.25; }
`;

const DOME = COMMON + `void main(){ if(uClear>.5) discard; vec2 uv=around(vAt), gx=dFdx(uv), gy=dFdy(uv); float wet=textureLod(uWater,uv,0.).r; vec3 c=wet>.01?sea(uv,vAt.xz*vec2(1.,-1.)/max(.02,-vAt.y),wet,gx,gy):photo(uv,gx,gy); frag=vec4(c,1.); }`;

const GROUND = COMMON + SHORE + `
uniform vec4 uRect; uniform float uDeep; uniform vec2 uSurge, uRush, uDry; uniform vec4 uBird; uniform float uWing, uLap;
float front(vec2 p){ return mix(still(p.x),uWetTo+lobes(p.x),pick(uSurge,bank(p))); }
vec2 inside(vec2 p){ return (p-uRect.xy)/(uRect.zw-uRect.xy); }
float dug(vec2 p){ vec2 q=inside(p); if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) return 0.; return textureLod(uDug,q,0.).r*uDeep; }
float bubbles(vec2 p){
  vec2 i=floor(p), f=fract(p); float a=9., b=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), r=.5+.40*sin(6.28*vec2(h21(i+g),h21(i+g+17.3))); float d=length(g+r-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; }
  return b-a;
}
void main(){
  vec2 p=vec2(vAt.x,-vAt.z), eye=vec2(uEye.x,-uEye.z); vec3 view=normalize(vec3(vAt.x,-1.,vAt.z)-uEye); float r=length(p);
  vec2 away=(p-eye)/(uEye.y+1.);                                              // how far a look slides for each step down
  vec2 uv=around(vec3(p.x,-1.,-p.y)); vec2 gx=dFdx(uv), gy=dFdy(uv), px=dFdx(p), py=dFdy(p); float wetPhoto=texture(uWater,uv).r;
  if(r>7.){ if(uClear>.5) discard; frag=vec4(wetPhoto>.01?sea(uv,p,wetPhoto,gx,gy):photo(uv,gx,gy),1.); return; }

  /* The sheet of water that runs over the sand. */
  float line=front(p), gap=p.y-line, e_=.02; vec2 away_=vec2(gap-(p.y-front(p-vec2(e_,0.))),e_+front(p-vec2(0.,e_))-line)/e_; float in_=gap/max(1.,length(away_)), rush=pick(uRush,p.x), surge=pick(uSurge,bank(p)), own=1.-smoothstep(.10,.75,p.y-edge(p.x));
  own*=1.-smoothstep(-.05,.10,p.y-edge(p.x))*(1.-smoothstep(.09,.24,dot(open(textureLod(uPhoto,uv,1.5).rgb),vec3(.33))));   // not over the rocks
  float cover=smoothstep(0.,.012,in_)*(uClear>.5?0.:1.);
  float depth=clamp(in_*.075,0.,.055)+.006*smoothstep(0.,.05,in_);
  // The water slides over the sand in one piece, together with what it carries.
  float slid=mix(2.1,uWetTo,max(uSurge.x,uSurge.y)); vec2 on=vec2(p.x,p.y-slid);
  vec2 lean=(textureGrad(uWaves,on*.42,px*.42,py*.42).xy+.6*textureGrad(uWaves,on*.95+.37,px*.95,py*.95).xy-.8)*.9*uMove; float lip=(1.-smoothstep(0.,.045,in_))*cover;
  lean+=vec2(0.,-.55*lip);
  vec2 q=p+(lean*.45+away*.35)*depth*cover*own;

  /* Down into the groove, then back up towards the sun. */
  float top=.016*uDeep, low=0.; vec2 s=q;
  vec2 box=inside(q); float near_=step(-.02,box.x)*step(box.x,1.02)*step(-.02,box.y)*step(box.y,1.02);
  float sunny=1., open_=1.; vec2 slope=vec2(0.);
  if(near_>.5&&uDeep>.001){
    float bottom=-1.05*uDeep, last=top, was=dug(q-away*top); vec2 a=q-away*top; float ha=top;
    for(int i=1;i<=22;i++){ float h=mix(top,bottom,float(i)/22.); vec2 b=q-away*h; float g=dug(b); if(g>=h){ float over=g-h, under=ha-was; float t=under/max(1e-5,under+over); s=mix(a,b,t); last=mix(ha,h,t); break; } a=b; ha=h; was=g; s=b; last=h; }
    low=dug(s);
    vec2 to=normalize(uSun.xz*vec2(1.,-1.)); float rise=uSun.y/length(uSun.xz), reach=(top-low)/rise+.004, block=0.;
    float shift=h21(gl_FragCoord.xy)*.8;
    for(int i=0;i<14;i++){ float t=reach*(float(i)+shift+.3)/14.; block=max(block,(dug(s+to*t)-low-t*rise)/(.0022+t*.09)); }
    sunny=1.-smoothstep(0.,1.,block);
    float e=.0032; slope=vec2(dug(s+vec2(e,0.))-dug(s-vec2(e,0.)),dug(s+vec2(0.,e))-dug(s-vec2(0.,e)))/(2.*e);
    float round=0.; for(int i=0;i<6;i++){ float a=float(i)*1.0472+shift*6.; round+=max(0.,dug(s+vec2(cos(a),sin(a))*.030)-low); }
    open_=1./(1.+round/6./.018);
  }
  vec2 at=around(vec3(s.x,-1.,-s.y)); vec3 base=photo(at,gx,gy);
  // Very close the photograph ends: scanned sand adds the finest grain and its relief.
  vec3 g1=textureGrad(uGrain,s*1.15,px*1.15,py*1.15).rgb, g2=textureGrad(uGrain,s.yx*2.9+.3,px.yx*2.9,py.yx*2.9).rgb; float closeBy=(1.-smoothstep(1.2,3.6,r))*(1.-wetPhoto);
  base*=mix(1.,(g1.b/.50)*(g2.b/.50),closeBy*.35);
  float speck=h21(floor(s*900.)), size=vnoise(s*260.); base*=1.+closeBy*(.08*(speck-.5)+.10*(size-.5));
  vec2 tilt=slope*1.1-closeBy*((g1.rg-.5)*.45+(g2.rg-.5)*.35)+closeBy*(vec2(size,vnoise(s*260.+31.))-.5)*.16;
  vec3 n=normalize(vec3(-tilt.x,1.,tilt.y));
  float groove=clamp(-low/max(uDeep,.001),0.,1.);
  // Shadow of a gull that flies over.
  if(uBird.z>0.){ vec2 b=s-uBird.xy; float c=cos(uBird.w), k=sin(uBird.w); b=mat2(c,-k,k,c)*b/uBird.z; float w=abs(b.x);
    float wing=abs(b.y-(.16-.55*w*uWing)*smoothstep(0.,.5,w)*1.2+.26*w*w)-.13*(1.-w)*smoothstep(1.02,.8,w); float body=length(b*vec2(1.,.36))-.085; float bird=1.-smoothstep(-.03,.11,min(wing+step(1.02,w),body)); sunny*=1.-.72*bird; }
  float flat_=1.+4.2*uSun.y, relit=(open_*(.55+.45*n.y)+4.2*max(dot(n,uSun),0.)*sunny)/flat_;
  // Under the crust the sand is damp.
  vec3 sand=base*mix(vec3(1.),uTint,1.-wetPhoto)*relit; sand*=mix(vec3(1.),vec3(.40,.325,.26)*uInk,smoothstep(.18,.75,groove));

  /* Wet where the last wave has been: darker, and it mirrors the sky. */
  float reach=uWetTo+lobes(p.x), wet=max(cover,pick(uDry,p.x)*smoothstep(-.02,.05,p.y-reach))*own; sand*=mix(vec3(1.),vec3(.66,.60,.55),wet*.62);
  vec3 col=sand;
  if(uClear<.5){
    vec3 m=normalize(mix(n,vec3(-lean.x*.10,1.,lean.y*.10),max(cover,wet*.55))); vec3 back=reflect(view,m); back.y=abs(back.y);
    float fres=.02+.98*pow(1.-clamp(dot(-view,m),0.,1.),5.); vec3 sky=min(open(textureLod(uPhoto,around(back),3.5).rgb),vec3(1.5));
    float hot=max(dot(back,uSun),0.);
    vec3 mirror=sky*fres*(.6+.6*wet)+vec3(1.,.95,.86)*pow(hot,60.)*mix(.38,.02,cover)*uGlow;
    vec3 water=sand;
    if(cover>0.){
      // Real shallow water: thin at the front, where it only plays with the light on the sand, then deeper.
      vec3 real=shallows(on,px,py), mean=textureLod(uShallow,vec2(.5),12.).rgb; real+=max(real-mean*1.4,0.)*(.5*uLevel+.3*uBass+.4*uHigh)*uGlow;
      vec3 light=clamp(real/max(mean,.02),.45,3.2); float deep_=smoothstep(.03,.75,in_)*own;
      water*=mix(vec3(1.),light,smoothstep(0.,.10,in_)*.55*own);
      // Sand lifted from the writing that has just collapsed.
      vec2 w=inside(q); float cloud=any(lessThan(w,vec2(0.)))||any(greaterThan(w,vec2(1.)))?0.:textureLod(uDug,w+lean*.012,0.).g; cloud*=.55+.9*fbm(q*9.+lean*2.);
      water=mix(water,base*vec3(1.02,.92,.80)*.92,clamp(cloud,0.,1.)*.62*own);
      water*=mix(vec3(1.),exp(-vec3(4.2,1.9,1.9)/max(uSea,vec3(.2))*depth),own);
      water=mix(water,real*mix(vec3(1.),uSea,.5),deep_*.46);
    }
    col=mix(sand,water,cover)+mirror*wet;
    // Foam from a photograph of sea foam: it thins out into lace.
    vec2 f=vec2(p.x,on.y*.85)*.95, fx=px*vec2(.95,.81), fy=py*vec2(.95,.81); f+=.03*vec2(fbm(on*5.),fbm(on*5.+9.)); vec3 lace=vec3(textureGrad(uFoam,f,fx,fy).r,textureGrad(uFoam,f*2.3+.4,fx*2.3,fy*2.3).r,textureGrad(uFoam,f+vec2(.006,.012),fx,fy).r);
    float body=clamp(lace.x*.72+lace.y*.42,0.,1.);
    float push=clamp(rush,0.,1.), lace_=exp(-max(in_,0.)/(.16+.34*push))*(.36+.44*push)+.16*exp(-max(in_,0.)/.9)*surge;
    float rim=smoothstep(.0,.008,in_)*(1.-smoothstep(.012,.03+.045*push+.03*vnoise(vec2(p.x*14.,3.)),in_))*mix(clamp(.35+.9*uLap,0.,1.),1.,smoothstep(.02,.25,surge));
    float foam=max(smoothstep(1.-lace_,1.32-lace_,body),rim*(.45+.55*smoothstep(.1,.5,body)))*own*cover;
    float cells=smoothstep(.0,.30,bubbles(on*95.)); foam*=.90+.10*cells;
    col*=1.-.30*smoothstep(1.-lace_,1.3-lace_,lace.z)*own*cover*(1.-foam);
    col=mix(col,vec3(1.28,1.24,1.16)*(.62+.50*body+.25*(lace.x-lace.z)),foam*.94);
    // A thin shadow in front of the lip.
    col*=1.-.30*smoothstep(-.016,0.,in_)*(1.-cover)*own;
    if(wetPhoto>.01){ vec3 live=sea(uv,p,wetPhoto,gx,gy); col=mix(live,col,own*(1.-wetPhoto*.0)); col=mix(col,live,wetPhoto*(1.-own*cover*.55)); }
    // The sun comes and goes slowly with how full the music is.
    frag=vec4(col*(.94+.15*uLevel*uGlow),1.);
  } else {
    float ink=smoothstep(.10,.42,groove); vec3 c=mix(uTint*vec3(.72,.55,.34),uInk*.16,.35)*1.35*relit; frag=vec4(c*ink,ink);
  }
}`;

/* Softened copies of the writing: red narrow, green wide. */
const SOFTEN = `uniform sampler2D uTex; uniform vec2 uWay; uniform vec3 uFine; void main(){ vec2 way=uWay*(vUv.x<uFine.z?uFine.x:uFine.y), s=vec2(0.); float a=0., b=0.; for(int i=-9;i<=9;i++){ float x=float(i), w=exp(-x*x/18.), v=exp(-x*x/30.); s.x+=texture(uTex,vUv+way*x*1.1).r*w; a+=w; s.y+=textureLod(uTex,vUv+way*x*5.,2.).@*v; b+=v; } frag=vec4(s.x/a,s.y/b,0.,1.); }`;
/* From softened writing to the height of the sand: a groove with crumbled sides.
 * Where the wave has arrived the groove fills up, its sides fall in and the sand
 * comes out smooth. The moment depends only on the place and on the wave. */
const DIG = `uniform sampler2D uTex; uniform vec4 uRect, uWave; uniform vec2 uDepth; uniform float uTime;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
${SHORE}
void main(){ vec2 p=mix(uRect.xy,uRect.zw,vUv), wob=vec2(vnoise(p*34.),vnoise(p*34.+17.))-.5, fine=vec2(vnoise(p*95.),vnoise(p*95.+5.))-.5;
  bool right=p.x>.5*(uMid.x+uMid.y); vec2 wave=right?uWave.zw:uWave.xy;
  float from=still(p.x), need=clamp((from-p.y)/(from-uWetTo-lobes(p.x)),0.,1.), since=wave.x-wave.y*(1.-sqrt(1.-need))-.10*vnoise(p*13.);
  float slump=smoothstep(0.,.26,since), gone=smoothstep(.10,.62,since);
  vec2 to=(wob*(.0055+.012*slump)+fine*.0035)/(uRect.zw-uRect.xy); vec2 s=texture(uTex,vUv+to).rg; float g=smoothstep(.30,.96,s.r), side=clamp(s.g*2.4,0.,1.)*(1.-smoothstep(0.,.45,s.r));
  float crumbs=.4*vnoise(p*70.)+.6*vnoise(p*170.+3.); float h=-g*(.90+.10*vnoise(p*60.+9.))+side*(.10+.34*crumbs);
  h=mix(h,-.50*smoothstep(.05,.8,s.g),slump)*(1.-gone);
  float cloud=smoothstep(.02,.55,s.g)*smoothstep(0.,.18,since)*(1.-smoothstep(.35,1.7,since));
  frag=vec4(h*(right?uDepth.y:uDepth.x),cloud,0.,1.); }`;

export default async function beach(kit) {
    const { THREE, clamp, mix, smooth } = kit;
    const [photo, near, water, grain, waves, foam, env, shell, star] = await Promise.all([kit.picture("textures/beach.webp", { color: false }), kit.picture("textures/beach-near.webp", { color: false }), kit.picture("textures/beach-water.webp", { color: false }),
        kit.picture("textures/beach-grain.webp", { color: false, repeat: 1 }), kit.picture("textures/waves-nor.webp", { color: false, repeat: 1 }), kit.picture("textures/foam.webp", { color: false, repeat: 1 }),
        kit.light("beach"), kit.model("seashell"), kit.model("starfish")]);
    photo.wrapS = water.wrapS = THREE.RepeatWrapping;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), color = new THREE.Color(), rest = new THREE.Color();

    const sheet = document.createElement("canvas"), pen = sheet.getContext("2d"), written = new THREE.CanvasTexture(sheet);
    written.generateMipmaps = true; written.minFilter = THREE.LinearMipmapLinearFilter; written.colorSpace = THREE.NoColorSpace;
    const target = () => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }), soft = [target(), target()], hole = target();
    const shallow = new THREE.WebGLRenderTarget(1024, 792, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    kit.run(kit.pass(SHALLOW, { uNear: near }), {}, shallow);
    const across = kit.pass(SOFTEN.replace("@", "r"), { uTex: null, uWay: null, uFine: null }), down = kit.pass(SOFTEN.replace("@", "g"), { uTex: null, uWay: null, uFine: null }), dig = kit.pass(DIG, { uTex: null, uRect: null, uWave: null, uDepth: null, uTime: null, uEdge: null, uFront: null, uWetTo: null, uMid: null, uSeed: null });

    const shared = { uPhoto: { value: photo }, uNear: { value: near }, uWater: { value: water }, uGrain: { value: grain }, uWaves: { value: waves }, uFoam: { value: foam }, uDug: { value: hole.texture }, uShallow: { value: shallow.texture },
        uEye: { value: camera.position }, uSun: { value: new THREE.Vector3(...SUN).normalize() }, uTint: { value: new THREE.Color() }, uSea: { value: new THREE.Color() }, uInk: { value: new THREE.Color() } };
    for (const name of ["uTime", "uFlow", "uBass", "uLevel", "uHigh", "uHit", "uGlow", "uClear", "uMove", "uDeep", "uFront", "uWetTo", "uWing", "uLap"]) shared[name] = { value: 0 };
    for (const name of ["uMid", "uSurge", "uRush", "uDry", "uSeed"]) shared[name] = { value: new THREE.Vector2() };
    const wave = new THREE.Vector4(), depth = new THREE.Vector2(), fine = new THREE.Vector3();
    const shore = x => EDGE.slice(1).reduce((r, [to, z], i) => mix(r, z, smooth(clamp((x - EDGE[i][0]) / (to - EDGE[i][0])))), EDGE[0][1]);
    shared.uRect = { value: new THREE.Vector4() }; shared.uBird = { value: new THREE.Vector4() }; shared.uEdge = { value: EDGE.map(e => e[1]) };
    const paint = (fragmentShader, extra) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: shared, vertexShader: "out vec3 vAt; void main(){ vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }", fragmentShader, ...extra });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(FAR, 96, 64), paint(DOME, { side: THREE.BackSide }));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(FAR, 128).rotateX(-Math.PI / 2).translate(0, -1, 0), paint(GROUND));
    dome.frustumCulled = ground.frustumCulled = false;
    scene.add(ground, dome);

    /* ---------------------------------------------------- things found there */
    const sun = new THREE.DirectionalLight(0xfff1dc, 5.2);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.002; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.6, bottom: -1.6, near: 1, far: 9 });
    sun.target.position.set(0, -1, -1.2); sun.position.copy(sun.target.position).addScaledVector(shared.uSun.value, 5);
    scene.add(sun, sun.target); scene.environment = env; scene.environmentIntensity = 3.2; scene.environmentRotation.y = Math.PI * (1.5 - TURN / 180);
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(0, -0.9985, -1.4), new THREE.ShadowMaterial({ opacity: 0.70, color: 0x140c04 }));
    catcher.receiveShadow = true; catcher.renderOrder = 2;
    const finds = new THREE.Group();
    finds.add(catcher); scene.add(finds);
    const lay = (file, size, sink) => {
        const root = file.scene, holder = new THREE.Group(), box = new THREE.Box3().setFromObject(root), span = box.getSize(new THREE.Vector3());
        root.scale.multiplyScalar(size / Math.max(span.x, span.y, span.z)); root.updateMatrixWorld(true);
        box.setFromObject(root); root.position.y -= box.min.y + span.y * size / Math.max(span.x, span.y, span.z) * sink;
        kit.shadows(root); holder.add(root); finds.add(holder);
        return holder;
    };
    star.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0xe9b184); } });
    const things = [lay(shell, 0.115, 0.12), lay(star, 0.17, 0.34)];

    return { faces: ["hand"], frame(f) {
        const { time, signal: s, options: o, aspect } = f, cam = o.camera, tall = aspect < 0.87, wide = aspect > 1.15, U = name => shared[name];
        const set = values => { for (const [name, value] of Object.entries(values)) U(name).value = value; };
        // The colours of the photograph are the reference: the chosen ones lean away from them.
        const tint = (hex, from, into, power) => { color.set(hex); rest.set(from); into.setRGB(...["r", "g", "b"].map(k => Math.pow(clamp((color[k] + 0.02) / (rest[k] + 0.02), 0.08, 4), power))); };
        tint(o.bg, "#d8b886", U("uTint").value, 0.8); tint(o.accent, "#3f8f95", U("uSea").value, 0.9); tint(o.ink, "#6b4a2c", U("uInk").value, 0.6);

        /* --------------------------------------------------- where words go */
        // Two stretches of dry sand, side by side: a page on one, the next on the other. On a slow
        // song a page is a line; on a fast one it is a few, so the waves always come at their own pace.
        const pages = pagesOf(f.cues), now_ = pageAt(pages, f.current);
        const font = f.font("hand"), STRETCH = tall ? 1.24 : 1.42, box = { width: tall ? 1.04 : wide ? 1.36 : 1.24, height: tall ? 0.94 : 0.80, max: 0.50 };
        const row = (tall ? 1.42 : 1.43) + o.offsetY * 0.9, places_ = [tall ? 0.28 : 0.30, tall ? 1.72 : wide ? 1.90 : 1.80], half = box.width / 2, bottom = row - box.height * STRETCH / 2 - 0.25;
        const sideOf = cue => cue.index % 2;
        U("uMid").value.set(places_[0] + half - 0.04, places_[1] - half + 0.04);
        const measure = word => { pen.font = font.css.replace("{size}", 100); return pen.measureText(font.upper ? word.text.toLocaleUpperCase() : word.text).width / 100; };
        const roomy = { width: box.width * clamp(o.size, 0.3, 1.12), height: box.height * Math.min(1.12, o.size), max: box.max * o.size };
        const places = new Map(), tides = new Map(), dryland = new Map();
        const layout = cue => { if (!places.has(cue)) places.set(cue, cue.lines.length > 1 ? { items: layPage(cue, measure, roomy) } : f.layout(cue.words, measure, box)); return places.get(cue); };

        // Nobody writes where the sea already is: a phrase that would touch it moves down.
        const centreOf = cue => {
            if (dryland.has(cue)) return dryland.get(cue);
            const x = places_[sideOf(cue)]; let down = 0;
            for (const item of layout(cue).items) for (const side of [-0.5, 0.5]) down = Math.max(down, row + (item.y + item.size * 0.40) * STRETCH - shore(x + item.x + side * measure(item.word) * item.size) + 0.10);
            const spot = [x, row - Math.min(down, 0.14)]; dryland.set(cue, spot); return spot;
        };

        /* ------------------------------------------------------------ waves */
        // Every page has its wave. It comes down the beach row by row, never before a word
        // has been sung, and is back in the sea before that stretch is written on again.
        const waveOf = cue => {
            if (tides.has(cue)) return tides.get(cue);
            const next = pages[cue.index + 1], again = pages[cue.index + 2], free = again ? again.start - cue.end : 9, gap = next ? next.start - cue.end : 1.5;
            const rise = clamp(free * 0.50, 0.50, 2.0), [cx, cz] = centreOf(cue); let start = -1e9;
            for (const item of layout(cue).items) {
                const read = Math.max(item.word.end, item.word.start + 0.45) + Math.max(0.30, 0.08 + clamp(gap * 0.3, 0, 0.45)), reach = measure(item.word) * item.size / 2, z = cz + (item.y + item.size * 0.45) * STRETCH;
                for (const x of [cx + item.x - reach, cx + item.x, cx + item.x + reach]) {
                    const from = shore(x) + 0.05, need = clamp((from - z) / (from - bottom));
                    start = Math.max(start, read - rise * (1 - Math.sqrt(1 - need)));
                }
            }
            const tide = { start, rise, peak: start + rise, fall: clamp((again ? again.start + 0.25 : 1e9) - start - rise, 0.55, 4.2) };
            tides.set(cue, tide); return tide;
        };
        const surge = [0, 0], rush = [0, 0], dry = [0, 0], seed = [0.2, 0.57];
        for (let i = Math.max(0, now_ - 8); i <= now_; i++) {
            const cue = pages[i], tide = waveOf(cue), k = sideOf(cue), t = time - tide.peak; if (time < tide.start) continue;
            const up = clamp(1 + t / tide.rise), back = clamp(t / tide.fall), now = t < 0 ? 1 - Math.pow(1 - up, 2) : 1 - smooth(back);
            if (now >= surge[k]) { surge[k] = now; rush[k] = t < 0 ? up * (1 - 0.35 * up) * 1.5 : 0.95 * Math.pow(1 - back, 2); seed[k] = (i * 0.37) % 1 + 0.2; }
            if (t >= 0) dry[k] = Math.exp(-Math.max(0, t - 1) / 6);
        }

        /* ---------------------------------------------------------- writing */
        const PIX = wide ? 520 : 580, rect = [places_[0] - half - 0.32, row - box.height * STRETCH / 2 - 0.30, places_[1] + half + 0.32, row + box.height * STRETCH / 2 + 0.30];
        const w = Math.round((rect[2] - rect[0]) * PIX), h = Math.round((rect[3] - rect[1]) * PIX);
        if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; written.dispose(); for (const t of [...soft, hole]) t.setSize(w >> 1, h >> 1); }
        pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h); pen.fillStyle = pen.strokeStyle = "#fff"; pen.lineJoin = pen.lineCap = "round"; pen.textAlign = "center"; pen.textBaseline = "alphabetic";
        wave.set(-1e3, 1, -1e3, 1); depth.set(0, 0); fine.set(1.5, 1.5, ((places_[0] + places_[1]) / 2 - rect[0]) / (rect[2] - rect[0]));
        for (const cue of [pages[now_ - 1], pages[now_]]) {
            if (!cue) continue;
            const place = layout(cue), tide = waveOf(cue), k = sideOf(cue), centre = centreOf(cue), quick = clamp((cue.end - cue.start) / cue.words.length * 0.9, 0.12, 0.5), size = place.items[0]?.size || 0.3;
            if (time > tide.peak + 2) continue;
            wave.setComponent(k * 2, time - tide.start); wave.setComponent(k * 2 + 1, tide.rise);
            depth.setComponent(k, clamp(size * 0.044, 0.006, 0.019)); fine.setComponent(k, clamp(size * PIX * 0.0085, 0.8, 3.2));
            place.items.forEach((item, i) => {
                const p = clamp((time - item.word.start + 0.05) / Math.min(quick, Math.max(0.12, (item.word.end - item.word.start) * 0.8)));
                if (p <= 0) return;
                const width = measure(item.word), text = font.upper ? item.word.text.toLocaleUpperCase() : item.word.text;
                pen.save(); pen.translate((centre[0] + item.x - rect[0]) * PIX, (rect[3] - centre[1] - item.y * STRETCH) * PIX); pen.rotate((f.noise("s" + cue.index, i) - 0.5) * 0.05); pen.scale(item.size * PIX / 100, item.size * PIX / 100 * STRETCH);
                pen.beginPath(); pen.rect(-width * 50 - 14, -130, (width * 100 + 28) * smooth(p), 230); pen.clip();
                pen.font = font.css.replace("{size}", 100); pen.lineWidth = o.font === "project" ? 0.01 : 1;
                pen.fillText(text, 0, 34); pen.strokeText(text, 0, 34);
                pen.restore();
            });
        }
        const deep = Math.max(depth.x, depth.y); if (deep > 0) depth.divideScalar(deep);
        written.needsUpdate = true;
        kit.run(across, { uTex: written, uWay: new THREE.Vector2(1 / w, 0), uFine: fine }, soft[0]);
        kit.run(down, { uTex: soft[0].texture, uWay: new THREE.Vector2(0, 1 / h), uFine: fine }, soft[1]);
        U("uRect").value.set(...rect); U("uSeed").value.set(...seed); U("uSurge").value.set(...surge); U("uRush").value.set(...rush); U("uDry").value.set(...dry);
        set({ uTime: time, uFront: 0.75 + 0.62 * Math.sin(time * 0.95) + 0.38 * Math.sin(time * 0.57 + 1.3), uLap: 0.5 + 0.5 * Math.cos(time * 0.95), uWetTo: bottom });
        const given = name => U(name).value;
        kit.run(dig, { uTex: soft[1].texture, uRect: given("uRect"), uWave: wave, uDepth: depth, uTime: time, uEdge: given("uEdge"), uFront: given("uFront"), uWetTo: bottom, uMid: given("uMid"), uSeed: given("uSeed") }, hole);

        set({ uFlow: s.flow, uBass: s.bass, uLevel: s.level, uHigh: s.high, uHit: s.hit, uGlow: o.glow, uClear: f.transparent ? 1 : 0, uMove: 0.6 + 0.4 * Math.min(1.5, cam), uDeep: deep });
        const pass = Math.floor(time / 6.5), fly = time / 6.5 - pass, side = f.noise(pass, "side") < 0.5 ? -1 : 1, t = fly * 2.6;      // a gull every now and then
        U("uBird").value.set(side * mix(-2.4, 2.6, t), mix(0.7, 1.9, f.noise(pass, "from")) + (f.noise(pass, "to") - 0.4) * 1.2 * t, f.noise(pass, "bird") < 0.62 && t < 1 ? 0.24 : 0, -side * (Math.PI / 2 - 0.25)); U("uWing").value = 0.5 + 0.5 * Math.sin(time * 9 + pass);

        finds.visible = !f.transparent;
        const spot = tall ? [[-0.32, 0.80, 0.6], [0.92, 0.66, 2.2]] : wide ? [[-0.80, 0.90, 0.6], [1.12, 0.74, 2.2]] : [[-0.50, 0.86, 0.6], [1.04, 0.72, 2.2]];
        things.forEach((thing, i) => { thing.position.set(spot[i][0], -1, -spot[i][1]); thing.rotation.y = spot[i][2]; });

        /* ----------------------------------------------------------- camera */
        // Between the lines it looks at the sea; then it bends over each word.
        const angles = (eye, to) => { const x = to[0] - eye[0], z = to[1] - eye[2]; return [Math.atan2(x, z), Math.atan2(-1 - eye[1], Math.hypot(x, z)), ...eye, 0]; };
        const wait = [0.02, tall ? -0.30 : wide ? -0.20 : -0.24, 0, 0, 0, 0];
        // The writing of the page must stay inside the picture: how far it goes towards the edges, 1 = there.
        const HALF = Math.tan(24 * Math.PI / 180), sides = HALF * Math.max(1, aspect), ends = new Map();
        const endsOf = cue => {
            if (!ends.has(cue)) {
                const rows = new Map(), centre = centreOf(cue);
                for (const { x, y, width, size } of layout(cue).items) { const foot = y - size * 0.35, row = rows.get(foot) || [Infinity, -Infinity]; rows.set(foot, [Math.min(row[0], x - width / 2), Math.max(row[1], x + width / 2)]); }
                ends.set(cue, [...rows].flatMap(([y, row]) => row.map(x => [centre[0] + x, centre[1] + y * STRETCH])));
            }
            return ends.get(cue);
        };
        const spread = ([a, b, ex, ey, ez, roll], cue) => {
            const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cr = Math.cos(roll), sr = Math.sin(roll); let most = 0;
            for (const [x, z] of endsOf(cue)) {
                const dx = x - ex, dy = -1 - ey, dz = ez - z, right = dx * ca + dz * sa, ahead = dx * sa - dz * ca, deep = Math.max(0.05, ahead * cb + dy * sb), up = dy * cb - ahead * sb;
                most = Math.max(most, Math.abs(right * cr - up * sr) / deep / sides, cue.lines.length > 1 ? Math.abs(right * sr + up * cr) / deep / (sides / aspect) * 1.12 : 0);
            }
            return most;
        };
        // Tried in order, the first that holds the whole page is the right one. A single line is followed
        // from standing height; a page of several is read from nearer, always with the same slope.
        const ONE = [[1, 0], [0.7, 0], [0.45, 0], [0.2, 0], [0, 0], [0, 0.10], [0, 0.20], [0, 0.32], [0, 0.46]], slope = (tall ? 41 : 46) * Math.PI / 180;
        const MANY = []; for (let away = 0.95; away < 2.4; away += 0.09) MANY.push([0.6, away], [0.25, away]);
        const pose = follow(stopsOf(pages, now_, (word, cue, i) => {
            const item = layout(cue).items[i], centre = centreOf(cue), z = item.y * STRETCH;
            // Words sung one after the other in a hurry are followed with less swing, or the picture would shake.
            const many = cue.lines.length > 1, calm = mix(0.30, 1, smooth(((cue.end - cue.start) / cue.words.length - 0.16) / 0.26));
            let to = null, near = Infinity;
            for (const [lean, higher] of many ? MANY : ONE) {
                const x = item.x * lean * calm, look = [centre[0] + x * 0.34 * cam, centre[1] + z * (many ? 0.30 : 0.42) * cam];
                const eye = many ? [look[0] - x * 0.25 * cam, higher * Math.sin(slope) - 1, look[1] - higher * Math.cos(slope)]
                    : [centre[0] * mix(1, 0.78, lean) + x * 0.42 * cam, (tall ? 0.06 : 0.30) - 0.10 * cam + higher, (tall ? 0.24 : 0.18) + z * 0.26 * cam], there = angles(eye, look);
                there[5] = -x * 0.13 * cam;
                const far = spread(there, cue); if (far < near) { near = far; to = there; }
                if (far <= 0.93) break;
            }
            return to;
        }, wait, { lead: 0.16, back: 2.2, stay: 1.3 }), time, 0.26);
        const [yaw, pitch, ex, ey, ez, roll] = pose, breath = [Math.sin(time * 0.37) * 0.012 * cam, Math.sin(time * 0.29 + 1) * 0.010 * cam];
        const eye = [ex + breath[0], ey + breath[1], -ez], a = yaw - breath[0] * 0.6, b = pitch;
        kit.aim(camera, f, eye, [eye[0] + Math.sin(a) * Math.cos(b), eye[1] + Math.sin(b), eye[2] - Math.cos(a) * Math.cos(b)], { field: 48, roll, near: 0.15, far: 90 });
        const down_ = clamp((-pitch - 0.3) / 0.3);
        return { scene, camera, back: 0x000000, sharp: mix(1.6, 1.15, down_), focus: mix(40, 3.2, down_), aperture: 0.35, blur: 0.0035, shade: 0,
            look: { film: 1.12, bloom: 0.10, vignette: 0.28, shift: 0, cut: 2.2 } };
    } };
}
