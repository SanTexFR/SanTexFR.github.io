// Portfolio de SanTexFR : une seule boucle d'animation. Elle suit le défilement en douceur et donne à chaque scène
// visible sa progression, de 0 à 1. Rien ne tourne quand rien ne bouge à l'écran.
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const borne=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const part=(p,a,b)=>borne((p-a)/(b-a));                 // avancée linéaire de p entre a et b
const doux=x=>x*x*(3-2*x);
const arrive=x=>1-Math.pow(1-x,3);
const mix=(a,b,t)=>a+(b-a)*t;
const haut=matchMedia('(min-height:480px)');            // écran trop bas (téléphone couché) : page simple
let L=innerWidth,H=innerHeight;
const entete=$('#haut');

// ===== Accueil : les scènes de la vitrine =====
const accueil=()=>{
// ---------- Ouverture : le nom grandit jusqu'à ce que le T remplisse l'écran de papier
const nom=$('#nom'),lettre=$('#lettre-t'),role=$('.ouv-role'),bas=$('.ouv-bas'),avecSon=$('#ouv-son'),planOuv=$('.ouverture .plan');
const ouverture={
    el:$('.ouverture'),
    mesurer(){
        nom.style.transform='none';
        const n=nom.getBoundingClientRect(),t=lettre.getBoundingClientRect();
        // le milieu du pied du T : la largeur vraie de la lettre, sans le crénage avec la suivante
        const c=document.createElement('canvas').getContext('2d');c.font='800 '+getComputedStyle(nom).fontSize+' Jakarta';
        this.x=t.left-n.left+c.measureText('T').width/2;this.y=n.height*.56;
        nom.style.transformOrigin=this.x+'px '+this.y+'px';
        this.dx=L/2-(n.left+this.x);this.dy=H/2-(n.top+scrollY-planOuv.parentElement.offsetTop+this.y)*1;
        if(Math.abs(this.dy)>H)this.dy=0;
    },
    jouer(p){
        const z=part(p,.04,.86),e=Math.exp(z*z*Math.log(130)),g=doux(part(p,.04,.7));
        nom.style.transform=`translate(${(this.dx*g).toFixed(1)}px,${(this.dy*g).toFixed(1)}px) scale(${e.toFixed(3)})`;
        const o=1-part(p,.02,.16);role.style.opacity=bas.style.opacity=avecSon.style.opacity=o;avecSon.style.visibility=o>0?'visible':'hidden';
        planOuv.style.background=p>.9?'var(--papier)':'';
        entete.classList.toggle('passe',p>.5);
    }
};

const alea=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5;return s-Math.floor(s);}; // hasard, toujours le même au même endroit

// ---------- Manifeste : la phrase s'écrit mot à mot
const mots=$('#mots');
mots.innerHTML=mots.textContent.trim().split(/[ \n]+/).map(m=>`<span>${m}</span>`).join(' ');
const listeMots=$$('span',mots);
// ... puis des blocs orange poussent là où l'île va naître, gagnent toute la page et s'éteignent
const mur=$('#blocs'),c4=mur.getContext('2d');
const manifeste={
    el:$('.manifeste'),
    mesurer(){
        this.d=Math.min(devicePixelRatio||1,1.5);mur.width=Math.round(L*this.d);mur.height=Math.round(H*this.d);
        const c=Math.max(L<900?46:64,L/(L<900?9:24)),nx=Math.ceil(L/c),ny=Math.ceil(H/c),X=L*(L<900?.5:.7),Y=H*(L<900?.42:.62);
        this.cases=[];let loin=0;
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=(i+.5)*c,y=(j+.5)*c,r=Math.hypot(x-X,y-Y);loin=Math.max(loin,r);this.cases.push([x,y,r,alea(i+1,j+3)]);}
        this.cases.forEach(k=>{k[2]/=loin;});this.c=c;
    },
    jouer(p){
        const n=part(p,-.5,.08)*listeMots.length;listeMots.forEach((m,i)=>m.classList.toggle('dit',i<n));
        const q=part(p,.29,.86),g=c4;g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,L,H);
        if(q<=0)return;
        if(q>=1){g.fillStyle='#0b0c0e';g.fillRect(0,0,L,H);return;}
        for(const [x,y,r,a] of this.cases){
            const e=part(q,r*.5+a*.18,r*.5+a*.18+.3);if(e<=0)continue;
            const t=Math.ceil(this.c*arrive(borne(e*1.7)))+(e>.55?1:0),f=doux(part(e,.3,.95));
            g.fillStyle=`rgb(${mix(255,11,f)|0},${mix(91,12,f)|0},${mix(46,14,f)|0})`;g.fillRect(x-t/2,y-t/2,t,t);
        }
    }
};

