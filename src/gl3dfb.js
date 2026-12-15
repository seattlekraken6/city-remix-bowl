// ===== Broadcast-style 3D layer =====
// A WebGL canvas sits between the stadium (2D, behind) and the play art (2D, in front). It draws the mowed grass field,
// the players (glossy helmets with facemasks, shoulder pads under numbered jerseys, gloves and cleats), the ball and the goalposts.
// Its camera matrix reproduces toCam()/projW() exactly, so everything lines up with the 2D layers.
const G3={ok:false,cv:null,tex:new Map(),fieldKey:'',fieldT:null,fieldM:null,hi:null,lo:null,dynG:null,aniso:null,anisoMax:1,sh:-1,pw:-1};
const G3C=new Map();
function g3c(c){let v=G3C.get(c);if(v)return v;
  if(c[0]==='#')v=hexc(c);else{const m=c.match(/[\d.]+/g).map(Number);v=[m[0]/255,m[1]/255,m[2]/255,m[3]==null?1:m[3]];}
  G3C.set(c,v);return v;}
function g3Mip(canvas,aniso){const gl=GL.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(G3.aniso&&aniso)gl.texParameterf(gl.TEXTURE_2D,G3.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(aniso,G3.anisoMax));
  GL.boundTex=null;return t;}
function g3Init(cv){try{if(!GL.init(cv))return false;}catch(e){console.warn('3D layer off:',e);return false;}
  const gl=GL.gl;G3.cv=cv;G3.aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  if(G3.aniso)G3.anisoMax=gl.getParameter(G3.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1;
  GL.env.fogK=0;
  const cq=uvf=>CUBE_Q.map((q,i)=>[q[0],q[1],q[2],q[3],uvf?[q[0],q[1],q[2],q[3]].map(p=>uvf(p,i)):null,q[4]]);
  const tp=k=>y=>k+(1-k)*(y+0.5);
  // jersey: front (+z) on the left half of its texture, back (-z) on the right half, both readable from outside
  const torsoUV=(p,i)=>i===4?[(0.5-p[0])*0.5,0.5-p[1]]:i===5?[0.5+(p[0]+0.5)*0.5,0.5-p[1]]:[0.008,0.62];
  // helmet: the sides carry the decal (left half), top/front/back carry the center stripe (right half)
  const helmUV=(p,i)=>i===0?[(p[2]+0.5)*0.5,0.5-p[1]]:i===1?[(0.5-p[2])*0.5,0.5-p[1]]:i===2?[0.5+(p[0]+0.5)*0.5,0.5-p[2]]:i===3?[0.6,0.95]:[0.5+(p[0]+0.5)*0.5,0.5-p[1]];
  const set=lo=>{const mk=(r,uvf,taper)=>{const m=new MB();m.rounded(cq(uvf),r,[1,1,1,1],lo,taper);return GL.mesh(m);};
    return {soft:mk(0.22),pill:mk(0.4),ball:mk(0.5),limb:mk(0.4,null,tp(0.72)),torso:mk(0.27,torsoUV,tp(0.8)),helmet:mk(0.5,helmUV)};};
  G3.hi=set(false);G3.lo=set(true);
  const q=new MB(),X0=-31,X1=31,Z0=-12,Z1=112;q.quad([X0,0,Z0],[X1,0,Z0],[X1,0,Z1],[X0,0,Z1],[0,1,0],[1,1,1,1],[[0,0],[1,0],[1,1],[0,1]]);G3.fieldM=GL.mesh(q);
  G3.ok=true;return true;}
function g3sh(s,pw){const gl=GL.gl;if(G3.sh!==s){gl.uniform1f(GL.L.uSh,s);G3.sh=s;}if(G3.pw!==pw){gl.uniform1f(GL.L.uPw,pw);G3.pw=pw;}}
// CG matrix (3x3 row-major + translation) -> column-major 4x4
function g3m(M){const F=new Float32Array(16);F[0]=M[0];F[1]=M[3];F[2]=M[6];F[4]=M[1];F[5]=M[4];F[6]=M[7];F[8]=M[2];F[9]=M[5];F[10]=M[8];F[12]=M[9];F[13]=M[10];F[14]=M[11];F[15]=1;return F;}
// one rounded part: mesh scaled to (sx,sy,sz) and centred at (tx,ty,tz) in the frame M
function g3pt(M,mesh,tx,ty,tz,sx,sy,sz,col,tex,sh,pw){g3sh(sh==null?0.35:sh,pw||22);GL.draw(mesh,g3m(mMul(M,[sx,0,0,0,sy,0,0,0,sz,tx,ty,tz])),typeof col==='string'?g3c(col):col,tex||null,1);}
// camera: the same projection as toCam() + projW(), with depth added
function g3VP(){const yc=cam.yc,ys=cam.ys,c=cam.c,s=cam.s,F=cam.F,hw=W/2,hh=H/2,n=0.5,f=800,A=(f+n)/(f-n),B=-2*f*n/(f-n);
  const R1=[yc,0,-ys],R2=[s*ys,c,s*yc],R3=[c*ys,-s,c*yc],P=[cam.x,cam.y,cam.z],dot=(r,v)=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2];
  const rx=[0,1,2].map(i=>(F*R1[i]+(cam.cx-hw)*R3[i])/hw),ry=[0,1,2].map(i=>(F*R2[i]+(hh-cam.cy)*R3[i])/hh),rz=R3.map(v=>A*v),rw=R3;
  const m=new Float32Array(16),rows=[rx,ry,rz,rw];
  for(let r=0;r<4;r++){const R=rows[r];m[r]=R[0];m[4+r]=R[1];m[8+r]=R[2];m[12+r]=-dot(R,P)+(r===2?B:0);}
  return m;}
