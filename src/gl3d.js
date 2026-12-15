// ===== WebGL engine (shared with Full Court): matrices, mesh builder and a lit, textured shader =====
const M4 = {
  id(){ const m=new Float32Array(16); m[0]=m[5]=m[10]=m[15]=1; return m; },
  mul(a,b){ const o=new Float32Array(16);
    for(let c=0;c<4;c++){ const b0=b[c*4],b1=b[c*4+1],b2=b[c*4+2],b3=b[c*4+3];
      o[c*4]=a[0]*b0+a[4]*b1+a[8]*b2+a[12]*b3; o[c*4+1]=a[1]*b0+a[5]*b1+a[9]*b2+a[13]*b3;
      o[c*4+2]=a[2]*b0+a[6]*b1+a[10]*b2+a[14]*b3; o[c*4+3]=a[3]*b0+a[7]*b1+a[11]*b2+a[15]*b3; }
    return o; },
  T(x,y,z){ const m=M4.id(); m[12]=x;m[13]=y;m[14]=z; return m; },
  S(x,y,z){ const m=M4.id(); m[0]=x;m[5]=y;m[10]=z; return m; },
  RY(a){ const m=M4.id(),c=Math.cos(a),s=Math.sin(a); m[0]=c;m[2]=-s;m[8]=s;m[10]=c; return m; },
  RZ(a){ const m=M4.id(),c=Math.cos(a),s=Math.sin(a); m[0]=c;m[1]=s;m[4]=-s;m[5]=c; return m; },
  RX(a){ const m=M4.id(),c=Math.cos(a),s=Math.sin(a); m[5]=c;m[6]=s;m[9]=-s;m[10]=c; return m; },
  persp(fovy,asp,n,f){ const m=new Float32Array(16),t=1/Math.tan(fovy/2); m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f); return m; },
  look(e,t,u){ let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2]; let l=Math.hypot(zx,zy,zz); zx/=l;zy/=l;zz/=l;
    let xx=u[1]*zz-u[2]*zy, xy=u[2]*zx-u[0]*zz, xz=u[0]*zy-u[1]*zx; l=Math.hypot(xx,xy,xz); xx/=l;xy/=l;xz/=l;
    const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx; const m=new Float32Array(16);
    m[0]=xx;m[4]=xy;m[8]=xz;m[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);
    m[1]=yx;m[5]=yy;m[9]=yz;m[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);
    m[2]=zx;m[6]=zy;m[10]=zz;m[14]=-(zx*e[0]+zy*e[1]+zz*e[2]); m[15]=1; return m; },
  xf(m,x,y,z){ return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14], m[3]*x+m[7]*y+m[11]*z+m[15]]; }
};
function hexc(h,a=1){ if(Array.isArray(h)) return h; h=h.replace('#',''); if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,a]; }
function shadeA(c,f){ return [Math.min(1,c[0]*f),Math.min(1,c[1]*f),Math.min(1,c[2]*f),c[3]]; }
function lumA(c){ c=hexc(c); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }

// the six faces of the unit cube as [a,b,c,d,normal]
const CUBE_Q=[[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5],[1,0,0]],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-1,0,0]],
  [[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[0,1,0]],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],[0,-1,0]],
  [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[0,0,1]],[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5],[0,0,-1]]];
