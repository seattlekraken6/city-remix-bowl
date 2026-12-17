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
  const set=lo=>{const mk=(r,uvf,taper)=>{const m=new MB();m.rounded(cq(uvf),r,[1,1,1,1],lo,taper);return GL.mesh(m);};
    return Object.assign({soft:mk(0.22),pill:mk(0.4),ball:mk(0.5),limb:mk(0.4,null,tp(0.72))},g3Body(lo));};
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
// ----- body meshes: lathed (turned) shapes with smooth normals, so limbs, torso and helmet read as rounded, muscular forms -----
// rings: [y, half-width, front depth, back depth, z offset], bottom to top. Angle 0 is the front (+z), pi/2 the +x side.
// u runs 1 -> 0 as the angle goes round from th0 (so printing reads correctly from outside); v runs 0 at the top ring to 1 at the bottom.
function g3Lathe(rings,N,th0,opt){opt=opt||{};const mb=new MB(),col=[1,1,1,1],R=rings.length,yb=rings[0][0],yt=rings[R-1][0];
  const G=[];for(let i=0;i<R;i++){const r=rings[i],row=[];for(let j=0;j<=N;j++){const t=th0+6.283185*j/N,c=Math.cos(t),s=Math.sin(t);row.push([r[1]*s,r[0],(c>0?r[2]:r[3])*c+(r[4]||0)]);}G.push(row);}
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const NN=G.map((row,i)=>row.map((_,j)=>{const jp=j<N?j+1:1,jm=j>0?j-1:N-1,ta=sub(G[i][jp],G[i][jm]),tb=sub(G[Math.min(i+1,R-1)][j],G[Math.max(i-1,0)][j]);
    const n=[ta[1]*tb[2]-ta[2]*tb[1],ta[2]*tb[0]-ta[0]*tb[2],ta[0]*tb[1]-ta[1]*tb[0]],l=Math.hypot(n[0],n[1],n[2]);return l<1e-9?[0,i===0?-1:1,0]:[n[0]/l,n[1]/l,n[2]/l];}));
  const V=(i,j)=>[G[i][j],NN[i][j],[1-j/N,(yt-rings[i][0])/((yt-yb)||1)]];
  for(let i=0;i<R-1;i++)for(let j=0;j<N;j++){if(opt.skip&&opt.skip(i,j))continue;const a=V(i,j),b=V(i,j+1),c=V(i+1,j+1),d=V(i+1,j);for(const q of [a,b,c,a,c,d])mb.v(q[0],q[1],col,q[2]);}
  if(!opt.open)for(const [i,ny] of [[0,-1],[R-1,1]]){const r=rings[i];if(r[1]<1e-4)continue;const cpt=[0,r[0],r[4]||0],n=[0,ny,0],v=i?0:1;
    for(let j=0;j<N;j++){mb.v(cpt,n,col,[0.25,v]);mb.v(G[i][j],n,col,[0.25,v]);mb.v(G[i][j+1],n,col,[0.25,v]);}}
  return GL.mesh(mb);}
const g3Ell=(rx,ry,zf,zb,ph)=>ph.map(d=>{const a=d*Math.PI/180,c=Math.cos(a);return [ry*Math.sin(a),rx*c,zf*c,zb*c];});
// tubes along polylines (facemask bars)
function g3Tube(paths,r,N){const mb=new MB(),col=[1,1,1,1],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>{const l=Math.hypot(a[0],a[1],a[2]);return [a[0]/l,a[1]/l,a[2]/l];};
  for(const P of paths){const M=P.length,fr=[];
    for(let i=0;i<M;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(M-1,i+1)],t=nz([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),n1=nz(cr(t,Math.abs(t[1])>0.9?[1,0,0]:[0,1,0])),n2=cr(t,n1),ring=[];
      for(let j=0;j<=N;j++){const an=6.283185*j/N,c=Math.cos(an),s=Math.sin(an),d=[n1[0]*c+n2[0]*s,n1[1]*c+n2[1]*s,n1[2]*c+n2[2]*s];ring.push([[P[i][0]+d[0]*r,P[i][1]+d[1]*r,P[i][2]+d[2]*r],d]);}fr.push(ring);}
    for(let i=0;i<M-1;i++)for(let j=0;j<N;j++){const a=fr[i][j],b=fr[i][j+1],c=fr[i+1][j+1],d=fr[i+1][j];for(const q of [a,b,c,a,c,d])mb.v(q[0],q[1],col,[0.5,0.5]);}}
  return GL.mesh(mb);}