// ----- the field: painted once per game into a mipmapped texture (16.5 px per yard) -----
function g3Field(T,wx){const key=T.abbr+T.c1+T.c2+T.name+(wx.sky||'');if(G3.fieldKey===key&&G3.fieldT)return;
  if(G3.fieldT)GL.gl.deleteTexture(G3.fieldT);G3.fieldKey=key;
  const c=document.createElement('canvas');c.width=1024;c.height=2048;const x=c.getContext('2d'),S=1024/62,P=(a,z)=>[(a+31)*S,(z+12)*S];
  const rect=(x0,z0,x1,z1,col)=>{const a=P(x0,z0),b=P(x1,z1);x.fillStyle=col;x.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);};
  const sn=wx.sky==='snow',rn=wx.sky==='rain';
  rect(-31,-12,31,112,sn?'#a9bcaf':rn?'#2c6a32':'#327035');
  const A=sn?'#b2c6b8':rn?'#33773a':'#3d8a42',B=sn?'#bccfc2':rn?'#3a8240':'#47974b';
  for(let i=-3;i<23;i++)rect(-31,i*5,31,i*5+5,i<0||i>19?(i%2?'#357a39':'#3a813e'):(i%2?A:B));
  // grass grain: fine noise plus soft blotches so it never looks like flat paint
  {const id=x.getImageData(0,0,1024,2048),d=id.data;let h=12345;const rnd2=()=>{h=(h*1103515245+12345)>>>0;return (h>>>16)/65536;};
    for(let yy=0;yy<2048;yy++){const bl=Math.sin(yy*0.013)*0.025+Math.sin(yy*0.0047+1.3)*0.03;
      for(let xx=0;xx<1024;xx++){const i=(yy*1024+xx)*4,k=0.9+rnd2()*0.17+bl+Math.sin(xx*0.021+yy*0.008)*0.02;d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);}}
    x.putImageData(id,0,0);}
  // end zones in team color, with the grass showing through a little
  x.globalAlpha=0.9;rect(-FW,-10,FW,0,T.c1);rect(-FW,100,FW,110,T.c1);x.globalAlpha=1;
  // lines
  const wl=sn?'rgba(255,255,255,.95)':'rgba(248,250,246,.94)';
  rect(-FW-0.6,-10.6,-FW,110.6,wl);rect(FW,-10.6,FW+0.6,110.6,wl);rect(-FW,-10.6,FW,-10,wl);rect(-FW,110,FW,110.6,wl);
  for(let z=0;z<=100;z+=5){const w=(z===0||z===100)?0.13:0.07;rect(-FW,z-w,FW,z+w,wl);}
  for(let z=1;z<100;z++){if(z%5===0)continue;for(const sg of [[-FW,-FW+0.67],[-3.42,-2.75],[2.75,3.42],[FW-0.67,FW]])rect(sg[0],z-0.06,sg[1],z+0.06,wl);}
  rect(-0.33,2-0.06,0.33,2+0.06,wl);rect(-0.33,98-0.06,0.33,98+0.06,wl);
  const tq=(txt,TL,TR,BL,aspect,col,font,stroke)=>{const a=P(TL[0],TL[2]),b=P(TR[0],TR[2]),cc=P(BL[0],BL[2]),uw=100*aspect;
    x.setTransform((b[0]-a[0])/uw,(b[1]-a[1])/uw,(cc[0]-a[0])/100,(cc[1]-a[1])/100,a[0],a[1]);x.font=font||('700 92px '+FONT_D);x.textAlign='center';x.textBaseline='middle';
    if(stroke){x.lineWidth=7;x.lineJoin='round';x.strokeStyle=stroke;x.strokeText(txt,uw/2,54,uw*0.96);}x.fillStyle=col;x.fillText(txt,uw/2,54,uw*0.96);x.setTransform(1,0,0,1,0,0);};
  const tri=(p,q,r,col)=>{const a=P(p[0],p[1]),b=P(q[0],q[1]),d=P(r[0],r[1]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(d[0],d[1]);x.closePath();x.fillStyle=col;x.fill();};
  for(let yl=10;yl<=90;yl+=10){const n=String(yl<=50?yl:100-yl),t=n[0]+' '+n[1];
    tq(t,[-15.2,0,yl+3.2],[-15.2,0,yl-3.2],[-17.6,0,yl+3.2],2.67,wl);tq(t,[15.2,0,yl-3.2],[15.2,0,yl+3.2],[17.6,0,yl-3.2],2.67,wl);
    if(yl!==50){const s=yl<50?-1:1,z0=yl+s*3.55,z1=yl+s*4.3;for(const sx of [-1,1])tri([sx*15.25,z0],[sx*15.95,z0],[sx*15.6,z1],wl);}}
  {const ringC=lumA(T.c2)>0.8?'#f4f6f2':T.c2,ctr=P(0,50);x.beginPath();x.arc(ctr[0],ctr[1],5.7*S,0,6.2832);x.fillStyle=ringC;x.fill();
    x.beginPath();x.arc(ctr[0],ctr[1],5.0*S,0,6.2832);x.fillStyle=T.c1;x.fill();
    tq(T.abbr,[-3.7,0,52],[3.7,0,52],[-3.7,0,48],1.85,lumA(T.c1)>0.6?'#16181c':'#f4f6f2','800 italic 92px '+FONT_D,ringC);}
  const ec=lumA(T.c1)>0.5?'#16181c':'#ffffff',eo=lumA(T.c1)>0.5?null:(colDist(T.c2,T.c1)>80?T.c2:null),name=T.name.toUpperCase();
  tq(name,[-20,0,108.3],[20,0,108.3],[-20,0,101.7],6.06,ec,'800 92px '+FONT_D,eo);tq(name,[20,0,-1.7],[-20,0,-1.7],[20,0,-8.3],6.06,ec,'800 92px '+FONT_D,eo);
  G3.fieldT=g3Mip(c,16);}
