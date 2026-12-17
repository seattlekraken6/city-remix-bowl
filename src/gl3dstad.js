// ===== 3D stadium: stepped seating bowl, suites and ribbon boards, and a packed crowd of fans who stand and cheer =====
// Built once per home stadium in the 3D layer. The sky and the far landmarks stay on the 2D canvas behind it.
function g3MipR(canvas){const gl=GL.gl,t=g3Mip(canvas,8);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);GL.boundTex=null;return t;}
// fans: 64 different people in a 16x8 sheet of 32x64 cells; rows 0-3 seated, rows 4-7 the same people on their feet, arms up
function g3FanDraw(x,ox,oy,f,up){x.save();x.translate(ox,oy+(up?-3:0));x.lineCap='round';
  if(up){x.strokeStyle=f.sh;x.lineWidth=6;x.beginPath();x.moveTo(9,37);x.lineTo(5,16);x.moveTo(23,37);x.lineTo(27,16);x.stroke();
    x.strokeStyle=f.sk;x.lineWidth=4.5;x.beginPath();x.moveTo(5,16);x.lineTo(3.5,7);x.moveTo(27,16);x.lineTo(28.5,7);x.stroke();
    if(f.tw){x.fillStyle=f.tw;x.fillRect(0,1,9,7);}}
  x.fillStyle=f.sh;x.beginPath();x.moveTo(6,67);x.lineTo(6,38);x.quadraticCurveTo(6,31,13,31);x.lineTo(19,31);x.quadraticCurveTo(26,31,26,38);x.lineTo(26,67);x.fill();
  const gr=x.createLinearGradient(0,31,0,64);gr.addColorStop(0,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=gr;x.fillRect(6,31,20,36);
  if(f.tr){x.fillStyle=f.tr;x.fillRect(6,40,20,3);if(f.num){x.font='800 11px '+FONT_D;x.textAlign='center';x.fillText(f.num,16,52);}}
  if(!up){x.fillStyle=f.sh;x.beginPath();x.ellipse(5.5,46,3.2,12,0.12,0,6.283);x.ellipse(26.5,46,3.2,12,-0.12,0,6.283);x.fill();
    x.fillStyle=f.sk;x.beginPath();x.ellipse(9,57,2.6,2.2,0,0,6.283);x.ellipse(23,57,2.6,2.2,0,0,6.283);x.fill();}
  x.fillStyle=f.sk;x.fillRect(13,24,6,8);x.beginPath();x.ellipse(16,18,6.3,7.4,0,0,6.283);x.fill();
  x.fillStyle='rgba(0,0,0,.14)';x.beginPath();x.ellipse(17.5,20,4.5,5.5,0,0,6.283);x.fill();
  x.fillStyle=f.hc;
  if(f.hs===0){x.beginPath();x.ellipse(16,15.5,6.8,5,0,Math.PI,6.283);x.fill();}
  else if(f.hs===1){x.beginPath();x.ellipse(16,15.5,7.2,5.5,0,Math.PI,6.283);x.fill();x.fillRect(8.8,14,3,13);x.fillRect(20.2,14,3,13);}
  else if(f.hs===2){x.fillStyle=f.cap;x.beginPath();x.ellipse(16,14.5,7.2,5.6,0,Math.PI,6.283);x.fill();x.fillRect(9,13.5,14,2.5);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(9,15.5,14,1.2);}
  x.fillStyle='rgba(18,12,8,.85)';x.fillRect(12.6,18,2,1.6);x.fillRect(17.4,18,2,1.6);
  if(up){x.fillStyle='rgba(60,20,20,.8)';x.beginPath();x.ellipse(16,23.2,1.8,1.3,0,0,6.283);x.fill();}
  x.restore();}
function g3FanAtlas(T,O){return g3Cache('fa'+T.c1+T.c2+(O?O.c1+O.c2:''),()=>{const [c,x]=g3Can(512,512);let h=91;const r=()=>{h=(h*16807)%2147483647;return h/2147483647;};
  const sh=[T.c1,T.c1,T.c1,T.c1,T.c2,T.c2,'#f2f2f2','#2a2e35',T.c1,'#8d97a3',O?O.c1:'#5a4a3a','#c8b08a',T.c2,'#6b2a2a'],hair=['#1b1410','#2e2016','#4a3020','#6b4a2a','#a8865a','#d8c08a','#111111'];
  const trims=[T.c2,'#f2f2f2',T.c1];
  for(let i=0;i<64;i++){const s=sh[(r()*sh.length)|0],f={sh:s,sk:SKINS[(r()*SKINS.length)|0],hc:hair[(r()*hair.length)|0],hs:(r()*4)|0,cap:r()<0.6?T.c1:T.c2,tw:r()<0.35?T.c2:null};
    if((s===T.c1||s===T.c2)&&r()<0.55){f.tr=trims.find(t=>colDist(t,s)>90)||'#f2f2f2';f.num=r()<0.6?String(1+((r()*98)|0)):'';}
    const ox=(i%16)*32,oy=((i/16)|0)*64;g3FanDraw(x,ox,oy,f,false);g3FanDraw(x,ox,oy+256,f,true);}
  return g3Mip(c,4);});}
function g3StripTex(key,w,h,draw){return g3Cache(key,()=>{const [c,x]=g3Can(w,h);draw(x,w,h);return g3MipR(c);});}
function g3BuildStadium(g){const T=g.home,O=g.U===T?g.O:g.U,st=stadOf(T),seat=st[1],feat=st[2],open=openEnd(feat),small=T.lvl==='hs',n=open||small?2:4;
  const S={key:T.abbr+T.c1+T.c2+T.lvl+seat+(O?O.abbr:''),fans:[]};
  const OUT={L:[-1,0,0],R:[1,0,0],F:[0,0,1],N:[0,0,-1]},SG={L:1,R:-1,F:1,N:-1},Pt=(k,d,y,t)=>k==='L'?[-(33+d),y,t]:k==='R'?[33+d,y,t]:k==='F'?[t,y,128+d]:[t,y,-28-d];
  const mS=new MB(),mPad=new MB(),mSuite=new MB(),mRib=new MB(),mC=new MB(),mA=new MB(),mB=new MB();
  let hs=1234;const rr=()=>{hs=(hs*16807)%2147483647;return hs/2147483647;};
  const seatC=hexc(seat),tcs=[0.62,0.78,0.64,0.86].map(f=>shadeA(seatC,f)),conc=[0.36,0.37,0.39,1],conc2=[0.3,0.31,0.33,1],dark=[0.05,0.06,0.08,1];
  const rimC=hexc(lumA(T.c2)>0.8?T.c1:T.c2);
  // a strip facing the field from d (constant), y0..y1, t0..t1, textured with u = sign*t/rep
  const face=(mb,k,d,y0,y1,t0,t1,col,rep)=>{const nn=OUT[k].map(v=>-v),s=SG[k],u0=rep?s*t0/rep:0,u1=rep?s*t1/rep:1;mb.quad(Pt(k,d,y0,t0),Pt(k,d,y0,t1),Pt(k,d,y1,t1),Pt(k,d,y1,t0),nn,col,[[u0,1],[u1,1],[u1,0],[u0,0]]);};
  const flat=(mb,k,d0,d1,y,t0,t1,col)=>mb.quad(Pt(k,d0,y,t0),Pt(k,d0,y,t1),Pt(k,d1,y,t1),Pt(k,d1,y,t0),[0,1,0],col);
  const stand=(k,t0,t1,nT)=>{const s=SG[k],nn=OUT[k].map(v=>-v),aisles=[];for(let a=t0+11;a<t1-4;a+=22)aisles.push(a);
    const inAisle=t=>aisles.some(a=>Math.abs(t-a)<0.75);
    const tiers=nT===4?[0,1,2,3]:[0,1];
    for(const ti of tiers){const [d0,y0,d1,y1]=TIERS[ti],nr=Math.max(3,Math.round((d1-d0)/0.85)),rise=(y1-y0)/nr,rd=(d1-d0)/nr;
      for(let j=0;j<nr;j++){const dA=d0+j*rd,yA=y0+j*rise,yB=yA+rise,dB=dA+rd,rc=shadeA(tcs[ti],j%2?0.94:1);
        // riser (rows of seat backs) broken by concrete aisles, then the walkway tread
        let ts=t0;for(const a of aisles){face(mS,k,dA,yA,yB,ts,a-0.75,rc);face(mS,k,dA,yA,yB,a-0.75,a+0.75,conc);ts=a+0.75;}face(mS,k,dA,yA,yB,ts,t1,rc);
        flat(mS,k,dA,dB,yB,t0,t1,j%2?conc:conc2);
        // fans on this row
        const occ=ti<2?0.93:0.88,fd=dA+rd*0.55;
        for(let t=t0+0.45;t<t1-0.35;t+=0.62){if(inAisle(t)||rr()>occ)continue;const cell=(rr()*64)|0,jit=(rr()-0.5)*0.12,tt=t+jit,yb=yB-0.06,ht=1.18+(rr()-0.5)*0.1;
          const u0=((cell%16)*32+0.5)/512,u1=u0+31/512,v0=(((cell/16)|0)*64+0.5)/512,v1=v0+63/512,tl=tt-s*0.31,tr=tt+s*0.31,col=[1,1,1,1];
          mC.quad(Pt(k,fd,yb,tl),Pt(k,fd,yb,tr),Pt(k,fd+0.22,yb+ht,tr),Pt(k,fd+0.22,yb+ht,tl),nn,col,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
          const half=(rr()<0.5)?mA:mB;half.quad(Pt(k,fd,yb,tl),Pt(k,fd,yb,tr),Pt(k,fd+0.12,yb+ht,tr),Pt(k,fd+0.12,yb+ht,tl),nn,col,[[u0,v1+0.5],[u1,v1+0.5],[u1,v0+0.5],[u0,v0+0.5]]);
          if(S.fans.length<9000*3)S.fans.push(...Pt(k,fd-0.05,yb+ht*0.8,tt));}}}
    // field wall, suites level with the ribbon board, the rim
    face(mPad,k,0,0,1.2,t0,t1,[1,1,1,1],30);flat(mS,k,0,0.01,1.2,t0,t1,conc2);
    if(nT===4){face(mSuite,k,10,7.6,10.8,t0,t1,[1,1,1,1],9);face(mRib,k,9.98,10.8,11.6,t0,t1,[1,1,1,1],26);
      flat(mS,k,10,10.4,11.6,t0,t1,dark);face(mS,k,22,21.6,24,t0,t1,rimC);flat(mS,k,22,23,24,t0,t1,shadeA(rimC,0.7));}
    else{face(mRib,k,10,7.6,10.0,t0,t1,[1,1,1,1],26);flat(mS,k,10,10.6,10,t0,t1,conc2);}
    // the outside of the stand: back wall, and end walls following the seating profile, so it reads as a solid building from the blimp
    const top=nT===4?24:10,dm=nT===4?23:10.6,o=OUT[k],wallC=[0.27,0.29,0.32,1];
    mS.quad(Pt(k,dm,0,t0),Pt(k,dm,0,t1),Pt(k,dm,top,t1),Pt(k,dm,top,t0),o,wallC);mS.quad(Pt(k,dm-0.6,top-1.4,t0),Pt(k,dm-0.6,top-1.4,t1),Pt(k,dm+0.02,top-1.4,t1),Pt(k,dm+0.02,top-1.4,t0),o,rimC);
    if(k==='L'||k==='R'){const prof=nT===4?[[0,1.2],[5,4.4],[10,7.6],[10,11.6],[16,16.6],[22,21.6],[22,24],[dm,24]]:[[0,1.2],[5,4.4],[10,7.6],[10,10],[dm,10]];
      for(const te of [t0,t1]){const tn=[0,0,te===t0?-1:1];for(let i=0;i<prof.length-1;i++){const p0=prof[i],p1=prof[i+1];mS.quad(Pt(k,p0[0],0,te),Pt(k,p1[0],0,te),Pt(k,p1[0],p1[1],te),Pt(k,p0[0],p0[1],te),tn,wallC);}}}};
  // a closed bowl: the end stands run the full width, the side stands fill in between them
  if(small){stand('F',-45,45,2);stand('N',-45,45,2);for(const k of ['L','R'])stand(k,0,100,2);}
  else{stand('F',-55.6,55.6,n);stand('N',-55.6,55.6,4);for(const k of ['L','R'])stand(k,-27.6,127.6,4);}
  S.n=n;S.small=small;S.feat=feat;S.roof=st[0];
  // team benches and coolers behind each sideline
  const xs=new MB(),bench=shadeA(hexc(T.c1),0.55),benchO=shadeA(hexc(O?O.c1:'#333333'),0.55),cube=(cx,cy,cz,hx,hy,hz,col)=>{const P=(x,y,z)=>[cx+x*hx,cy+y*hy,cz+z*hz];
    for(const [n2,a,b,c,d] of [[[1,0,0],[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]],[[-1,0,0],[-1,-1,1],[-1,-1,-1],[-1,1,-1],[-1,1,1]],[[0,1,0],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]])xs.quad(P(...a),P(...b),P(...c),P(...d),n2,col);};
  if(!small)for(const sx of [-1,1]){const bc=sx<0?bench:benchO;for(let z=34;z<66;z+=8){cube(sx*32.2,0.25,z+3.5,0.35,0.25,3.4,bc);cube(sx*32.55,0.7,z+3.5,0.06,0.25,3.4,bc);}
    for(const z of [30,70])cube(sx*32.1,0.45,z,0.45,0.45,0.45,[0.95,0.45,0.08,1]);for(const z of [31.2,69])cube(sx*32.1,0.35,z,0.35,0.35,0.35,shadeA(hexc(T.c2),0.9));}
  // video boards above both end zones (the centre-hung board stadiums have their own)
  if(feat!=='board'&&!small){const by=n===4?[25,35]:[11.5,19],bz=n===4?151.2:139.5;S.boards=[[bz,-1]];if(n<4)for(const x of [-12,12])cube(x,by[0]/2,bz+0.6,0.35,by[0]/2,0.35,[0.16,0.17,0.2,1]);cube(0,(by[0]+by[1])/2,bz+0.5,17,(by[1]-by[0])/2+0.5,0.5,[0.07,0.08,0.1,1]);
cube(0,30,-51.6,13,5.5,0.5,[0.07,0.08,0.1,1]);S.boards.push([-51.05,1]);S.by=by;}
  // roofs: a dome's steel ceiling with lights, a translucent roof, or a white canopy over each sideline
  const rf=st[0];
  if(rf==='D'||rf==='T'){const cy=34,ceil=rf==='D'?[0.17,0.19,0.22,1]:[0.78,0.84,0.88,1],beam=rf==='D'?[0.3,0.33,0.37,1]:[0.55,0.6,0.64,1];
    xs.quad([-62,cy,-62],[62,cy,-62],[62,cy,162],[-62,cy,162],[0,-1,0],ceil);
    for(let z=-55;z<=160;z+=19)xs.quad([-62,cy-0.05,z-0.5],[62,cy-0.05,z-0.5],[62,cy-1.4,z+0.5],[-62,cy-1.4,z+0.5],[0,-1,0],beam);
    for(const x of [-40,-14,14,40])xs.quad([x-0.5,cy-0.06,-62],[x+0.5,cy-0.06,-62],[x+0.5,cy-1.1,162],[x-0.5,cy-1.1,162],[0,-1,0],beam);
    for(const k of ['L','R','F','N'])face(xs,k,23,24,cy,k==='L'||k==='R'?-52:-57,k==='L'||k==='R'?152:57,[0.12,0.13,0.15,1]);
    S.dome=rf;const tm=new MB();tm.quad([-60,cy+0.1,-55],[60,cy+0.1,-55],[60,cy+0.1,155],[-60,cy+0.1,155],[0,1,0],[1,1,1,1],[[0,1],[1,1],[1,0],[0,0]]);S.roofTop=GL.mesh(tm);
    const rc=rf==='D'?'#5c636d':'#b9c8d2';S.roofT=g3Cache('rt'+rf+T.abbr+T.c1+T.c2,()=>{const [c,x]=g3Can(256,512);x.fillStyle=rc;x.fillRect(0,0,256,512);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=2;
      for(let i=0;i<=256;i+=21){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.stroke();}for(let j=0;j<=512;j+=46){x.beginPath();x.moveTo(0,j);x.lineTo(256,j);x.stroke();}
      x.strokeStyle=T.c1;x.lineWidth=14;x.strokeRect(10,10,236,492);x.strokeStyle=lumA(T.c2)>0.9?'#e9edf2':T.c2;x.lineWidth=5;x.strokeRect(22,22,212,468);
      x.save();x.translate(128,256);x.rotate(Math.PI/2);x.fillStyle=T.c1;x.beginPath();x.ellipse(0,0,120,70,0,0,6.283);x.fill();x.font='900 italic 92px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillStyle=lumA(T.c1)>0.6?'#101418':'#f4f6f2';x.fillText(T.abbr,0,6,200);x.restore();return g3Mip(c,8);});}
  if(rf==='C')for(const sx of [-1,1]){const p=(x,y,z)=>[sx*x,y,z],nn=[0,-1,0];xs.quad(p(46,29,-30),p(66,33,-30),p(66,33,130),p(46,29,130),nn,[0.9,0.92,0.94,1]);
    for(let z=-30;z<=130;z+=16){xs.quad(p(46,28.4,z-0.3),p(66,32.4,z-0.3),p(66,33,z+0.3),p(46,29,z+0.3),[0,0,-1],[0.62,0.66,0.7,1]);cube(sx*56,15,z,0.3,15,0.3,[0.62,0.66,0.7,1]);}}
  S.xtra=GL.mesh(xs);
  S.struct=GL.mesh(mS);S.pad=GL.mesh(mPad);S.suite=GL.mesh(mSuite);S.rib=GL.mesh(mRib);S.calm=GL.mesh(mC);S.cheerA=GL.mesh(mA);S.cheerB=GL.mesh(mB);
  // towels held up over every third fan, swung in two groups
  const tA=new MB(),tB=new MB();for(let i=0;i<S.fans.length;i+=9){const x=S.fans[i],y=S.fans[i+1]+0.55,z=S.fans[i+2],w=Math.abs(x)>30?[0,0,0.22]:[0.22,0,0],q=(i/9)%2?tA:tB;
    q.quad([x-w[0],y,z-w[2]],[x+w[0],y,z+w[2]],[x+w[0],y+0.3,z+w[2]],[x-w[0],y+0.3,z-w[2]],[0,1,0],[1,1,1,1]);}
  S.towA=GL.mesh(tA);S.towB=GL.mesh(tB);
  const rib=lumA(T.c1)<0.12?shade(T.c2,0.8):T.c1,ribTxt=lumA(rib)>0.6?'#101418':'#f4f6f2',pad=shade(T.c1,0.62),nm=T.name.toUpperCase();
  S.ribT=g3StripTex('rib'+rib+nm,1024,64,(x,w,h)=>{x.fillStyle=rib;x.fillRect(0,0,w,h);const gg=x.createLinearGradient(0,0,0,h);gg.addColorStop(0,'rgba(255,255,255,.18)');gg.addColorStop(1,'rgba(0,0,0,.2)');x.fillStyle=gg;x.fillRect(0,0,w,h);
    x.font='800 46px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillStyle=ribTxt;x.fillText(nm,w*0.25,h/2+2,w*0.44);x.fillText(nm,w*0.75,h/2+2,w*0.44);x.fillRect(w*0.5-5,h/2-5,10,10);x.fillRect(w-5,h/2-5,5,10);x.fillRect(0,h/2-5,5,10);});
  S.suiteT=g3StripTex('suite',256,64,(x,w,h)=>{x.fillStyle='#0b0f14';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){const px=i*32+3;x.fillStyle=i%3?'rgba(255,214,150,.62)':'rgba(170,200,230,.4)';x.fillRect(px,10,26,30);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(px,26,26,2);}
    x.fillStyle='#1a222c';x.fillRect(0,44,w,20);x.fillStyle='rgba(255,226,160,.9)';for(let i=0;i<16;i++)x.fillRect(i*16+6,52,4,3);});
  S.padT=g3StripTex('pad'+pad+nm,512,64,(x,w,h)=>{x.fillStyle=pad;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.08)';x.fillRect(0,0,w,6);x.font='800 40px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillStyle=lumA(pad)>0.55?'#101418':'rgba(244,246,242,.9)';x.fillText(nm,w/2,h/2+3,w*0.8);});
  S.fanT=g3FanAtlas(T,O);
  // light banks on the rim for night games outdoors
  const lb=new MB();if(n===4)for(const k of ['L','R'])for(let t=-40;t<=140;t+=20)for(let r=0;r<2;r++)for(let c=0;c<5;c++){const t0=t-2+c*0.82,y0=24.5+r*0.75,a=Pt(k,22.2,y0,t0),b=Pt(k,22.2,y0,t0+0.6),cc=Pt(k,22.45,y0+0.6,t0+0.6),d=Pt(k,22.45,y0+0.6,t0);lb.quad(a,b,cc,d,OUT[k].map(v=>-v),[1,0.96,0.82,1]);}
  S.lights=GL.mesh(lb);
  return S;}
function g3Stadium(g){const T=g.home,O=g.U===T?g.O:g.U,key=T.abbr+T.c1+T.c2+T.lvl+stadOf(T)[1]+(O?O.abbr:'');
  if(!G3.stad||G3.stad.key!==key){if(G3.stad)for(const v of Object.values(G3.stad))if(v&&v.buf)GL.free(v);G3.stad=g3BuildStadium(g);}
  const S=G3.stad,gl=GL.gl,wx=g.wx||{},roof=stadOf(T)[0],night=wx.night&&roof!=='D',t=g.now||0;
  g3sh(0,8);GL.draw(S.struct,null,WHITE,GL.white,1);GL.draw(S.xtra,null,WHITE,GL.white,1);
  if(S.dome){const lt=G3.domeL||(()=>{const m=new MB();for(let z=-50;z<=155;z+=19)for(const x of [-52,-27,0,27,52])m.quad([x-1.6,33.3,z-0.8],[x+1.6,33.3,z-0.8],[x+1.6,33.3,z+0.8],[x-1.6,33.3,z+0.8],[0,-1,0],[1,0.97,0.86,1]);return G3.domeL=GL.mesh(m);})();if(S.dome==='D')GL.draw(lt,null,WHITE,GL.white,0);}
  if(S.roofTop&&cam.y>34)GL.draw(S.roofTop,null,WHITE,S.roofT,1);
  if(S.boards)g3EndBoards(g,S);
  g3Flags(g,S);GL.draw(S.pad,null,WHITE,S.padT,1);GL.draw(S.suite,null,WHITE,S.suiteT,0);GL.draw(S.rib,null,WHITE,S.ribT,0);
  if(night&&roof!=='T'){for(const k of [-1,1])for(let t=-40;t<=140;t+=20)g3pt(mT(0,0,0),GL.cube,k*(33+22.55),25.15,t,0.25,1.7,4.6,'#20242a',null,0.3);GL.draw(S.lights,null,WHITE,GL.white,0);}
  GL.blend(true);
  // the home crowd gets on its feet when its defense needs a stop on third or fourth down
  const homeD=g.U===T?g.poss!=='U':g.poss==='U',loud=!g.ko&&!g.conv&&g.down>=3&&homeD&&(g.phase==='huddle'||g.phase==='presnap');
  if(g._tow===undefined){const c=typeof introCfg==='function'?introCfg(T):null;g._tow=c&&c.fx.includes('towels')?(c.tow||T.c2):null;}
  if(loud&&g._tow&&!g.towel)g._tow3=true;
  const hype=g.phase==='intro'||(g.flashT||0)>t||g.phase==='over'||loud;
  if(loud){const k=g.pos+'|'+g.down+'|'+g.toGo+'|'+g.q;if(g._loudK!==k){g._loudK=k;if(typeof cheer==='function')try{cheer(0.5);}catch(e){}}}
  if(hype){GL.draw(S.cheerA,M4.T(0,Math.abs(Math.sin(t*8.5))*0.2,0),WHITE,S.fanT,1);GL.draw(S.cheerB,M4.T(0,Math.abs(Math.sin(t*8.5+1.6))*0.2,0),WHITE,S.fanT,1);}
  else GL.draw(S.calm,M4.T(0,Math.sin(t*1.7)*0.012,0),WHITE,S.fanT,1);
  const tw=g.towel||(loud&&g._tow);if(tw){const c=g3c(tw);GL.draw(S.towA,M4.T(0,Math.abs(Math.sin(t*9))*0.35,0),c,GL.white,1);GL.draw(S.towB,M4.T(0,Math.abs(Math.sin(t*9+1.5))*0.35,0),c,GL.white,1);}
  // camera flashes during the intro and after big plays
  if(hype&&S.fans.length){const mb=new MB(),nf=S.fans.length/3,c=[1,1,1,0.95],u=[0,1,0];
    for(let i=0;i<40;i++){const j=((Math.random()*nf)|0)*3,x=S.fans[j],y=S.fans[j+1]+0.25,z=S.fans[j+2],side=Math.abs(x)>30,r=0.22;
      mb.quad([x-(side?0:r),y-r,z-(side?r:0)],[x+(side?0:r),y-r,z+(side?r:0)],[x+(side?0:r),y+r,z+(side?r:0)],[x-(side?0:r),y+r,z-(side?r:0)],u,c);}
    G3.dynF=GL.dyn(G3.dynF,new Float32Array(mb.d));GL.draw(G3.dynF,null,WHITE,GL.white,0);}
  GL.blend(false);
  if(stadOf(T)[2]==='board')g3Jumbo(g);
  if(stadOf(T)[2]==='halo'){const mb=G3.halo||(()=>{const m=new MB();for(let k=0;k<8;k++){const a0=k*0.7854+0.3927,a1=a0+0.7854,R=30,c=k%2?[0.16,0.33,0.58,1]:[0.12,0.27,0.5,1],nx=-Math.cos(a0+0.39),nz=-Math.sin(a0+0.39);
      m.quad([R*Math.cos(a0),24,50+R*Math.sin(a0)],[R*Math.cos(a1),24,50+R*Math.sin(a1)],[R*Math.cos(a1),28,50+R*Math.sin(a1)],[R*Math.cos(a0),28,50+R*Math.sin(a0)],[nx,0,nz],c);}return G3.halo=GL.mesh(m);})();
    GL.draw(mb,null,WHITE,GL.white,1);}}
// centre-hung video board: a dark box with the score on both faces
function g3Jumbo(g){const txt=g.phase==='intro'?g.home.name.toUpperCase():g.U.abbr+' '+g.us+'   '+g.O.abbr+' '+g.them;
  const tex=g3Cache('jb'+txt+g.home.c1,()=>{const [c,x]=g3Can(512,256);x.fillStyle='#0a1220';x.fillRect(0,0,512,256);const gg=x.createLinearGradient(0,0,0,256);gg.addColorStop(0,shade(g.home.c1,0.7));gg.addColorStop(1,'#0a1220');x.fillStyle=gg;x.fillRect(8,8,496,240);
    x.font='800 92px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#f4f6f2';x.fillText(txt,256,132,480);return g3Mip(c,4);});
  if(!G3.jbM){const m=new MB(),q=(z,nz,flip)=>{const a=[-13,22,z],b=[13,22,z],c=[13,30,z],d=[-13,30,z],uv=flip?[[1,1],[0,1],[0,0],[1,0]]:[[0,1],[1,1],[1,0],[0,0]];m.quad(a,b,c,d,[0,0,nz],[1,1,1,1],uv);};q(51.38,-1,false);q(52.62,1,true);G3.jbM=GL.mesh(m);}
  g3pt(mT(0,0,0),GL.cube,0,26,52,28,10,1.2,'#10141a',null,0.6,30);
  GL.draw(G3.jbM,null,WHITE,tex,0);}
// players' tunnels for the intro: a lit walkway out of the end zone with the home team's name over it
function g3Tunnels(g){const I=g.intro;if(!I)return;const H=I.H,V=I.V,vs=V===g.U?-1:1,M=mT(0,0,0);
  const wq=(x0,x1,y0,y1,z,col)=>g3pt(M,GL.cube,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,0.06,col,null,0.2);
  wq(vs*22-3,vs*22+3,0,3.6,127.9,'#07090c');wq(vs*22-3.5,vs*22+3.5,3.6,4.4,127.85,shade(V.c1,0.7));wq(-3.2,3.2,0,4,124,'#050608');
  const a=H.c1,b=lum(H.c2)>0.9?shade(H.c1,1.3):H.c2,bx=(cx,cy,cz,hx,hy,hz,col)=>g3pt(M,GL.cube,cx,cy,cz,hx*2,hy*2,hz*2,col,null,0.5,24);
  for(const s of [-1,1]){bx(s*3.6,2.1,117.5,0.45,2.1,6.5,a);for(let z=112;z<=123;z+=3.6)bx(s*3.6,2.1,z,0.5,2.15,0.35,b);}
  bx(0,4.55,117.5,4.05,0.45,6.5,a);bx(0,5.6,111.4,3.6,0.65,0.18,b);
  const nm=H.name.toUpperCase(),tex=g3Cache('tn'+nm+b,()=>{const [c,x]=g3Can(512,128);x.fillStyle=b;x.fillRect(0,0,512,128);x.font='800 96px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillStyle=lum(b)>0.6?'#101418':'#f4f6f2';x.fillText(nm,256,70,490);return g3Mip(c,4);});
  if(!G3.tunM){const m=new MB();m.quad([-3.3,4.98,111.2],[3.3,4.98,111.2],[3.3,6.22,111.2],[-3.3,6.22,111.2],[0,0,-1],[1,1,1,1],[[0,1],[1,1],[1,0],[0,0]]);G3.tunM=GL.mesh(m);}
  GL.draw(G3.tunM,null,WHITE,tex,0);}

// end-zone video boards: live score, clock and down on a texture redrawn whenever it changes
function g3EndBoards(g,S){const gl=GL.gl,T=g.home,A=g.U===T?g.O:g.U,hs=g.U===T?g.us:g.them,as=g.U===T?g.them:g.us;
  const ord=['1ST','2ND','3RD','4TH'][Math.min(3,(g.down||1)-1)],clk=g.q>=5?'OT':'Q'+g.q+'  '+fmtClock(g.clock),sit=g.phase==='intro'?'WELCOME':g.ko?'KICKOFF':g.conv?'TRY':ord+' & '+(g.pos+g.toGo>=100?'GOAL':g.toGo);
  const key=[T.abbr,A.abbr,hs,as,clk,sit].join('|');
  if(!G3.boardCv){const [c]=g3Can(512,256);G3.boardCv=c;G3.boardT=g3Mip(c,4);}
  if(G3.boardKey!==key){G3.boardKey=key;const x=G3.boardCv.getContext('2d');x.fillStyle='#05070b';x.fillRect(0,0,512,256);
    const tile=(cx,team,sc)=>{x.fillStyle=team.c1;x.fillRect(cx-118,22,236,130);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(cx-118,112,236,40);x.font='800 58px '+FONT_D;x.textAlign='center';x.textBaseline='middle';
      x.fillStyle=lumA(team.c1)>0.6?'#101418':'#f4f6f2';x.fillText(team.abbr,cx,64,220);x.font='800 40px '+FONT_D;x.fillText(String(sc),cx,134);};
    tile(130,A,as);tile(382,T,hs);x.fillStyle='#f4c430';x.font='800 34px '+FONT_D;x.textAlign='center';x.textBaseline='middle';x.fillText(clk,256,190);x.fillStyle='#e9eef2';x.font='700 28px '+FONT_D;x.fillText(sit,256,228);
    gl.bindTexture(gl.TEXTURE_2D,G3.boardT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,G3.boardCv);gl.generateMipmap(gl.TEXTURE_2D);GL.boundTex=null;}
  if(!G3.bdM||G3.bdKey!==S.key){const m=new MB(),by=S.by,c=[1,1,1,1];const [bz]=S.boards[0];
    m.quad([-16,by[0],bz-0.04],[16,by[0],bz-0.04],[16,by[1],bz-0.04],[-16,by[1],bz-0.04],[0,0,-1],c,[[0,1],[1,1],[1,0],[0,0]]);
    if(S.boards[1])m.quad([12,25,-51.04],[-12,25,-51.04],[-12,35,-51.04],[12,35,-51.04],[0,0,1],c,[[0,1],[1,1],[1,0],[0,0]]);
    G3.bdM=GL.mesh(m);G3.bdKey=S.key;}
  GL.draw(G3.bdM,null,WHITE,G3.boardT,0);}
// team flags waving on the rim of an open-air stadium
function g3Flags(g,S){if(S.n!==4||S.small||S.roof==='D'||S.roof==='T')return;const T=g.home,t=g.now||0,mb=new MB(),c1=hexc(T.c1),c2=hexc(lumA(T.c2)>0.92?'#e9edf2':T.c2),pole=[0.75,0.77,0.8,1],wind=(g.wx&&g.wx.wind||6);
  for(const sx of [-1,1])for(let z=-14,i=0;z<=116;z+=26,i++){const x=sx*55.8,y0=24,top=y0+6.5,col=(i+(sx>0?1:0))%2?c1:c2;
    mb.quad([x-0.06,y0,z],[x+0.06,y0,z],[x+0.06,top,z],[x-0.06,top,z],[-sx,0,0],pole);mb.quad([x,y0,z-0.06],[x,y0,z+0.06],[x,top,z+0.06],[x,top,z-0.06],[-sx,0,0],pole);
    const L=2.6,Hh=1.6,N=6,amp=0.12+wind*0.012;for(let k=0;k<N;k++){const u0=k/N,u1=(k+1)/N,w=u=>Math.sin(t*5+u*7+z)*amp*u*L,z0=z+u0*L,z1=z+u1*L;
      mb.quad([x+w(u0),top-Hh,z0],[x+w(u1),top-Hh,z1],[x+w(u1),top,z1],[x+w(u0),top,z0],[-sx,0,0],col);}}
  G3.dynFl=GL.dyn(G3.dynFl,new Float32Array(mb.d));GL.draw(G3.dynFl,null,WHITE,GL.white,1);}
// the chain crew on the far sideline: down box at the line, stakes at the start of the series and the line to gain
function g3Chains(g){if(g.ko||g.conv||!g.ents.length||!(g.phase==='huddle'||g.phase==='presnap'||g.phase==='live'||g.phase==='dead'))return;const M=mT(0,0,0),x=28.2,or='#ff7a1a';
  const post=(z,col,box)=>{g3pt(M,GL.cube,x,1.15,z,0.07,2.3,0.07,'#e8e8e8',null,0.4);g3pt(M,GL.cube,x,2.35,z,0.08,0.4,0.55,col,null,0.4);if(box)g3pt(M,GL.cube,x-0.05,2.35,z,0.02,0.33,0.4,'#101418',null,0.2);};
  post(RZ(g.pos),or,true);const fd=g.pos+g.toGo;if(fd<100){post(RZ(fd),or);post(RZ(fd-10),or);g3pt(M,GL.cube,x,0.3,(RZ(fd)+RZ(fd-10))/2,0.03,0.03,Math.abs(RZ(fd)-RZ(fd-10)),'#c9c9c9',null,0.6);}}