// facemask (head frame): three bars wrapping round the face, two uprights, plus a centre bar on a lineman's cage
function g3MaskPaths(cage){const arc=(y,zF,hw,zS,a)=>{const P=[];for(let i=0;i<=12;i++){const ang=(-1+i/6)*a;P.push([hw*Math.sin(ang)/Math.sin(a),y,zS+(zF-zS)*(Math.cos(ang)-Math.cos(a))/(1-Math.cos(a))]);}return P;};
  const top=arc(0.172,0.232,0.172,0.07,1.25),mid=arc(0.118,0.238,0.16,0.085,1.2),bot=arc(0.066,0.214,0.128,0.1,1.1),up=i=>[top[i],mid[i],bot[i]];
  const P=[top,mid,bot,up(4),up(8)];if(cage)P.push(up(6),up(2),up(10));return P;}
function g3Visor(){const mb=new MB(),col=[1,1,1,1],a=1.05,M=12,pts=[];
  for(let i=0;i<=M;i++){const ang=(-1+2*i/M)*a;pts.push([0.15*Math.sin(ang)/Math.sin(a),0.105+(0.226-0.105)*(Math.cos(ang)-Math.cos(a))/(1-Math.cos(a)),[Math.sin(ang),0,Math.cos(ang)]]);}
  for(let i=0;i<M;i++){const p=pts[i],q=pts[i+1],A=[p[0],0.178,p[1]],B=[q[0],0.178,q[1]],C=[q[0],0.246,q[1]],D=[p[0],0.246,p[1]];
    for(const [v,n] of [[A,p[2]],[B,q[2]],[C,q[2]],[A,p[2]],[C,q[2]],[D,p[2]]])mb.v(v,n,col,[0,0]);}
  return GL.mesh(mb);}
// a strip laid over the helmet's centre line, from the brow over the top to the back
const G3H={rx:0.178,ry:0.182,zf:0.2,zb:0.21,cy:0.2,cz:-0.015};
function g3HelmStripe(w,sc){const mb=new MB(),col=[1,1,1,1],S=[],K=26,H=G3H;
  for(let i=0;i<=K;i++){const ang=(12+223*i/K)*Math.PI/180,front=ang<=Math.PI/2,phi=front?ang:Math.PI-ang,rz=front?H.zf:H.zb;
    const n=[0,Math.sin(phi)/H.ry,(front?1:-1)*Math.cos(phi)/rz],l=Math.hypot(n[0],n[1],n[2]);S.push([H.ry*Math.sin(phi)*sc,(front?1:-1)*rz*Math.cos(phi)*sc,[0,n[1]/l,n[2]/l]]);}
  for(let i=0;i<K;i++){const p=S[i],q=S[i+1],A=[-w,p[0],p[1]],B=[w,p[0],p[1]],C=[w,q[0],q[1]],D=[-w,q[0],q[1]];
    for(const [v,n] of [[A,p[2]],[B,p[2]],[C,q[2]],[A,p[2]],[C,q[2]],[D,q[2]]])mb.v(v,n,col,[0,0]);}
  return GL.mesh(mb);}
