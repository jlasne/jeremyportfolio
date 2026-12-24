// Film récap 1080 x 1920, 70 s (équipe : 2 min 04 en 3 chapitres), calé sur musique.mp3 (120 bpm). Tout est dessiné à partir du temps t.
const FILM=(()=>{
const W=1080,H=1920,NAVY='#1b2342',ROSE='#ff5c9a',JAUNE='#ffd34d',VERT='#5fd6a2',BLEU='#7db4ff',ORANGE='#ff9a5c',LILAS='#c3a6ff',CLAIR='#ffdfea';
const IMG={};let x;
const cle=h=>h.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const charge=noms=>Promise.all(noms.map(n=>IMG[n]?1:new Promise(ok=>{const i=new Image();i.onload=()=>{IMG[n]=i;ok()};i.onerror=ok;i.src='img/'+n+'.webp'})));
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),lerp=(a,b,k)=>a+(b-a)*k;
const out=k=>1-(1-k)**3,inout=k=>k<.5?4*k**3:1-(-2*k+2)**3/2,back=k=>k<=0?0:k>=1?1:1+2.4*(k-1)**3+1.4*(k-1)**2;
const beat=t=>{const p=(t*2)%1;return p<.16?.5-.5*Math.cos(p/.16*Math.PI):.5+.5*Math.cos(Math.min(1,(p-.16)/.84)**.6*Math.PI)};
const lum=c=>{const n=parseInt(c.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255},enc=c=>lum(c)>.5?NAVY:'#fff';
const font=(s,w=700)=>{x.font=`${w} ${s}px Fredoka, sans-serif`;x.fontKerning='none';x.textRendering='geometricPrecision'};
function txt(s,X,Y,size,o={}){x.save();font(size,o.w);const m=o.max||W-120,l=x.measureText(s).width;if(l>m)font(size*m/l,o.w);x.textAlign=o.al||'center';x.textBaseline='middle';x.fillStyle=o.c||NAVY;x.globalAlpha*=o.a??1;x.fillText(s,X,Y);const r=Math.min(l,m);x.restore();return r}
// Compteur : taille et position des chiffres fixes, seul le nombre change
function compte(v,fin,X,Y,size,o={}){const F=nb(fin),S=nb(v).padStart(F.length,'\u2007');x.save();font(size);let cw=0;for(const c of '0123456789')cw=Math.max(cw,x.measureText(c).width);const sp=cw*.32,w=[...F].reduce((a,c)=>a+(c===' '?sp:cw),0),k=Math.min(1,(o.max||980)/w);x.translate(X,Y);x.scale(k,k);x.textAlign='center';x.textBaseline='middle';x.fillStyle=o.c||NAVY;let p=-w/2;[...F].forEach((c,i)=>{const q=c===' '?sp:cw;if(c!==' '&&S[i]!=='\u2007'&&S[i]!==' ')x.fillText(S[i],p+q/2,0);p+=q});x.restore()}
const pop=(k,X,Y,f,rot=0)=>{if(k<=0)return;x.save();x.translate(X,Y);x.rotate(rot*(1-k));x.scale(k,k);x.translate(-X,-Y);f();x.restore()};
const rr=(X,Y,w,h,r,c)=>{x.fillStyle=c;x.beginPath();x.roundRect(X,Y,w,h,Math.min(r,w/2,h/2));x.fill()};
function pill(s,X,Y,size,bg,c,o={}){font(size,o.w||600);const w=Math.min(x.measureText(s).width,W-200)+size*1.3;rr(X-w/2,Y-size*.85,w,size*1.7,size,bg);txt(s,X,Y+size*.04,size,{c,w:o.w||600,max:W-200})}
const CACHE={};
function tete(h,X,Y,r,D,o={}){if(r<1)return;if(r>175||o.anneau||!IMG[cle(h)]){tete0(h,X,Y,r,D,o);return}const b=o.bord||(lum(D.coul(h))<.2?'#6a78ab':D.coul(h)),k=h+b;let c=CACHE[k];
 if(!c){c=CACHE[k]=document.createElement('canvas');c.width=c.height=360;const g=x;x=c.getContext('2d');tete0(h,180,180,160,D,{bord:b});x=g}const q=r*360/320;x.save();x.imageSmoothingQuality='high';x.translate(X,Y);if(o.rot)x.rotate(o.rot);x.drawImage(c,-q,-q,2*q,2*q);x.restore()}
function tete0(h,X,Y,r,D,o={}){const c=D.coul(h);x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);const e=o.anneau??r*.09;
 x.beginPath();x.arc(0,0,r+e,0,7);x.fillStyle=o.bord||c;x.fill();x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=NAVY;x.fill();x.clip();const i=IMG[cle(h)];
 if(i){const s=r*2*1.03;x.drawImage(i,-s/2,-s/2,s,s)}else txt(h.slice(0,2),0,0,r*.8,{c:'#fff'});x.restore()}
function hexa(r,c){x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;x.lineTo(r*Math.cos(a),r*Math.sin(a))}x.closePath();x.fillStyle=c;x.fill()}
function embleme(L,X,Y,r,D,o={}){x.save();x.translate(X,Y);x.lineJoin='round';hexa(r*1.12,o.gris?'#8d93a8':D.CO[L]);hexa(r,NAVY);const i=IMG['rang_'+L],s=r*1.18;if(i){if(o.gris)x.globalAlpha*=.35;x.drawImage(i,-s/2,-s/2+r*.03,s,s)}x.restore()}
const fond=c=>{x.fillStyle=c;x.fillRect(0,0,W,H)};
function rayons(X,Y,t,c,a=.16,n=14){x.save();x.translate(X,Y);x.rotate(t*.18);x.globalAlpha*=a;x.fillStyle=c;for(let i=0;i<n;i++){x.beginPath();x.moveTo(0,0);x.arc(0,0,2300,i*2*Math.PI/n,(i+.5)*2*Math.PI/n);x.fill()}x.restore()}
function cercles(X,Y,t,c,a=.14){x.save();x.globalAlpha*=a;x.fillStyle=c;for(let i=4;i>0;i--){x.beginPath();x.arc(X,Y,i*250+beat(t)*26,0,7);x.fill()}x.restore()}
const hz=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
function confettis(t,n=70,vit=1){if(t<0)return;const C=[ROSE,JAUNE,VERT,BLEU,ORANGE,'#fff'];x.save();for(let i=0;i<n;i++){const T=t*vit,vx=(hz(i,1)-.5)*1500,vy=-900-hz(i,2)*1300,X=W/2+vx*T*.75,Y=H*.52+vy*T+950*T*T;if(Y>H+60)continue;x.save();x.translate(X,Y);x.rotate(hz(i,3)*6+T*(hz(i,4)-.5)*14);x.fillStyle=C[i%6];x.fillRect(-13,-8*Math.abs(Math.cos(T*7+i))-2,26,16*Math.abs(Math.cos(T*7+i))+4);x.restore()}x.restore()}
const nb=n=>Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ');
function titre(s,t,Y=300,c=NAVY,size=78){const k=out(seg(t,.12,.5));txt(s,W/2,Y+60*(1-k),size,{c,w:600,a:k})}
function mur(L,t,D,a=1){x.save();x.globalAlpha*=a;x.translate(W/2,H/2);x.rotate(-.2);const r=112,p=272;for(let j=-5;j<=5;j++){const d=(j%2?1:-1)*t*70;for(let i=-4;i<=4;i++){const n=L[((i+j*3)%L.length+L.length*9)%L.length],X=((i*p+d+(j%2)*p/2+4.5*p)%(9*p)+9*p)%(9*p)-4.5*p,sx=W/2+X*.98+j*p*.95*.199,sy=H/2-X*.199+j*p*.95*.98;if(sx<-130||sx>W+130||sy<-130||sy>H+130)continue;tete(n,X,j*p*.95,r,D)}}x.restore()}