class MB { // mesh builder: pos3 nor3 col4 uv2
  constructor(){ this.d=[]; }
  v(p,n,c,u){ this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],c[3],u[0],u[1]); }
  quad(a,b,c,d,n,col,uv){ uv=uv||[[0,0],[1,0],[1,1],[0,1]]; const P=[a,b,c,a,c,d],U=[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]]; for(let i=0;i<6;i++) this.v(P[i],n,col,U[i]); }
  // a unit cube built from subdivided faces and pulled in at the edges: r=0 is a box, r=0.5 an ellipsoid.
  // quads: [[a,b,c,d,uv],...] in cube space (-0.5..0.5); smooth normals give round shading.
  rounded(quads,r,col,lo,taper){ const e=0.5-r, ts=[...new Set((lo?[-.5,-.5+r,.5-r,.5]:[-.5,-.5+r*.4,-.5+r,.5-r,.5-r*.4,.5]).map(v=>+v.toFixed(4)))].sort((a,b)=>a-b);
    const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t], lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const P=(q,u,v)=>{ const top=lerp3(q[0],q[1],u), bot=lerp3(q[3],q[2],u); const p=lerp3(top,bot,v); const uv=q[4]?lerp2(lerp2(q[4][0],q[4][1],u),lerp2(q[4][3],q[4][2],u),v):[u,v];
      const c=p.map(x=>Math.max(-e,Math.min(e,x))), d=[p[0]-c[0],p[1]-c[1],p[2]-c[2]], l=Math.hypot(...d);
      let n, o; if(l>1e-6){ n=d.map(x=>x/l); o=[c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r]; } else { o=p; n=q[5]; } return {o,n,uv}; };
    for(const q of quads){ const g=ts.map(t=>t+.5); // grid positions 0..1 along each edge, denser near the corners
      for(let i=0;i<g.length-1;i++) for(let j=0;j<g.length-1;j++){ const A=P(q,g[i],g[j]),B=P(q,g[i+1],g[j]),C=P(q,g[i+1],g[j+1]),D=P(q,g[i],g[j+1]);
        for(const V of [A,B,C,A,C,D]) this.v(V.o,V.n,col,V.uv); } }
    if(taper) for(let i=0;i<this.d.length;i+=12){ const w=taper(this.d[i+1]); this.d[i]*=w; this.d[i+2]*=w; } }
  box(cx,cy,cz,sx,sy,sz,col){ const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
    this.quad([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[1,0,0],col);
    this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col);
    this.quad([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0],col);
    this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],col);
    this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col);
    this.quad([x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[0,0,-1],col); }
}

