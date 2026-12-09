'use strict';
const $=id=>document.getElementById(id), fixedData=window.WAKE_DATA; let data=fixedData;
const W=111,H=51, CX=28.5,CY=25,R=6,N=data.force.length;
const scene=$('scene'), flight=$('trajectory'), graph=$('graph'), s=scene.getContext('2d'), f=flight.getContext('2d'), g=graph.getContext('2d');
const sx=x=>x*scene.width/(W-1), sy=y=>y*scene.height/(H-1);
const decode=d=>new Int8Array(Uint8Array.from(atob(d.velocity),c=>c.charCodeAt(0)).buffer);
const fixedUV=decode(fixedData); let uv=fixedUV,mobileUV=null,mode='fixed',yCenter=CY;
const qa=new URLSearchParams(location.search).get('qa')==='1';let metrics=[],startQA=0,firstQA=0;
if(qa){$('qa').hidden=false;}
const layer=document.createElement('canvas');layer.width=W;layer.height=H;const l=layer.getContext('2d'), pix=l.createImageData(W,H);
const bg='#f7fbfe',blue='#006184',ink='#354f66',orange='#c94808',purple='#7d3d9a',gray='#596e7d';
let frame=0,playing=false,handle=0,last=0,progress=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const coeff=(i,d)=>data.force[i][d];
const fixedY=[0]; let vy=0;
for(let i=1;i<N;i++){const dt=coeff(i,0)-coeff(i-1,0),acc=(coeff(i,2)+coeff(i-1,2))/16;fixedY[i]=fixedY[i-1]+dt*vy+.5*dt*dt*acc;vy+=dt*acc;}
let flightY=fixedY,ymax=Math.max(.25,...flightY.map(Math.abs))*1.07;
function vec(i,x,y,d){return uv[2*(i*W*H+y*W+x)+d]/62;}
function velocity(i,x,y){
 if(x<0||x>=W-1||y<0||y>=H-1||Math.hypot(x-CX,y-yCenter)<R+.12)return null;
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 return [0,1].map(d=>(1-v)*((1-u)*vec(i,a,b,d)+u*vec(i,a+1,b,d))+v*((1-u)*vec(i,a,b+1,d)+u*vec(i,a+1,b+1,d)));
}
function style(c,color,w=1,dash=[]){c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash)}
function line(c,x,y,X,Y,color,w=1,dash=[]){style(c,color,w,dash);c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.setLineDash([])}
function write(c,text,x,y,color=ink,n=17){c.fillStyle=color;c.font='600 '+n+'px system-ui, sans-serif';c.fillText(text,x,y)}
function dot(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill()}
function arrow(c,x,y,X,Y,col,w=3){const a=Math.atan2(Y-y,X-x);if(Math.hypot(X-x,Y-y)<2)return;line(c,x,y,X,Y,col,w);c.beginPath();c.moveTo(X,Y);c.lineTo(X-11*Math.cos(a-.5),Y-11*Math.sin(a-.5));c.lineTo(X-11*Math.cos(a+.5),Y-11*Math.sin(a+.5));c.closePath();c.fillStyle=col;c.fill()}
function ball(c,x,y,r){
 const grad=c.createRadialGradient(x-.35*r,y-.44*r,.12*r,x,y,r);grad.addColorStop(0,'#ffffff');grad.addColorStop(.75,'#e9f0f4');grad.addColorStop(1,'#aebcca');
 c.save();c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=grad;c.fill();style(c,'#37526d',2);c.stroke();c.clip();style(c,'#adbfce',1.4);
 c.beginPath();c.ellipse(x,y,Math.max(1,r*.34),r,.41,0,2*Math.PI);c.stroke();c.beginPath();c.ellipse(x,y,r,Math.max(1,r*.34),.21,0,2*Math.PI);c.stroke();c.restore();
}
function stream(i,x,y,sign,steps){
 const a=[[x,y]];
 for(let k=0;k<steps;k++){
  let z=velocity(i,x,y);if(!z)break;let m=Math.hypot(...z);if(m<.04)break;
  const q=.34*sign/m;let mid=velocity(i,x+.5*q*z[0],y+.5*q*z[1]);if(!mid)break;let n=Math.hypot(...mid);if(n<.04)break;
  x+=.34*sign*mid[0]/n;y+=.34*sign*mid[1]/n;
  if(!velocity(i,x,y))break;a.push([x,y]);
 }return a;
}
function flow(i){
 s.fillStyle=bg;s.fillRect(0,0,scene.width,scene.height);
 if($('wake').checked){
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let z=0;
   if(x>0&&x<W-1&&y>0&&y<H-1&&Math.hypot(x-CX,y-yCenter)>R+.8){
    z=(vec(i,x+1,y,1)-vec(i,x-1,y,1)-vec(i,x,y+1,0)+vec(i,x,y-1,0))*3;
   }
   const a=4*(y*W+x), shade=clamp(Math.abs(z)*1.1,0,.84), c=z>0?[210,62,58]:[32,111,189];
   for(let k=0;k<3;k++)pix.data[a+k]=[247,251,254][k]*(1-shade)+c[k]*shade;
   pix.data[a+3]=255;
  }
  l.putImageData(pix,0,0);s.imageSmoothingEnabled=true;s.drawImage(layer,0,0,scene.width,scene.height);
 }
 if($('lines').checked){
  const seeds=[];for(let y=2.5;y<H-2;y+=2.45)seeds.push([.15,y,1]);for(let x=40;x<100;x+=7.25)for(let y=19;y<=31;y+=4)seeds.push([x,y,0]);
  for(let [x,y,u] of seeds){
   const p=stream(i,x,y,1,u?420:78),q=u?[]:stream(i,x,y,-1,51).slice(1).reverse(), pts=q.concat(p);if(pts.length<2)continue;
   style(s,u?'rgba(0,76,114,.59)':'rgba(2,90,132,.40)',u?1.45:1.05);s.beginPath();s.moveTo(sx(pts[0][0]),sy(pts[0][1]));for(let v of pts.slice(1))s.lineTo(sx(v[0]),sy(v[1]));s.stroke();
  }
 }
 const x=sx(CX), y=sy(yCenter), r=sx(R), Cd=coeff(i,1), Cy=coeff(i,2), gain=69;
 if(mode==='mobile'){line(s,x,26,x,scene.height-16,'#547a92',1.5,[6,7]);line(s,x-r-19,sy(CY),x-r-4,sy(CY),gray,1.5,[3,5]);}
 ball(s,x,y,r);
 const X=x+gain*Cd,Y=y+gain*Cy;
 if($('components').checked){
  line(s,X,y,X,Y,gray,1,[5,5]);line(s,x,Y,X,Y,gray,1,[5,5]);arrow(s,x,y,X,y,gray,3);arrow(s,x,y,x,Y,orange,4);
 }
 arrow(s,x,y,X,Y,purple,4);
 write(s,mode==='mobile'?'横移動・0 rpm':'固定・0 rpm',x-47,y+r+25,ink,19);
 write(s,'合力',X+8,Y+3,purple,19);
 write(s,'流入',21,28,blue,19);arrow(s,77,23,132,23,blue,2.5);
}
function zoomFlow(i){
 const on=mode==='mobile'&&$('zoom').checked, z=$('sceneZoom');
 $('closeView').hidden=!on;scene.hidden=on;
 const dy=mode==='mobile'?coeff(i,3):0;
 $('offsetD').value=(Math.abs(dy)<.0005?'':dy<0?'−':'+')+Math.abs(dy).toFixed(3)+' D';
 if(!on)return;
 const c=z.getContext('2d'),w=360,h=192, x0=sx(CX)-120,y0=sy(CY)-h/2,k=960/w;
 c.drawImage(scene,x0,y0,w,h,0,0,z.width,z.height);
 const xc=(sx(CX)-x0)*k,yRef=(sy(CY)-y0)*k,yNow=(sy(yCenter)-y0)*k;
 // Reference height and calibrated displacement bracket over the very same flow image.
 line(c,12,yRef,xc-sx(R)*k-7,yRef,'#526f80',2,[7,5]);
 c.fillStyle='rgba(247,251,254,.94)';c.fillRect(12,yRef+6,95,29);write(c,'初期位置',20,yRef+27,'#385367',18);
 if(Math.abs(yNow-yRef)>3){const x=xc-sx(R)*k-18;line(c,x,yRef,x,yNow,'#0b667e',2.5);line(c,x-6,yRef,x+6,yRef,'#0b667e',2.5);line(c,x-6,yNow,x+6,yNow,'#0b667e',2.5);}
}
function xy(i) {
 const a=coeff(i,0),T=coeff(N-1,0);
 return [68+820*a/T,139+89*flightY[i]/ymax];
}
function renderFlight(i){
 f.fillStyle=bg;f.fillRect(0,0,960,286);
 for(let j=0;j<=5;j++){const x=68+j*164;line(f,x,29,x,236,'#dce6ed',1,[3,4]);write(f,(j*coeff(N-1,0)/5).toFixed(0),x-4,260,ink,15)}
 write(f,mode==='mobile'?'時間 tU/D（横移動の履歴）':'前進距離 / 球の直径 D',350,280,ink,17);
 if($('baseline').checked){line(f,68,139,888,139,gray,2,[8,6]);dot(f,xy(i)[0],139,5,gray)}
 style(f,'#d4a188',2,[4,5]);f.beginPath();f.moveTo(...xy(0));for(let j=1;j<N;j++)f.lineTo(...xy(j));f.stroke();f.setLineDash([]);
 style(f,orange,3);f.beginPath();f.moveTo(...xy(0));for(let j=1;j<=i;j++)f.lineTo(...xy(j));f.stroke();
 const [x,y]=xy(i);ball(f,x,y,13);arrow(f,x,y,x,y+48*coeff(i,2),orange,3);
 write(f,'横ずれ（拡大）',21,21,ink,16);write(f,'+ は横力図の下向き',718,21,ink,15);
}
function renderGraph(i){
 g.fillStyle=bg;g.fillRect(0,0,960,240);let T=coeff(N-1,0),lim=Math.max(.2,...data.force.map(z=>Math.abs(z[2])))*1.12;
 let X=t=>69+824*t/T,Y=c=>105+67*c/lim;
 for(const k of [-1,0,1]){let a=k*lim;line(g,69,Y(a),893,Y(a),k?'#dce6ed':'#8da1b0',1,k?[5,5]:[]);write(g,a.toFixed(2),15,Y(a)+5,ink,15)}
 for(let j=0;j<=5;j++){let t=j*T/5;line(g,X(t),37,X(t),176,'#dce6ed',1,[4,5]);write(g,t.toFixed(1),X(t)-10,201,ink,15)}
 write(g,'横力係数 Cᵧ（画面の下向きが正）',69,25,ink,17);write(g,'無次元時間 tU / D',370,225,ink,17);
 style(g,orange,2.8);g.beginPath();for(let j=0;j<N;j++){let x=X(coeff(j,0)),y=Y(coeff(j,2));if(j===0)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
 const x=X(coeff(i,0)), y=Y(coeff(i,2));line(g,x,38,x,175,gray,1.5,[4,4]);dot(g,x,y,5,orange);
}
function draw(i){
 yCenter=CY+(mode==='mobile'?12*coeff(i,3):0);flow(i);zoomFlow(i);renderFlight(i);renderGraph(i);let cy=coeff(i,2);$('step').value=i;$('time').value=coeff(i,0).toFixed(1)+' tU/D';
 $('side').textContent=(cy>=0?'+':'−')+Math.abs(cy).toFixed(2);$('drag').textContent=coeff(i,1).toFixed(2);
 $('direction').textContent=Math.abs(cy)<.025?'横力はほぼゼロ':cy>0?'横力は画面の下向き':'横力は画面の上向き';
}
function pause(){
 if(qa&&playing&&metrics.length){const v=[...metrics].sort((a,b)=>a-b);$('qa').textContent=JSON.stringify({mode,frames:v.length,spanMs:Math.round(performance.now()-startQA),nominal:frame-firstQA,p95:+v[Math.floor(.95*(v.length-1))].toFixed(2)});}
 playing=false;cancelAnimationFrame(handle);$('play').textContent=frame===N-1?'もう一度再生':'再生';
}
function tick(now){if(!playing)return;if(!last)last=now;progress+=Math.min(100,now-last)*.030;last=now;let next=Math.min(N-1,Math.floor(progress));if(next!==frame){frame=next;const before=qa?performance.now():0;draw(frame);if(qa)metrics.push(performance.now()-before)}if(frame===N-1){pause();return}handle=requestAnimationFrame(tick)}
$('step').max=N-1;$('step').oninput=()=>{frame=Number($('step').value);pause();draw(frame)};
$('play').onclick=()=>{if(playing){pause();return}if(frame===N-1){frame=0;draw(frame)}playing=true;progress=frame;last=0;if(qa){metrics=[];startQA=performance.now();firstQA=frame;}$('play').textContent='一時停止';handle=requestAnimationFrame(tick)};
$('reset').onclick=()=>{frame=0;pause();draw(frame)};
let modeRequest=0;
function loadMobile(){
 if(window.WAKE_MOBILE)return Promise.resolve();
 return new Promise((resolve,reject)=>{let t=document.createElement('script');t.src='wake-mobile.js';t.onload=resolve;t.onerror=()=>{t.remove();reject(new Error('data not loaded'))};document.head.appendChild(t)});
}
$('mode').onchange=async ()=>{
  const key=++modeRequest,target=$('mode').value,mobile=target==='mobile';pause();
  if(mobile){
   $('modeStatus').textContent='事前計算した気流を準備しています…';
   try{await loadMobile();if(key!==modeRequest)return;if(!mobileUV)mobileUV=decode(window.WAKE_MOBILE);}
   catch(e){if(key!==modeRequest)return;$('mode').value=mode;$('modeStatus').textContent='読み込めませんでした。いまの表示を維持します。';return;}
  }
  mode=target;$('zoomControls').hidden=!mobile;data=mobile?window.WAKE_MOBILE:fixedData;uv=mobile?mobileUV:fixedUV;
  flightY=mobile?data.force.map(r=>r[3]):fixedY;ymax=Math.max(.25,...flightY.map(Math.abs))*1.07;
  $('flowTitle').textContent=mobile?'横力で動く無回転球と、そのまわりの気流':'固定した無回転球のまわりの気流';
  $('trailTitle').textContent=mobile?'上のボールの横移動を時間で追う':'同じ横力で、飛ぶボールはどうブレる？';
  $('trailNote').textContent=mobile?'①のボールの位置を同じ時刻で表示。横軸は時間で、このモードでは前後には移動させていません。':'①と同じ時刻を表示。流れの計算では球を固定し、ここでは得られた横力を使って横向きの加速度 → 速度 → 変位を順に求めます。';
  $('modeStatus').textContent=mobile?'横力がボールを動かし、動いたボールが気流を変えます。':'固定モードでは、ボールは動かず気流だけが変化します。';
  frame=0;pause();draw(frame);
};
for(let id of ['lines','wake','components','baseline','zoom'])$(id).onchange=()=>draw(frame);
draw(0);
