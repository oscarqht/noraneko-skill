// Picture book renderer. Everything that has a character of its own (people, animals, trees, flowers, boats, clouds) is a hand-painted card
// from the atlas, stood up in a world whose lawn and river are painted washes. The world is drawn once into three layers (paint, marks, pigment);
// page.js then lays the paint on paper, slightly out of register, and rubs the crayon line over the paper tooth.
import * as T from 'three';
T.ColorManagement.enabled = false;
export const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const V = h => new T.Vector3(...(typeof h === 'string' ? hex(h) : h));

// env: tint on things, leaf: on plants, folk: on characters, lawn / shade: on the painted lawn in light and in shadow,
// floor: tint on painted floors, soft: strength of sun shadows, wet: puddles on floors, snow: white on ground and leaves, fall: 'rain' or 'snow',
// water: glint, pale, mid, deep, sky: horizon to top, gap: bare paper left in the sky, hatch: crayon hatching in the sky, foot: colour of the small shadows under characters
export const LOOKS = {
  day: { az: 128, el: 56, env: [1, 1, 1], folk: [1, 1, 1], leaf: [1, 1, 1], lawn: [1, 1, 1], shade: [.50, .80, 1.10], clouds: 1, cloud: [1, 1, 1], water: ['#ffffff', '#cfe2f8', '#93bef0', '#5b98e3'],
    sky: ['#fbf8ea', '#dcedf8', '#a9d0f0', '#74afe3'], gap: .75, hatch: .10, foot: '#4b9f98', ink: '#6a5f52', night: 0 },
  evening: { az: 318, el: 25, env: [1, .94, .89], folk: [1, .97, .94], leaf: [1, .91, .80], lawn: [1.06, .945, .87], shade: [.62, .68, 1.12], clouds: .92, cloud: [1, .91, .88], water: ['#fffbe2', '#f8dcd4', '#cdc3e6', '#98a5dc'],
    sky: ['#fdefb0', '#fbdcc6', '#eccbe0', '#b3c6ea'], gap: .35, hatch: .18, foot: '#8b87b8', ink: '#6b5a56', night: 0, disc: { az: 338.6, el: 2.7, r: 1.3, c: '#fff6b0', glow: '#fddf83', reach: 11 }, floor: [1.05, .98, .93] },
  night: { az: 326, el: 42, env: [.72, .84, .98], folk: [.92, .945, 1], leaf: [.50, .74, .90], lawn: [.80, .92, 1.10], shade: [.44, .70, 1.08], clouds: .34, cloud: [.66, .80, 1], water: ['#e6f0fc', '#8db5ea', '#4d86d2', '#2d61b3'],
    sky: ['#a9c9ee', '#6fa4e0', '#3f7fd0', '#255cb2'], gap: .10, hatch: .85, foot: '#4478a8', ink: '#57565c', night: 1, stars: 1, disc: { az: 338.5, el: 4.6, r: 1.75, c: '#ffea3c', glow: '#e3e66c', reach: 8 }, floor: [.78, .89, 1.06] },
  // rain and snow follow the same recipe, but the user has not judged them yet
  rain: { az: 200, el: 62, env: [.985, .99, 1], folk: [1, 1, 1], leaf: [.94, .985, .99], lawn: [.95, .985, 1.01], shade: [.62, .84, 1.08], floor: [.97, .985, 1.01], clouds: .95, cloud: [.93, .955, .99], water: ['#ffffff', '#d3e3f3', '#a5c5e6', '#7aa5d6'],
    sky: ['#fbf8ec', '#e6eef4', '#c4d9eb', '#9dc0de'], gap: .45, hatch: .24, foot: '#6f9bb4', ink: '#685e55', night: 0, soft: .4, wet: 1, fall: 'rain' },
  snow: { az: 200, el: 50, env: [.96, .975, 1], folk: [.98, .99, 1], leaf: [.84, .93, 1], lawn: [.97, .985, 1], shade: [.74, .86, 1.04], floor: [.95, .97, 1], clouds: .7, cloud: [.90, .93, .98], water: ['#ffffff', '#dbe6f2', '#b3c9e2', '#8caacf'],
    sky: ['#f6f4f0', '#dde4ee', '#c3d0e2', '#a7bad6'], gap: .30, hatch: .16, foot: '#93a8c8', ink: '#665f5b', night: 0, soft: .5, snow: 1, fall: 'snow' },
};