// Texte sur plusieurs lignes, centré
function lignesT(s,X,Y,size,maxW,o={}){font(size,o.w);const L=[];let l='';for(const m of s.split(' ')){const e=l?l+' '+m:m;if(x.measureText(e).width>maxW&&l){L.push(l);l=m}else l=e}L.push(l);const h=size*1.1,y0=Y-(L.length-1)*h/2;L.forEach((t,i)=>{const k=o.t===undefined?1:out(seg(o.t,i*.14,i*.14+.4));txt(t,X,y0+i*h+(1-k)*50,size,{...o,a:k,max:maxW})});return L.length*h}
// Les héros sautent en bas de l'écran, chacun à son rythme
function jongle(t,L,D){L.forEach((h,i)=>{const T0=.5+i*.09,u=t-T0;if(u<0)return;const X=100+i*110,p=(u*1.0+hz(i,4)*.0)%1,a=Math.min(1,u*2),y=1745-Math.sin(p*Math.PI)*(150+hz(i,3)*150);tete(h,X,lerp(2100,y,out(a)),i%2?84:70,D,{bord:'#fff',rot:Math.sin(u*2.2+i)*.16})})}
// --- Scènes d'un joueur ---
const S={
intro(t,P,D){fond(ROSE);mur(P.H.slice(0,14).map(h=>h[0]),t+2,D,seg(t,0,.5));x.fillStyle=ROSE;x.globalAlpha=.38;x.fillRect(0,0,W,H);x.globalAlpha=1;
 const k=back(seg(t,.95,1.4));pop(k,W/2,H/2,()=>{x.save();x.translate(W/2,H/2);x.rotate(-.05);rr(-470,-235,940,470,90,'#fff');txt(P.n,0,12,300,{max:830});x.restore()},.5);
 pop(back(seg(t,1.5,1.85)),W/2,625,()=>pill('AUBERGINE DU NUAGE',W/2,625,50,NAVY,'#fff'));
 pop(back(seg(t,2,2.35)),W/2,1300,()=>pill('Le film de ta carrière',W/2,1300,62,JAUNE,NAVY))},
victoires(t,P,D){fond(JAUNE);cercles(W/2,880,t,'#fff',.2);
 jongle(t,P.H.slice(0,9).map(h=>h[0]),D);
 titre('Tu as gagné',t,520,NAVY,96);const k=out(seg(t,.3,2)),z=1+.05*beat(t)*seg(t,2,2.4);pop(z,W/2,860,()=>compte(P.T*k,P.T,W/2,870,400));
 txt('parties classées',W/2,1130,96,{w:600,a:seg(t,.4,.7)});pop(back(seg(t,2,2.4)),W/2,1330,()=>pill(`en ${P.vu} saisons, et au moins ${nb(P.HT)} h de jeu`,W/2,1330,46,NAVY,'#fff'))},
declic(t,P,D){const c=P.dec,p=inout(seg(t,1.35,3.35)),v=lerp(c.a.v,c.b.v,p),pas=230,Y=960,y=n=>Y-(n-v)*pas;fond('#4a2c22');
 [...D.ORD].forEach((L,i)=>{x.fillStyle=NAVY;const a=y(i*5+5),b=y(i*5);if(b<0||a>H)return;x.fillRect(0,a,W,b-a+1);x.globalAlpha=.86;x.fillStyle=D.CO[L];x.fillRect(0,a,W,b-a+1);x.globalAlpha=1});
 for(let n=Math.floor(v)-6;n<v+6;n++){const Yn=y(n+.5);if(n<0||n>34||Yn<-80||Yn>H+80)continue;x.globalAlpha=.3;x.fillStyle=NAVY;x.fillRect(0,y(n)-3,W,6);x.globalAlpha=1;txt(D.vlab(n+.5),44,Yn,44,{al:'left',w:600,a:.8,max:205});txt(D.vlab(n+.5),W-44,Yn,44,{al:'right',w:600,a:.8,max:205})}
 // traînée de vitesse
 const vit=Math.sin(Math.PI*seg(t,1.35,3.35));x.save();x.globalAlpha=.5*vit;x.fillStyle='#fff';for(let i=0;i<14;i++){const X=250+hz(i,1)*580,l=260+hz(i,2)*420,q=(hz(i,3)+t*2.4)%1;x.fillRect(X,-l+q*(H+l),8,l)}x.restore();
 const tr=t<1.35?Math.sin(t*46)*9*seg(t,.7,1.3):0,L=D.vL(v),f=(v%5)/5,z=1+.13*Math.exp(-Math.min(f,1-f)*18)*(p>0&&p<1?1:0)+.04*beat(t);pop(z,W/2,Y,()=>embleme(L,W/2+tr,Y,250,D));if(p>0&&p<1){x.save();x.globalAlpha=vit;const g=x.createLinearGradient(0,Y+260,0,Y+720);g.addColorStop(0,JAUNE);g.addColorStop(.4,ORANGE);g.addColorStop(1,'rgba(255,92,154,0)');x.fillStyle=g;x.beginPath();x.moveTo(W/2-120,Y+262);x.quadraticCurveTo(W/2+Math.sin(t*40)*30,Y+980,W/2+120,Y+262);x.fill();x.restore()}
 rr(60,170,W-120,280,70,NAVY);titre('Le déclic',t,262,'#fff',120);txt(c.quand,W/2,372,56,{c:JAUNE,w:600,a:seg(t,.4,.7)});
 pop(back(seg(t,3.35,3.8)),W/2,1545,()=>{rr(110,1385,W-220,330,80,'#fff');txt(`+${c.d}`,W/2,1500,210,{});txt('divisions en une saison',W/2,1645,58,{w:600})});if(t>3.35)confettis(t-3.35,110)},
doute(t,P,D){const c=P.dou,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#141a36');g.addColorStop(1,'#39436e');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.strokeStyle='#9fb2e8';x.lineWidth=5;x.lineCap='round';for(let i=0;i<70;i++){const s=.7+hz(i,2)*.7,q=(hz(i,3)+t*.55*s)%1,X=hz(i,1)*1200-40-q*90,Yy=q*(H+160)-80;x.globalAlpha=.16+.2*hz(i,4);x.beginPath();x.moveTo(X,Yy);x.lineTo(X-7,Yy+62*s);x.stroke()}x.restore();
 titre('Et puis, le doute',t,330,'#fff',104);const p=inout(seg(t,.7,2.2)),v=lerp(c.a.v,c.b.v,p),Y=lerp(740,900,p);
 x.save();x.translate(W/2,Y);x.rotate(-.13*p);x.translate(-W/2,-Y);embleme(D.vL(v),W/2,Y,240,D);x.globalAlpha=.34*p;x.save();x.translate(W/2,Y);hexa(270,'#141a36');x.restore();x.restore();
 txt(D.vlab(v),W/2,1270,150,{c:'#fff'});txt(c.txt,W/2,1395,56,{c:'#c9d3f5',w:500,a:seg(t,.9,1.3)});
 pop(back(seg(t,2.5,2.95)),W/2,1590,()=>pill("Mais tu n'as pas lâché",W/2,1590,70,JAUNE,NAVY))},
progression(t,P,D){fond(CLAIR);const C=P.G,n=C.length,k0=C[0].k,k1=C[n-1].k,suit=seg(t,.5,6.8),q=lerp(k0,k1,suit<1?suit:1),z=inout(seg(t,7,8.1));
 const f=g=>{let i=0;while(i<n-2&&C[i+1].k<g)i++;const a=C[i],b=C[i+1]||a,u=cl((g-a.k)/((b.k-a.k)||1));return lerp(a.v,b.v,u*u*(3-2*u))};
 const vs=C.map(c=>c.v),lo=Math.min(...vs),hi=Math.max(...vs);let cy=0;for(let i=-3;i<=3;i++)cy+=f(cl(q+i*.55,k0,k1))/7;
 const x0=205,x1=1020,y0=520,y1=1500,step=lerp(205,(x1-x0-50)/25,z),cam=lerp(q-2.9,-.35,z),pas=lerp(74,Math.min(74,(y1-y0-190)/(hi-lo)),z),mid=lerp(cy,(lo+hi)/2,z),ym=(y0+y1)/2+20;
 const X=k=>x0+(k-cam)*step,Y=v=>ym-(v-mid)*pas;
 rr(50,y0-40,W-100,y1-y0+130,60,'#fff');x.save();x.beginPath();x.roundRect(50,y0-40,W-100,y1-y0+130,60);x.clip();
 [...D.ORD].forEach((L,i)=>{const a=Y(i*5+5),b=Y(i*5);x.fillStyle=D.CO[L];x.globalAlpha=.24;x.fillRect(50,a,W-100,b-a-3);x.globalAlpha=1});
 const g0=Math.floor(cam),g1=Math.ceil(cam+(x1-x0)/step)+1;for(let k=Math.max(0,g0);k<=Math.min(25,g1);k++){if(z>.5&&k%4!==0&&k!==20&&k!==25)continue;if(z>.5&&(k===24||k===16&&0))continue;txt(z<.5?(k===20?'2026 S1':'S'+(k<20?k+1:k-19)):k===20?'2026':String(k<20?k+1:k-19),X(k),y1+44,z<.5?36:32,{c:'#5b6282',w:500})}
 // courbe
 const seq=(a,b)=>{x.beginPath();const m=Math.max(2,Math.ceil((b-a)*16));for(let i=0;i<=m;i++){const g=a+(b-a)*i/m;x.lineTo(X(g),Y(f(g)))}};
 x.save();x.beginPath();x.rect(x0-60,y0-40,W,y1-y0+40);x.clip();
 seq(k0,q);x.lineTo(X(q),y1+100);x.lineTo(X(k0),y1+100);x.closePath();x.fillStyle=ROSE;x.globalAlpha=.16;x.fill();x.globalAlpha=1;
 x.lineCap=x.lineJoin='round';for(let i=0;i<n-1;i++){const a=C[i].k,b=Math.min(C[i+1].k,q);if(b<=a)break;x.setLineDash(C[i+1].k-a>1.01?[4,26]:[]);seq(a,b);x.strokeStyle=ROSE;x.lineWidth=lerp(18,12,z);x.stroke()}x.setLineDash([]);
 // têtes : le héros le plus joué de chaque saison
 const r=lerp(58,25,z);let dern=-99;const pm=C.reduce((a,c)=>c.v>a.v?c:a,C[0]);C.forEach((c,i)=>{if(c.k>q+.02)return;const imp=c===C[0]||c===pm||i===n-1;const vis=z<.4||imp||(X(c.k)-dern>r*2.3&&Math.abs(X(pm.k)-X(c.k))>r*2.3&&X(k1)-X(c.k)>r*2.3);if(!vis)return;dern=X(c.k);const kk=back(seg(q-c.k,-.02,.35))||(q>=k1?1:0);if(c.h&&kk>0)tete(c.h,X(c.k),Y(c.v),r*kk*(z>.6&&imp?1.25:1),D);else{x.beginPath();x.arc(X(c.k),Y(c.v),r*.4,0,7);x.fillStyle=ROSE;x.fill()}});
 if(q<k1){x.beginPath();x.arc(X(q),Y(f(q)),22+8*beat(t),0,7);x.fillStyle=NAVY;x.fill();x.beginPath();x.arc(X(q),Y(f(q)),11,0,7);x.fillStyle='#fff';x.fill()}
 x.restore();
 // emblèmes à gauche
 x.fillStyle='#fff';x.globalAlpha=.8;x.fillRect(50,y0-40,96,y1-y0+130);x.globalAlpha=1;[...D.ORD].forEach((L,i)=>{const y=Y(i*5+2.5);if(y>y0-40&&y<y1+60)embleme(L,98,y,Math.min(40,pas*2.1),D)});x.restore();
 titre('Ta progression globale',t,235,NAVY,88);txt('Moyenne de tes rôles, pondérée par tes victoires',W/2,330,42,{w:500,c:'#5b6282',a:seg(t,.4,.7)});
 const cu=C.reduce((a,c)=>c.k<=q+.4?c:a,C[0]);if(z<1){x.save();x.globalAlpha=1-z;pill(`${D.saison(cu.k)} : ${D.vlab(f(q))}`,W/2,425,54,NAVY,'#fff');x.restore()}
 if(z<1&&cu.h){x.save();x.globalAlpha=(1-z)*seg(t,.4,.7);tete(cu.h,235,1760,92,D,{bord:'#fff'});txt(cu.h,365,1722,84,{al:'left',max:640});txt(`${nb(cu.hh)} h dessus, ${nb(cu.w)} victoires au total`,365,1808,50,{al:'left',w:500,max:640});x.restore()}
 if(z>0){const a=C[0],b=pm,kk=back(seg(t,7.7,8.2));pop(kk,W/2,1710,()=>{embleme(D.vL(a.v),255,1700,78,D);embleme(D.vL(b.v),825,1700,78,D);txt(D.vlab(a.v),255,1822,44,{w:600});txt(D.vlab(b.v),825,1822,44,{w:600});x.strokeStyle=ROSE;x.lineWidth=16;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(395,1745);x.lineTo(680,1745);x.moveTo(640,1705);x.lineTo(680,1745);x.lineTo(640,1785);x.stroke();const d=Math.round(b.v-a.v);txt(`+${d}`,537,1650,100);})}},
sommet(t,P,D){const L=P.pk.L,c=D.CO[L];fond(NAVY);rayons(W/2,850,t*1.6,c,.32,18);cercles(W/2,850,t,c,.08);titre('Ton plus beau moment',t,290,'#fff',100);
 const k=seg(t,.15,.5),s=t<.5?lerp(3.2,1,k**3):1+.05*beat(t),q=t>.5&&t<.85?Math.sin(t*90)*14*(1-seg(t,.5,.85)):0;x.save();x.translate(q,q*.6);x.globalAlpha=seg(t,.15,.3);pop(s,W/2,850,()=>embleme(L,W/2,850,330,D));x.restore();
 if(t>.5)confettis(t-.5,110);txt(P.pk.t,W/2,1370,210,{c:'#fff',a:seg(t,.5,.7),max:940});pop(back(seg(t,1.1,1.5)),W/2,1540,()=>pill(P.pk.s,W/2,1540,56,c,NAVY));pop(back(seg(t,1.7,2.1)),W/2,1680,()=>txt(`Il t'a fallu ${nb(P.pk.vic)} victoires`,W/2,1680,64,{c:'#fff',w:600}))},
montee(t,P,D){fond(ORANGE);const n=Math.max(1,P.mo.d),m=Math.min(n,26),p=inout(seg(t,.4,2.4));titre('Ta plus belle montée',t,260,NAVY,92);
 const bw=900/m,bx=90,by=1560;for(let i=0;i<m;i++){const k=out(cl(p*m-i+.6));if(k<=0)continue;rr(bx+i*bw+3,by-(90+(i+1)*(690/m))*k,bw-6,(90+(i+1)*(690/m))*k+500,12,i%2?'#ffe3d1':'#fff')}
 rr(0,by+80,W,400,0,ORANGE);
 const g=cl(p*m,.5,m)-.5,X=bx+(g+.5)*bw,Y=by-90-(g+1)*690/m,sa=Math.abs(Math.sin(p*Math.min(m,13)*Math.PI))*70*(p<1?1:0);tete(P.mo.h,cl(X,170,W-150),Y-125-sa-beat(t)*22*seg(t,2.4,2.8),105,D,{bord:'#fff',rot:Math.sin(p*20)*.12});
 embleme(P.mo.a,200,by+180,84,D);txt(P.mo.at,200,by+300,42,{w:600});pop(back(seg(t,2.2,2.6)),W-200,by+180,()=>{embleme(P.mo.z,W-200,by+180,84,D);txt(P.mo.zt,W-200,by+300,42,{w:600})});
 txt(`+${Math.round(n*p)}`,130,560,300,{c:NAVY,al:'left'});txt('divisions',140,740,74,{w:600,al:'left'});txt(`en ${P.mo.r}`,140,825,60,{w:500,al:'left'});if(t>2.4)confettis(t-2.4,60)},
folie(t,P,D){fond(BLEU);cercles(W/2,1920,t,'#fff',.14);titre('Ta saison de folie',t,270,NAVY,100);const V=P.V,mx=Math.max(...V),bs=P.bs,by=1500,w=940/26;
 V.forEach((v,i)=>{const k=out(seg(t,.35+i*.035,.8+i*.035)),h=Math.max(6,v/mx*640)*k,on=i===bs?seg(t,1.5,1.9):0;rr(70+i*w+3,by-h,w-6,h,9,'rgba(255,255,255,.75)');if(on){x.save();x.globalAlpha=on;rr(70+i*w+3,by-h,w-6,h,9,NAVY);x.restore()}});
 const X=70+(bs+.5)*w;if(P.fh)pop(back(seg(t,1.7,2.15)),cl(X,190,W-190),by-640-120,()=>tete(P.fh,cl(X,190,W-190),by-640-120-12*beat(t),112,D,{bord:'#fff'}));
 txt(D.saison(bs),W/2,1640,150,{a:seg(t,1.8,2)});txt(`${nb(mx*out(seg(t,1.8,2.6)))} victoires`,W/2,1775,84,{w:600,a:seg(t,1.8,2)});txt('S1',88,by+36,32,{w:500});txt('Aujourd\'hui',W-70,by+36,32,{w:500,al:'right'})},
// Cinq points forts
forts(t,P,D){fond(VERT);rayons(W/2,1000,t,'#fff',.16);titre('Tes points forts',t,246,NAVY,116);
 P.f5.forEach((e,i)=>{const Y=430+i*262,k=back(seg(t,.4+i*.6,.9+i*.6));if(k<=0)return;x.save();x.translate((1-k)*(i%2?W:-W),0);rr(60,Y-112,W-120,224,56,'#fff');x.beginPath();x.arc(160,Y,58,0,7);x.fillStyle=e.g===1?JAUNE:'#d9f6e8';x.fill();txt(String(i+1),160,Y+4,72);txt(e.n,250,Y-34,62,{al:'left',max:530});txt(e.v,250,Y+42,42,{al:'left',w:500,max:530});if(e.g<=3)pill(e.g===1?'1er':`${e.g}e`,900,Y,58,e.g===1?NAVY:'#e9e5f2',e.g===1?'#fff':NAVY);x.restore()});if(t>3.6)confettis(t-3.6,100)},
fierte(t,P,D){fond(LILAS);rayons(W/2,700,t,'#fff',.24);titre('Ce qu\'on retient de toi',t,270,NAVY,84);
 pop(back(seg(t,.3,.75))*(1+.04*beat(t)),W/2,620,()=>embleme(P.mom.L,W/2,620,215,D));if(t>.7)confettis(t-.7,70);
 lignesT(P.mom.t,W/2,1120,116,940,{t:t-.65});lignesT(P.mom.s,W/2,1410,54,880,{w:500,t:t-1.3});
 pop(back(seg(t,2.1,2.5)),W/2,1650,()=>pill(`${P.nr} records personnels battus`,W/2,1650,56,NAVY,'#fff'))},
// Une ligne par année de jeu
annees(t,P,D){fond(CLAIR);cercles(W/2,1000,t,'#fff',.34);titre('Tes années',t,246,NAVY,120);const A=P.an,n=A.length,pas=n>4?250:290,mw=Math.max(...A.map(a=>a.w)),gr=A.filter(a=>a.w===mw);
 A.forEach((a,i)=>{const Y=425+i*pas,k=back(seg(t,.4+i*.95,.9+i*.95)),or=a.w===mw?seg(t,5.7,6.1):0;pop(k,W/2,Y,()=>{rr(60,Y-108,W-120,216,56,'#fff');if(or){x.save();x.globalAlpha=or;rr(60,Y-108,W-120,216,56,JAUNE);x.restore()}txt(String(a.y),175,Y,84,{max:190});tete(a.h,355,Y-Math.max(0,Math.sin(t*6.28-i))*6,72,D,{bord:P.c});txt(`${nb(a.w)} victoires`,450,Y-30,58,{al:'left',max:330});txt(`surtout sur ${a.h}`,450,Y+38,38,{al:'left',w:500,max:330});embleme(D.vL(a.v),W-160,Y-18,62,D);txt(D.vlab(a.v),W-160,Y+78,34,{w:600,max:230})})});
 pop(back(seg(t,6,6.5)),W/2,1720,()=>pill(gr.length>1?`${gr.map(a=>a.y).join(' et ')}, tes plus grosses années`:`${gr[0].y}, ta plus grosse année`,W/2,1720,62,NAVY,'#fff'));if(t>6)confettis(t-6,90)},
// La plus forte hausse sur quelques saisons
periode(t,P,D){const p=P.per,k=inout(seg(t,.5,2));fond(JAUNE);rayons(W/2,860,t*1.4,'#fff',.34);titre('Ta période en or',t,250,NAVY,112);txt(p.t,W/2,370,58,{w:600,a:seg(t,.3,.55)});
 pop(1+.04*beat(t)*seg(t,2,2.3),W/2,800,()=>{font(440);txt(`+${Math.round(p.d*k)}`,W/2-x.measureText(`+${p.d}`).width/2,800,440,{al:'left'})});txt('divisions au niveau global',W/2,1060,62,{w:600,a:seg(t,.5,.8)});
 embleme(D.vL(p.a),230,1290,110,D);txt(D.vlab(p.a),230,1460,46,{w:600});x.strokeStyle=NAVY;x.lineWidth=20;x.lineCap=x.lineJoin='round';const X=lerp(385,690,k);x.beginPath();x.moveTo(385,1290);x.lineTo(X,1290);x.moveTo(X-44,1246);x.lineTo(X,1290);x.lineTo(X-44,1334);x.stroke();pop(back(seg(t,1.8,2.3)),W-230,1290,()=>{embleme(D.vL(p.b),W-230,1290,110,D);txt(D.vlab(p.b),W-230,1460,46,{w:600})});
 p.H.forEach((h,i)=>{pop(back(seg(t,2+i*.15,2.4+i*.15)),W/2+(i-1)*190,1610,()=>tete(h,W/2+(i-1)*190,1610-Math.max(0,Math.sin(t*6.28-i))*12,80,D,{bord:'#fff'}))});txt(`${nb(p.w)} victoires sur la période`,W/2,1765,56,{w:600,a:seg(t,2.3,2.6)});if(t>2)confettis(t-2,80)},
// Records en une seule partie
records(t,P,D){fond('#ff9ec4');rayons(W/2,760,t,'#fff',.26);titre('Tes records',t,250,NAVY,130);txt('en une seule partie',W/2,365,62,{w:600,a:seg(t,.3,.55)});const R=P.rec,v=R[0].v,k=out(seg(t,.35,1.4)),z=1+.05*beat(t)*seg(t,1.4,1.8);
 pop(z,W/2,690,()=>compte(v*k,v,W/2,690,460));txt('éliminations',W/2,945,96,{w:600,a:seg(t,.5,.8)});if(R[0].un)pop(back(seg(t,1.5,1.9)),W/2,1060,()=>pill('Record du groupe',W/2,1060,46,NAVY,'#fff'));if(t>1.4)confettis(t-1.4,70);
 [[1,JAUNE],[2,'#fff'],[5,VERT]].forEach(([q,c],i)=>{const Y=1235+i*185,e=R[q];pop(back(seg(t,1.6+i*.22,2.05+i*.22)),W/2,Y,()=>{rr(90,Y-80,W-180,160,50,c);const l=txt(nb(e.v),150,Y+4,100,{al:'left',max:430});txt(e.n,175+l,Y+10,50,{al:'left',w:600,max:W-300-l});if(e.un){rr(W-255,Y-104,190,56,28,NAVY);txt('record',W-160,Y-75,36,{c:'#fff',w:600})}})})},
// Profil en étoile
profil(t,P,D){fond('#fff3c9');cercles(W/2,800,t,'#fff',.4);titre('Ton style de jeu',t,248,NAVY,110);const cx=W/2,cy=800,R0=325,pt=(r,i)=>{const a=-Math.PI/2+i*Math.PI/3;return[cx+R0*r*Math.cos(a),cy+R0*r*Math.sin(a)]},tr=f=>{x.beginPath();for(let i=0;i<6;i++)x.lineTo(...pt(f(i),i));x.closePath()};
 const g=out(seg(t,.2,.8));x.save();x.globalAlpha=g;[1,.74,.48,.22].forEach((r,i)=>{tr(()=>r*g);x.fillStyle=i?'rgba(0,0,0,0)':'#fff';x.fill();x.strokeStyle='#dcd5ea';x.lineWidth=5;x.stroke()});for(let i=0;i<6;i++){x.beginPath();x.moveTo(cx,cy);x.lineTo(...pt(g,i));x.stroke()}x.restore();
 const k=i=>back(seg(t,.8+i*.28,1.35+i*.28)),pu=1+.015*beat(t);tr(i=>Math.max(.02,P.rad[i].r*k(i)*pu));x.globalAlpha=.42;x.fillStyle=P.c;x.fill();x.globalAlpha=1;x.strokeStyle=P.c;x.lineWidth=14;x.lineJoin='round';x.stroke();
 x.save();x.globalAlpha=seg(t,2.6,3);x.setLineDash([4,20]);x.lineCap='round';x.strokeStyle='#5b6282';x.lineWidth=7;tr(i=>P.rad[i].m);x.stroke();x.restore();
 P.rad.forEach((a,i)=>{const[X,Y]=pt(a.r*Math.max(.02,k(i))*pu,i),[lx,ly]=pt(1.13,i),K=seg(t,.7+i*.28,1+i*.28);if(k(i)>0){x.beginPath();x.arc(X,Y,a.g===1?26:17,0,7);x.fillStyle=P.c;x.fill();x.lineWidth=7;x.strokeStyle='#fff';x.stroke()}const al=i%3===0?'center':i<3?'left':'right',Lx=al==='center'?lx:al==='left'?Math.min(lx-30,W-215):Math.max(lx+30,215),Ly=ly+(i===0?-32:i===3?34:i===1||i===5?-112:78);txt(a.n,Lx,Ly,52,{al,a:K,w:700,max:240});if(a.g<=3)txt(a.g===1?'1er sur 6':`${a.g}e sur 6`,Lx,Ly+(i===0?-52:52),38,{al,a:K,w:500,c:'#5b6282',max:240})});
 pop(back(seg(t,3.1,3.6)),W/2,1520,()=>{rr(70,1355,W-140,340,80,NAVY);txt(P.pw.t,W/2,1440,100,{c:JAUNE,max:840});const l=lignesT(`${P.pw.b.replace(/\s/g,'\u00a0')} ${P.pw.s}`,W/2,1580,52,820,{c:'#fff',w:600})});if(t>3.2)confettis(t-3.2,70);txt('Pointillés : moyenne des six',W/2,1775,38,{w:500,c:'#5b6282',a:seg(t,2.6,3)})},
suite(t,P,D){fond(VERT);cercles(W/2,820,t,'#fff',.16);titre('Prochain palier',t,290,NAVY,110);const p=seg(t,.7,2),q=P.nx.p*inout(p),r=300,Y=820;
 embleme(P.nx.L,W/2,Y,r,D,{gris:1});x.save();x.beginPath();x.rect(0,Y+r*1.12-2*r*1.12*q,W,2000);x.clip();embleme(P.nx.L,W/2,Y,r,D);x.restore();
 txt(P.nx.t,W/2,1290,200,{a:seg(t,.3,.6),max:940});const n=5,g=P.nx.f;for(let i=0;i<n;i++){const on=i<g&&t>1+i*.2;rr(170+i*152,1430,132,46,23,on?NAVY:'rgba(255,255,255,.6)')}
 pop(back(seg(t,2.1,2.5)),W/2,1590,()=>pill(P.nx.s,W/2,1590,54,NAVY,'#fff'));txt('On compte sur toi !',W/2,1730,64,{w:600,a:seg(t,2.6,2.9)})},
fin(t,P,D){fond(ROSE);mur(P.H.slice(0,14).map(h=>h[0]),t,D,.34);const k=back(seg(t,.1,.6));pop(k,W/2,960,()=>{rr(80,190,W-160,1540,80,'#fff');
 x.save();x.beginPath();x.roundRect(80,190,W-160,560,80);x.clip();const c=D.coul(P.H[0][0]),c2=lum(c)<.2?'#3c4775':c;x.fillStyle=c2;x.fillRect(80,190,W-160,480);x.save();x.beginPath();x.rect(80,190,W-160,480);x.clip();rayons(W/2,470,t,'#fff',.2);x.restore();x.restore();
 tete(P.H[0][0],W/2,480,235,D,{anneau:20,bord:'#fff'});txt(P.n,W/2,830,170,{max:820});
 const B=[[nb(P.T),'victoires',JAUNE],[P.pk.t,'sommet',D.CO[P.pk.L]],[`+${P.mo.d}`,'divisions gagnées',ORANGE],[`+${P.dec.d}`,'en une seule saison',VERT],[String(P.nr),'records battus','#ff9ec4'],[String(P.rec[0].v),'élims en une partie',LILAS]];
 B.forEach((b,i)=>{const X=130+(i%2)*420,Y=950+Math.floor(i/2)*222,kk=back(seg(t,.7+i*.12,1.1+i*.12));pop(kk,X+200,Y+100,()=>{rr(X,Y,400,200,44,b[2]);txt(b[0],X+200,Y+82,76,{max:350});txt(b[1],X+200,Y+150,40,{w:500,max:350})})});
 txt('AUBERGINE DU NUAGE',W/2,1665,50,{w:600,c:NAVY})});if(t>.6)confettis(t-.6,90)}
};
// --- L'histoire : contenu d'un moment ---
const NOMC=["L'histoire",'Les joueurs',"L'équipe"];
function moment(h,t,Q,D){const Lg=b=>b.L||D.vL(b.v);
 if(h.an){pop(back(seg(t,.05,.5)),W/2,560,()=>txt(String(h.an),W/2,560,430,{max:1000}));txt('Votre héros de l\'année',W/2,850,60,{w:600,a:seg(t,.3,.5)});[[1,200,120],[2,880,120],[0,W/2,205]].forEach(([q,X,r],n)=>{const z=h.H[q];pop(back(seg(t,.35+n*.12,.8+n*.12)),X,1130,()=>tete(z,X,1130-Math.max(0,Math.sin(t*6.28-q))*14,r,D,{bord:'#fff'}))});pop(back(seg(t,.8,1.2)),W/2,1440,()=>pill(h.H[0],W/2,1440,84,NAVY,'#fff'));return}
 pop(back(seg(t,0,.35)),W/2,250,()=>pill(`${h.k>19?`2026, saison ${h.k-19}`:`Saison ${h.k+1}`}, ${h.k>19?h.m.split(' ')[0]:h.m}`,W/2,250,46,NAVY,'#fff'));const k=out(seg(t,.05,.45));txt(h.t,W/2,378+(1-k)*50,112,{a:k,max:980});txt(h.s,W/2,482,52,{w:600,a:seg(t,.2,.5),max:960});
 const n=h.l.length;
 if(h.g==='e'){pop(back(seg(t,.3,.8))*(1+.04*beat(t)),W/2,880,()=>embleme(D.vL(h.v),W/2,880,250,D));txt(D.vlab(h.v),W/2,1230,130,{a:seg(t,.6,.8)});Q.P.forEach((p,i)=>pop(back(seg(t,.7+i*.1,1.1+i*.1)),165+i*150,1430,()=>tete(p.H[0][0],165+i*150,1430-Math.max(0,Math.sin(t*6.28-i))*14,66,D,{bord:p.c})));if(t>.8)confettis(t-.8,80);return}
 if(n===1&&h.g!=='v'){const e=h.l[0],z=e.a?inout(seg(t,.7,1.5)):1,v=e.a?lerp(e.a.v,e.b.v,z):0,G=e.a?D.vL(v):Lg(e.b),s=h.g==='x'||h.g==='p'?(t<.75?lerp(2.4,1,seg(t,.35,.75)**3):1+.04*beat(t)):1+.03*beat(t);x.save();x.globalAlpha=seg(t,.3,.5);pop(s,W/2,850,()=>embleme(G,W/2,850,265,D));x.restore();pop(back(seg(t,.5,.95)),770,1050,()=>tete(e.h,770,1050,118,D,{bord:e.c}));
  txt(e.a?D.vlab(v):e.b.t,W/2,1270,132,{a:seg(t,.45,.7),max:960});if(e.a)pop(back(seg(t,1.5,1.9)),W/2,1430,()=>pill(`+${e.d} divisions`,W/2,1430,80,NAVY,'#fff'));else pop(back(seg(t,.8,1.2)),W/2,1430,()=>pill(`${e.n}, ${e.r.toLowerCase()}`,W/2,1430,60,NAVY,'#fff'));if(t>(e.a?1.5:.75))confettis(t-(e.a?1.5:.75),90);return}
 const pas=n>4?196:n===4?238:n===3?290:350,ht=Math.min(pas-24,250),y0=1055-(n-1)*pas/2,mw=Math.max(...h.l.map(e=>e.w||0));
 h.l.forEach((e,i)=>{const Y=y0+i*pas,kk=back(seg(t,.3+i*.16,.75+i*.16)),q=ht/2;if(kk<=0)return;x.save();x.translate((1-kk)*W,0);rr(60,Y-q,W-120,ht,56,'#fff');tete(e.h,175,Y,Math.min(88,q-14),D,{bord:e.c});txt(e.n,290,Y-(h.g==='v'?ht*.2:ht*.16),n>4?56:66,{al:'left',max:330});
  if(h.g==='v'){const w=seg(t,.7+i*.16,1.7+i*.16);rr(290,Y+ht*.02,Math.max(40,600*e.w/mw*out(w)),ht*.24,30,e.c);txt(`${nb(e.w*out(w))} victoires`,W-110,Y-ht*.2,66,{al:'right',max:420})}
  else{txt(e.r,290,Y+ht*.2,42,{al:'left',w:500,c:'#5b6282',max:300});if(h.g==='m'){const z=back(seg(t,.9+i*.16,1.3+i*.16));embleme(D.vL(e.a.v),600,Y,58,D);x.strokeStyle=NAVY;x.lineWidth=9;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(676,Y);x.lineTo(712,Y);x.moveTo(698,Y-14);x.lineTo(712,Y);x.lineTo(698,Y+14);x.stroke();pop(z,785,Y,()=>embleme(D.vL(e.b.v),785,Y,58,D));pop(z,930,Y,()=>txt(`+${e.d}`,930,Y+4,92,{max:150}))}else{embleme(Lg(e.b),628,Y,Math.min(74,q-20),D);txt(e.b.t,W-100,Y+4,n>4?56:64,{al:'right',max:245})}}x.restore()});
 if(t>1.2)confettis(t-1.2,n>4?40:70)}
