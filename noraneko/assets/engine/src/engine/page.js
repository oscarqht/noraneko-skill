// The page: turns the three layers of paint.js into a painted sheet of paper.
import * as T from 'three';
import { U, hex } from './paint.js';

const FULL = 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (f, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms, vertexShader: FULL, fragmentShader: 'precision highp float;precision highp int;in vec2 v;layout(location=0) out vec4 o;\n' + f, depthTest: false, depthWrite: false, blending: T.NoBlending });
const t = () => ({ value: null }), n = v => ({ value: v }), v2 = () => ({ value: new T.Vector2() });

export class Page {
  focus = { at: [0, -16], size: 44 }; // centre (x, z) and half width of the area that casts shadows
  border = 13;
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q);
    // outlines, one pixel wide, always on the nearer thing. A plane has no second difference in 1/z, so flat ground never gets false lines
    this.mE = pass(`uniform highp sampler2D d;uniform sampler2D i0;uniform float near,far;
float W(ivec2 p){return (far-texelFetch(d,p,0).r*(far-near))/(near*far);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(i0,0)-1;float w=W(p),z=1./w,thr=.020+.0022*z,e=0.;vec4 a=texelFetch(i0,p,0);float id=floor(a.r*255.+.5)+256.*floor(a.g*255.+.5),st=a.a;
 for(int k=0;k<2;k++){ivec2 q=k==0?ivec2(1,0):ivec2(0,1);float s2=0.;for(int j=-1;j<2;j+=2){ivec2 u=clamp(p+q*j,ivec2(0),m);vec4 b=texelFetch(i0,u,0);float wb=W(u),front=(w-wb)*z*z,ib=floor(b.r*255.+.5)+256.*floor(b.g*255.+.5);s2+=wb;
   if(ib!=id){bool mine=front>thr?true:front<-thr?false:id>ib;if(mine)e=max(e,front>thr?st:max(st,b.a));}}
  e=max(e,st*smoothstep(thr,thr*1.8,(2.*w-s2)*z*z));}
 o=vec4(e,a.b*(1.-.85*smoothstep(16.,70.,z)),0.,1.);}`, { d: t(), i0: t(), near: n(.1), far: n(100) });
    this.mB = pass('uniform sampler2D a;uniform vec2 px;void main(){float s=0.,w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)/9.);s+=texture(a,v+px*float(i)).g*k;w+=k;}o=vec4(0.,s/w,0.,1.);}', { a: t(), px: v2() });
    this.mC = pass(`uniform sampler2D c0,c1,c2,eg,mk,pa,no;uniform vec2 px,res;uniform float dpr,rev,lw,bw,halo,grain;uniform vec3 paper,ink;uniform vec4 boil;
vec3 pig(vec3 c,float d){return clamp(c-(c-c*c)*(d-1.),0.,1.);}
void main(){vec2 sp=v*res;vec4 P=texture(pa,sp/430.),A=texture(no,sp/760.),B=texture(no,sp/190.+.37),C=texture(no,sp/330.+boil.xy);
 vec2 wf=((A.rg-.5)*3.4+(B.ra-.5)*1.7)*dpr*px,wl=((A.gb-.5)*-2.2+(B.gr-.5)*1.6+(C.rg-.5)*boil.z)*dpr*px;
 vec2 u=v+wf,s=.62*dpr*px;vec4 c4=texture(c0,u)*.28+(texture(c0,u+s*vec2(.9,.4))+texture(c0,u+s*vec2(-.4,.9))+texture(c0,u+s*vec2(-.9,-.4))+texture(c0,u+s*vec2(.4,-.9)))*.18;
 vec4 q=texture(c2,u);float m=texture(mk,u).g,thing=texture(c1,u).b,wash=c4.a,dens=q.r*2.;vec3 c=c4.rgb;
 // pigment settles where the wash dries last: at its rim, and in the hollows of the paper
 dens+=(1.-thing)*smoothstep(.01,.06,m)*(1.-smoothstep(.06,.20,m))*.34+thing*(1.-smoothstep(.50,.90,m))*.20;
 dens+=((P.b-.5)*mix(.66,.50,wash)+(.5-P.r)*mix(.34,.28,wash))*grain+(P.a-.5)*.18;
 vec2 e2=min(sp,res-sp);float ed=min(e2.x,e2.y)+(B.r-.5)*6.+(P.r-.5)*3.,frame=bw>0.?smoothstep(bw-1.2,bw+1.2,ed):1.;dens+=bw>0.?.45*(1.-smoothstep(bw,bw+8.,ed)):0.;
 // a sliver of bare paper between a thing and the wash behind it, never all the way round
 float sl=(1.-thing)*smoothstep(.12,.40,m+(B.g-.5)*.40+(A.b-.5)*.30)*halo;
 float dry=wash*smoothstep(.80,.97,P.r+(1.-dens)*.16+(B.b-.5)*.1)*.20;
 float rr=rev*2.-length((v-.5)*vec2(1.15,1.))*.6-A.g*.6;
 // where the reference stops: the last wash ends in a wet edge, a thin first wash goes a little further, then only pencil, then bare paper
 float cov=q.g+(B.r-.5)*.07*step(q.g,.995),full=smoothstep(.52,.585,cov),paint=(full*.86+smoothstep(.36,.47,cov)*.14)*smoothstep(.30,.62,rr)*frame;dens+=step(q.g,.995)*.55*smoothstep(.50,.56,cov)*(1.-smoothstep(.585,.74,cov));
 c=mix(paper,pig(c,dens),paint*(1.-max(sl*.92,dry)));
 // outlines the machine finds for itself (blanket, river bank): a soft core that catches only the high points of the paper
 float L=0.;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/12.)*lw*dpr;L+=texture(eg,v+wl+vec2(cos(a),sin(a))*r*px).r;}L=smoothstep(.03,.30,L/12.);
 float press=.86+(A.b-.5)*1.30+(B.b-.5)*.70,tooth=P.g,al=clamp((L*press*1.32-tooth*.80)/.46,0.,1.);
 // crayon drawn by hand on the cards: the same wax, the same paper, so it stays grainy however close the reader comes
 vec4 T2=texture(pa,sp/236.);float grit=mix(tooth,T2.g,.45),hp=.93+(B.b-.5)*.62+(A.b-.5)*.40;al=max(al,clamp((q.b*hp*1.36-grit*.60)/.40,0.,1.));
 al*=smoothstep(.03,.24,cov)*smoothstep(.02,.24,rr+.16)*frame;vec3 li=ink*mix(vec3(1.),c*1.25,.46);c=mix(c,li,al*.86);
 c*=1.+(P.r-.5)*.018+(P.a-.5)*.012;o=vec4(c,1.);}`, { c0: t(), c1: t(), c2: t(), eg: t(), mk: t(), pa: t(), no: t(), px: v2(), res: v2(), dpr: n(1), rev: n(1), lw: n(.92), bw: n(13), halo: n(.8), grain: n(1), paper: n(new T.Vector3(.996, .992, .976)), ink: n(new T.Vector3()), boil: n(new T.Vector4()) });
    const S = 4096, d = new T.DepthTexture(S, S, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; this.sh = new T.WebGLRenderTarget(S, S, { depthTexture: d }); U.uSh.value = d; this.sc = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  }
  size(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; for (const k of ['rt', 'rE', 'm0', 'm1']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); }
    this.rt = new T.WebGLRenderTarget(w, h, { count: 3, depthTexture: new T.DepthTexture(w, h), generateMipmaps: false }); this.rt.textures[1].minFilter = this.rt.textures[1].magFilter = T.NearestFilter;
    this.rE = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); this.m0 = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); this.m1 = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false });
  }
  // only still things cast a shadow, so this runs once per look
  shadows(scene) {
    const F = this.focus, c = new T.Vector3(F.at[0], 0, F.at[1]), k = this.sc, r = this.r; k.left = k.bottom = -F.size; k.right = k.top = F.size; k.position.copy(c).addScaledVector(U.uSun.value, 160); k.up.set(0, 1, 0); k.lookAt(c); k.updateMatrixWorld(); k.updateProjectionMatrix();
    const list = []; scene.traverse(o => { if (!o.isMesh) return; list.push([o, o.material, o.visible]); if (o.userData.sm) o.material = o.userData.sm; else o.visible = false; });
    U.uSh.value = null; r.setRenderTarget(this.sh); r.clear(); r.render(scene, k); r.setRenderTarget(null); U.uSh.value = this.sh.depthTexture; U.uShM.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); for (const [o, m, v] of list) { o.material = m; o.visible = v; }
  }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.cam); }
  layers(scene, cam, rt = this.rt) { this.r.setRenderTarget(rt); this.r.clear(); this.r.render(scene, cam); }
  render(scene, cam, look, time, reveal = 1, out = null) {
    this.layers(scene, cam); const [c0, c1, c2] = this.rt.textures, E = this.mE.uniforms, B = this.mB.uniforms, C = this.mC.uniforms, k = this.dpr;
    E.d.value = this.rt.depthTexture; E.i0.value = c1; E.near.value = cam.near; E.far.value = cam.far; this.pass(this.mE, this.rE);
    B.a.value = this.rE.texture; B.px.value.set(1.05 * k / this.w, 0); this.pass(this.mB, this.m0); B.a.value = this.m0.texture; B.px.value.set(0, 1.05 * k / this.h); this.pass(this.mB, this.m1);
    C.c0.value = c0; C.c1.value = c1; C.c2.value = c2; C.eg.value = this.rE.texture; C.mk.value = this.m1.texture; C.pa.value = U.uPaper.value; C.no.value = U.uNoise.value; C.px.value.set(1 / this.w, 1 / this.h); C.res.value.set(this.w / k, this.h / k); C.dpr.value = k; C.rev.value = reveal; C.bw.value = this.border; C.halo.value = look.night ? .5 : .8; C.grain.value = look.night ? 1.5 : 1; C.ink.value.set(...hex(look.ink));
    const b = Math.floor(time * 3.5) % 3; C.boil.value.set(b * .37, b * .61, U.uSway.value ? .8 : 0, 0); this.pass(this.mC, out);
  }
}