export const U = {}; const u = (n, v) => (U[n] = { value: v });
u('uSun', new T.Vector3(.4, .8, .4)); u('uT', 0); u('uPx', .001); u('uNoise', null); u('uPaper', null); u('uStroke', null); u('uFill', null); u('uLine', null); u('uLawn', null); u('uRiver', null); u('uAtlas', new T.Vector2(4096, 4096)); u('uSh', null); u('uShM', new T.Matrix4());
for (const k of ['uEnv', 'uLeaf', 'uFolk', 'uGrass', 'uShade', 'uCloudC', 'uW0', 'uW1', 'uW2', 'uW3', 'uS0', 'uS1', 'uS2', 'uS3', 'uFoot', 'uDiscC', 'uGlowC']) u(k, new T.Vector3(1, 1, 1));
u('uGap', .5); u('uCloud', 1); u('uHatch', .1); u('uNight', 0); u('uStars', 0); u('uDisc', new T.Vector4(0, 1, 0, 0)); u('uDiscR', 12); u('uSway', 1);
u('uFloor', null); u('uFloor2', null); u('uFloorS', new T.Vector4(6, 4, 6, 4)); u('uFloorM', new T.Vector2(1, 1)); u('uFloorC', new T.Vector3(1, 1, 1)); u('uSoft', 1); u('uWet', 0); u('uSnow', 0);
u('uLN', 0); u('uLP', Array.from({ length: 12 }, () => new T.Vector4()));
// what the reference shows: distance field near the cameras, by direction beyond it, the cameras themselves. uDream: on, sweep in metres, reach, slack
u('uCovT', null); u('uCovO', new T.Vector3()); u('uCovS', new T.Vector3(1, 1, 1)); u('uDream', new T.Vector4(0, 0, 1, .55)); u('uFarT', null); u('uFarC', new T.Vector4()); u('uEyeN', 0); u('uEye', Array.from({ length: 12 }, () => new T.Vector3())); u('uRefM', Array.from({ length: 12 }, () => new T.Matrix4()));

const COMMON = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
uniform vec3 uSun; uniform float uT,uPx,uNight,uSway; uniform sampler2D uNoise,uPaper,uStroke,uFill,uLine,uLawn,uRiver,uFloor,uFloor2; uniform vec2 uAtlas,uFloorM; uniform vec4 uDream,uFloorS; uniform vec3 uFloorC; uniform float uSoft,uWet,uSnow;
`;
const FRAG = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; layout(location=2) out vec4 oP;
uniform vec3 uEnv,uLeaf,uFolk,uGrass,uShade,uCloudC,uW0,uW1,uW2,uW3,uS0,uS1,uS2,uS3,uFoot,uDiscC,uGlowC; uniform float uGap,uCloud,uHatch,uStars,uDiscR; uniform vec4 uDisc;
uniform sampler2DShadow uSh; uniform mat4 uShM; uniform int uLN; uniform vec4 uLP[12];
uniform sampler3D uCovT; uniform highp sampler2D uFarT; uniform vec3 uCovO,uCovS,uEye[12]; uniform vec4 uFarC; uniform int uEyeN; uniform mat4 uRefM[12];
const vec3 PAPER=vec3(.996,.992,.976);
// paint, wash 1 or gouache 0, line id, line strength, pigment (1 neutral), coverage, crayon, 1 = a thing that keeps a sliver of paper around it
void put(vec3 c,float wash,float id,float line,float dens,float cov,float pen,float thing){oC=vec4(clamp(c,0.,1.),wash);oI=vec4(mod(id,256.)/255.,floor(id/256.)/255.,thing,clamp(line,0.,1.));oP=vec4(clamp(dens*.5,0.,1.),cov,clamp(pen,0.,1.),1.);}
float shadowAt(vec3 P,vec3 N){vec3 s=(uShM*vec4(P+N*.07,1.)).xyz*.5+.5;if(any(lessThan(s.xy,vec2(.004)))||any(greaterThan(s.xy,vec2(.996))))return 1.;s.z-=.0011;float a=0.;for(int i=0;i<8;i++){float t=float(i)*2.4,r=sqrt((float(i)+.5)/8.)*.0016;a+=texture(uSh,s+vec3(cos(t)*r,sin(t)*r,0.));}return a/8.;}
float lampAt(vec3 P){float s=0.;for(int i=0;i<uLN;i++){float k=max(0.,1.-distance(P,uLP[i].xyz)/uLP[i].w);s+=k*k*1.6;}return clamp(s,0.,1.);}
// 1 = the reference shows this place, 0 = it never did
float covAt(vec3 P,vec3 N,float side){if(uDream.x<.5)return 1.;vec3 q=(P-uCovO)/uCovS,k=clamp(q,.004,.996);float o=length((q-k)*uCovS),d=texture(uCovT,k).r+o;
 if(o>0.&&uFarC.w>.5){vec3 r=P-uFarC.xyz;float R=length(r);d=min(d,texture(uFarT,vec2(atan(r.x,-r.z)/6.2831853,asin(clamp(r.y/R,-1.,1.))/3.1415927)+.5).r*R+max(0.,6.-o));}
 vec2 w=vec2(P.x+.55*P.y,P.z-.65*P.y);float n=texture(uNoise,w*.045).r*.46+texture(uNoise,w*.15+.4).g*.32+texture(uNoise,w*.55+.2).b*.22;
 float l=1e9,f=-1.;for(int i=0;i<uEyeN;i++){vec3 e=uEye[i]-P;float m=length(e);l=min(l,m);f=max(f,dot(N,e/max(m,.01)));}d+=side*1.2*(1.-smoothstep(-.6,-.2,f));
 float band=3.4+.085*l;return 1.-smoothstep(0.,1.,max((d-uDream.w-uDream.y)*clamp(.2+1.6*n,.45,1.6),0.)/(band*uDream.z));}
`;
export const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: COMMON + vs, fragmentShader: COMMON + FRAG + fs, side: T.DoubleSide, blending: T.NoBlending, ...o });
export const shadowMat = (vs, fs = 'void main(){}', o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: '#define SHADOW\n' + COMMON + vs, fragmentShader: COMMON + fs, side: T.DoubleSide, colorWrite: false, blending: T.NoBlending, ...o });
// painted cards cover what is behind them: its wash, line and pigment marks go with it
const OVER = { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, transparent: true };