function g3Body(lo){const PI=Math.PI,n=v=>lo?Math.max(6,Math.round(v/2)):v,PH=lo?[-90,-50,-15,20,55,90]:[-90,-70,-50,-30,-10,10,30,50,70,90],B={};
  B.torso=g3Lathe([[0.05,0.2,0.13,0.135],[0.14,0.19,0.13,0.13],[0.26,0.198,0.145,0.134],[0.38,0.22,0.165,0.145],[0.48,0.242,0.17,0.152],[0.56,0.25,0.15,0.142],[0.62,0.21,0.125,0.12],[0.66,0.12,0.085,0.085],[0.675,0.07,0.06,0.06]],n(24),-1.5*PI);
  B.hips=g3Lathe([[-0.17,0.22,0.12,0.14],[-0.08,0.235,0.135,0.165],[0.02,0.225,0.13,0.155],[0.1,0.185,0.115,0.122]],n(20),-0.5*PI);
  const TH=[[-0.56,0.08,0.086,0.076],[-0.48,0.088,0.097,0.084],[-0.36,0.108,0.12,0.104],[-0.22,0.125,0.136,0.124],[-0.08,0.135,0.142,0.142],[0.02,0.135,0.135,0.145],[0.08,0.122,0.112,0.122]];
  B.thighR=g3Lathe(TH,n(16),-0.5*PI);B.thighL=g3Lathe(TH,n(16),0.5*PI);
  B.cuff=g3Lathe([[-0.1,0.088,0.09,0.108],[-0.04,0.093,0.095,0.106],[0.04,0.095,0.097,0.1]],n(14),0);
  B.shin=g3Lathe([[-0.5,0.046,0.052,0.05],[-0.44,0.05,0.056,0.055],[-0.34,0.064,0.066,0.078],[-0.22,0.08,0.08,0.108],[-0.12,0.086,0.085,0.11],[-0.03,0.088,0.088,0.095],[0.03,0.085,0.085,0.085]],n(14),0);
  const SL=[[-0.16,0.095,0.098,0.098],[-0.1,0.106,0.11,0.11],[-0.02,0.116,0.12,0.118],[0.05,0.115,0.12,0.117],[0.1,0.088,0.092,0.092]];
  B.sleeveR=g3Lathe(SL,n(16),-0.5*PI);B.sleeveL=g3Lathe(SL,n(16),0.5*PI);
  B.upper=g3Lathe([[-0.38,0.058,0.058,0.056],[-0.3,0.068,0.076,0.068],[-0.2,0.078,0.096,0.078],[-0.11,0.083,0.094,0.083],[-0.05,0.085,0.085,0.085]],n(12),0);
  B.fore=g3Lathe([[-0.32,0.04,0.034,0.034],[-0.27,0.046,0.04,0.04],[-0.16,0.058,0.053,0.053],[-0.07,0.066,0.062,0.062],[0.0,0.06,0.057,0.057]],n(12),0);
  B.band=g3Lathe([[-0.315,0.047,0.042,0.042],[-0.255,0.052,0.047,0.047]],n(12),0);
  B.neck=g3Lathe([[0.56,0.062,0.06,0.058],[0.66,0.06,0.058,0.056],[0.74,0.056,0.052,0.05]],n(10),0);
  B.pad=g3Lathe(g3Ell(0.11,0.08,0.14,0.14,PH),n(14),0);
  B.sph=g3Lathe(g3Ell(0.5,0.5,0.5,0.5,PH),n(16),0);
  B.face=g3Lathe(g3Ell(0.098,0.125,0.125,0.1,PH),n(16),0);
  const HPH=[-60,-51,-42,-32,-20,-8,2,10,22,36,52,68,82,90],HN=n(28),H=G3H;
  B.helmet=g3Lathe(g3Ell(H.rx,H.ry,H.zf,H.zb,HPH),HN,-PI,{open:true,skip:(i,j)=>{const ph=(HPH[i]+HPH[i+1])/2,a=Math.abs(-PI+2*PI*(j+0.5)/HN);
    if(a<0.95&&ph<10)return true;return ph<-42-18*Math.min(1,Math.max(0,(a-1.6)/0.8));}});
  B.mask=g3Tube(g3MaskPaths(false),0.0095,lo?4:6);B.cage=g3Tube(g3MaskPaths(true),0.0095,lo?4:6);
  B.visor=g3Visor();B.stripe=g3HelmStripe(0.019,1.014);B.pin=g3HelmStripe(0.029,1.008);
  return B;}