// ---------- SerenityCraft : une île en blocs, construite quartier par quartier
// Petit moteur 3D sur canvas 2D : des cubes, une caméra qui tourne, les faces triées du fond vers l'avant.
const toile=$('#ile'),ctx=toile.getContext('2d');
const TEINTES={herbe:[116,164,92],herbe2:[132,180,104],terre:[122,84,58],terre2:[104,72,51],roche:[112,116,124],roche2:[92,96,104],eau:[72,146,190],bois:[158,108,66],planche:[190,142,94],mur:[226,214,194],toit:[255,91,46],toit2:[214,72,34],pierre:[158,162,170],or:[255,205,92],sapin:[44,104,72],sapin2:[56,124,84],neige:[240,243,248],feuille:[92,142,72],tissu:[240,236,228],noir:[34,36,42],peau:[232,190,150],bleu:[92,120,214]};
const cubes=[],place=new Map();
const cle=(x,y,z)=>x+','+y+','+z;
const poser=(x,y,z,t,phase,ordre=0)=>{const k=cle(x,y,z);const c={x,y,z,t,phase,ordre};if(place.has(k))cubes[place.get(k)]=c;else{place.set(k,cubes.length);cubes.push(c);}};
const bloc=(x0,x1,y0,y1,z0,z1,t,ph,o=0)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)poser(x,y,z,t,ph,o+(y-y0));};
(()=>{
    // le terrain : un disque irrégulier qui s'amincit vers le bas
    const R=9.6;
    for(let y=0;y>-7;y--)for(let x=-11;x<=11;x++)for(let z=-11;z<=11;z++){
        const d=Math.hypot(x,z)+(alea(x,z)-.5)*1.5,r=y===0?R:R+y*1.28-(y<-3?1:0);
        if(d>r)continue;
        const etang=Math.hypot(x+5.5,z-4.5)<2.5;
        if(y===0&&etang){poser(x,0,z,'eau',0,d);continue;}
        poser(x,y,z,y===0?(alea(z,x)>.6?'herbe2':'herbe'):y>-3?(alea(x+y,z)>.5?'terre':'terre2'):(alea(x-y,z)>.5?'roche':'roche2'),0,-y*2+d*.4);
    }
    for(let i=-9;i<=9;i++)if(Math.abs(i)<9)poser(i,0,0,'planche',0,14);                 // le chemin
    for(let i=-8;i<=8;i++)poser(0,0,i,'planche',0,14);
    const arbre=(x,z,h,ph)=>{for(let y=1;y<=h;y++)poser(x,y,z,'bois',ph,y);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let y=0;y<2;y++)if(!(y&&a&&b))poser(x+a,h+y,z+b,'feuille',ph,h+2+y);poser(x,h+2,z,'feuille',ph,h+5);};
    arbre(7,5,3,0);arbre(-8,-2,3,0);
    // 1. le marché : trois étals
    [[3,3,'toit'],[6,2,'tissu'],[3,7,'or']].forEach(([x,z,c],i)=>{
        bloc(x,x+1,1,1,z,z,'bois',1,i*3);poser(x,2,z,'or',1,i*3+2);
        for(const [a,b] of [[-1,-1],[2,-1],[-1,1],[2,1]].slice(0,2))bloc(x+a,x+a,1,3,z+b,z+b,'bois',1,i*3);
        for(let a=-1;a<=2;a++)for(let b=-1;b<=1;b++)poser(x+a,4,z+b,(a+3)%2?c:'neige',1,i*3+5);
    });
    // 2. la tour de la progression
    for(let y=1;y<=10;y++)for(let x=3;x<=6;x++)for(let z=-7;z<=-4;z++){const bord=x===3||x===6||z===-7||z===-4;if(!bord)continue;const fen=(y===4||y===7)&&((x===4)||(z===-5));poser(x,y,z,fen?'or':y%4===0?'roche':'pierre',2,y);}
    for(let x=2;x<=7;x++)for(let z=-8;z<=-3;z++)if(x===2||x===7||z===-8||z===-3){poser(x,11,z,'pierre',2,12);if((x+z)%2===0)poser(x,12,z,'pierre',2,14);}
    bloc(4,5,11,11,-6,-5,'planche',2,12);bloc(4,4,12,15,-5,-5,'bois',2,15);bloc(5,6,14,15,-5,-5,'toit',2,18);
    // 3. les maisons de guilde
    const maison=(x,z,o)=>{for(let y=1;y<=3;y++)for(let a=0;a<=3;a++)for(let b=0;b<=3;b++){const bord=a===0||a===3||b===0||b===3;if(!bord)continue;const coin=(a===0||a===3)&&(b===0||b===3);poser(x+a,y,z+b,coin?'bois':(y===2&&(a===1||b===2))?'or':'mur',3,o+y);}
        for(let k=0;k<3;k++)for(let a=-1+k;a<=4-k;a++)for(let b=-1;b<=4;b++)if(k===2||a===-1+k||a===4-k||b===0||b===3)poser(x+a,4+k,z+b,(b+k)%2?'toit':'toit2',3,o+5+k);};
    maison(-7,-7,0);maison(-3,-6,5);
    // 4. le grand sapin
    bloc(-3,-3,1,2,4,4,'bois',4,0);
    [[3,3],[4,3],[5,2],[6,2],[7,1],[8,1],[9,0]].forEach(([y,r],i)=>{for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.abs(a)+Math.abs(b)<=r+(r>1?1:0)){const boule=(a*3+b*5+y*7)%11===0&&Math.abs(a)+Math.abs(b)>=r;poser(-3+a,y,4+b,boule?(y%2?'toit':'or'):alea(a+y,b)>.78?'neige':y%2?'sapin':'sapin2',4,2+i*2);}});
    poser(-3,10,4,'or',4,18);
    // 5. les habitants
    [[1,2,'bleu'],[-1,-3,'toit'],[8,-1,'or'],[1,-5,'tissu'],[-6,1,'bleu'],[2,5,'toit'],[7,0,'bleu'],[-4,-1,'or'],[0,8,'toit'],[-8,2,'tissu']].forEach(([x,z,c],i)=>{poser(x,1,z,c,5,i*2);poser(x,2,z,'peau',5,i*2+1);});
})();
// instant d'arrivée de chaque bloc, dans la fenêtre de son quartier
const FENETRES=[[-.2,.08],[.15,.29],[.27,.4],[.37,.51],[.47,.6],[.57,.66]];
{const max=[],min=[];cubes.forEach(c=>{max[c.phase]=Math.max(max[c.phase]??-1e9,c.ordre);min[c.phase]=Math.min(min[c.phase]??1e9,c.ordre);});
cubes.forEach(c=>{const [a,b]=FENETRES[c.phase],o=(c.ordre-min[c.phase])/Math.max(1,max[c.phase]-min[c.phase]);c.t0=a+(b-a)*(o*.8+alea(c.x*3+c.y,c.z)*.2);c.pose=0;});}
const FACES=[[1,0,0,[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[-1,0,0,[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],[0,0,1,[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],[0,0,-1,[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]],[0,1,0,[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]]];
cubes.forEach(c=>{c.voisins=FACES.map(f=>{const i=place.get(cle(c.x+f[0],c.y+f[1],c.z+f[2]));return i===undefined?null:cubes[i];});});
const etapes=$$('.etape'),chiffres=$('.chiffres'),nombres=$$('[data-n]');
const BORNES=[[-1,.19],[.25,.68]];
const fmt=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u202f');
const ile={
    el:$('.ile'),continu:true,entree:true,
    mesurer(){this.d=Math.min(devicePixelRatio||1,L<900?2:1.5);toile.width=Math.round(L*this.d);toile.height=Math.round(H*this.d);},
    jouer(p,t,q){
        toile.parentElement.style.visibility=q>0?'visible':'hidden';
        const fin=doux(part(p,.68,.86)),etroit=L<=900;
        etapes.forEach((e,i)=>{
            const [a,b]=BORNES[i],o=Math.min(i?part(p,a,a+.05):part(q,.66,.94),1-part(p,b-.04,b)),y=(1-arrive(i?part(p,a,a+.07):part(q,.66,1)))*50-part(p,b-.045,b)*40;
            e.style.opacity=o.toFixed(3);e.style.visibility=o>0?'visible':'hidden';e.style.transform=etroit?`translateY(${y.toFixed(1)}px)`:`translateY(calc(-50% + ${y.toFixed(1)}px))`;
        });
        chiffres.style.opacity=part(p,.74,.82);chiffres.style.visibility=p>.74?'visible':'hidden';
        const c=arrive(part(p,.75,.94));nombres.forEach(n=>{n.textContent=fmt(Math.round(n.dataset.n*c));});
        this.peindre(p,t,fin,etroit);
    },
    peindre(p,t,fin,etroit){
        const d=this.d,w=toile.width,h=toile.height,g=ctx;
        const titre=1-doux(part(p,.13,.27));
        const ang=.7+p*3.4+t*.00006,co=Math.cos(ang),si=Math.sin(ang),phi=mix(.5,.62,part(p,.1,.8))-fin*.2,cp=Math.cos(phi),sp=Math.sin(phi);
        const taille=Math.min(w/(etroit?25:31),h/(etroit?36:29.5))*mix(1,.9,titre)*mix(1,etroit?.8:.86,fin);
        const cx=w*(etroit?.5:mix(mix(.72,.69,1-titre),.5,fin)),cy=h*(etroit?mix(.42,.36,fin):mix(.65,.55,fin)+.02*Math.sin(t*.0007));
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
        const lueur=g.createRadialGradient(cx,cy,0,cx,cy,taille*19);lueur.addColorStop(0,'rgba(255,150,96,'+(.13*part(p,-.12,.05)*(1-doux(part(p,.66,.9)))).toFixed(3)+')');lueur.addColorStop(1,'rgba(255,150,96,0)');g.fillStyle=lueur;g.fillRect(0,0,w,h);
        const voile=mix(1,.38,fin);
        // lumière de chaque face selon l'angle de la caméra
        const lum=FACES.map(f=>{if(f[1])return 1;const px=f[0]*co-f[2]*si,pz=f[0]*si+f[2]*co;return pz<=.001?0:.5+.26*pz-.14*px;});
        const teinte={};
        const couleur=(n,i)=>{const k=n+i;return teinte[k]||(teinte[k]=(()=>{const c=TEINTES[n],l=lum[i]*voile;return `rgb(${c[0]*l|0},${c[1]*l|0},${c[2]*l|0})`;})());};
        const vus=[];
        for(const c of cubes){
            const e=part(p,c.t0,c.t0+.06);c.pose=e;
            if(e<=0)continue;
            const chute=(1-arrive(e))*(c.phase?13:-9),X=c.x-.5,Y=c.y+chute,Z=c.z-.5;
            c.Y=Y;c.prof=((X+.5)*si+(Z+.5)*co)*cp+(Y+.5)*sp;vus.push(c);
        }
        vus.sort((a,b)=>a.prof-b.prof);
        g.lineWidth=Math.max(.6,d*.6);g.lineJoin='round';
        for(const c of vus){
            const X=c.x-.5,Z=c.z-.5,a=c.pose<1?Math.min(1,c.pose*2.5):1;
            g.globalAlpha=a;
            for(let i=0;i<5;i++){
                if(!lum[i])continue;
                const v=c.voisins[i];if(v&&v.pose===1&&c.pose===1)continue;
                g.beginPath();
                for(let k=0;k<4;k++){const s=FACES[i][3][k],x=X+s[0],y=c.Y+s[1],z=Z+s[2],sx=cx+(x*co-z*si)*taille,sy=cy+((x*si+z*co)*sp-y*cp)*taille;k?g.lineTo(sx,sy):g.moveTo(sx,sy);}
                g.closePath();g.fillStyle=g.strokeStyle=couleur(c.t,i);g.fill();g.stroke();
            }
        }
        g.globalAlpha=1;
    }
};

// ---------- HeliumHosting : le panel se redresse, change d'écran, puis laisse place aux sauvegardes
const heTitre=$('.he-titre'),panel=$('#he-panel'),ecrans=$$('picture',panel),legendes=$$('.he-legendes p'),sauve=$('.he-sauve'),toile2=$('#sauve'),c2=toile2.getContext('2d'),gain=$('#gain');
const NUITS=7,CASES=40;
const garde=(n,i)=>n===0||(i*7+n*13)%20===n%20&&true||((i+n*11)%40===3); // la première copie est complète, puis quelques blocs par nuit
let gardees=0;for(let n=0;n<NUITS;n++)for(let i=0;i<CASES;i++)if(garde(n,i))gardees++;
const helium={
    el:$('.helium'),sortie:true,
    mesurer(){this.d=Math.min(devicePixelRatio||1,2);const r=toile2.getBoundingClientRect();this.w=toile2.offsetWidth;this.h=toile2.offsetHeight;toile2.width=Math.round(this.w*this.d);toile2.height=Math.round(this.h*this.d);
        const e=this.h*.035,hn=(this.h-e*(NUITS-1))/NUITS,cw=this.w/20,ch=hn/2;let i=0,n=3;for(let k=0;k<CASES;k++)if(garde(n,k)){i=k;break;}
        this.boite={x:toile2.offsetLeft+(i%20)*cw+cw*.13,y:toile2.offsetTop+n*(hn+e)+Math.floor(i/20)*ch+ch*.13,l:cw*.74,h:ch*.74};},
    jouer(p){
        const leve=doux(part(p,.04,.33)),part2=doux(part(p,.5,.62));
        heTitre.style.transform=`translateY(${(-leve*H*.62).toFixed(1)}px) scale(${mix(1,.8,leve).toFixed(3)})`;heTitre.style.opacity=1-part(p,.15,.28);
        const entre=doux(part(p,-.25,.06));
        const y=mix(mix(H*.95,H*.4,entre),-H*.03,leve)-part2*H*.25;
        panel.style.transform=`translate(-50%,-50%) perspective(1500px) translateY(${y.toFixed(1)}px) rotateX(${(mix(58,0,leve)+part2*-18).toFixed(2)}deg) scale(${(mix(.92,1,leve)*mix(1,.72,part2)).toFixed(3)})`;
        panel.style.opacity=(1-part(p,.54,.62)).toFixed(3);panel.style.visibility=p<.62?'visible':'hidden';
        ecrans.forEach((e,i)=>{if(i)e.style.clipPath=`inset(0 0 0 ${((1-doux(part(p,.37,.45)))*100).toFixed(2)}%)`;});
        legendes.forEach((l,i)=>{const a=.31,b=.54,o=Math.min(part(p,a,a+.05),1-part(p,b-.04,b));l.style.opacity=o.toFixed(3);l.style.transform=`translateY(${((1-part(p,a,a+.07))*18).toFixed(1)}px)`;});
        const s=part(p,.6,.68);sauve.style.opacity=s;sauve.style.visibility=s>0?'visible':'hidden';
        gain.textContent=Math.round(80*doux(part(p,.78,.95)));
        if(s>0)this.grille(part(p,.6,.78),part(p,.78,.95));
    },
    grille(pose,fonte){
        const g=c2,w=this.w,h=this.h;g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,w,h);
        const col=w<460?20:20,lig=CASES/col,entreN=h*.035,hn=(h-entreN*(NUITS-1))/NUITS,cw=w/col,ch=hn/lig,m=Math.max(1.5,Math.min(cw,ch)*.13);
        for(let n=0;n<NUITS;n++)for(let i=0;i<CASES;i++){
            const x=(i%col)*cw,y=n*(hn+entreN)+Math.floor(i/col)*ch,a=doux(part(pose*(NUITS+1.5)-n-(i%col)/col,0,1));
            if(a<=0)continue;
            const gardee=garde(n,i),f=gardee?0:doux(part(fonte*1.5-((i%col)/col*.3+n/NUITS*.2),0,1));
            const vif=gardee&&n>0?doux(part(fonte,.1,.5)):0;
            g.globalAlpha=a*mix(1,.13,f);
            g.fillStyle=vif?`rgb(${mix(242,255,vif)|0},${mix(239,91,vif)|0},${mix(233,46,vif)|0})`:'#f2efe9';
            const r=mix(1,.42,f),lw=(cw-m*2)*r,lh=(ch-m*2)*r;
            g.fillRect(x+(cw-lw)/2,y+(ch-lh)/2+(1-a)*-24,lw,lh);
        }
        g.globalAlpha=1;
    }
};

// ---------- Les trois sites : chaque page défile dans son cadre pendant qu'on passe devant
const cadres=$$('.vitrine .vue'),feuille=$('.vitrine-in'),contenu=[...feuille.children];
const vitrine={el:$('.vitrine'),entree:true,jouer(p,t,q){
    // une case orange grandit, le papier s'ouvre en son centre, et son bord s'affine jusqu'à disparaître
    if(q>=1){feuille.style.clipPath='none';feuille.style.background='';}
    else if(q<=0)feuille.style.clipPath='inset(50%)';
    else{
        const b=helium.boite,e=Math.pow(doux(part(q,.04,.86)),1.5),v=1-e,bas=e<1?feuille.offsetHeight-H:0,x0=b.x*v,y0=b.y*v,l=L-(L-b.x-b.l)*v-x0,h=H-(H-b.y-b.h)*v-y0,k=Math.min(l,h)/2*Math.pow(1-doux(part(q,.24,.84)),1.6);
        feuille.style.clipPath=`inset(${(b.y*v).toFixed(1)}px ${((L-b.x-b.l)*v).toFixed(1)}px ${(bas+(H-b.y-b.h)*v).toFixed(1)}px ${(b.x*v).toFixed(1)}px)`;
        feuille.style.background=`linear-gradient(var(--papier),var(--papier)) ${(x0+k).toFixed(1)}px ${(y0+k).toFixed(1)}px/${(l-k*2).toFixed(1)}px ${(k<1?feuille.offsetHeight:h-k*2).toFixed(1)}px no-repeat var(--vif)`;
    }
    contenu.forEach((c,i)=>{const o=part(q,.56+i*.1,.86+i*.1);c.style.opacity=o.toFixed(3);c.style.transform=o<1?`translateY(${((1-arrive(o))*(60+i*60)).toFixed(1)}px)`:'none';});
    const s=(y-this.haut)/H-.8;cadres.forEach((v,i)=>{const m=v.firstElementChild,d=doux(borne((s-i*.07)/1.35));m.style.transform=`translateY(${(-d*Math.max(0,m.offsetHeight-v.offsetHeight)*.82).toFixed(1)}px)`;});}};

// ---------- Tom ASMR : des ondes sonores agitées, qui s'apaisent au fil du défilement
const mer=$('#ondes'),c3=mer.getContext('2d'),tomAv=$('.tom-av'),tomNom=$('#t-tom'),tomAp=$('.tom-ap');
const lisiere=$('#bord'),c5=lisiere.getContext('2d');
const tom={
    el:$('.tom'),continu:true,sortie:true,
    mesurer(){this.d=Math.min(devicePixelRatio||1,L<900?2:1.5);mer.width=Math.round(L*this.d);mer.height=Math.round(H*this.d);this.hb=lisiere.offsetHeight;lisiere.width=mer.width;lisiere.height=Math.round(this.hb*this.d);const n=L<900?15:21;this.ligne=H*(.06+.88*Math.round((n-1)*.8)/(n-1));},
    border(p,t){
        // p va de -2 (le bord arrive en bas) à 0 (il sort en haut) : l'onde est au plus fort à mi-chemin
        const g=c5,w=lisiere.width,h=lisiere.height,s=t*.001,fr=L<900?.55:1,vie=Math.sin(Math.PI*borne((p+2.05)/2.05)),pas=Math.max(5,w/200);
        g.clearRect(0,0,w,h);if(p>.02)return;
        const y=(u,k)=>{const env=Math.pow(Math.sin(Math.PI*borne(u)),1.3);return h*(1-(.06+.3*vie+k*.075))+h*.3*vie*env*(Math.sin(u*fr*25+s*3.1+k*.7)*Math.sin(u*fr*9-s*1.7+k*.5)+.35*Math.sin(u*fr*58-s*5+k))*(1-k*.09);};
        const trace=k=>{g.beginPath();for(let x=0;x<=w+pas;x+=pas)x?g.lineTo(x,y(x/w,k)):g.moveTo(0,y(0,k));};
        g.lineWidth=1.5*this.d;g.strokeStyle='#0b0c0e';
        for(let k=5;k>0;k--){g.globalAlpha=.6*vie*(1-k/6);trace(k);g.stroke();}
        g.globalAlpha=1;trace(0);g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.fillStyle='#0b0c0e';g.fill();
        g.strokeStyle='#ff5b2e';g.lineWidth=3*this.d;g.globalAlpha=borne(vie*2);trace(0);g.stroke();g.globalAlpha=1;
    },
    jouer(p,t){
        this.border(p,t);
        const calme=doux(part(p,-1.1,.6)),pose=(e,a)=>{const q=arrive(part(p,a,a+.6));e.style.opacity=q.toFixed(3);e.style.transform=`translateY(${((1-q)*60).toFixed(1)}px)`;};
        pose(tomAv,-1);pose(tomNom,-.9);pose(tomAp,-.5);
        const g=c3,w=mer.width,h=mer.height,n=L<900?15:21,fr=L<900?.5:1,pas=Math.max(5,w/170),s=t*.001;
        g.clearRect(0,0,w,h);g.lineWidth=1.4*this.d;
        for(let i=0;i<n;i++){
            const v=i/(n-1),y0=h*(.06+.88*v),vif=i===Math.round((n-1)*.8),centre=1-Math.abs(v-.5)*1.1;
            const force=h*mix(.085,.006,calme)*(.45+centre);
            g.beginPath();
            for(let x=0;x<=w+pas;x+=pas){
                const u=x/w,env=Math.pow(Math.sin(Math.PI*borne(u)),1.6);
                const o=Math.sin(u*fr*mix(46,9,calme)+s*mix(5,1,calme)+i*.9)*Math.sin(u*fr*mix(19,4,calme)-s*mix(2.6,.6,calme)+i*1.7)+.4*Math.sin(u*fr*mix(90,12,calme)+i*3.1-s*3)*(1-calme);
                x?g.lineTo(x,y0+o*env*force):g.moveTo(x,y0+o*env*force);
            }
            g.strokeStyle=vif?'#ff5b2e':'#f2efe9';g.globalAlpha=vif?.95:mix(.34,.15,calme);g.stroke();
        }
        g.globalAlpha=1;
    }
};

// ---------- Contact : la ligne orange, enfin calme, s'ouvre en deux
const page=$('.fin-cadre .fin'),fentes=$$('.fente'),grand=$('#fin-nom'),adresse=$('.fin-in');
const contact={el:$('.fin-scene'),entree:true,jouer(p,t,q){
    const e=Math.pow(doux(part(q,.12,.86)),1.25),y0=tom.ligne,a=y0*(1-e),b=(H-y0)*(1-e);
    page.style.clipPath=q<=.12?'inset(50%)':e>=1?'none':`inset(${a.toFixed(1)}px 0 ${b.toFixed(1)}px 0)`;
    fentes[0].style.transform=`translateY(${a.toFixed(1)}px)`;fentes[1].style.transform=`translateY(${(H-b).toFixed(1)}px)`;
    fentes.forEach(f=>{f.style.opacity=(Math.min(part(q,.02,.12),1-part(e,.94,1))).toFixed(3);});
    const m=arrive(part(q,.42,.92));adresse.style.opacity=m.toFixed(3);adresse.style.transform=`translateY(${((1-m)*70).toFixed(1)}px)`;
    grand.style.transform=`translateY(${((1-arrive(part(q,.34,.9)))*60).toFixed(1)}%)`;
}};

return [ouverture,manifeste,ile,helium,vitrine,tom,contact];
};

// ---------- La boucle
let scenes=[],y=scrollY,avant=0,demande=0,pret=false;
const mesurer=()=>{
    L=document.documentElement.clientWidth;H=innerHeight;
    if(!haut.matches){pret=false;return;}
    const s0=scrollY;
    scenes.forEach(s=>{const r=s.el.getBoundingClientRect();s.haut=r.top+s0;s.long=r.height;if(s.mesurer)s.mesurer();});
    pret=true;
};
const image=t=>{
    demande=0;if(!pret)return;
    const dt=Math.min(60,avant?t-avant:16),but=scrollY;avant=t;
    y+=(but-y)*(1-Math.exp(-dt/110));if(Math.abs(but-y)<.3)y=but;
    let encore=y!==but;
    for(const s of scenes){
        const dedans=y+H*1.15>s.haut&&y-H*.15<s.haut+s.long;
        if(!dedans&&s.vu===false)continue;
        s.vu=dedans;
        // une scène à « entree » passe ses 100 premiers vh à se découvrir (q), une scène à « sortie » ses 100 derniers à laisser place
        const q=(y-s.haut)/H,utile=Math.max(1,s.long-H*(s.entree||s.sortie?2:1));
        s.jouer((y-s.haut-(s.entree?H:0))/utile,t,s.entree?borne(q):1);
        if(dedans&&s.continu)encore=true;
    }
    if(encore&&!document.hidden)demander();else avant=0;
};
const demander=()=>{if(!demande)demande=requestAnimationFrame(image);};
const tout=()=>{mesurer();scenes.forEach(s=>{s.vu=undefined;});document.documentElement.classList.toggle('js',pret);demander();};
let largeur=0,hauteur=0;
const redimension=()=>{if(innerWidth===largeur&&Math.abs(innerHeight-hauteur)<130&&hauteur)return;largeur=innerWidth;hauteur=innerHeight;tout();}; // la barre d'adresse du téléphone ne recalcule pas tout
addEventListener('scroll',demander,{passive:true});
// le menu s'efface en descendant et revient dès qu'on remonte
let dernier=scrollY;
addEventListener('scroll',()=>{const d=scrollY-dernier;if(Math.abs(d)<6)return;entete.classList.toggle('cache',d>0&&scrollY>innerHeight*.4);dernier=scrollY;},{passive:true});
entete.addEventListener('focusin',()=>entete.classList.remove('cache'));
addEventListener('resize',redimension,{passive:true});
document.addEventListener('visibilitychange',demander);
haut.addEventListener('change',tout);

// ---------- Les pages. Un lien interne remplace seulement le contenu : le lecteur de musique n'est jamais coupé.
// Sans script, ou si le chargement échoue, les liens marchent normalement.
const scenesDeLaPage=()=>{
    const finNom=$('#fin-nom'),fin={ // sur les autres pages, le bas arrive simplement
        el:$('.fin'),jouer(){const r=this.el.getBoundingClientRect(),q=borne(1-(r.bottom-H)/(H*.8));finNom.style.transform=`translateY(${((1-arrive(q))*70).toFixed(1)}%)`;}};
    const vitrine=$('main').dataset.page==='accueil';
    entete.classList.toggle('passe',!vitrine);entete.classList.toggle('plein',!vitrine);entete.classList.remove('cache');
    return vitrine?accueil():[fin];
};
const propre=()=>scrollTo({top:0,behavior:'instant'});
let ici=location.pathname,numero=0;
const aller=async(url,retour)=>{
    const n=++numero;let page;
    try{const r=await fetch(url.pathname);if(!r.ok)throw 0;page=new DOMParser().parseFromString(await r.text(),'text/html');if(!page.querySelector('main[data-page]'))throw 0;}
    catch(e){location.href=url.href;return;}
    if(n!==numero)return;
    const changer=()=>{
        if(!retour)history.pushState({y:0},'',url.href);
        ici=url.pathname;document.title=page.title;
        $('main').replaceWith(page.querySelector('main'));
        $('.haut nav').querySelectorAll('a').forEach((a,i)=>{const c=page.querySelectorAll('.haut nav a')[i];c.hasAttribute('aria-current')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
        scenes=scenesDeLaPage();
        const cible=url.hash&&document.getElementById(url.hash.slice(1));
        if(cible)cible.scrollIntoView({behavior:'instant'});else retour?scrollTo({top:retour.y||0,behavior:'instant'}):propre();
        y=scrollY;tout();$('main').focus({preventScroll:true});
    };
    if(document.startViewTransition)document.startViewTransition(changer);else changer();
};
history.scrollRestoration='manual';
let note=0;addEventListener('scroll',()=>{clearTimeout(note);note=setTimeout(()=>history.replaceState({y:scrollY},''),150);},{passive:true});
document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.origin!==location.origin)return;
    if(a.pathname===location.pathname){if(!a.hash){e.preventDefault();scrollTo({top:0});}return;} // même page : ancre ou retour en haut
    e.preventDefault();aller(new URL(a.href));
});
addEventListener('popstate',e=>{if(location.pathname!==ici)aller(new URL(location.href),e.state||{y:0});});
scenes=scenesDeLaPage();
const depart=history.state&&history.state.y;
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{redimension();if(depart&&!location.hash){scrollTo({top:depart,behavior:'instant'});y=scrollY;demander();}});
addEventListener('load',()=>{mesurer();demander();});