// ---- hand-painted cards. iA place, metres per atlas pixel | iB rectangle in the atlas | iC foot in the card (from the left, from below), roll, mirrored -1 or 1 | iD stretch x, y, kind, mode
// kind 0 plant, 1 character, 2 thing, 3 sky, 4 shines by itself. mode 0 upright, 1 upright and casts a shadow, 2 always square to the reader,
// 3 stands still like a wall and casts a shadow, 4 lies on the ground. 3 and 4 are turned by iG.x
// iE lips, iF eyes (middle and half size in the card) | iG lips wider, taller, eyes shut, phase | iH tint, opacity
const CARD_VS = `in vec4 iA,iB,iC,iD,iE,iF,iG,iH; out vec2 vU; out vec3 vP; out float vY; flat out vec4 vR,vM,vE,vG,vT; flat out float vK;
void main(){vec3 C=iA.xyz;float ph=iG.w;
#ifdef SHADOW
 vec3 f=uSun;if(iD.w<.5||(iD.w>1.5&&iD.w<2.5)||iD.w>3.5){gl_Position=vec4(9.,9.,9.,1.);return;}
#else
 vec3 f=normalize(cameraPosition-C-vec3(0.,(iB.w*.5-iC.y)*iA.w,0.));
#endif
 if(iD.w<1.5)f=normalize(vec3(f.x,clamp(f.y,-.16,.50),f.z));
 vec3 r=normalize(cross(vec3(0,1,0),f)),up=cross(f,r);if(iD.w>2.5){r=vec3(cos(iG.x),0.,-sin(iG.x));up=iD.w>3.5?vec3(-sin(iG.x),0.,-cos(iG.x)):vec3(0.,1.,0.);}vec2 q=position.xy+.5;vec2 p=vec2((q.x*iB.z-iC.x)*iC.w,q.y*iB.w-iC.y)*iD.xy;float t=p.y/iB.w;
 if(iD.z<.5){float sw=(sin(uT*1.5+ph)+.5*sin(uT*2.7+ph*2.))*uSway;p.x+=sw*.020*t*iB.w*min(1.,60./iB.w+.25);}
 float a=iC.z,c=cos(a),s=sin(a);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);vec3 W=C+(r*p.x+up*p.y)*iA.w;
 vP=W;vY=t;vU=vec2(q.x*iB.z,(1.-q.y)*iB.w);vR=iB;vM=iE;vE=iF;vG=iD.w>2.5?vec4(0.,0.,0.,ph):iG;vT=iH;vK=iD.z;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`;