// ----- uniforms: textures cached per look -----
function g3Cache(key,make){let t=G3.tex.get(key);if(t)return t;if(G3.tex.size>220){for(const v of G3.tex.values())GL.gl.deleteTexture(v);G3.tex.clear();}t=make();G3.tex.set(key,t);return t;}
function g3Can(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];}
function g3Ink(x,k,col,out){return (t,px,py,size,w,wt,sx)=>{x.save();x.translate(px,py);x.scale(sx||1,1);x.font=(wt||800)+' '+size+'px '+FONT_D;x.textAlign='center';x.textBaseline='middle';
  if(out){x.lineWidth=size*0.09;x.lineJoin='round';x.strokeStyle=out;x.strokeText(t,0,0,w);}x.fillStyle=col;x.fillText(t,0,0,w);x.restore();};}
// jersey wrapped round the torso: front centred at u=0.25, back at u=0.75, seams under the arms
function g3Jersey(k,num,name,cap,T){return g3Cache('j'+k.jersey+k.num+k.stripe+'|'+num+'|'+(name||'')+(cap?'c':'')+(T?T.name:''),()=>{
  const [c,x]=g3Can(512,256);x.fillStyle=k.jersey;x.fillRect(0,0,512,256);
  for(const cx of [0,256,512]){const gg=x.createLinearGradient(cx-44,0,cx+44,0);gg.addColorStop(0,'rgba(0,0,0,0)');gg.addColorStop(.5,'rgba(0,0,0,.17)');gg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gg;x.fillRect(cx-44,0,88,256);}
  x.fillStyle='rgba(255,255,255,.035)';for(let yy=0;yy<256;yy+=4)x.fillRect(0,yy,512,1);
  const trim=colDist(k.stripe,k.jersey)>60?k.stripe:(lumA(k.jersey)>0.5?'#1c1f24':'#f2f2f2');
  x.fillStyle=trim;x.beginPath();x.moveTo(96,0);x.lineTo(128,34);x.lineTo(160,0);x.lineTo(149,0);x.lineTo(128,21);x.lineTo(107,0);x.fill();x.fillRect(350,0,68,7);
  const out=colDist(k.stripe,k.num)>60&&colDist(k.stripe,k.jersey)>40?k.stripe:null,ink=g3Ink(x,k,k.num,out),inkS=g3Ink(x,k,k.num,null);
  if(T)inkS(T.name.toUpperCase(),128,64,26,150,700);
  ink(String(num),128,142,120,196);
  if(name)inkS(String(name).toUpperCase(),384,56,32,210,700);
  ink(String(num),384,152,126,206);
  if(cap){x.fillStyle=trim;x.fillRect(178,44,24,24);g3Ink(x,k,k.jersey,null)('C',190,57,22,24);}
  x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,242,512,14);
  return g3Mip(c,4);});}
function g3Sleeve(k,num){return g3Cache('s'+k.sleeve+k.num+k.stripe+'|'+num,()=>{
  const [c,x]=g3Can(256,128);x.fillStyle=k.sleeve;x.fillRect(0,0,256,128);
  if(colDist(k.stripe,k.sleeve)>60){x.fillStyle=k.stripe;x.fillRect(0,84,256,10);x.fillRect(0,102,256,10);}
  const out=colDist(k.stripe,k.num)>60&&colDist(k.stripe,k.sleeve)>40?k.stripe:null;g3Ink(x,k,colDist(k.num,k.sleeve)>60?k.num:(lumA(k.sleeve)>0.5?'#1c1f24':'#f2f2f2'),out)(String(num),128,46,48,90,800,0.85);
  return g3Mip(c,4);});}
// pants: the stripe runs down the outside of each leg (u=0.5), and both hips for the seat piece
function g3Pants(k,both){return g3Cache('p'+k.pants+k.stripe+(both?1:0),()=>{
  const [c,x]=g3Can(128,128);x.fillStyle=k.pants;x.fillRect(0,0,128,128);
  if(colDist(k.stripe,k.pants)>60){const pin=colDist(k.stripe,'#ffffff')>90&&colDist(k.pants,'#ffffff')>90?'#ffffff':null;
    const band=cx=>{if(pin){x.fillStyle=pin;x.fillRect(cx-9,0,18,128);}x.fillStyle=k.stripe;x.fillRect(cx-6,0,12,128);};band(64);if(both){band(0);band(128);}}
  return g3Mip(c,4);});}
