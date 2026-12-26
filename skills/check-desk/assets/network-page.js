// The movement of the "Your network" page (page.js), as drawn and approved. It runs in the page alone:
// it reads the names out of the page's own data and asks nothing of any network.
(function(){
const D=JSON.parse(document.getElementById('d').textContent),S=document.querySelector('.stage'),V=S.querySelector('svg.net'),NS=V.namespaceURI,$=(q,r)=>(r||document).querySelector(q);
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
const N=D.n,E=D.e,last=D.days.length-1,one=last===0;let L=null,k=1,ox=0,oy=0,day=last,sel=-1,hover=-1,hot=null,W=0,H=0,playing=0,tw;
if(one)V.classList.add('one');
const onway=new Set(D.intro.flatMap(w=>w.way));const near=N.map(()=>[]);E.forEach((e,i)=>{near[e.a].push(i);near[e.b].push(i);});
const T=document.createElement('canvas').getContext('2d');let wid=[];
function measure(){const f=getComputedStyle(document.body).fontFamily;N.forEach((n,i)=>{T.font=(n.k==='y'?'600 15px ':one?(n.sp?'600 14px ':'14px '):n.sp?'600 12.5px ':'11.5px ')+f;wid[i]=n.k==='c'?0:T.measureText(n.n).width;});}
// draw once
const g=el('g',{},V),back=el('g',{},g),ge=el('g',{},g),gn=el('g',{},g),rim=el('g',{class:'rim'},g);const sector=one?null:el('path',{class:'sector'},back);
E.forEach(e=>{e.o=el('line',{class:'e '+e.t},ge);});
const top=(n)=>n.k==='c'?0:n.k==='f'?1:n.no?5:n.ask||n.k==='y'?4:n.sp?3:2;const order=N.map((n,i)=>i).sort((a,b)=>top(N[a])-top(N[b]));
order.forEach(i=>{const n=N[i];n.o=el('g',{class:'n '+n.k+(n.sp?' sp':'')},gn);const m=el('g',{class:'m'},n.o);
  if(D.next===i){n.r=10;const c=el('g',{class:'ask'},m);el('circle',{class:'ring',r:9},c);el('text',{class:'q',y:4.2},c).textContent='?';}
  else if(n.no){const c=el('g',{class:'num'},m);el('circle',{class:'halo2',r:9.5},c);const t=el('text',{y:4.2},c);t.textContent=n.no;n.r=10;}
  else if(n.k==='f'){el('rect',{class:'dot',x:-4,y:-4,width:8,height:8,rx:1.5},m);n.r=5;}
  else{n.r=n.k==='y'?9:n.k==='c'?2.2:n.sp?6.5:4.2;if(n.k==='p')el('circle',{class:'halo',r:n.r+2.6},m);el('circle',{class:'dot',r:n.r},m);}
  if(n.k!=='c'){n.t=el('g',{class:'t'},n.o);el('text',{},n.t).textContent=n.n;}});
const newFrom=D.days.map((d)=>{const f=Date.parse(d)-6*864e5;return D.days.findIndex(x=>Date.parse(x)>=f);});
const say=(d,y)=>{const x=new Date(d+'T00:00:00Z');return x.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getUTCMonth()]+(y?' '+x.getUTCFullYear():'');};
function place(){ // choose the wide or the tall set of positions, then put everything there
  const r=S.getBoundingClientRect();W=r.width;H=r.height;const want=W<620&&D.tall?D.tall:D.wide;if(L!==want){L=want;N.forEach((n,i)=>{n.x=L.p[i*3];n.y=L.p[i*3+1];n.s=L.p[i*3+2]||1;n.o.setAttribute('transform','translate('+n.x+' '+n.y+')');});E.forEach(e=>{const a=N[e.a],b=N[e.b];e.o.setAttribute('x1',a.x);e.o.setAttribute('y1',a.y);e.o.setAttribute('x2',b.x);e.o.setAttribute('y2',b.y);});
    rim.textContent='';L.marks=[];back.querySelectorAll('.week').forEach(x=>x.remove());L.weeks.forEach(w=>{if(W<620&&w.i>0&&w.y<40&&w.x<L.cx)return;const a=w.t,c=[L.cx+L.rx*.2*Math.cos(a),L.cy+L.ry*.2*Math.sin(a)];const wl=el('line',{class:'week',x1:c[0],y1:c[1],x2:L.cx+L.rx*1.6*Math.cos(a),y2:L.cy+L.ry*1.6*Math.sin(a)},back);const t=el('g',{class:'t show',},el('g',{transform:'translate('+w.x+' '+w.y+')'},rim));el('text',{y:4,'text-anchor':w.s>0?'start':w.s<0?'end':'middle'},t).textContent=say(D.days[w.i]);L.marks.push([w.i,wl],[w.i,t]);});
    if(!one){const t=el('g',{class:'t show'},el('g',{class:'now',transform:'translate('+(L.cx-8)+' 13)'},rim));el('text',{y:4,'text-anchor':'end'},t).textContent='Last seven days';L.marks.push([last,t]);}}
  whole();}
function whole(){k=Math.min(W/L.W,H/L.H);ox=(W-L.W*k)/2;oy=(H-L.H*k)/2;view();names();}
const base=()=>Math.min(W/L.W,H/L.H);
// past a few hundred dots each size is a cost, so while the picture moves only the chosen ones keep theirs
// in every frame and the faded ones in every eighth
const big=N.length>600;let beat=0,own=[];if(big)V.classList.add('big');
function size(){const set=(o)=>{o.style.setProperty('--i',1/k);o.style.setProperty('--m',Math.min(1.25,Math.max(.72,Math.sqrt(k)))*(one?1.15:1)/k);};
  if(big&&tw&&hot&&++beat%8){own=[...hot].map(i=>N[i].o);own.forEach(set);return;}own.forEach(o=>o.removeAttribute('style'));own=[];set(V);}
function view(){g.setAttribute('transform','matrix('+k+' 0 0 '+k+' '+ox+' '+oy+')');size();V.classList.toggle('in',k>base()*1.05);const z=$('#zout');if(z){$('#zout').disabled=k<=base()*1.01;$('#zall').disabled=k<=base()*1.01&&sel<0;}}
const when=$('.when');
function names(hold,keep){ // a name shows where it has room; the names that matter most choose first
  const ms=Math.min(1.25,Math.max(.72,Math.sqrt(k)));const rows=new Map(),put=(b)=>{for(let y=Math.floor(b[1]/16);y<=Math.floor(b[3]/16);y++){let a=rows.get(y);if(!a)rows.set(y,a=[]);a.push(b);}},clash=(b,own,over)=>{for(let y=Math.floor(b[1]/16);y<=Math.floor(b[3]/16);y++){const a=rows.get(y);if(a)for(const c of a)if(c[4]!==own&&!(over&&c[5])&&b[0]<c[2]&&b[2]>c[0]&&b[1]<c[3]&&b[3]>c[1])return true;}return false;};
  const on=[];N.forEach((n,i)=>{if(n.d>day)return;n.sx=n.x*k+ox;n.sy=n.y*k+oy;if(n.sx<-20||n.sy<-20||n.sx>W+20||n.sy>H+20){n.want=0;return;}const r=n.k==='c'?1:n.r*ms-1;if(n.k!=='c')put([n.sx-r,n.sy-r,n.sx+r,n.sy+r,i,n.no||n.k==='y'?0:1]);if(n.t)on.push(i);});
  if(getComputedStyle(when).position==='absolute')put([8,H-64,204,H,-1]);L.weeks.forEach(w=>{if(w.i>day)return;if(W<620&&w.i>0&&w.y<40&&w.x<L.cx)return;const x=w.x*k+ox,y=w.y*k+oy;put([w.s>0?x:w.s<0?x-42:x-21,y-7,w.s>0?x+42:w.s<0?x:x+21,y+7,-1]);});if(!one&&day===last)put([L.cx*k+ox-104,6,L.cx*k+ox-6,20,-1]);
  const rank=(i)=>{const n=N[i];return (hot&&hot.has(i)?-9:0)+(n.k==='y'?0:n.no?1:n.ask?2:n.sp?3:n.k==='p'&&n.d>=newFrom[day]?4:n.k==='f'&&near[i].length>1?5:n.ld?6:n.k==='p'?7:8);};
  on.sort((a,b)=>rank(a)-rank(b)||N[a].d-N[b].d);const h=one?9:6.6;
  for(const i of on){const n=N[i],w=wid[i],r=(n.no||D.next===i?11:n.r+(n.k==='p'&&!one&&n.d>=newFrom[day]?3.4:0))*ms+3.5;const at=[[n.s>0?r:-r-w,0,n.s>0?'start':'end',n.s*r],[n.s>0?-r-w:r,0,n.s>0?'end':'start',-n.s*r],[-w/2,r+h+1,'middle',0],[-w/2,-r-h-1,'middle',0]];let ok=false;if((hold||keep)&&n.shown){const q=at.findIndex(a=>a[2]+Math.sign(a[1])===n.at);if(q>0)at.unshift(at.splice(q,1)[0]);}
    if(n.k==='y')at.unshift(at[3]);else if(n.k==='f'&&onway.has(i))at.unshift(at[2],at[3]);
    for(let pass=0;pass<(rank(i)<=2?2:1)&&!ok;pass++)for(const [dx,dy,an,tx] of at){const b=[n.sx+dx-1,n.sy+dy-h,n.sx+dx+w+1,n.sy+dy+h,i];if(b[0]<2||b[2]>W-2||b[1]<0||b[3]>H||clash(b,i,pass))continue;const t=n.t.firstChild;t.setAttribute('x',tx);t.setAttribute('y',dy+4);t.setAttribute('text-anchor',an);n.at=an+Math.sign(dy);put(b);ok=true;break;}
    n.want=ok;}
  if(!hold)show(1);
}
function show(come){N.forEach(n=>{if(!n.t||n.d>day)return;n.shown=!!n.want&&(!!come||!!n.shown);n.t.classList.toggle('show',n.shown);});}
function setDay(d){day=d;const f=newFrom[d];let p=0,c=0,a=0;L.marks.forEach(([i,o])=>o.classList.toggle('off',i>d));N.forEach(n=>{n.o.classList.toggle('off',n.d>d);n.o.classList.toggle('new',!one&&n.d<=d&&n.d>=f&&n.k!=='y');if(n.d<=d){n.k==='p'?p++:n.k==='f'?c++:n.k==='c'?a++:0;}});
  E.forEach(e=>{e.o.classList.toggle('off',e.d>d);});if(sector){const u=L.sector[f][0],v=L.sector[d][1];let q='M'+L.cx+' '+L.cy;for(let i=0;i<=40;i++){const t=u+(v-u)*i/40;q+='L'+(L.cx+L.rx*2*Math.cos(t)).toFixed(1)+' '+(L.cy+L.ry*2*Math.sin(t)).toFixed(1);}sector.setAttribute('d',q+'Z');}
  $('.when b').textContent=say(D.days[d],1);$('.when span').textContent=many(p,'person','people')+', '+many(c,'company','companies');
  document.querySelectorAll('.bar').forEach((b,i)=>{b.classList.toggle('past',i<=d);b.classList.toggle('week7',!one&&i<=d&&i>=f);});const s=$('#day');if(s){s.value=d;s.setAttribute('aria-valuetext',say(D.days[d],1)+', '+p+' people');}names();}
// one person or company chosen
const way=(i)=>{const w=D.intro.find(x=>x.lead===i);return w?w.way:null;};
function mark(i){hot=null;E.forEach(e=>e.o.classList.remove('hot'));N.forEach(n=>n.o.classList.remove('hot'));V.classList.toggle('dim',i>=0);if(i<0)return;hot=new Set([i]);const w=way(i);const es=new Set(near[i]);if(w){w.forEach(j=>hot.add(j));E.forEach((e,j)=>{if(hot.has(e.a)&&hot.has(e.b))es.add(j);});}
  es.forEach(j=>{const e=E[j];e.o.classList.add('hot');hot.add(e.a);hot.add(e.b);});[...hot].forEach(j=>{if(N[j].k==='c')near[j].forEach(q=>{const e=E[q];if(e.t==='call'){e.o.classList.add('hot');hot.add(e.a);hot.add(e.b);}});});hot.forEach(j=>N[j].o.classList.add('hot'));}
const card=$('.card');const esc=(s)=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');const btn=(i)=>'<button class="link" data-go="'+i+'">'+esc(N[i].n)+'</button>';
const and=(a)=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const many=(n,x,y)=>n+' '+(n===1?x:y);
// a day in the card has its year where that is not this year
const on=(i)=>say(D.days[i],D.days[i].slice(0,4)!==D.days[D.days.length-1].slice(0,4));
function fill(i){const n=N[i];let h='<button class="x" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button><h3>'+esc(n.n)+'</h3>';
  if(n.k==='y')h+='<p>'+(D.calls?many(D.calls,'call','calls')+' with '+many(D.spoke,'person','people')+' so far.':'No calls yet.')+'</p>';
  else if(n.k==='f'){const m=near[i].map(j=>E[j].a===i?E[j].b:E[j].a).sort((a,b)=>N[a].n<N[b].n?-1:1);h+='<p>Company. Joined '+on(n.d)+'.</p>'+(m.length?'<h4>People you know of here</h4>':'')+m.slice(0,6).map(j=>'<div>'+btn(j)+'</div>').join('');}
  else{h+='<p>'+(n.ev?esc(n.ev)+'.<br>':'')+(n.co?esc((n.pt?n.pt+', ':'')+n.co)+'.':'Company not known yet.')+'</p>';
    h+='<h4>Calls</h4><p>'+(n.cl?D.met+and(n.cl.map(on))+'.':n.nb?n.nb.map(([b,d])=>(b===null?'Named on the call on ':esc(N[b].n)+' named them on ')+on(d)+'.').join(' '):n.st||'None yet.')+'</p>';
    if(!n.sp&&!n.stop)h+='<h4>Who can introduce you</h4>'+(n.kn?'<p>'+esc(n.kn)+'</p>':n.in?n.in.map(([a,y])=>btn(a)+'<p>'+esc(y)+'</p>').join(''):D.large?'<p>Ask Milan who can introduce you.</p>':'<p>No one yet. Ask about '+esc(n.co||n.n)+' on your next calls.</p>');}
  card.innerHTML=h;}
let turn=0,full=-1;const slow=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--semantic-motion-duration-slow'))||320;
// the part of the picture that can be seen in the window
const seen=()=>{const r=S.getBoundingClientRect(),a=Math.max(0,-r.top),b=Math.min(H,innerHeight-r.top);return b-a<Math.min(H,innerHeight)*.6?[0,Math.min(H,innerHeight)]:[a,b];};
// the card steps aside while the picture moves, and comes back beside its dot when it stands still
const aside=()=>card.classList.add('away'),stand=(i)=>{if(full!==i){fill(i);full=i;card.scrollTop=0;}card.hidden=false;spot();};
const after=()=>{names(0,1);if(sel>=0){stand(sel);requestAnimationFrame(()=>card.classList.remove('away'));}};
const halt=()=>{if(!tw)return;cancelAnimationFrame(tw);tw=0;turn++;size();V.classList.remove('moving');clearTimeout(V._t);V._t=setTimeout(after,140);};
// closed, a card gives the focus back to the button that opened it
let from=null;const shut=(or)=>{const b=from||or;choose(-1);if(b)b.focus();};
function choose(i,zoom,focus){if(focus!==true)from=focus||null;sel=i;const my=++turn;clearTimeout(V._t);if(i>=0&&zoom)V.classList.add('moving');mark(i);document.querySelectorAll('.intro').forEach(x=>x.classList.toggle('on',+x.dataset.lead===i&&i>=0));if(i<0){card.hidden=true;full=-1;names();view();return;}if(N[i].d>day){stop();setDay(last);}
  // where the move ends is known before it starts, so the card and the names wait there and nothing leaps
  let to=[k,ox,oy];if(zoom){const [v0,v1]=seen(),w=way(i)||[i,...near[i].map(j=>E[j].a===i?E[j].b:E[j].a)];const X=w.map(j=>N[j].x),Y=w.map(j=>N[j].y);const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);const pad=W<620?70:170;const z=Math.min(base()*2.6,Math.max(base(),Math.min((W-pad*2)/Math.max(60,x1-x0),(v1-v0-130)/Math.max(60,y1-y0))));to=[z,W/2-(x0+x1)/2*z,(v0+v1)/2-(y0+y1)/2*z];}
  const at=(p,f)=>{const o=[k,ox,oy];[k,ox,oy]=p;f();[k,ox,oy]=o;};let put=0;
  const place=()=>{if(my!==turn||put)return;put=1;at(to,()=>stand(i));if(focus)card.focus({preventScroll:true});};
  const come=()=>{if(my!==turn)return;place();requestAnimationFrame(()=>{if(my===turn)card.classList.remove('away');});};
  at(to,()=>names(1));show(0);const wait=!card.hidden;aside();if(wait)setTimeout(place,130);else place();
  if(zoom)glide(...to,()=>show(1),come);else setTimeout(()=>{if(my===turn){show(1);come();}},140);}