const CARD_FS = `in vec2 vU; in vec3 vP; in float vY; flat in vec4 vR,vM,vE,vG,vT; flat in float vK;
// smooth enlargement of the crayon layer
float crayon(vec2 p){vec2 q=p-.5,i=floor(q),f=q-i,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=i+.5+w2/w,a=i-.5,b=i+2.5;vec2 z=1./uAtlas;
 return texture(uLine,m*z).r*w.x*w.y+texture(uLine,vec2(m.x,a.y)*z).r*w.x*w0.y+texture(uLine,vec2(a.x,m.y)*z).r*w0.x*w.y+texture(uLine,vec2(b.x,m.y)*z).r*w3.x*w.y+texture(uLine,vec2(m.x,b.y)*z).r*w.x*w3.y;}
void main(){vec2 p=vU;float lod=log2(max(length(dFdx(vU)),length(dFdy(vU)))+1e-4);
 if(vG.z>.01){vec2 e=(p-vE.xy)/vE.zw;if(abs(e.x)<1.&&abs(e.y)<1.)p.y=vE.y+clamp(e.y*mix(1.,7.,vG.z),-1.,1.)*vE.w;}
 // far away the eyes and lips are drawn a touch bigger, as an illustrator would, so that everybody keeps a face
 float small=smoothstep(.7,2.4,lod);if(vM.z>0.&&small>0.){vec2 e=(p-vE.xy)/vE.zw;p=vE.xy+(p-vE.xy)*(1.-.30*small*(1.-smoothstep(.9,1.7,length(e))));}
 if(vM.z>0.){float w=1.-smoothstep(.70,1.85,length((p-vM.xy)/vM.zw));p=vM.xy+(p-vM.xy)*(1.-vG.xy*w);}
 if(any(lessThan(p,vec2(1.)))||any(greaterThan(p,vR.zw-1.)))discard;
 float bt=floor(uT*3.5)*uSway;vec2 at=vR.xy+p,j=(texture(uNoise,p*.0031+vec2(bt*.37,bt*.61)+vG.w).rg-.5)*2.6;
 vec4 F=texture(uFill,at/uAtlas,-.45);float a=F.a,L=lod>.35?texture(uLine,(at+j)/uAtlas).r:crayon(at+j);L=clamp(L*(1.+.85*smoothstep(.2,2.6,lod)),0.,1.);
 if(vK>.5&&vK<2.5){float w=max(fwidth(a),.05);a=clamp((a-.5)/w+.5,0.,1.);}
 vec3 c=F.rgb/max(F.a,.004);float D=distance(vP,cameraPosition),far=smoothstep(45.,200.,D),cv=1.,glow=step(3.5,vK);
 vec3 t=vec3(1.);if(vK<.5){float pet=max(smoothstep(.02,.16,c.r-c.g),smoothstep(.80,.92,min(c.r,min(c.g,c.b))));t=mix(uLeaf,uEnv,pet*.85);}else if(vK<1.5)t=uFolk;else if(vK<2.5)t=uEnv;else if(vK<3.5){t=uCloudC;a*=uCloud;far=0.;}
 if(uLN>0&&glow<.5)t=mix(t,vec3(1.03,1.,.86),lampAt(vP));c*=t*vT.rgb;a*=vT.a;if(uSnow>0.&&vK<.5)c=mix(c,vec3(.965,.978,1.),uSnow*.88*smoothstep(.62,.30,p.y/vR.w+(texture(uNoise,p*.011+vG.w).g-.5)*.5));if(glow<.5)c=mix(c,mix(c,uS1,.62),far);
 if(vK<.5||(vK>1.5&&vK<2.5)){cv=covAt(vP,vec3(0,1,0),0.);a*=smoothstep(.02,.12,cv);}if(a<.04)discard;
 float thing=vK>.5&&vK<2.5?1.-far:0.;oC=vec4(c*a,a);oI=vec4(0.,0.,thing*a,1.);oP=vec4(.5*a,cv*a,L*(1.-.55*far)*vT.a*a,a);}`;
export const card = () => mat(CARD_VS, CARD_FS, OVER);
export const cardShadow = () => shadowMat(CARD_VS, `in vec2 vU; in vec3 vP; in float vY; flat in vec4 vR,vM,vE,vG,vT; flat in float vK; void main(){if(texture(uFill,(vR.xy+vU)/uAtlas).a<.5)discard;}`);