// ---------- Le pseudo Discord : un clic le copie (Discord n'a pas de lien public vers un pseudo)
document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-copier]');if(!b)return;
    const t=b.querySelector('span');
    try{await navigator.clipboard.writeText(b.dataset.copier);t.textContent='Copié';}
    catch(x){getSelection().selectAllChildren(b.querySelector('b'));t.textContent='Ctrl+C';}
    setTimeout(()=>{t.textContent='Copier';},2200);
});

// ---------- Musique : le lecteur audio de SoundCloud.
// Pour changer de morceau : remplacer le numéro MORCEAU, et le titre et le lien dans les pages (« disque-bas »).
// Elle se lance toute seule : le lecteur se prépare au premier mouvement du visiteur et joue dès que le navigateur
// l'accepte. La plupart interdisent le son avant un clic, un appui ou une touche : le premier geste suffit, où qu'il soit.
// Si le visiteur ferme le lecteur, la musique ne se relance plus toute seule, même à sa prochaine visite.
const MORCEAU=1304072719,DEPART=0,VOLUME=50; // DEPART en millisecondes
const disque=$('#disque'),son=$('#son'),lire=$('#disque-lire'),temps=$('#disque-temps'),eclat=$('#eclat'),source=$('#disque-source'),racine=document.documentElement;
let lecteur=null,joue=false,duree=0,cale=false,fondu=0;
const memoire=v=>{try{if(v===undefined)return localStorage.getItem('musique');localStorage.setItem('musique',v);}catch(e){}return null;};
const etat=j=>{
    if(j===joue)return;
    joue=j;racine.classList.toggle('joue',j);disque.classList.toggle('arret',!j);
    lire.setAttribute('aria-label',j?'Pause':'Lecture');son.setAttribute('aria-pressed',j);son.setAttribute('aria-label',j?'Mettre la musique en pause':'Lancer la musique');
};
const monter=()=>{clearInterval(fondu);let v=0;fondu=setInterval(()=>{v+=2;if(!lecteur||v>=VOLUME)clearInterval(fondu);if(lecteur)lecteur.setVolume(Math.min(v,VOLUME));},60);};
const charger=()=>new Promise((ok,non)=>{
    if(window.SC&&SC.Widget)return ok();
    const s=document.createElement('script');s.src='https://w.soundcloud.com/player/api.js';s.onload=ok;s.onerror=non;document.head.append(s);
});
const fermer=()=>{ // tout remettre comme avant la musique
    clearInterval(fondu);etat(false);lecteur=null;source.innerHTML='';
    disque.hidden=true;disque.classList.remove('attente');racine.classList.remove('musique');temps.style.transform='';
};
const brancher=()=>{
    source.innerHTML='';lecteur=null;cale=false;
    const cadre=document.createElement('iframe');
    cadre.title='Indila, Love Story, remix de TeMi1K (SoundCloud)';cadre.allow='autoplay';cadre.scrolling='no';
    cadre.src='https://w.soundcloud.com/player/?url='+encodeURIComponent('https://api.soundcloud.com/tracks/'+MORCEAU)+'&auto_play=true&color=%23ff5b2e&inverse=true&hide_related=true&show_comments=false&show_teaser=false';
    source.append(cadre);
    charger().then(()=>{
        if(!cadre.isConnected)return; // fermé entre-temps
        const l=SC.Widget(cadre),E=SC.Widget.Events;
        l.bind(E.READY,()=>{lecteur=l;l.setVolume(0);l.getDuration(d=>{duree=d;});l.play();});
        let arrete=false; // un dernier signal d'avancée arrive parfois juste après la pause
        l.bind(E.PLAY,()=>{arrete=false;});
        l.bind(E.PAUSE,()=>{arrete=true;etat(false);});
        l.bind(E.PLAY_PROGRESS,p=>{ // le son avance vraiment : c'est le seul signe sûr que le navigateur a accepté
            if(lecteur!==l||arrete||p.currentPosition<=0)return;
            if(!cale){
                if(p.currentPosition<DEPART-500){l.setVolume(0);l.seekTo(DEPART);return;}
                cale=true;disque.classList.remove('attente');racine.classList.add('musique');monter();
            }
            etat(true);
            temps.style.transform='scaleX('+borne((p.currentPosition-DEPART)/Math.max(1,duree-DEPART)).toFixed(4)+')';
        });
        l.bind(E.FINISH,()=>{if(lecteur===l)brancher();}); // arrivé au bout, un lecteur ne repart pas de façon sûre : on en met un neuf
        l.bind(E.ERROR,fermer);
    },fermer);
};
const preparer=()=>{if(!disque.hidden)return;disque.hidden=false;disque.classList.add('attente');brancher();};
const vague=b=>{
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    eclat.style.setProperty('--ex',x+'px');eclat.style.setProperty('--ey',y+'px');
    eclat.style.setProperty('--ez',Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))/5*1.05));
    eclat.classList.remove('part');void eclat.offsetWidth;eclat.classList.add('part');
};
eclat.addEventListener('animationend',()=>eclat.classList.remove('part'));
const demarrer=()=>{if(lecteur)lecteur.play();else preparer();}; // en cours de chargement, il part tout seul une fois prêt
const basculer=b=>{
    memoire('oui');
    if(!racine.classList.contains('musique')){vague(b);demarrer();}
    else if(lecteur)joue?lecteur.pause():lecteur.play();
};
document.addEventListener('click',e=>{const b=e.target.closest('#ouv-son');if(b)basculer(b);}); // ce bouton va et vient avec l'accueil
son.addEventListener('click',()=>basculer(son));lire.addEventListener('click',()=>basculer(lire));
$('#disque-fermer').addEventListener('click',()=>{memoire('non');fermer();son.focus();});