function spot(){if(getComputedStyle(card).position!=='absolute')return;const [v0,v1]=seen(),n=N[sel];const x=n.x*k+ox,y=n.y*k+oy,cw=card.offsetWidth,ch=card.offsetHeight;
  // sit where it hides the fewest of the names being looked at
  const pts=[...hot].map(j=>[N[j].x*k+ox,N[j].y*k+oy,wid[j]||0,N[j].s]);const way=[];E.forEach(e=>{if(!e.o.classList.contains('hot'))return;const a=N[e.a],b=N[e.b];for(let i=1;i<14;i++)way.push([(a.x+(b.x-a.x)*i/14)*k+ox,(a.y+(b.y-a.y)*i/14)*k+oy]);});let best=null,bs=1e9;for(const [cx,cy] of [[x+24,y-ch/2],[x-cw-24,y-ch/2],[x+24,y+24],[x-cw-24,y+24],[x+24,y-ch-24],[x-cw-24,y-ch-24],[8,v0+8],[W-cw-8,v0+8],[8,v1-ch-8],[W-cw-8,v1-ch-8],[W/2-cw/2,v1-ch-8],[W/2-cw/2,v0+8]]){const l=Math.max(8,Math.min(W-cw-8,cx)),t=Math.max(v0+8,Math.min(v1-ch-8,cy));let s=Math.hypot(l+cw/2-x,t+ch/2-y)/400;for(const p of pts){const a=p[3]>0?p[0]-10:p[0]-p[2]-10,b=p[3]>0?p[0]+p[2]+10:p[0]+10;if(a<l+cw&&b>l&&p[1]+10>t&&p[1]-10<t+ch)s+=1;}for(const q of way)if(q[0]>l&&q[0]<l+cw&&q[1]>t&&q[1]<t+ch)s+=.3;if(l<210&&t+ch>H-64)s+=2;if(s<bs){bs=s;best=[l,t];}}
  card.style.left=best[0]+'px';card.style.top=best[1]+'px';}