// ---- the lawn: a painted wash. aM: shade painted by hand, path or sand, bare paper, floor. aT: tint of the floor, second floor
const LAND_VS = `in vec4 aM,aT; out vec3 vP,vN; out vec4 vM,vT; void main(){vP=position;vN=normal;vM=aM;vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const LAND_FS = `in vec3 vP,vN; in vec4 vM,vT;
// a painted floor. mixed 1: two copies take turns so that nobody sees it repeat (cobbles, sand, asphalt), 0: one copy (boards, tiles)
vec3 floorAt(sampler2D t,vec2 q,vec2 size,float mixed,float n){vec3 a=texture(t,q/size).rgb;return mixed<.5?a:mix(a,texture(t,q/size*.83+vec2(.37,.61)).rgb,smoothstep(.47,.53,n));}
void main(){vec3 N=normalize(vN);vec2 p=vP.xz,q=vec2(p.x,-p.y);float D=distance(vP,cameraPosition);
 float n1=texture(uNoise,p*.023).g,n2=texture(uNoise,p*.071+.31).g,n3=texture(uNoise,p*.17+.7).b,d1=texture(uStroke,p*.15+.2).a;
 vec3 a=texture(uLawn,q/vec2(7.4,12.4)).rgb,b=texture(uLawn,q/vec2(9.7,16.1)+vec2(.37,.61)).rgb,w=texture(uLawn,q/vec2(31.,72.)+vec2(.13,.27)).rgb;
 vec3 c=mix(a,b,smoothstep(.43,.57,n1));c=mix(c,w,.30+.45*smoothstep(12.,48.,D));
 float e1=(n2-.5)*.30+(d1-.5)*.16,f1=vM.w>.002?smoothstep(.40,.60,vM.w+e1):0.,f2=vT.a>.002?smoothstep(.40,.60,vT.a+e1):0.,fl=max(f1,f2);
 if(fl>0.){vec3 k=f1>0.?floorAt(uFloor,q,uFloorS.xy,uFloorM.x,n1):vec3(0.),m=f2>0.?floorAt(uFloor2,q,uFloorS.zw,uFloorM.y,n1):k;k=mix(k,m,f1>0.?f2:1.)*vT.rgb*(1.+(n1-.5)*.10);c=mix(c,k*uFloorC/max(uGrass,vec3(.01)),fl);}
 if(uSnow>0.)c=mix(c,vec3(.955,.970,1.)*(.93+.10*n2)/max(uGrass,vec3(.01)),uSnow*(.62+.38*smoothstep(.30,.62,n2+(d1-.5)*.4)));
 float lum=dot(c,vec3(.3,.59,.11));
 // shadows are one more wash: cool, with the shape of the dabs under it
 float s=1.-smoothstep(.36,.58,shadowAt(vP,vec3(0,1,0))+(lum-.80)*1.1+(d1-.5)*.42);s=max(s,smoothstep(.44,.60,vM.x+(n2-.5)*.6+(d1-.5)*.30-(lum-.80)*.7))*uSoft;c=mix(c,c*mix(uShade,uShade*vec3(1.5,1.12,.92),max(fl,uSnow)),s*.80);
 if(uWet>0.&&fl>0.){float pu=uWet*fl*smoothstep(.555,.60,n1*.55+n2*.45);c=mix(c,mix(uS1,uS2,.35+.5*n3)/max(uGrass,vec3(.01)),pu*.74);}
 float dens=1.+(n2-.5)*.35+(n3-.5)*.25;
 float pt=smoothstep(.38,.62,vM.y+(n2-.5)*.45+(d1-.5)*.2);c=mix(c,mix(vec3(.985,.955,.875),vec3(.93,.875,.76),n3)*mix(vec3(1.),uShade*vec3(1.5,1.12,.92),s*.6),pt);
 c*=uGrass;if(uLN>0)c=mix(c,mix(c,vec3(1.,.95,.55),.45)*1.06,lampAt(vP));float far=smoothstep(38.,170.,D);c=mix(c,mix(c,uS1,.6),far);
 float cv=covAt(vP,N,0.);if(cv<.02)discard;if(vM.z>.5){c=PAPER;dens=1.;cv=1.;}
 put(c,vM.z>.5?1.:.55,1.,vM.z>.5?0.:.5*(1.-far),dens,cv,0.,0.);}`;
export const land = () => mat(LAND_VS, LAND_FS); export const landShadow = () => shadowMat(LAND_VS);

// ---- the river: a painted sheet of level strokes, its four tones taken from the look
const WATER_FS = `in vec3 vP,vN; in vec4 vM;
void main(){vec2 p=vP.xz,q=vec2(p.x,-p.y);float D=distance(vP,cameraPosition),t=floor(uT*4.)*.25*uSway,k=smoothstep(16.,70.,D);
 vec2 d=vec2(sin(t*.31)*.010+t*.0011,sin(t*.43+q.y*.35)*.0022);float a=dot(texture(uRiver,q/vec2(11.,34.)+d).rgb,vec3(.5,.4,.1)),b=dot(texture(uRiver,q/vec2(27.,92.)-d*.6+vec2(.41,.17)).rgb,vec3(.5,.4,.1)),l=mix(a,b,.25+.55*k),n1=texture(uNoise,p*vec2(.013,.031)).r;l=clamp((l-.70)*1.18+.70+(n1-.5)*.16+.05*k,0.,1.);
 vec3 c=mix(uW3,uW2,smoothstep(.46,.64,l));c=mix(c,uW1,smoothstep(.66,.84,l));c=mix(c,uW0,smoothstep(.88,.97,l));
 vec3 r=normalize(vP-cameraPosition);vec2 h=normalize(r.xz),g=normalize(uDisc.xz+1e-5);float gl=uDisc.w>0.?smoothstep(.978,.9994,dot(h,g))*smoothstep(3.,30.,D):0.;c=mix(c,mix(uGlowC,uDiscC,l),gl*smoothstep(.70,.80,l)*.92);
 if(uLN>0)c=mix(c,vec3(1.,.93,.55),lampAt(vP)*smoothstep(.72,.84,l));
 float s=shadowAt(vP,vec3(0,1,0));c*=mix(vec3(.72,.80,.93),vec3(1.),smoothstep(.3,.7,s+(l-.72)));float far=smoothstep(50.,260.,D);c=mix(c,mix(uW1,uS0,.45),far*.75);
 float cv=covAt(vP,vec3(0,1,0),0.);if(cv<.02)discard;put(c,.6,2.,.35*(1.-far),1.,cv,0.,0.);}`;
export const water = () => mat(LAND_VS, WATER_FS);

// ---- a checked blanket on the grass
export const cloth = () => mat(`in vec3 aCol; out vec3 vP,vC; out vec2 vU; void main(){vP=position;vC=aCol;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  `in vec3 vP,vC; in vec2 vU; void main(){vec4 n=texture(uNoise,vU*.6),m=texture(uNoise,vU*2.3);vec2 w=vU*6.6+(n.rg-.5)*.35,g=smoothstep(.47,.53,abs(fract(w)-.5)*2.);vec3 c=mix(PAPER,vC,(g.x+g.y)*.40);float f=min(abs(fract(w.x)-.5),abs(fract(w.y)-.5));float s=shadowAt(vP,vec3(0,1,0));c*=mix(vec3(.74,.84,.95),vec3(1.),smoothstep(.3,.7,s+(m.r-.5)*.5))*uEnv;if(uLN>0)c=mix(c,c*vec3(1.12,1.08,.86),lampAt(vP));float cv=covAt(vP,vec3(0,1,0),0.);if(cv<.02)discard;put(c,.5,5.,.9,1.+(n.b-.5)*.5+(m.b-.5)*.3,cv,0.,1.);}`);