// ----- uniforms: jersey and helmet textures, cached per look -----
function g3Cache(key,make){let t=G3.tex.get(key);if(t)return t;if(G3.tex.size>180){for(const v of G3.tex.values())GL.gl.deleteTexture(v);G3.tex.clear();}t=make();G3.tex.set(key,t);return t;}
function g3Jersey(k,num,name,cap){return g3Cache('j'+k.jersey+k.num+k.stripe+'|'+num+'|'+(name||'')+(cap?'c':''),()=>{
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=k.jersey;x.fillRect(0,0,256,128);
  // side panels and a collar so the shirt reads as fabric over pads
  x.fillStyle='rgba(0,0,0,.13)';x.fillRect(0,0,9,128);x.fillRect(119,0,18,128);x.fillRect(247,0,9,128);
  const trim=colDist(k.stripe,k.jersey)>60?k.stripe:(lumA(k.jersey)>0.5?'#1c1f24':'#f2f2f2');
  x.fillStyle=trim;x.beginPath();x.moveTo(44,0);x.lineTo(64,16);x.lineTo(84,0);x.lineTo(78,0);x.lineTo(64,10);x.lineTo(50,0);x.fill();x.fillRect(176,0,32,4);
  const out=colDist(k.stripe,k.num)>60&&colDist(k.stripe,k.jersey)>40?k.stripe:null;
  const txt=(t,px,py,size,w)=>{x.font='800 '+size+'px '+FONT_D;x.textAlign='center';x.textBaseline='middle';if(out){x.lineWidth=size*0.09;x.lineJoin='round';x.strokeStyle=out;x.strokeText(t,px,py,w);}x.fillStyle=k.num;x.fillText(t,px,py,w);};
  txt(String(num),64,66,68,104);
  if(name)txt(name,192,20,21,104);txt(String(num),192,77,70,104);
  if(cap){x.fillStyle=k.num;x.font='800 16px '+FONT_D;x.fillText('C',100,26);}
  return g3Mip(c,4);});}