const GL = {
  gl:null, prog:null, L:{}, white:null, cube:null, quadM:null, W:1, H:1,
  init(cv){
    const gl = cv.getContext('webgl',{antialias:true,stencil:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl) return false; this.gl=gl;
    const vs=`attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute vec2 aU;
uniform mat4 uVP;uniform mat4 uM;uniform vec4 uT;uniform vec3 uL;uniform float uLit;
varying vec4 vC;varying vec2 vU;varying float vL;varying float vD;varying vec3 vN;varying vec3 vW;varying float vLit;
void main(){vec4 w=uM*vec4(aP,1.0);gl_Position=uVP*w;vec3 n=normalize((uM*vec4(aN,0.0)).xyz);vN=n;vW=w.xyz;vLit=uLit;
vL=mix(1.0,0.58+0.47*max(dot(n,uL),0.0),uLit);vC=aC*uT;vU=aU;vD=gl_Position.w;}`;
    // players (uSp=1) get per-pixel light: soft diffuse, a fill from the floor, glossy highlights and a rim light
    const fs=`precision mediump float;uniform sampler2D uX;uniform vec3 uFog;uniform vec3 uAmb;uniform float uFogK;uniform float uSp;uniform vec3 uEye;uniform float uSh;uniform float uPw;uniform vec3 uLD;
varying vec4 vC;varying vec2 vU;varying float vL;varying float vD;varying vec3 vN;varying vec3 vW;varying float vLit;
void main(){vec4 c=vC*texture2D(uX,vU);if(c.a<0.02)discard;float lv=vL;vec3 hi=vec3(0.0);
if(uSp>0.5&&vLit>0.5){vec3 n=normalize(vN);vec3 v=normalize(uEye-vW);vec3 LD=uLD;float d=max(dot(n,LD),0.0);
lv=0.36+0.5*d+0.16*(0.5+0.5*n.y)+0.1*max(-n.y,0.0);vec3 h=normalize(LD+v);
hi=vec3(1.0)*pow(max(dot(n,h),0.0),uPw)*0.32*uSh+vec3(0.75,0.85,1.0)*pow(1.0-max(dot(n,v),0.0),3.0)*0.18;}
vec3 col=(c.rgb*lv+hi)*uAmb;float f=clamp((vD-120.0)/260.0,0.0,0.55)*uFogK;col=mix(col,uFog,f);gl_FragColor=vec4(col,c.a);}`;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
    const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.prog=p; gl.useProgram(p);
    for(const a of ['aP','aN','aC','aU']) this.L[a]=gl.getAttribLocation(p,a);
    for(const u of ['uVP','uM','uT','uL','uLit','uX','uFog','uAmb','uFogK','uSp','uEye','uSh','uPw','uLD']) this.L[u]=gl.getUniformLocation(p,u);
    const l=[0.35,1,0.55],ll=Math.hypot(...l); gl.uniform3f(this.L.uL,l[0]/ll,l[1]/ll,l[2]/ll);
    gl.uniform1i(this.L.uX,0); gl.uniform1f(this.L.uSp,0);
    this.white=this.tex(Object.assign(document.createElement('canvas'),{width:1,height:1}),false,ctx=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,1,1);});
    const b=new MB(); b.box(0,0,0,1,1,1,[1,1,1,1]); this.cube=this.mesh(b);
    // rounded shapes for the players: soft (rounded box), pill (limbs, pads) and ball (helmets, heads)
    const cq=CUBE_Q.map(q=>[...q.slice(0,4),null,q[4]]); this.lo={}; for(const [k,r] of [['soft',0.2],['pill',0.38],['ball',0.5],['limb',0.4]]){ const tp=k==='limb'?(y=>0.74+0.26*(y+0.5)):null; // limbs: wide at the top (hip, shoulder, knee, elbow), slimmer at the bottom
      const m=new MB(); m.rounded(cq,r,[1,1,1,1],false,tp); this[k]=this.mesh(m); const l=new MB(); l.rounded(cq,r,[1,1,1,1],true,tp); this.lo[k]=this.mesh(l); this.lo[k].hi=this[k]; this[k].k=k; }
    const q=new MB(); q.quad([-.5,0,-.5],[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[0,1,0],[1,1,1,1],[[0,0],[0,1],[1,1],[1,0]]); this.quadM=this.mesh(q);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return true;
  },
  tex(canvas,repeat,draw){ const gl=this.gl; if(draw) draw(canvas.getContext('2d'));
    const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    const w=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return t; },
  mesh(mb,tex){ const gl=this.gl,buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mb.d),gl.STATIC_DRAW); return {buf,n:mb.d.length/12,tex}; },
  free(m){ if(m&&m.buf) this.gl.deleteBuffer(m.buf); },
  dyn(m,arr){ const gl=this.gl; if(!m){ m={buf:gl.createBuffer(),n:0,cap:0}; } gl.bindBuffer(gl.ARRAY_BUFFER,m.buf); if(arr.length>m.cap){ gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW); m.cap=arr.length; } else gl.bufferSubData(gl.ARRAY_BUFFER,0,arr); m.n=arr.length/12; this.bound=null; return m; },
  bind(m){ const gl=this.gl,L=this.L; gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
    gl.enableVertexAttribArray(L.aP);gl.vertexAttribPointer(L.aP,3,gl.FLOAT,false,48,0);
    gl.enableVertexAttribArray(L.aN);gl.vertexAttribPointer(L.aN,3,gl.FLOAT,false,48,12);
    gl.enableVertexAttribArray(L.aC);gl.vertexAttribPointer(L.aC,4,gl.FLOAT,false,48,24);
    gl.enableVertexAttribArray(L.aU);gl.vertexAttribPointer(L.aU,2,gl.FLOAT,false,48,40); this.bound=m; },
  pre:null, flat:null,
  draw(m,M,tint,tex,lit=1){ const gl=this.gl,L=this.L; if(this.pre) M=M4.mul(this.pre,M||IDM); if(this.flat){ tint=this.flat; tex=this.white; lit=0; } if(this.bound!==m) this.bind(m);
    gl.uniformMatrix4fv(L.uM,false,M||IDM); const t=tint||WHITE; gl.uniform4f(L.uT,t[0],t[1],t[2],t[3]); gl.uniform1f(L.uLit,lit);
    const tx=tex||m.tex||this.white; if(this.boundTex!==tx){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tx); this.boundTex=tx; }
    gl.drawArrays(gl.TRIANGLES,0,m.n); },
  cubeAt(M,col){ this.draw(this.cube,M,col,this.white,1); },
  env:{clear:[0.05,0.075,0.13],fog:[0.05,0.08,0.14],amb:[1,1,1],fogK:1},
  begin(VP,w,h){ const gl=this.gl, E=this.env; gl.viewport(0,0,w,h); gl.clearColor(0,0,0,0); gl.uniform3f(this.L.uFog,...E.fog); gl.uniform3f(this.L.uAmb,...E.amb); gl.uniform1f(this.L.uFogK,E.fogK); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT); gl.uniformMatrix4fv(this.L.uVP,false,VP); this.bound=null; this.boundTex=null; gl.disable(gl.BLEND); gl.depthMask(true); },
  blend(on){ const gl=this.gl; if(on){gl.enable(gl.BLEND);gl.depthMask(false);} else {gl.disable(gl.BLEND);gl.depthMask(true);} }
};
const IDM=M4.id(), WHITE=[1,1,1,1];