const calm=matchMedia('(prefers-reduced-motion: reduce)');
// one even move: the picture draws back a little as it crosses, then comes closer (van Wijk and Nuij, 2003)
function flight(a,b){const r=1.25,[x0,y0,w0]=a,[x1,y1,w1]=b,dx=x1-x0,dy=y1-y0,d2=dx*dx+dy*dy;
  if(d2<1e-4*w0*w0){const s=Math.log(w1/w0)/r;return {s:Math.abs(s),at:q=>[x0+dx*q,y0+dy*q,w0*Math.exp(r*q*s)]};}
  const d=Math.sqrt(d2),r2=r*r,b0=(w1*w1-w0*w0+r2*r2*d2)/(2*w0*r2*d),b1=(w1*w1-w0*w0-r2*r2*d2)/(2*w1*r2*d),r0=-Math.asinh(b0),r1=-Math.asinh(b1),s=(r1-r0)/r,c=Math.cosh(r0);
  return {s:Math.abs(s),at:q=>{const v=r*q*s+r0,u=w0/(r2*d)*(c*Math.tanh(v)-Math.sinh(r0));return [x0+u*dx,y0+u*dy,w0*c/Math.cosh(v)];}};}
function glide(z,x,y,done,near){cancelAnimationFrame(tw);V.classList.add('moving');const end=()=>{tw=0;V.classList.remove('moving');k=z;ox=x;oy=y;view();near&&near();near=0;done?done():names();};
  const mid=(k,ox,oy)=>[(W/2-ox)/k,(H/2-oy)/k,W/k],f=flight(mid(k,ox,oy),mid(z,x,y));if(calm.matches||f.s<.004)return end();
  // a slow start and a slow stop; a late picture never makes a leap, the move only takes a moment longer
  const ms=slow*Math.min(2.6,1.3+f.s*.8);let u=0,t0=0;tw=requestAnimationFrame(function go(t){if(t0)u+=Math.min(48,t-t0)/ms;t0=t;if(u>=1)return end();
    const [cx,cy,w]=f.at((1-Math.cos(Math.PI*u))/2);k=W/w;ox=W/2-cx*k;oy=H/2-cy*k;view();if(near&&u>.62){near();near=0;}tw=requestAnimationFrame(go);});}