function g3Helmet(k,T){return g3Cache('h'+k.helmet+k.stripe+(T?T.abbr+T.c1+T.c2:''),()=>{
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=k.helmet;x.fillRect(0,0,256,128);
  if(colDist(k.stripe,k.helmet)>40){x.fillStyle=k.stripe;x.fillRect(183,0,18,128);const pin=lumA(k.stripe)>0.5?'#1a1c20':'#f4f4f4';if(colDist(pin,k.helmet)>60){x.fillStyle=pin;x.fillRect(178,0,3,128);x.fillRect(203,0,3,128);}}
  if(T){const cands=[T.c2,T.c1,'#ffffff','#14161a'],fill=cands.find(cc=>colDist(cc,k.helmet)>110)||'#ffffff',edge=cands.find(cc=>cc!==fill&&colDist(cc,fill)>110&&colDist(cc,k.helmet)>40)||null;
    x.save();x.translate(70,58);x.transform(1,0,-0.18,1,0,0);x.font='900 '+(T.abbr.length>2?40:50)+'px '+FONT_D;x.textAlign='center';x.textBaseline='middle';
    if(edge){x.lineWidth=7;x.lineJoin='round';x.strokeStyle=edge;x.strokeText(T.abbr,0,0,92);}x.fillStyle=fill;x.fillText(T.abbr,0,0,92);
    x.fillRect(-40,22,80,4);x.restore();}
  // ear hole
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(84,96,6,0,6.2832);x.fill();
  return g3Mip(c,4);});}