// helmet shell: lat/long mapped, team mark centred over each ear (u=0.25 and 0.75), squeezed to undo the map's stretch
function g3Helmet(k,T){return g3Cache('h'+k.helmet+k.stripe+(T?T.abbr+T.c1+T.c2:''),()=>{
  const [c,x]=g3Can(512,256);x.fillStyle=k.helmet;x.fillRect(0,0,512,256);
  if(T){const cands=[T.c2,T.c1,'#ffffff','#14161a'],fill=cands.find(cc=>colDist(cc,k.helmet)>110)||'#ffffff',edge=cands.find(cc=>cc!==fill&&colDist(cc,fill)>110&&colDist(cc,k.helmet)>40)||null;
    for(const cx of [128,384]){x.save();x.translate(cx,122);x.scale(0.58,1);x.transform(1,0,-0.2,1,0,0);x.font='900 '+(T.abbr.length>2?60:72)+'px '+FONT_D;x.textAlign='center';x.textBaseline='middle';
      if(edge){x.lineWidth=9;x.lineJoin='round';x.strokeStyle=edge;x.strokeText(T.abbr,0,0,150);}x.fillStyle=fill;x.fillText(T.abbr,0,0,150);
      x.fillRect(-62,34,124,7);x.restore();}}
  return g3Mip(c,4);});}