function zoom(f,cx,cy){aside();cx=cx??W/2;cy=cy??H/2;const z=Math.max(base(),Math.min(base()*6,k*f));if(z<=base()*1.001)return glide(base(),(W-L.W*base())/2,(H-L.H*base())/2,after);glide(z,cx-(cx-ox)*z/k,cy-(cy-oy)*z/k,after);}
$('#zin').onclick=()=>zoom(1.6);$('#zout').onclick=()=>zoom(1/1.6);$('#zall').onclick=()=>{choose(-1);glide(base(),(W-L.W*base())/2,(H-L.H*base())/2,after);};
// pointer: the nearest dot within reach, so nobody has to hit a small mark
const pick=(x,y,r)=>{let b=-1,bd=r*r;N.forEach((n,i)=>{if(n.d>day||n.k==='c')return;const dx=n.x*k+ox-x,dy=n.y*k+oy-y;let q=dx*dx+dy*dy;if(n.shown){const l=n.s>0?-dx:dx;if(Math.abs(dy)<8&&l>0&&l<wid[i]+8)q=Math.min(q,20);}if(q<bd){bd=q;b=i;}});return b;};
const xy=(e)=>{const r=V.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};let down=null;const tip=$('.tip');
V.addEventListener('pointerdown',e=>{halt();const p=xy(e);down={p,ox,oy,moved:false};});
V.addEventListener('pointermove',e=>{const p=xy(e);if(down&&(e.buttons&1)){const dx=p[0]-down.p[0],dy=p[1]-down.p[1];if(!down.moved&&Math.hypot(dx,dy)>5){down.moved=true;clearTimeout(V._t);aside();try{V.setPointerCapture(e.pointerId);}catch(_){}V.classList.add('drag');}if(down.moved&&k>base()*1.02){ox=down.ox+dx;oy=down.oy+dy;view();}return;}
  if(e.pointerType==='touch')return;const i=pick(p[0],p[1],14);V.classList.toggle('hit',i>=0);if(i===hover)return;hover=i;if(sel<0)mark(i);if(i>=0&&!N[i].shown){tip.textContent=N[i].n;tip.hidden=false;const x=N[i].x*k+ox,y=N[i].y*k+oy;tip.style.top=Math.max(2,y-38)+'px';tip.style.left=Math.max(4,Math.min(W-tip.offsetWidth-4,x-tip.offsetWidth/2))+'px';}else tip.hidden=true;});