// ----- a player, built on the same skeleton and pose as drawPlayer() -----
function g3Player(e,g,lo){const p=e.pose,k=e.kit,L=e.lk||{bw:1,bh:1},m=lo?G3.lo:G3.hi,sk=e.skin||'#c08a62';
  const hip=Math.max(0.5*Math.cos(p.lTh)+0.5*Math.cos(p.lTh-p.lKn),0.5*Math.cos(p.rTh)+0.5*Math.cos(p.rTh-p.rKn))+0.07;
  const R=mMul(mT(RX(e.x),(e.y||0)+p.hop+p.fall*0.22,RZ(e.z)),mMul(mRY(e.dir+(FLIP?Math.PI:0)),mMul(mRZ(p.roll),mMul(mRX(p.fall*1.5*(e.fallDir||1)),mS(L.bw,L.bh,L.bw)))));
  e.R=R;e.hip=hip;
  const pstripe=colDist(k.stripe,k.pants)>60,shoe=L.shoe||k.shoes,arm=L.sl||sk;
  for(const s of [-1,1]){const th=s<0?p.lTh:p.rTh,kn=s<0?p.lKn:p.rKn;
    const Mt=mMul(R,mMul(mT(s*0.13,hip,0),mRX(-th)));
    g3pt(Mt,m.limb,0,-0.25,0,0.3,0.6,0.32,k.pants,null,0.4);
    if(pstripe&&!lo)g3pt(Mt,m.soft,s*0.142,-0.24,0,0.022,0.48,0.08,k.stripe,null,0.4);
    const Ms=mMul(Mt,mMul(mT(0,-0.5,0),mRX(kn)));
    g3pt(Ms,m.ball,0,0.01,0.008,0.215,0.2,0.23,k.pants,null,0.4);
    g3pt(Ms,m.limb,0,-0.24,0,0.18,0.5,0.2,k.socks,null,0.3);g3pt(Ms,m.ball,0,-0.16,-0.02,0.17,0.22,0.19,k.socks,null,0.3);
    g3pt(Ms,m.soft,0,-0.49,0.06,0.13,0.1,0.29,shoe,null,1.1,40);
    if(!lo)g3pt(Ms,m.soft,0,-0.535,0.06,0.14,0.03,0.3,'#1b1c1e',null,0.2);}
  const U=mMul(R,mMul(mT(0,hip,0),mRX(p.lean)));
  g3pt(U,m.soft,0,0,-0.01,0.42,0.3,0.31,k.pants,null,0.4);
  g3pt(U,m.torso,0,0.31,0,0.54,0.46,0.36,'#ffffff',g3Jersey(k,e.num,e.nm,e.cap),0.3);
  g3pt(U,m.soft,0,0.565,-0.005,0.76,0.18,0.4,k.pads,null,0.3);
  for(const s of [-1,1])g3pt(U,m.ball,s*0.32,0.54,0,0.23,0.23,0.29,k.pads,null,0.3);
  g3pt(U,m.pill,0,0.66,0.01,0.12,0.14,0.12,sk,null,0.5);
  if(L.towel&&!lo)g3pt(U,m.soft,0.09,0.0,0.15,0.09,0.24,0.025,'#f4f4f4',null,0.1);
  const Hd=mMul(U,mMul(mT(0,0.64,0),mRX(-p.lean*0.6))),T=e.team==='U'?g.U:e.team==='A'?g.O:null;
  if(e.bare){g3pt(Hd,m.ball,0,0.17,0.02,0.24,0.3,0.27,sk,null,0.5);g3pt(Hd,m.ball,0,0.235,-0.01,0.25,0.19,0.28,'#1d1611',null,0.3);}
  else{g3pt(Hd,m.soft,0,0.13,0.13,0.18,0.2,0.15,sk,null,0.5);
    if(!lo){for(const s of [-1,1]){g3pt(Hd,m.soft,s*0.042,0.168,0.204,0.036,0.016,0.012,'#15110e',null,0);if(L.eb)g3pt(Hd,m.soft,s*0.045,0.146,0.206,0.036,0.012,0.012,'#0b0b0b',null,0);}}
    g3pt(Hd,m.helmet,0,0.215,-0.03,0.37,0.38,0.44,'#ffffff',g3Helmet(k,T),2.4,48);
    for(const s of [-1,1])g3pt(Hd,m.soft,s*0.122,0.085,0.075,0.085,0.13,0.17,k.helmet,null,2.2,48);
    if(L.visor&&!lo)g3pt(Hd,m.soft,0,0.172,0.212,0.2,0.055,0.012,'#1a2230',null,3,60);
    const mk=k.mask;
    g3pt(Hd,m.pill,0,0.135,0.232,0.235,0.022,0.022,mk,null,0.9);g3pt(Hd,m.pill,0,0.075,0.236,0.205,0.022,0.022,mk,null,0.9);
    if(!lo){for(const s of [-1,1]){g3pt(Hd,m.pill,s*0.114,0.105,0.205,0.022,0.095,0.022,mk,null,0.9);g3pt(Hd,m.pill,s*0.126,0.1,0.15,0.022,0.022,0.11,mk,null,0.9);}
      if(L.cage){g3pt(Hd,m.pill,0,0.035,0.222,0.16,0.02,0.02,mk,null,0.9);g3pt(Hd,m.pill,0,0.095,0.239,0.02,0.11,0.02,mk,null,0.9);}
      g3pt(Hd,m.soft,0,0.025,0.165,0.085,0.045,0.06,'#ececec',null,0.5);}}
  for(const s of [-1,1]){const ar=s<0?p.lArm:p.rArm,el=s<0?p.lEl:p.rEl;
    const Ma=mMul(U,mMul(mT(s*0.34,0.58,0),mMul(mRZ(s*p.spread),mRX(-ar))));
    g3pt(Ma,m.limb,0,-0.2,0,0.19,0.36,0.2,arm,null,0.5);
    g3pt(Ma,m.limb,0,-0.06,0,0.235,0.26,0.245,k.sleeve,null,0.3);
    if(!lo&&colDist(k.stripe,k.sleeve)>60)g3pt(Ma,m.pill,0,-0.155,0,0.225,0.035,0.235,k.stripe,null,0.3);
    const Mf=mMul(Ma,mMul(mT(0,-0.36,0),mRX(-el)));
    g3pt(Mf,m.ball,0,0,0,0.14,0.14,0.14,arm,null,0.5);
    g3pt(Mf,m.limb,0,-0.16,0,0.14,0.33,0.15,arm,null,0.5);
    g3pt(Mf,m.soft,0,-0.35,0.005,0.11,0.14,0.12,L.glove||k.glove,null,0.6);}}