// ---- a plain painted surface: a roof, a step, a counter
export const plain = () => mat(`in vec3 aCol; out vec3 vP,vC,vN; void main(){vP=position;vC=aCol;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  `in vec3 vP,vC,vN; void main(){vec2 w=abs(vN.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y);vec4 n=texture(uNoise,w*.21),m=texture(uNoise,w*.9);vec3 c=vC*(1.+(n.r-.5)*.16);float s=shadowAt(vP,vec3(0,1,0));c*=mix(vec3(.76,.84,.96),vec3(1.),mix(1.,smoothstep(.3,.7,s+(m.r-.5)*.5),uSoft))*mix(vec3(.88,.91,.97),vec3(1.),abs(vN.y))*uEnv;if(uLN>0)c=mix(c,c*vec3(1.12,1.08,.86),lampAt(vP));if(uSnow>0.&&vN.y>.5)c=mix(c,vec3(.965,.978,1.),uSnow*.85);float cv=covAt(vP,vN,0.);if(cv<.02)discard;put(c,.5,6.,.9,1.+(n.g-.5)*.5+(m.b-.5)*.3,cv,0.,1.);}`);
export const plainShadow = () => shadowMat(`in vec3 aCol; void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`);

// ---- the sky: one loose wash, bare paper between, pencil hatching at night
export const sky = () => mat(`out vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, `in vec3 vD;
void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.))*57.2958,az=atan(d.x,-d.z)/6.2831853,e=max(el,0.);vec2 w=vec2(az*3.,e/60.);
 float n1=texture(uNoise,w*vec2(1.,1.1)).r,n2=texture(uNoise,w*vec2(3.,4.)+.3).g,n3=texture(uNoise,w*vec2(9.,11.)).b;float q=e+(n1-.5)*9.+(n2-.5)*5.;
 vec3 c=mix(uS0,uS1,smoothstep(-3.,3.5,q));c=mix(c,uS2,smoothstep(2.,14.,q));c=mix(c,uS3,smoothstep(12.,46.,q));
 c=mix(c,PAPER,uGap*smoothstep(.55,.72,n1*.55+n2*.45)*smoothstep(1.,7.,e));
 float h=texture(uStroke,vec2(az*7.,e/34.+az*2.)).b,h2=texture(uStroke,vec2(az*13.,e/15.+az*3.+.4)).b;float dens=1.+(n2-.5)*.7+(n3-.5)*.35+uHatch*((h-.5)*1.9+(h2-.5)*1.3);
 if(uDisc.w>0.){float a=acos(clamp(dot(d,uDisc.xyz),-1.,1.))*57.2958;vec3 e1=normalize(cross(uDisc.xyz,vec3(0,1,0))),e2=cross(uDisc.xyz,e1);float an=atan(dot(d,e1),dot(d,e2))*.1591549;
  float ring=texture(uStroke,vec2(an*3.,a*.035)).b;float g=1.-smoothstep(uDisc.w,uDiscR,a+(n2-.5)*uDiscR*.5+(ring-.5)*uDiscR*.45);c=mix(c,uGlowC,g*.86);dens=mix(dens,1.+(ring-.5)*1.3,g);
  float disc=1.-smoothstep(uDisc.w-.12,uDisc.w+.12,a+(n3-.5)*.35);c=mix(c,uDiscC,disc);dens=mix(dens,1.,disc);}
 if(uStars>0.){vec2 g=vec2(az*300.*cos(el/57.2958),el*.84),id=floor(g);vec3 r=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);r=fract((r.xxy+r.yzz)*r.zyx);float l=length(fract(g)-.2-.6*r.xy);c=mix(c,vec3(1.,.99,.90),step(.82,r.z)*(1.-smoothstep(.05,.08+.09*r.x,l))*smoothstep(8.,22.,e)*uStars);}
 if(el<0.)c=mix(uS0,PAPER,.5);
 float cv=1.;if(uDream.x>.5){float best=9.;for(int i=0;i<uEyeN;i++){vec4 s=uRefM[i]*vec4(d,1.);if(s.w>0.){vec2 z=abs(s.xy/s.w);best=min(best,max(z.x,z.y));}}cv=1.-smoothstep(0.,1.,(best-1.-uDream.y*.05+(n1-.5)*.26+(n2-.5)*.24+(n3-.5)*.10)/(.34*uDream.z));}
 put(c,1.,0.,0.,dens,cv,0.,0.);}`, { depthWrite: false, side: T.BackSide });