// démarrage automatique
if(memoire()!=='non'){
    const signes=['pointermove','pointerdown','wheel','scroll','touchstart','keydown'],gestes=['click','touchend','keydown'];
    const premier=()=>{signes.forEach(n=>removeEventListener(n,premier,true));preparer();};
    signes.forEach(n=>addEventListener(n,premier,{capture:true,passive:true}));
    const geste=e=>{
        if(racine.classList.contains('musique')||memoire()==='non'){gestes.forEach(n=>removeEventListener(n,geste,true));return;}
        if(e.target.closest&&e.target.closest('#son,#ouv-son,#disque'))return; // ces boutons s'en occupent
        demarrer();
    };
    gestes.forEach(n=>addEventListener(n,geste,{capture:true,passive:true}));
}
// le lecteur se déplace en le tenant par le bas, sans sortir de l'écran
{const poignee=$('#disque-bas');let d=null,dx=0,dy=0;
poignee.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;const r=disque.getBoundingClientRect();d={x:e.clientX-dx,y:e.clientY-dy,g:r.left-dx,h:r.top-dy,l:r.width,a:r.height};poignee.setPointerCapture(e.pointerId);});
poignee.addEventListener('pointermove',e=>{if(!d)return;dx=borne(e.clientX-d.x,8-d.g,innerWidth-d.l-8-d.g);dy=borne(e.clientY-d.y,8-d.h,innerHeight-d.a-8-d.h);disque.style.setProperty('--dx',dx+'px');disque.style.setProperty('--dy',dy+'px');});
const lache=()=>{d=null;};poignee.addEventListener('pointerup',lache);poignee.addEventListener('pointercancel',lache);
addEventListener('resize',()=>{dx=dy=0;disque.style.removeProperty('--dx');disque.style.removeProperty('--dy');});}
})();