// The rest of each roster on the sidelines, in full uniform: some with helmets off.
function g3Sidelines(g){if(!g.side)drawSidelinesInit(g);
  for(const f of g.side){const d=cam.yaw?toCam(RX(f.x),1,RZ(f.z))[2]:RZ(f.z)-cam.z;if(d<1.5||d>110)continue;
    if(!f.ent){const k=f.s<0?g.kitU:g.kitO;f.ent={x:f.x,z:f.z,y:0,team:f.s<0?'U':'A',kit:k,skin:f.sk,num:String(f.num),nm:'',lk:{bw:1,bh:1,shoe:null,glove:null},bare:!f.hel,
      pose:{lean:0.04,lTh:0.05,rTh:-0.03,lKn:0.08,rKn:0.04,lArm:0.08,rArm:-0.05,lEl:0.25,rEl:0.3,fall:0,hop:0,spread:0.16,roll:0},dir:0,fallDir:1};}
    const e=f.ent;e.dir=(RX(f.x)<0?1.5708:-1.5708)+f.r-(FLIP?Math.PI:0);g3Player(e,g,d>18);}}
// ground decals (no depth test): shadows, then play-art captured from ring()/gline()/gquad()
function g3Ground(g,list){const mb=new MB(),up=[0,1,0],y=0.01;
  const tri=(a,b,c,ca,cb,cc)=>{mb.v(a,up,ca,[0,0]);mb.v(b,up,cb,[0,0]);mb.v(c,up,cc,[0,0]);};
  const sh0=[0,0,0,0.42],sh1=[0,0,0,0];
  for(const e of g.ents){const cx=RX(e.x)+0.12,cz=RZ(e.z)+0.3,rx=0.62,rz=0.85,N=18,c=[cx,y,cz];
    for(let i=0;i<N;i++){const a0=i/N*6.2832,a1=(i+1)/N*6.2832;tri(c,[cx+Math.cos(a0)*rx,y,cz+Math.sin(a0)*rz],[cx+Math.cos(a1)*rx,y,cz+Math.sin(a1)*rz],sh0,sh1,sh1);}}
  for(const o of list){const col=g3c(o.col);
    if(o.k==='q'){const a=[o.x1,y,o.z1],b=[o.x2,y,o.z1],c=[o.x2,y,o.z2],d=[o.x1,y,o.z2];tri(a,b,c,col,col,col);tri(a,c,d,col,col,col);}
    else if(o.k==='l'){const dx=o.x2-o.x1,dz=o.z2-o.z1,l=Math.hypot(dx,dz)||1,nx=-dz/l*o.w/2,nz=dx/l*o.w/2,a=[o.x1+nx,y,o.z1+nz],b=[o.x2+nx,y,o.z2+nz],c=[o.x2-nx,y,o.z2-nz],d=[o.x1-nx,y,o.z1-nz];
      tri(a,b,c,col,col,col);tri(a,c,d,col,col,col);}
    else if(o.k==='r'){const N=40,r0=o.r-o.th/2,r1=o.r+o.th/2;for(let i=0;i<N;i++){const a0=i/N*6.2832,a1=(i+1)/N*6.2832,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
      const A=[o.x+c0*r0,y,o.z+s0*r0],B=[o.x+c0*r1,y,o.z+s0*r1],C=[o.x+c1*r1,y,o.z+s1*r1],D=[o.x+c1*r0,y,o.z+s1*r0];tri(A,B,C,col,col,col);tri(A,C,D,col,col,col);}}}
  if(!mb.d.length)return;G3.dynG=GL.dyn(G3.dynG,new Float32Array(mb.d));GL.draw(G3.dynG,null,WHITE,GL.white,0);}