// ----- a player, built on the same skeleton and pose as drawPlayer() -----
// shd: drawing the flattened cast shadow (textures and small details skipped)
function g3Player(e,g,lo,shd){const p=e.pose,k=e.kit,L=e.lk||{bw:1,bh:1},m=lo?G3.lo:G3.hi,sk=e.skin||'#c08a62';
  const hip=Math.max(0.5*Math.cos(p.lTh)+0.5*Math.cos(p.lTh-p.lKn),0.5*Math.cos(p.rTh)+0.5*Math.cos(p.rTh-p.rKn))+0.07;
  const R=mMul(mT(RX(e.x),(e.y||0)+p.hop+p.fall*0.22,RZ(e.z)),mMul(mRY(e.dir+(FLIP?Math.PI:0)),mMul(mRZ(p.roll),mMul(mRX(p.fall*1.5*(e.fallDir||1)),mS(L.bw,L.bh,L.bw)))));
  e.R=R;e.hip=hip;
  const T=e.team==='U'?g.U:e.team==='A'?g.O:null,shoe=L.shoe||k.shoes,arm=L.sl||sk,glove=L.glove||k.glove,fine=!lo&&!shd;
  const P=(M,mesh,col,tex,sh,pw)=>g3pt(M,mesh,0,0,0,1,1,1,col,tex,sh,pw);
  for(const s of [-1,1]){const th=s<0?p.lTh:p.rTh,kn=s<0?p.lKn:p.rKn;
    const Mt=mMul(R,mMul(mT(s*0.13,hip,0),mRX(-th)));
    P(Mt,s<0?m.thighL:m.thighR,'#ffffff',shd?null:g3Pants(k,false),0.55,20);
    const Ms=mMul(Mt,mMul(mT(0,-0.5,0),mRX(kn)));
    g3pt(Ms,m.sph,0,0.005,0.012,0.19,0.18,0.2,k.pants,null,0.55,20);
    P(Ms,m.cuff,k.pants,null,0.55,20);P(Ms,m.shin,k.socks,null,0.25,14);
    g3pt(Ms,m.soft,0,-0.5,0.055,0.1,0.085,0.27,shoe,null,1.1,40);
    if(fine)g3pt(Ms,m.soft,0,-0.543,0.055,0.106,0.026,0.285,'#18191b',null,0.2);}
  const U=mMul(R,mMul(mT(0,hip,0),mRX(p.lean)));
  P(U,m.hips,'#ffffff',shd?null:g3Pants(k,true),0.55,20);
  P(U,m.torso,'#ffffff',shd?null:g3Jersey(k,e.num,e.nm,e.cap,T),0.35,16);
  for(const s of [-1,1])g3pt(U,m.pad,s*0.255,0.575,0,1,1,1,k.pads,null,0.35,16);
  P(U,m.neck,sk,null,0.5,18);
  if(L.towel&&fine)g3pt(U,m.soft,0.09,-0.03,0.135,0.08,0.22,0.02,'#f4f4f4',null,0.1);
  const Hd=mMul(U,mMul(mT(0,0.64,0),mRX(-p.lean*0.6)));
  if(e.bare){g3pt(Hd,m.face,0,0.17,0.02,1.15,1.15,1.15,sk,null,0.5,18);g3pt(Hd,m.sph,0,0.215,0,0.235,0.2,0.27,'#1d1611',null,0.3);}
  else{g3pt(Hd,m.face,0,0.17,0.045,1,1,1,sk,null,0.5,18);
    if(fine){g3pt(Hd,m.pill,0,0.16,0.17,0.028,0.05,0.035,sk,null,0.5,18);
      for(const s of [-1,1]){g3pt(Hd,m.sph,s*0.038,0.19,0.156,0.026,0.014,0.014,'#120e0c',null,1.5,40);if(L.eb)g3pt(Hd,m.soft,s*0.04,0.172,0.157,0.04,0.012,0.012,'#0a0a0a',null,0);}
      g3pt(Hd,m.helmet,0,G3H.cy,G3H.cz,0.955,0.955,0.955,'#151617',null,0.2);}
    g3pt(Hd,m.helmet,0,G3H.cy,G3H.cz,1,1,1,'#ffffff',shd?null:g3Helmet(k,T),2.6,60);
    if(fine&&colDist(k.stripe,k.helmet)>40){const pin=lumA(k.stripe)>0.5?'#1a1c20':'#f4f4f4';if(colDist(pin,k.helmet)>60)g3pt(Hd,m.pin,0,G3H.cy,G3H.cz,1,1,1,pin,null,2.6,60);g3pt(Hd,m.stripe,0,G3H.cy,G3H.cz,1,1,1,k.stripe,null,2.6,60);}
    if(!shd){P(Hd,L.cage?m.cage:m.mask,k.mask,null,1.0,30);
      if(fine){if(L.visor)P(Hd,m.visor,'#2a3644',null,3,80);g3pt(Hd,m.soft,0,0.055,0.16,0.07,0.045,0.055,'#ededed',null,0.5);}}}
  const band=colDist(k.stripe,glove)>60?k.stripe:'#f2f2f2';
  for(const s of [-1,1]){const ar=s<0?p.lArm:p.rArm,el=s<0?p.lEl:p.rEl;
    const Ma=mMul(U,mMul(mT(s*0.34,0.58,0),mMul(mRZ(s*p.spread),mRX(-ar))));
    P(Ma,s<0?m.sleeveL:m.sleeveR,'#ffffff',shd?null:g3Sleeve(k,e.num),0.35,16);
    P(Ma,m.upper,arm,null,0.5,18);
    const Mf=mMul(Ma,mMul(mT(0,-0.36,0),mRX(-el)));
    g3pt(Mf,m.sph,0,0,0,0.13,0.13,0.13,arm,null,0.5,18);
    P(Mf,m.fore,arm,null,0.5,18);
    if(fine)P(Mf,m.band,band,null,0.3);
    g3pt(Mf,m.soft,0,-0.375,0.006,0.085,0.11,0.05,glove,null,0.8,30);
    if(fine)g3pt(Mf,m.pill,0,-0.345,0.036,0.024,0.055,0.024,glove,null,0.8,30);}}
// The rest of each roster on the sidelines, in full uniform: some with helmets off.
function g3Sidelines(g){if(!g.side)drawSidelinesInit(g);
  for(const f of g.side){const d=cam.yaw?toCam(RX(f.x),1,RZ(f.z))[2]:RZ(f.z)-cam.z;if(d<1.5||d>110)continue;
    if(!f.ent){const k=f.s<0?g.kitU:g.kitO;f.ent={x:f.x,z:f.z,y:0,team:f.s<0?'U':'A',kit:k,skin:f.sk,num:String(f.num),nm:'',lk:{bw:1,bh:1,shoe:null,glove:null},bare:!f.hel,
      pose:{lean:0.04,lTh:0.05,rTh:-0.03,lKn:0.08,rKn:0.04,lArm:0.08,rArm:-0.05,lEl:0.25,rEl:0.3,fall:0,hop:0,spread:0.16,roll:0},dir:0,fallDir:1};}
    const e=f.ent;e.dir=(RX(f.x)<0?1.5708:-1.5708)+f.r-(FLIP?Math.PI:0);g3Player(e,g,d>18);}}