// --- Scènes de l'équipe ---
const E={
intro(t,Q,D){fond(ROSE);mur(Q.sig,t+2,D,seg(t,0,.5));x.fillStyle=ROSE;x.globalAlpha=.38;x.fillRect(0,0,W,H);x.globalAlpha=1;
 pop(back(seg(t,.95,1.4)),W/2,H/2,()=>{x.save();x.translate(W/2,H/2);x.rotate(-.05);rr(-480,-265,960,530,90,'#fff');txt('AUBERGINE',0,-98,195,{max:860});txt('DU NUAGE',0,108,195,{max:860});x.restore()},.5);
 pop(back(seg(t,2,2.35)),W/2,1345,()=>pill('Le film de l\'équipe',W/2,1345,64,JAUNE,NAVY))},
// Carton de chapitre
chap(t,Q,D,i){fond(NAVY);rayons(W/2,900,t,[ROSE,JAUNE,VERT][i],.2);const n=NOMC[i];pop(back(seg(t,.1,.5)),W/2,700,()=>{x.beginPath();x.arc(W/2,700,190,0,7);x.fillStyle=[ROSE,JAUNE,VERT][i];x.fill();txt(String(i+1),W/2,712,260)});txt('Chapitre',W/2,1010,64,{c:'#c9d3f5',w:600,a:seg(t,.25,.5)});const k=out(seg(t,.35,.8));txt(n,W/2,1150+(1-k)*70,170,{c:'#fff',a:k,max:960})},
// L'histoire : un moment par saison marquante, sur une frise qui avance
hist(t,Q,D,i){const h=Q.hist[i],p=i?Q.hist[i-1]:null,T=.55,k=p?.5-.5*Math.cos(cl(t/T)*Math.PI):1,F={2022:ROSE,2023:VERT,2024:BLEU,2025:JAUNE,2026:LILAS},an=n=>{while(!Q.hist[n].an)n--;return Q.hist[n].an};
 const bg=n=>{fond(F[an(n)]);cercles(W/2,960,t,'#fff',.15);if(!Q.hist[n].an)txt(String(an(n)),W/2,1395,430,{c:'#fff',a:.2,max:1000})};
 if(p&&an(i)!==an(i-1)&&k<1){bg(i-1);x.save();x.beginPath();x.arc(W/2,960,k*1250,0,7);x.clip();bg(i);x.restore()}else bg(i);
 if(p&&k<1){x.save();x.translate(-W*k,0);moment(p,p.d,Q,D);x.restore()}x.save();x.translate(W*(1-k),0);moment(h,p?Math.max(0,t-.2):t,Q,D);x.restore();
 // frise : 26 saisons, l'emblème est le rang moyen de l'équipe
 const X=q=>125+q*33.2,ka=p?p.k:0,g=lerp(ka,h.k,inout(seg(t,.1,1))),v=lerp(p?p.v:h.v,h.v,inout(seg(t,.1,1)));rr(40,1610,W-80,250,60,'#fff');x.lineCap='round';x.lineWidth=14;x.strokeStyle='#e4dfee';x.beginPath();x.moveTo(X(0),1725);x.lineTo(X(25),1725);x.stroke();x.strokeStyle=NAVY;x.beginPath();x.moveTo(X(0),1725);x.lineTo(X(g),1725);x.stroke();
 for(let q=0;q<26;q++)if(q>g+.01){x.beginPath();x.arc(X(q),1725,8,0,7);x.fillStyle='#b9b2cc';x.fill()}[[2022,.5],[2023,4.5],[2024,10.5],[2025,16.5],[2026,22.5]].forEach(([y,q])=>txt(String(y),X(q),1815,38,{w:y===h.an||y===an(i)?700:500,c:y===an(i)?NAVY:'#8a90a8'}));
 embleme(D.vL(v),X(g),1725,60+4*beat(t),D);const L=`L'équipe : ${D.vlab(v)}`;txt(L,cl(X(g),250,830),1650,38,{w:600})},
// Les 3 qui jouent le plus chaque rôle
roles(t,Q,D){const d=10/3,i=Math.min(2,Math.floor(t/d)),u=t-i*d,F=[BLEU,ORANGE,VERT];const pg=(i,u)=>{fond(F[i]);cercles(W/2,1900,t,'#fff',.16);const o=Q.roles[i];pop(back(seg(u,.05,.4)),W/2,330,()=>{rr(W/2-300,235,600,190,95,NAVY);txt(o.n,W/2,335,120,{c:'#fff'})});txt('Le podium de ceux qui le jouent le plus',W/2,500,46,{w:600,a:seg(u,.2,.45)});
  [[1,'#c9ced9',620,215],[2,'#d59163',500,865],[0,JAUNE,780,540]].forEach(([q,c,h,X],n)=>{const e=o.l[q],k=out(seg(u,.35+n*.22,.85+n*.22));if(k<=0)return;const top=1700-h*k;rr(X-155,top,310,h+300,34,q?'rgba(255,255,255,.92)':'#fff');txt(String(q+1),X,top+(q?250:300),q?150:200,{c});txt(e.n,X,top+100+(q?0:20),62,{max:280});txt(`${nb(e.v)}`,X,1600,70,{max:280});txt('victoires',X,1660,40,{w:500});tete(e.h,X,top-(q?105:140)-Math.max(0,Math.sin(t*6.28-q))*14,q?98:132,D,{bord:e.c})});rr(0,1700,W,300,0,F[i])};
  if(i&&u<.45){pg(i-1,d);const k=.5-.5*Math.cos(u/.45*Math.PI);x.save();x.translate(0,H*(1-k));x.beginPath();x.rect(0,0,W,H);x.clip();pg(i,u);x.restore()}else pg(i,u)},
// Un super-pouvoir par joueur
pouvoirs(t,Q,D){fond(NAVY);rayons(W/2,900,t,LILAS,.16);titre('Vos super-pouvoirs',t,248,'#fff',96);
 Q.P.forEach((p,i)=>{const Y=430+i*238,k=out(seg(t,.4+i*.75,.95+i*.75)),X=(1-k)*(i%2?W:-W);if(k<=0)return;x.save();x.translate(X,0);rr(50,Y-105,W-100,210,60,'#fff');rr(50,Y-105,34,210,17,p.c);tete(p.H[0][0],185,Y-Math.max(0,Math.sin(t*6.28-i))*7,78,D,{bord:p.c});txt(p.n,290,Y-62,40,{al:'left',w:600,c:'#5b6282'});txt(p.pw.t,290,Y-8,60,{al:'left',max:400});txt(p.pw.s.split(',')[0],290,Y+58,38,{al:'left',w:500,max:690});txt(p.pw.b,W-90,Y-22,84,{al:'right',max:260});x.restore()});if(t>5)confettis(t-5,90)},
compos(t,Q,D){const d=3,n=Q.compos.length,i=Math.min(n-1,Math.floor(t/d)),u=t-i*d,F=[ROSE,BLEU,JAUNE];const pg=(i,u)=>{const c=Q.compos[i];fond(F[i%3]);rayons(W/2,900,t,'#fff',.16);txt('Compo 5 contre 5',W/2,235,56,{w:600,a:seg(u,0,.2)});pop(back(seg(u,.08,.45)),W/2,370,()=>{font(150);rr(80,265,W-160,210,90,NAVY);txt(c.t,W/2,378,130,{c:'#fff',max:820})});
  c.l.forEach((e,j)=>{const L=c.l.filter(o=>o.i===e.i),X=L.length<2?W/2:W/2+(L.indexOf(e)?235:-235),Y=670+e.i*400,k=back(seg(u,.3+j*.08,.7+j*.08));pop(k,X,Y,()=>{tete(e.h,X,Y-Math.max(0,Math.sin(t*6.28-j))*12,124,D,{bord:e.c});pill(e.n,X,Y+158,46,'#fff',NAVY);txt(e.h,X,Y+224,42,{w:600,max:400})})});['Tank','Dégâts','Soutien'].forEach((s,j)=>{x.save();x.translate(j?W/2:W/2-235,670+j*400);x.rotate(-Math.PI/2);txt(s,0,0,44,{w:700,a:.55*seg(u,.4,.7)});x.restore()});if(c.banc.length)pop(back(seg(u,.95,1.3)),W/2,1775,()=>pill(`Remplaçant : ${c.banc[0]}`,W/2,1775,44,NAVY,'#fff'))};
  if(i&&u<.45){pg(i-1,d);const k=.5-.5*Math.cos(u/.45*Math.PI);x.save();x.translate(W*(1-k),0);x.beginPath();x.rect(0,0,W,H);x.clip();pg(i,u);x.restore()}else pg(i,u)},
course(t,Q,D){fond(CLAIR);titre('26 saisons plus tard',t,230,NAVY,98);txt('Rang moyen de l\'équipe, saison par saison',W/2,335,46,{w:500,c:'#5b6282',a:seg(t,.4,.7)});
 const q=lerp(0,25,seg(t,.4,7.2)),x0=170,x1=885,y0=470,y1=1560,A=Q.P.flatMap(p=>p.G.map(c=>c.v)),lo=Math.min(...A)-1.5,hi=Math.max(...A)+1.5,X=k=>x0+(x1-x0)*k/25,Y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);
 rr(50,y0-40,W-100,y1-y0+130,60,'#fff');x.save();x.beginPath();x.roundRect(50,y0-40,W-100,y1-y0+130,60);x.clip();[...D.ORD].forEach((L,i)=>{x.fillStyle=D.CO[L];x.globalAlpha=.22;const a=Math.max(y0-40,Y(i*5+5)),b=Math.min(y1+20,Y(i*5));if(b>a)x.fillRect(50,a,W-100,b-a-3);x.globalAlpha=1;if(b-a>40)embleme(L,102,(a+b)/2,36,D)});
 [0,4,8,12,16,20,25].forEach(k=>txt(k===20?'2026':String(k<20?k+1:k-19),X(k),y1+56,32,{c:'#5b6282',w:500}));
 const fin=[];Q.P.forEach(p=>{const C=p.G,n=C.length,f=g=>{let i=0;while(i<n-2&&C[i+1].k<g)i++;const a=C[i],b=C[i+1]||a,u=cl((g-a.k)/((b.k-a.k)||1));return lerp(a.v,b.v,u*u*(3-2*u))};if(q<C[0].k)return;const e=Math.min(q,C[n-1].k);x.beginPath();const m=Math.ceil((e-C[0].k)*10)+1;for(let i=0;i<=m;i++){const g=lerp(C[0].k,e,i/m);x.lineTo(X(g),Y(f(g)))}x.lineCap=x.lineJoin='round';x.globalAlpha=.3;x.strokeStyle=p.c;x.lineWidth=8;x.stroke();x.globalAlpha=1;fin.push({p,X:X(e),Y:Y(f(e)),v:f(e),y:Y(f(e))})});
 // pendant la course, chaque tête reste collée à sa courbe ; elles s'écartent en douceur à l'arrivée
 const ec=inout(seg(t,7,7.8));fin.forEach((e,i)=>e.z=i);fin.sort((a,b)=>a.y-b.y);if(ec)for(let n=0;n<24;n++)fin.forEach((a,i)=>fin.slice(i+1).forEach(b=>{if(Math.abs(a.X-b.X)<90&&b.y-a.y<92){const g=(92-(b.y-a.y))/2;a.y-=g;b.y+=g}}));fin.sort((a,b)=>b.z-a.z).forEach(e=>{x.save();x.globalAlpha=lerp(.5,1,ec);tete(e.p.H[0][0],lerp(e.X,980,ec),lerp(e.Y,cl(e.y,y0+20,y1-20),ec),lerp(30,40,ec),D,{bord:e.p.c});x.restore()});
 const EQ=Q.eq,fe=g=>{const i=Math.min(24,Math.floor(g)),u=g-i;return lerp(EQ[i],EQ[i+1],u*u*(3-2*u))};x.beginPath();const me=Math.ceil(q*10)+1;for(let i=0;i<=me;i++){const g=q*i/me;x.lineTo(X(g),Y(fe(g)))}x.lineCap=x.lineJoin='round';x.strokeStyle='#fff';x.lineWidth=34;x.stroke();x.strokeStyle=ROSE;x.lineWidth=22;x.stroke();embleme(D.vL(fe(q)),X(q),Y(fe(q)),62+5*beat(t),D);x.restore();
 const cu=Math.round(q);if(t<7.6)pill(`${D.saison(cu)} : ${D.vlab(fe(q))}`,W/2,412,50,NAVY,'#fff');else{pop(back(seg(t,7.6,8)),W/2,412,()=>pill(`${D.vlab(EQ[25])} : +${Q.gain} divisions`,W/2,412,58,ROSE,NAVY));confettis(t-7.6,60)}
 Q.P.forEach((p,i)=>{const X=110+(i%3)*305,Y=1740+Math.floor(i/3)*82,g=p.G,d=Math.round((g[g.length-1].v-g[0].v)*seg(t,.4,7.2));x.beginPath();x.arc(X,Y-2,18,0,7);x.fillStyle=p.c;x.fill();const l=txt(p.n,X+32,Y,44,{al:'left',w:600,max:160});txt(`+${Math.round((g[g.length-1].v-g[0].v)*out(seg(t,7.4,8.4)))}`,X+44+l,Y,50,{al:'left',a:seg(t,7.4,7.7)})})},