function g3Posts(T){const yel='#f2cd2a',pad=T&&T.c1||'#1d2d4f';
  for(const z of [110,-10]){const M=mT(0,0,z);
    g3pt(M,G3.hi.soft,0,1.0,0,0.5,2.0,0.5,pad,null,0.3);
    g3pt(M,G3.hi.pill,0,1.95,0,0.2,3.7,0.2,yel,null,1.3);
    g3pt(M,G3.hi.pill,0,3.38,0,6.34,0.18,0.18,yel,null,1.3);
    for(const s of [-1,1]){g3pt(M,G3.hi.pill,s*3.08,8.4,0,0.16,10.1,0.16,yel,null,1.3);g3pt(M,G3.hi.soft,s*3.08,13.7,0.2,0.04,0.55,0.3,'#e8582a',null,0.2);}}
  for(const z of [0,100,-10,110])for(const s of [-1,1])g3pt(mT(s*FW,0,z),G3.hi.soft,s*0.08,0.25,0,0.15,0.5,0.15,'#ff6a13',null,0.4);}
function g3Ball(g){const b=g.ball;if(!b)return;let bx,by,bz,yaw=0,pit=0;
  if(b.held&&b.held.R){const h=b.held;const w=h.anim==='carry'||h.anim==='down'?mApply(h.R,0.3,h.hip+0.3,0.22):mApply(h.R,0.05,h.hip+0.45,0.3);bx=w[0];by=w[1];bz=w[2];yaw=h.dir+(FLIP?Math.PI:0);}
  else if(!b.held){bx=RX(b.x);by=b.y;bz=RZ(b.z);yaw=Math.atan2(RX(b.vx||0),FLIP?-(b.vz||1):(b.vz||1));pit=b.spin?g.now*14:-Math.atan2(b.vy||0,Math.hypot(b.vx||0,b.vz||0)||1);}
  if(bx===undefined)return;const Mb=mMul(mT(bx,by,bz),mMul(mRY(yaw),mRX(pit)));
  g3pt(Mb,G3.hi.ball,0,0,0,0.18,0.18,0.38,'#7b4524',null,1.0,30);
  g3pt(Mb,G3.hi.soft,0,0.087,0.01,0.022,0.014,0.12,'#f4f4f4',null,0.3);
  for(const s of [-1,1])g3pt(Mb,G3.hi.pill,0,0,s*0.135,0.13,0.13,0.018,'#efefef',null,0.3);}
function g3Frame(g,list){const gl=GL.gl,cv=G3.cv;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const wx=g.wx||{},roof=stadOf(g.home)[0],night=wx.night&&roof!=='D';
  g3Field(g.home,wx);
  GL.env.amb=night?[0.9,0.93,1.0]:roof==='D'?[0.95,0.96,1.0]:wx.sky==='rain'?[0.88,0.9,0.94]:[1,1,1];
  GL.begin(g3VP(),W,H);G3.sh=-1;G3.pw=-1;
  gl.uniform1f(GL.L.uSp,1);gl.uniform3f(GL.L.uEye,cam.x,cam.y,cam.z);const ld=[-0.28,0.8,-0.53],ll=Math.hypot(...ld);gl.uniform3f(GL.L.uLD,ld[0]/ll,ld[1]/ll,ld[2]/ll);
  g3sh(0,8);GL.draw(G3.fieldM,null,WHITE,G3.fieldT,0);
  gl.disable(gl.DEPTH_TEST);GL.blend(true);g3Ground(g,list);GL.blend(false);gl.enable(gl.DEPTH_TEST);
  if(g.phase!=='intro'&&!g.drill)g3Sidelines(g);
  for(const e of g.ents){const d=toCam(RX(e.x),1,RZ(e.z))[2];g3Player(e,g,d>48);}
  g3Ball(g);g3Posts(g.home);}