// ground decals (no depth test): shadows, then play-art captured from ring()/gline()/gquad()
function g3Ground(g,list){const mb=new MB(),up=[0,1,0],y=0.01;
  const tri=(a,b,c,ca,cb,cc)=>{mb.v(a,up,ca,[0,0]);mb.v(b,up,cb,[0,0]);mb.v(c,up,cc,[0,0]);};
  const sh0=[0,0,0,0.3],sh1=[0,0,0,0];
  for(const e of g.ents){const cx=RX(e.x)+0.05,cz=RZ(e.z)+0.1,rx=0.42,rz=0.5,N=18,c=[cx,y,cz];
    for(let i=0;i<N;i++){const a0=i/N*6.2832,a1=(i+1)/N*6.2832;tri(c,[cx+Math.cos(a0)*rx,y,cz+Math.sin(a0)*rz],[cx+Math.cos(a1)*rx,y,cz+Math.sin(a1)*rz],sh0,sh1,sh1);}}
  for(const o of list){const col=g3c(o.col);
    if(o.k==='q'){const a=[o.x1,y,o.z1],b=[o.x2,y,o.z1],c=[o.x2,y,o.z2],d=[o.x1,y,o.z2];tri(a,b,c,col,col,col);tri(a,c,d,col,col,col);}
    else if(o.k==='l'){const dx=o.x2-o.x1,dz=o.z2-o.z1,l=Math.hypot(dx,dz)||1,nx=-dz/l*o.w/2,nz=dx/l*o.w/2,a=[o.x1+nx,y,o.z1+nz],b=[o.x2+nx,y,o.z2+nz],c=[o.x2-nx,y,o.z2-nz],d=[o.x1-nx,y,o.z1-nz];
      tri(a,b,c,col,col,col);tri(a,c,d,col,col,col);}
    else if(o.k==='t'){const P=o.p;tri([P[0][0],y,P[0][1]],[P[1][0],y,P[1][1]],[P[2][0],y,P[2][1]],col,col,col);}
    else if(o.k==='p'){const P=o.p;let cx=0,cz=0;for(const q of P){cx+=q[0];cz+=q[1];}cx/=P.length;cz/=P.length;for(let i=0;i<P.length;i++){const q=P[i],r=P[(i+1)%P.length];tri([cx,y,cz],[q[0],y,q[1]],[r[0],y,r[1]],col,col,col);}}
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
  g3Stadium(g);if(g.phase==='intro')g3Tunnels(g);
  gl.disable(gl.DEPTH_TEST);GL.blend(true);
  // cast shadows: each player flattened onto the grass along the sun, every pixel darkened once (stencil)
  const outside=g.phase==='intro'&&cam.y>30;
  if(!outside){const m=new Float32Array(16);m[0]=1;m[4]=-ld[0]/ld[1];m[6]=-ld[2]/ld[1];m[10]=1;m[13]=0.01;m[15]=1;
    GL.pre=m;GL.flat=[0,0,0,night?0.2:roof==='D'?0.22:wx.sky==='rain'?0.16:0.34];gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
    for(const e of g.ents)g3Player(e,g,true,true);
    GL.pre=null;GL.flat=null;gl.disable(gl.STENCIL_TEST);}
  if(!outside)g3Ground(g,list);GL.blend(false);gl.enable(gl.DEPTH_TEST);
  if(g.phase!=='intro'&&!g.drill)g3Sidelines(g);
  if(!g.drill)g3Chains(g);
  for(const e of g.ents){const d=toCam(RX(e.x),1,RZ(e.z))[2];g3Player(e,g,d>48);}
  g3Ball(g);g3Posts(g.home);}