// ---- small shadows under characters: a wet blue patch. iA centre, radius | iB depth/width, turn, strength, 1 = on bare paper
export const foot = () => mat(`in vec4 iA,iB; in vec2 iC; out vec2 vU; out vec3 vP; flat out vec2 vI; void main(){vec2 p=position.xy*2.;vU=p;p*=vec2(1.,iB.x)*iA.w;float c=cos(iB.y),s=sin(iB.y);vec2 w=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);vP=iA.xyz+vec3(w.x,dot(w,iC),w.y);vI=iB.zw;vec4 q=viewMatrix*vec4(vP,1.);q.xyz*=.992;gl_Position=projectionMatrix*q;}`,
  `in vec2 vU; in vec3 vP; flat in vec2 vI; void main(){float r=length(vU),n=texture(uNoise,vP.xz*.55).g,m=texture(uNoise,vP.xz*2.1).b;float e=r+(n-.5)*.55+(m-.5)*.22;float a=(1.-smoothstep(.70,.86,e))*vI.x*(.82+.36*smoothstep(.45,.80,e));vec3 c=vI.y>1.5?uW3:mix(uFoot,vec3(.76,.79,.95),vI.y);if(uLN>0)a*=1.-.5*lampAt(vP);if(a<.02)discard;oC=vec4(c*a,a);oI=vec4(0.);oP=vI.y>.5&&vI.y<1.5?vec4(.5*a,a,0.,a):vec4(0.);}`, { ...OVER, depthWrite: false });
// ---- pencil line in space: ropes, rods, leashes
export const wire = () => mat(`in vec3 aDir; in vec2 aS; in vec3 aCol; out vec3 vP,vC; void main(){vP=position;vC=aCol;vec4 a=viewMatrix*vec4(position,1.),b=viewMatrix*vec4(position+aDir*.1,1.);vec2 t=normalize(b.xy/-b.z-a.xy/-a.z+1e-6);float w=max(aS.y,uPx*-a.z*1.1);a.xy+=vec2(-t.y,t.x)*aS.x*w;gl_Position=projectionMatrix*a;}`,
  `in vec3 vP,vC; void main(){float cv=covAt(vP,vec3(0,1,0),0.);if(cv<.02)discard;put(vC,.4,3.,0.,1.,cv,.55,1.);}`);