V.addEventListener('pointerup',e=>{const d=down;down=null;V.classList.remove('drag');if(!d)return;if(d.moved){after();return;}const p=xy(e);choose(pick(p[0],p[1],e.pointerType==='touch'?24:14),false);});V.addEventListener('pointercancel',()=>{const d=down;down=null;V.classList.remove('drag');if(d&&d.moved)after();});
V.addEventListener('pointerleave',()=>{hover=-1;tip.hidden=true;if(sel<0)mark(-1);});
V.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();halt();aside();const p=xy(e),z=Math.max(base(),Math.min(base()*6,k*Math.exp(-e.deltaY*.01)));ox=p[0]-(p[0]-ox)*z/k;oy=p[1]-(p[1]-oy)*z/k;k=z;view();clearTimeout(V._t);V._t=setTimeout(after,140);},{passive:false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sel>=0)shut();});
document.addEventListener('click',e=>{const s=e.target.closest('[data-see]');if(s){const i=+s.dataset.see;const r=S.getBoundingClientRect();if(Math.min(innerHeight,r.bottom)-Math.max(0,r.top)<Math.min(H,innerHeight)*.6)$('.picture').scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'});choose(i,true,s);return;}const t=e.target.closest('[data-go]');if(t){choose(+t.dataset.go,true,true);return;}if(e.target.closest('.card .x'))shut($('#find'));});
const find=$('#find');const go=()=>{const q=find.value.trim().toLowerCase();if(!q)return;const i=N.findIndex(n=>n.k!=='c'&&n.n.toLowerCase()===q);find.setAttribute('aria-invalid','false');$('#none').hidden=true;if(i>=0){choose(i,true);return true;}return false;};
find.addEventListener('input',go);find.addEventListener('keydown',e=>{if(e.key==='Enter'&&!go()){const q=find.value.trim().toLowerCase(),i=N.findIndex(n=>n.k!=='c'&&n.n.toLowerCase().includes(q));if(q&&i>=0)choose(i,true);else if(q){$('#none').hidden=false;$('#none').textContent='No one called '+find.value.trim()+' yet.';}}});
// how it grew
const pb=$('.play');const icon=(p)=>p?'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 3h3.5v12H4zM10.5 3H14v12h-3.5z"/></svg>Pause':'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M5 2.5l10 6.5-10 6.5z"/></svg>Watch it grow';
function stop(){clearTimeout(playing);playing=0;if(pb)pb.innerHTML=icon(0);}
if(!one){pb.innerHTML=icon(0);pb.onclick=()=>{if(playing){stop();return;}choose(-1);whole();let d=day>=last?0:day+1;pb.innerHTML=icon(1);(function f(){setDay(d);if(d>=last){stop();return;}d++;playing=setTimeout(f,Math.max(90,Math.min(420,9000/D.days.length)));})();};$('#day').addEventListener('input',e=>{stop();setDay(+e.target.value);});}
measure();place();setDay(last);D.intro.forEach(w=>{const s=new Set(w.way);E.forEach(e=>{if(s.has(e.a)&&s.has(e.b)&&e.t!=='family')e.o.classList.add('way');});});
document.fonts.ready.then(()=>{measure();names();});let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{place();setDay(day);if(sel>=0)spot();},80);});
})();