prix(t,Q,D,i){const p=Q.P[i],c=p.c,e=enc(c);fond(c);rayons(W/2,640,t,'#fff',.2);txt(p.n,W/2,270,180,{c:e,a:seg(t,.05,.25)});pop(back(seg(t,.12,.55))*(1+.03*beat(t)),W/2,680,()=>{embleme(p.mom.L,W/2,680,255,D);tete(p.H[0][0],W/2+225,880,92,D,{bord:'#fff',anneau:12})},-.5);
 if(t>.5)confettis(t-.5,50);lignesT(p.mom.t,W/2,1190,118,950,{c:e,t:t-.4});pop(back(seg(t,.95,1.35)),W/2,1520,()=>{rr(80,1400,W-160,250,70,'#fff');lignesT(p.mom.s,W/2,1527,52,820,{w:600})})},
fin(t,Q,D){fond(ROSE);rayons(W/2,900,t,'#fff',.16);titre('AUBERGINE',t,240,'#fff',140);txt('DU NUAGE',W/2,390,140,{c:JAUNE,a:seg(t,.35,.6)});
 Q.P.forEach((p,i)=>{const X=W/2+(i%2?235:-235),Y=690+Math.floor(i/2)*390,k=back(seg(t,.4+i*.18,.85+i*.18));pop(k,X,Y,()=>{tete(p.H[0][0],X,Y-Math.max(0,Math.sin(t*6.28-i))*22,132,D,{bord:p.c,anneau:18});pill(p.n,X,Y+170,50,'#fff',NAVY)})});if(t>1.6)confettis(t-1.6,120);pop(back(seg(t,2.2,2.6)),W/2,1780,()=>pill('Rendez-vous la saison prochaine',W/2,1780,50,NAVY,'#fff'))}
};
const PLAN=[['intro',4],['victoires',4],['declic',6],['doute',4],['progression',10],['sommet',4],['annees',8],['periode',4],['records',4],['profil',6],['forts',6],['fierte',4],['fin',6]];
const PLANE=[['intro',4],['chap',2,0],...[2,3,2,3,3,3,3,2,3,3,2,3,3,3,3,2,3,3,3].map((d,i)=>['hist',d,i]),['course',10],['chap',2,1],...[0,1,2,3,4,5].map(i=>['prix',3,i]),['pouvoirs',8],['chap',2,2],['roles',10],['compos',9],['fin',7]];
// Chapitres : nom, début et fin. Le premier commence avec le film
const chapitres=d=>{const p=plan(d),b=bornes(d),D=dureeDe(d),l=d.equipe?NOMC.map((n,i)=>({n,a:i?b[p.findIndex(s=>s[0]==='chap'&&s[2]===i)][0]:0})):[['Ta carrière','intro'],['Tes saisons','annees'],['Ton style','records']].map(([n,s])=>({n,a:b[p.findIndex(q=>q[0]===s)][0]}));return l.map((c,i)=>({...c,b:l[i+1]?l[i+1].a:D}))};
const plan=d=>d.equipe?PLANE:PLAN,bornes=d=>{let a=0;return plan(d).map(s=>{const o=[a,a+s[1]];a+=s[1];return o})},dureeDe=d=>plan(d).reduce((a,s)=>a+s[1],0);
function scene(s,t,d,D){x.save();(d.equipe?E:S)[s[0]](t,d,D,s[2]);x.restore()}
// Dessine l'image du film à l'instant t (contexte déjà mis à l'échelle 1080 x 1920)
function dessine(ctx,t,d,D){x=ctx;t=cl(t,0,dureeDe(d)-.001);const p=plan(d),b=bornes(d);let i=b.findIndex(e=>t<e[1]);const u=t-b[i][0],s=p[i];
 x.save();x.beginPath();x.rect(0,0,W,H);x.clip();const T=.6;
 if(i&&u<T&&!(s[0]==='hist'&&p[i-1][0]==='hist')){scene(p[i-1],p[i-1][1]-.001,d,D);const k=.5-.5*Math.cos(u/T*Math.PI);x.save();x.beginPath();
  if(i%3===0){x.arc(W/2,H*.45,k*1250,0,7)}else if(i%3===1){const o=600*(1-k);x.moveTo(-10,H);x.lineTo(-10,H-k*(H+700));x.lineTo(W+10,H-k*(H+700)+500);x.lineTo(W+10,H)}else for(let j=0;j<6;j++)x.rect(j*W/6-1,j%2?H-cl(k*1.4-j*.06)*H:0,W/6+2,cl(k*1.4-j*.06)*H);
  x.clip();scene(s,u,d,D);x.restore()}else scene(s,u,d,D);
 x.restore()}
// Affiche d'un joueur pour la page d'accueil
function affiche(ctx,P,D){x=ctx;x.save();const e=enc(P.c);fond(P.c);rayons(W/2,760,1,'#fff',.22);tete(P.H[0][0],W/2,650,415,D,{anneau:34,bord:'#fff'});txt(P.n,W/2,1290,250,{c:e,max:900});x.restore()}
return{W,H,affiche,chapitres,dureeDe,charge,cle,dessine,bornes,plan}})();