// ---- light around a lantern: a wet yellow ring left in the dark wash. iA centre, radius
export const halo = () => mat(`in vec4 iA; out vec2 vU; out vec3 vP; void main(){vec3 f=normalize(cameraPosition-iA.xyz),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);vU=position.xy*2.;vP=iA.xyz+(r*vU.x+u*vU.y)*iA.w-f*.35;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  `in vec2 vU; in vec3 vP; void main(){float n=texture(uNoise,vU*.35+vP.xz*.21).g,r=length(vU)+(n-.5)*.5;float a=smoothstep(1.,.12,r);a=a*a*.80;if(a<.02)discard;oC=vec4(mix(vec3(.90,.90,.42),vec3(1.,.95,.55),a)*a,a);oI=vec4(0.);oP=vec4(0.);}`, { ...OVER, depthWrite: false });

// ---- rain as strokes of white gouache and blue crayon, snow as dots of white gouache. They fill a box around the reader and move twelve times a second.
// iA: place in the box, size. Half of the rain is light, so it shows on dark coats, half is dark, so it shows on the sky
export const falling = () => mat(`in vec4 iA; uniform float uFall; out vec2 vU; flat out float vA,vK; void main(){vec3 B=vec3(22.,12.,22.);float rain=step(uFall,1.5);vec3 v=mix(vec3(.5+.5*sin(iA.w*40.),-1.15,.3),vec3(1.1,-10.5,.4),rain),q=iA.xyz*B+v*uT;q.x+=(1.-rain)*sin(uT*.9+iA.w*30.)*.35;q=mod(q-cameraPosition,B)-B*.5+cameraPosition;
 vec4 a=viewMatrix*vec4(q,1.);float d=max(.01,-a.z);vA=smoothstep(1.1,2.6,d)*(1.-smoothstep(8.,11.,d));vK=step(.5,fract(iA.w*7.));vec2 p=position.xy;vU=p*2.;
 if(rain>.5){vec4 b=viewMatrix*vec4(q+normalize(v)*(.30+.42*iA.w),1.);vec2 t=normalize(b.xy/-b.z-a.xy/-a.z+1e-6);float w=max(.0052,uPx*d*1.35);a=mix(a,b,p.y+.5);a.xy+=vec2(-t.y,t.x)*p.x*2.*w;}else a.xy+=p*(.045+.075*iA.w);gl_Position=projectionMatrix*a;}`,
  `in vec2 vU; flat in float vA,vK; uniform float uFall; void main(){float a;if(uFall<1.5){a=vA*(1.-smoothstep(.35,1.,abs(vU.y)))*(1.-smoothstep(.55,1.,abs(vU.x)));if(a<.03)discard;if(vK<.5){a*=.80;oC=vec4(vec3(.985,.99,1.)*a,a);oI=vec4(0.);oP=vec4(.5*a,a,0.,a);}else{a*=.62;oC=vec4(vec3(.52,.66,.84)*a,a);oI=vec4(0.);oP=vec4(.5*a,a,.30*a,a);}}else{a=vA*(1.-smoothstep(.62,.95,length(vU)));if(a<.03)discard;oC=vec4(vec3(1.)*a,a);oI=vec4(0.,0.,.8*a,1.);oP=vec4(.5*a,a,0.,a);}}`, { ...OVER, depthWrite: false });
u('uFall', 0);

export function applyLook(L) {
  const set = (k, v) => U[k].value.copy(V(v)), dir = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
  U.uSun.value.set(...dir(L.az, L.el)); set('uEnv', L.env); set('uLeaf', L.leaf || L.env); set('uGrass', L.lawn); set('uCloudC', L.cloud); U.uCloud.value = L.clouds ?? 1; set('uFolk', L.folk); set('uShade', L.shade); L.water.forEach((c, i) => set('uW' + i, c)); L.sky.forEach((c, i) => set('uS' + i, c)); set('uFoot', L.foot);
  set('uFloorC', L.floor || [1, 1, 1]); U.uSoft.value = L.soft ?? 1; U.uWet.value = L.wet || 0; U.uSnow.value = L.snow || 0; U.uFall.value = L.fall === 'rain' ? 1 : L.fall === 'snow' ? 2 : 0;
  U.uGap.value = L.gap; U.uHatch.value = L.hatch; U.uNight.value = L.night; U.uStars.value = L.stars || 0; const d = L.disc; if (d) { U.uDisc.value.set(...dir(d.az, d.el), d.r); U.uDiscR.value = d.reach; set('uDiscC', d.c); set('uGlowC', d.glow); } else U.uDisc.value.set(0, 1, 0, 0);
}
