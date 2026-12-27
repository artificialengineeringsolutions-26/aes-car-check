/* Draws the repair calculator, "My auction cars", the mechanics and the ended auctions on the home page.
   The sums, the report reader and the saving are in repair.js. Nothing typed here leaves the device. */
window.BelyaRepairUI=(()=>{
const R=window.BelyaRepair;if(!R||!$('fvBox'))return null;document.querySelectorAll('.needbr').forEach(e=>e.classList.remove('hide'));
const W={read:AUCD.read,...AUCD.when},now=()=>Date.now(),keyOf=a=>a.src+':'+a.id,LIST=new Map(AUC.map(a=>[keyOf(a),a]));
const first=R.load();let D=first.d,canSave=first.ok,OPEN='',MSG=null,CALM='',FINE=[],INFO=[],SKIPPED=null,EDIT='',DRAFT=null;
if(first.bad)MSG={t:()=>L().fvBadSt};
const E=zEl,ar=()=>S.lang==='ar',nm=x=>ar()?x.ar||x.en:x.en||x.ar,car=a=>a.y+' '+a.mk+' '+a.md+(a.b?' '+a.b:'');
const B=(cl,tx,fn)=>{const b=E('button',cl,tx);b.type='button';b.addEventListener('click',fn);return b};
const A=(cl,tx,h)=>{const a=E('a',cl,tx);a.href=h;a.target='_blank';a.rel='noopener noreferrer';return a};
/* Before anything is saved, what another tab saved since is brought in, so that neither tab writes over the other. */
let LAST=null,PEND=false;try{LAST=localStorage.getItem(R.KEY)}catch(_){}
function absorb(){const had=Object.entries(D.fav);const done=pull();if(done){const off=had.filter(([k])=>!D.fav[k]).map(([,r])=>car(r.a)).join(', ');if(off)MSG={t:()=>L().fvOffTab.replace('{c}',off)}}return done}
function pull(){let raw=null;try{raw=localStorage.getItem(R.KEY)}catch(_){return false}if(!raw||raw===LAST)return false;const read=s=>{try{return R.clean(JSON.parse(s))}catch(_){return null}},t=read(raw);if(!t)return false;R.join(D,read(LAST||'{}'),t);LAST=raw;return true}
const store=()=>{if(absorb()&&OPEN){PEND=true;tellTab()}canSave=R.save(D);if(canSave)LAST=R.pack(D);const n=$('fvNo');if(n)n.classList.toggle('hide',canSave);const m=$('rcNo');if(m)m.classList.toggle('hide',canSave)};
const touch=r=>{r.t=now();store()};
const bne=(ms,o)=>new Date(ms).toLocaleString(ar()?'ar-EG':'en-AU',{timeZone:'Australia/Brisbane',...o}),dayT=ms=>bne(ms,{weekday:'short',day:'numeric',month:'short',year:'numeric'}),timeT=ms=>dayT(ms)+(ar()?'، ':', ')+bne(ms,{hour:'numeric',minute:'2-digit'});
/* in Arabic the figures keep their own left-to-right order */
const range=(x,l)=>{const t=range0(x,l);return ar()&&/\$/.test(t)&&!/[\u0621-\u064a]/.test(t)?'\u2066'+t+'\u2069':t};
const range0=(x,l)=>x.hi<=0&&x.open?l.rcNoTot:Math.round(x.lo)===Math.round(x.hi)?(x.open?l.rcFromX.replace('{a}',money(x.lo)):money(x.lo)):money(x.lo)+' \u2013 '+money(x.hi)+(x.open?'+':'');
const look=id=>R.find(id,D.own),nameOf=l=>{const f=look(l.f);return f?nm(f):l.txt[0]||l.f};

/* ---------- the cars kept ---------- */
/* a new car is put through the same cleaning as a saved one, so that both have the same fields: the two-tab comparison depends on it */
const fresh0=a=>({a:R.cleanCar(a),t:now(),st:'watch',note:'',end:'',keep:false,seen:null,gone:false,rate:null,mech:'',rep:'',over:false,left:[],skips:{},done:[],lines:R.seed(a,D.own)});
const fresh=a=>{const o=fresh0(a);return R.clean({fav:{x:o}}).fav[keyOf(a)]||o};
const keepCar=a=>{const k=keyOf(a);if(!D.fav[k]){D.fav[k]=fresh(a);touch(D.fav[k])}return D.fav[k]};
function sync(){let ch=false;for(const k in D.fav){const r=D.fav[k],a=LIST.get(k);if(a){const c=R.cleanCar(a);if(JSON.stringify(c)!==JSON.stringify(r.a)){r.a=c;ch=true}}if(r.gone!==!a){r.gone=!a;ch=true}}
  const s=R.sweep(D,W,now());if(s.cleared.length){const t=s.cleared.map(r=>car(r.a)).join(', ');MSG={t:()=>L().fvCleared.replace('{c}',t)};if(OPEN&&!D.fav[OPEN])OPEN=''}if(ch||s.ch)store()}
function drop(k){const r=D.fav[k];if(!r)return;delete D.fav[k];store();if(OPEN===k){OPEN='';drawCalc()}MSG={t:()=>L().fvRem.replace('{c}',car(r.a)),undo:()=>{/* another tab may have kept the car and gone on typing: then its copy is the newer one and stays */absorb();if(!D.fav[k]||D.fav[k].t<r.t)D.fav[k]=r;MSG=null;store();drawFav();aucRender()}};drawFav();aucRender()}
const typedEnd=a=>{const r=D.fav[keyOf(a)];return r?r.end:''};
const whenOf=a=>R.when(a,W,typedEnd(a));
function whenLine(a,l,rec){const w=R.when(a,W,rec?rec.end:typedEnd(a)),n=now();
  if(R.ended(w,n))return[l.auEnded.replace('{d}',w.kind==='live'?dayT(w.at):timeT(w.at)),1];if(w.typed)return[l.auTyped.replace('{d}',timeT(w.at)),0];
  if(R.started(w,n)&&w.kind==='start')return[(w.day?l.auStartDay:l.auStarted).replace('{d}',w.day?dayT(w.at):timeT(w.at)),1];
  return[(w.kind==='none'&&a.src!=='pk'?l.auNoDate:aucWhen(a,l))+(w.end===null?'. '+l.auOpenEnd:''),0]}

/* ---------- hooks used by the auction list in index.html ---------- */
const overOf=a=>D.over[keyOf(a)]===(a.st||'-');
function setOver(a,on){const k=keyOf(a),r=D.fav[k];if(on)D.over[k]=a.st||'-';else delete D.over[k];if(r){r.over=on;touch(r);sync()}store();drawFav();if(OPEN===k)drawCalc();aucRender()}
const listed=a=>{const w=whenOf(a),n=now();return!overOf(a)&&!R.ended(w,n)&&!($('auOp').checked&&w.kind==='start'&&R.started(w,n))};
const endedN=()=>AUC.filter(a=>R.ended(whenOf(a),now())).length;
function notes(l,shown){const d=R.parseBne(W.read),n=Math.floor((R.bneDay(now())-d)/864e5),e=endedN();$('auEnd').textContent=[(n>0?l.auReadOn:l.auReadOn0).replace('{d}',dayT(d)).replace('{n}',fmt(n)),e?l.auEndN.replace('{n}',fmt(e)):'',autoPr&&!$('auPr').checked?l.auNoPr:'',shown?'':l.auNone].filter(Boolean).join(' ');const o=AUC.filter(overOf);if(o.length)$('auEnd').append(' '+l.auMarkN.replace('{n}',fmt(o.length))+' ',B('rlk',l.auMarkBack,()=>{o.forEach(a=>{const r=D.fav[keyOf(a)];delete D.over[keyOf(a)];if(r)r.over=false});sync();store();drawFav();aucRender()}))}
function star(a,l){const on=!!D.fav[keyOf(a)],b=B('austar',on?'\u2605':'\u2606',()=>{const k=keyOf(a);if(D.fav[k])drop(k);else{keepCar(a);MSG=null;drawFav();aucRender()}const z=[...document.querySelectorAll('.austar')].find(x=>x.dataset.k===k);if(z)z.focus({preventScroll:true})});b.dataset.k=keyOf(a);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',(on?l.fvUn:l.fvStar)+': '+car(a));b.title=on?l.fvUn:l.fvStar;return b}
function card(a,c,pic,l){const[t,strong]=whenLine(a,l);c.append(E('p','sub'+(strong?' end':''),t));if(whenOf(a).end===null){const b=B('rlk',l.auMark,()=>setOver(a,true));b.title=l.auMarkT;b.setAttribute('aria-label',l.auMark+': '+car(a)+'. '+l.auMarkT);c.append(b)}c.append(star(a,l))}
const button=(a,l)=>B('btn ghost rc',l.fvCalc,()=>{keepCar(a);aucRender();open(keyOf(a))});
/* "Only cars with a price" is ticked at the start. When every priced car has ended it would leave an empty list, so it is taken off. */
let autoPr=false;function pricedLeft(){if($('auPr').checked&&!AUC.some(a=>a.p>0&&!R.ended(whenOf(a),now()))){$('auPr').checked=false;autoPr=true}}

/* ---------- small form pieces ---------- */
let fid=0;const lab=(t,i)=>{const x=E('label');x.append(E('span','',t),i);return x};
const box=(v,o={})=>{const i=E('input');i.id='rq'+(++fid);i.autocomplete='off';if(o.num)i.inputMode='decimal';if(o.ph)i.placeholder=o.ph;if(o.max)i.maxLength=o.max;i.value=v??'';return i};
const short=n=>String(+n.toFixed(2));
/* a number box. get/set: the typed number or null. guide(): the figure used when nothing is typed, or null. The box, the words under it and the
   sums always agree (the rule is in repair.js): an empty box is filled again with the guide figure as soon as it is left. */
function numF(label,o){
  const l=L(),i=box('',{num:1,ph:o.ph?undefined:l.bxNoS}),h=E('small','bx'),w=lab(label,i),top=o.top||1e6,min=o.min||0;w.append(h);let bad=false;
  const g=()=>o.guide?o.guide():null,sync=()=>{const v=o.get(),d=g(),on=document.activeElement===i;
    if(!bad&&!on)i.value=v!==null?String(v):d!==null?short(d):'';if(o.ph)i.placeholder=o.ph();
    const fall=d!==null?l.bxFall.replace('{g}',(o.gl||l.bxG)+' '+short(d)):l.bxFall.replace('{g}',o.ph?o.ph():l.bxNoS);
    h.textContent=bad?(o.int?l.bxBadI:l.bxBad).replace('{a}',fmt(min)).replace('{b}',fmt(top))+' '+fall:v!==null?(o.note?o.note(v):''):d!==null?(i.value.trim()?o.gl||l.bxG:l.bxG2.replace('{g}',(o.gl||l.bxG)+' '+short(d))):'';
    h.classList.toggle('bad',bad);i.setAttribute('aria-invalid',bad)};
  i.addEventListener('input',()=>{const t=i.value.trim(),n=t?R.num(t,top):null;bad=!!t&&(n===null||n<min||!!o.int&&n%1!==0);o.set(bad?null:n);sync();o.after()});
  i.addEventListener('blur',()=>sync());if(!o.free)refresh.push(sync);sync();return w}
const area=(v,set,cl)=>{const t=E('textarea',cl||'');t.id='rq'+(++fid);t.value=v||'';if(set)t.addEventListener('input',()=>set(t.value));return t};
const sel=(opts,v,fn)=>{const s=E('select');s.id='rq'+(++fid);opts.forEach(([a,b])=>{const o=E('option','',b);o.value=a;s.append(o)});s.value=v;if(fn)s.addEventListener('change',()=>fn(s.value));return s};
const faultOpts=l=>[['',l.rcPick],...D.own.concat(R.F).map(f=>[f.id,nm(f)]).sort((a,b)=>a[1].localeCompare(b[1],S.lang))];
const copy=async(t,m)=>{const l=L();try{await navigator.clipboard.writeText(t.value);m.textContent=l.zqD}catch(_){t.focus();t.select();m.textContent=l.zqX}};
const web=q=>'https://www.google.com/search?q='+encodeURIComponent(q);
const maps=s=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('mechanic near '+(s.trim()||'Brisbane')+' Australia');

/* ---------- the calculator ---------- */
const rec=()=>D.fav[OPEN]||null;
function open(k){OPEN=k;CALM='';FINE=[];INFO=[];SKIPPED=null;drawCalc();drawFav();const h=$('rcH');if(h){h.focus({preventScroll:true});$('rcBox').scrollIntoView({block:'start',behavior:'smooth'})}}
const sums=r=>({nw:R.total(r.lines,D.own,r.a,r.rate,'nw'),wr:R.total(r.lines,D.own,r.a,r.rate,'wr')});
const pair=(a,b,l,n)=>{const d=E('div','rsum'+(n||''));[[l.rcNew,a],[l.rcWr,b]].forEach(([t,x])=>{const c=E('div');c.append(E('span','',t),E('b',x?'':'no',x?range(x,l):l.rcNoWr));d.append(c)});return d};
const tellTab=()=>{const m=$('rcM');if(m)m.textContent=L().fvOther};
let refresh=[];const update=()=>{const r=rec();if(!r)return;touch(r);refresh.forEach(f=>f());favSoon()};
/* after typing in the calculator only the cards are drawn again, never the forms below them: a redraw there could swallow a tap */
let favT=0;const favSoon=()=>{clearTimeout(favT);favT=setTimeout(()=>{const o=$('fvCards');if(o)o.replaceWith(cards(L()))},250)};
/* where: what to put the keyboard on after the page is drawn again, so that a list can be worked through without the mouse */
const again=where=>{const y=scrollY;touch(rec());drawCalc();scrollTo({top:y,behavior:'instant'});drawFav();const e=where&&where();if(e)e.focus({preventScroll:true})};
const nextRow=i=>()=>{const a=document.querySelectorAll('#rcLeft select');return a.length?a[Math.min(i,a.length-1)]:$('rcM2')||$('rcRead')};
function lineCard(r,x,l){
  const f=look(x.f),c=E('article','rl');c.dataset.f=x.f;const h=E('h4','',nameOf(x)),v=E('span','vg',l.rcVague);h.append(v);c.append(h);if(x.txt.length)c.append(E('p','note',l.rcSays+' '+x.txt.join(' / ')));
  const g1=E('div','rg'),own=()=>x.parts||(x.parts=R.rawParts(x,f)),after=update;
  if(f&&f.per)g1.append(numF(l.rcQty,{top:99,min:1,int:1,get:()=>x.nt||null,set:n=>{x.nt=n},guide:()=>x.n,gl:l.bxRep,after}));
  const hs=(k,t)=>numF(l.rcH+' ('+t+')',{top:500,get:()=>x.h?x.h[k]:null,set:n=>{const w=x.h?x.h.slice():[null,null];w[k]=n;x.h=w[0]===null&&w[1]===null?null:w},guide:()=>R.hoursGuide(x,f)[k],after});
  g1.append(hs(0,l.rcHl),hs(1,l.rcHm),numF(l.rcQt,{get:()=>x.qt,set:n=>{x.qt=n},ph:()=>r.rate!==null?l.bxHr:l.bxNoS,after}));const sw=E('p','note');c.append(g1,sw);
  R.partsOf(x,f).forEach((p,i)=>{const w=E('div','rp'),g=E('div','rg'),n0=nm(p),cur=()=>R.rawParts(x,f)[i]||p;
    g.append(lab(l.rcP,(()=>{const b=box(n0,{ph:l.rcPnm,max:80});b.addEventListener('input',()=>{const q=own()[i];q.en=q.ar=R.tidy(b.value);update()});return b})()),
      numF(l.rcPq,{top:99,get:()=>cur().q,set:n=>{own()[i].q=n},guide:()=>R.partGuide(cur(),x,f),note:n=>n===0?l.bxZero:'',after}),
      numF(l.rcPn,{get:()=>cur().nw,set:n=>{own()[i].nw=n},after}),
      numF(l.rcPw,{get:()=>cur().wr,set:n=>{own()[i].wr=n},ph:()=>cur().nw!==null?l.bxNew:l.bxNoS,after}));
    const s=E('div','rs'),q=t=>web([r.a.y,r.a.mk,r.a.md,r.a.b,cur().en,t,'Australia'].filter(Boolean).join(' ')),a1=A('',l.rcSn+' \u2197',q('new price')),a2=A('',l.rcSw+' \u2197',q('used wrecker'));[[a1,'new price'],[a2,'used wrecker']].forEach(([e,t])=>e.addEventListener('click',()=>{e.href=q(t)}));
    const del=B('',l.rcPx,()=>{own().splice(i,1);again()});del.setAttribute('aria-label',l.rcPx+': '+n0);s.append(a1,a2,del);w.append(g,s);c.append(w)});
  if(!R.partsOf(x,f).length)c.append(E('p','note',l.rcNoP));
  const ck=E('label','ck'),cb=E('input');cb.type='checkbox';cb.checked=R.isVague(x,f);cb.addEventListener('change',()=>{x.vg=cb.checked;update()});ck.append(cb,E('span','',l.rcVagueL));c.append(ck);
  const out=E('div'),gn=E('p','note'),fill=()=>{const a=R.cost(x,f,r.a,r.rate,'nw'),b=R.cost(x,f,r.a,r.rate,'wr'),g=R.guide(x,f,r.a),z=x.h||[],hg=R.hoursGuide(x,f);sw.textContent=(z[0]??hg[0])>(z[1]??hg[1])?l.bxSwap:'';sw.classList.toggle('hide',!sw.textContent);v.classList.toggle('hide',!a.vg);out.innerHTML='';const p=pair(a,R.partsOf(x,f).some(z=>z.q>0&&z.wr!==null)?b:null,l);out.append(p,E('p','note est',l.rqOne),E('p','note',l['rcU_'+a.st]+(a.st==='guide'&&(a.any||r.rate!==null)?'. '+l.rcNeed:'')));
    gn.innerHTML='';gn.append(g?(g.rep?l.rcGrep:g.body?l.rcGbody:l.rcG).replace('{r}',range(g,l))+(g.gen?' '+l.rcGg:'')+'. '+l.rcSrc+' ':l.rcG0);
    if(g){const S=g.rep?[l.rcSrcRep]:g.body?[l.rcSrcMh]:g.src;S.forEach((q,i)=>{if(i)gn.append(', ');gn.append(Array.isArray(q)?A('src',q[0]+' \u2197',q[1]):q)})}};
  refresh.push(fill);fill();c.append(out,gn);
  const ac=E('div','rs'),rm=B('',l.rcX,()=>{r.lines=r.lines.filter(z=>z!==x);again()});rm.setAttribute('aria-label',l.rcX+': '+nameOf(x));ac.append(B('',l.rcPa,()=>{own().push({en:'',ar:'',q:null,b:1,nw:null,wr:null});again()}),rm);c.append(ac);return c}
/* lines the user set aside as no fault, for the report they were set aside in only. A later report starts with none set aside. */
const asideOf=r=>(r.skips||{})[r.key||'']||[];
function setAside(r,T){r.skips=r.skips||{};const k=r.key||'';r.skips[k]=[...new Set([...asideOf(r),...T])].slice(-400);const ks=Object.keys(r.skips);if(ks.length>6)delete r.skips[ks[0]]}
function bringBack(r,T){const T0=new Set(T),k=r.key||'';if(!r.skips||!r.skips[k])return;r.skips[k]=r.skips[k].filter(t=>!T0.has(t));r.left=[...r.left,...T.filter(t=>!r.left.includes(t))]}
function readNow(r,text){const l=L();r.rep=text;if(!text.trim()){CALM=l.rcEmpty;return again()}const o=R.read(text,D.own),n=R.merge(r.lines,o.hits);/* a line that was placed or put aside stays so when the report is read again */
  const key=R.repKey(text);r.key=key;const gone=new Set([...asideOf(r),...r.lines.flatMap(x=>x.txt)]);r.left=o.left.filter(t=>!gone.has(t));INFO=o.info;SKIPPED=null;r.done=[...new Set((r.done||[]).filter(t=>text.includes(t)).concat(o.done))].slice(0,200);FINE=o.fine;CALM=l.rcGot.replace('{a}',fmt(o.hits.length)).replace('{b}',fmt(n)).replace('{c}',fmt(r.left.length)).replace('{d}',fmt(o.done.length))+(o.cut?' '+l.rcCut:'');again()}
const place=(r,id,txt)=>R.merge(r.lines,[{f:id,n:1,txt:[txt]}]);
async function loadFile(f,ta,msg,r){
  const l=L(),k=OPEN;if(!f)return;const head=new Uint8Array(await f.slice(0,5).arrayBuffer().catch(()=>new ArrayBuffer(0)));
  if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'||String.fromCharCode(...head).startsWith('%PDF'))return msg.textContent=l.rcPdf;
  if(/^text\//.test(f.type)||/\.(txt|csv|md)$/i.test(f.name)){const t=(await f.slice(0,400000).text());ta.value=t;return readNow(r,t)}
  if(!/^image\//.test(f.type))return msg.textContent=l.rcFileNo;
  msg.textContent=l.rcBusy;let u,w;try{w=await belyaOcr()}catch(_){return msg.textContent=l.rcPicErr}
  let t='';try{u=URL.createObjectURL(f);const m=new Image();m.src=u;await m.decode();const z=Math.min(2,2400/Math.max(m.naturalWidth,m.naturalHeight)),v=document.createElement('canvas');v.width=Math.round(m.naturalWidth*z);v.height=Math.round(m.naturalHeight*z);const g=v.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,v.width,v.height);g.drawImage(m,0,0,v.width,v.height);await w.setParameters({tessedit_pageseg_mode:'6'});t=(await w.recognize(v)).data.text.replace(/\n{2,}/g,'\n').trim()}catch(_){t=''}finally{if(u)URL.revokeObjectURL(u)}
  /* the user may have moved to another car while the picture was being read */
  if(OPEN!==k||!D.fav[k])return;if(!/[a-z]{3}/i.test(t))return msg.textContent=l.rcPicNo;const live=$('rcTa')||ta,ms=$('rcM')||msg;live.value=(live.value.trim()?live.value.trim()+'\n':'')+t;D.fav[k].rep=live.value;store();ms.textContent=l.rcPicOk;live.focus()}
/* in English: it goes to the mechanic */
function askMech(r){const a=r.a,g=a.g==='M'?'manual':'automatic',fu={P:'petrol',D:'diesel',H:'hybrid',E:'electric'}[a.f];
  return'Hello, could you please give me a price for this work?\n\nCar: '+car(a)+', '+fu+', '+g+', '+fmt(a.km)+' km\n\nWork:\n'+(r.lines.length?r.lines.map((x,i)=>{const f=look(x.f),p=R.partsOf(x,f).filter(z=>z.q>0&&(z.en||z.ar));return(i+1)+'. '+(f?f.en:x.txt[0]||x.f)+(R.cnt(x)>1&&f&&f.per?' x '+R.cnt(x):'')+(x.txt.length?'\n   The report says: "'+x.txt.join('; ')+'"':'')+(p.length?'\n   Parts I expect: '+p.map(z=>(z.en||z.ar)+(z.q!==1?' x '+z.q:'')).join(', '):'')+(R.isVague(x,f)?'\n   The report is not clear about this. What would you charge to look at it first?':'')}).join('\n'):'(no work listed yet)')+'\n\nFor each job, please tell me:\n- your price for the work, or the hours and your hourly rate\n- the price if you supply the parts\n- whether you will fit new or used parts that I bring\n\nThank you.'}
function drawCalc(){PEND=false;
  const h=$('rcBox'),r=rec(),l=L();refresh=[];h.classList.toggle('hide',!r);h.innerHTML='';if(!r)return;const a=r.a;
  const top=E('div','rch'),t=E('h2','',l.rcT+': '+car(a));t.id='rcH';t.tabIndex=-1;top.append(t,B('btn ghost',l.rcClose,()=>{const k=OPEN;OPEN='';drawCalc();$('fvBox').scrollIntoView({block:'start'});const b=[...document.querySelectorAll('#fvIn [data-open]')].find(x=>x.dataset.open===k);if(b)b.focus()}));h.append(top);
  h.append(E('p','sub',fmt(a.km)+' '+l.kmU+' \u00b7 '+AUHN[a.src]+' \u00b7 '+whenLine(a,l,r)[0]),E('p','rqg',l.rqGuide),E('p','note',l.rcLead));const no=E('p','fvmsg'+(canSave?' hide':''),l.fvNoSave);no.id='rcNo';h.append(no);
  /* 1 report */
  h.append(E('h3','',l.rcRep),E('p','note',l.rcRepL));if(a.com)h.append(E('p','',l.rcList+' '+a.com));
  const ta=area(r.rep,v=>{r.rep=R.tidy(v).slice(0,60000);touch(r)});ta.id='rcTa';ta.placeholder=l.rcPh;ta.dir='auto';h.append(lab(l.rcTa,ta));
  const row=E('div','row'),msg=E('p','note');msg.id='rcM';msg.setAttribute('role','status');msg.textContent=CALM;
  const fl=E('label','btn ghost rfile',l.rcFile),fi=E('input');fi.type='file';fi.id='rcFi';fi.accept='image/*,.txt,.pdf,text/plain,application/pdf';fi.addEventListener('change',()=>{const f=fi.files[0];loadFile(f,ta,msg,r).catch(()=>{msg.textContent=L().rcFileNo});fi.value=''});fl.append(fi);
  const rb=B('btn',l.rcRead,()=>readNow(r,ta.value));rb.id='rcRead';row.append(rb,fl);h.append(row,msg);
  const pickRow=(txt,list,extra)=>{const d=E('div');d.append(E('p','',txt));const s=sel(faultOpts(l),'',id=>{if(!id)return;place(r,id,txt);const i=list.indexOf(txt);list.splice(i,1);again(list===r.left?nextRow(i):undefined)});s.setAttribute('aria-label',l.rcPick+' '+txt);d.append(s);if(extra)d.append(extra);return d};
  const aside=T=>{const T0=new Set(T);r.left=r.left.filter(t=>!T0.has(t));setAside(r,T);SKIPPED={n:T.length,undo:()=>{bringBack(r,T);SKIPPED=null;again(nextRow(0))}}};
  if(r.left.length||SKIPPED){const s2=E('div');s2.append(E('h3','',l.rcLeft+(r.left.length?' ('+fmt(r.left.length)+')':'')));if(r.left.length)s2.append(E('p','note',l.rcLeftL));
    if(SKIPPED){const m=E('div','fvmsg');m.id='rcM2';m.tabIndex=-1;m.setAttribute('role','status');m.append(E('span','',l.rcSkipped.replace('{n}',fmt(SKIPPED.n))),B('rlk',l.fvUndo,SKIPPED.undo));s2.append(m)}
    if(r.left.length){const tick=new Set(),row2=E('div','row'),bt=B('btn ghost','',()=>{aside([...tick]);again(()=>$('rcM2'))}),label=()=>{bt.textContent=l.rcTickF.replace('{n}',fmt(tick.size));bt.disabled=!tick.size};bt.id='rcTick';label();const plainL=r.left.filter(t=>!R.sign(t,D.own)),bn=B('btn',l.rcNoneF.replace('{n}',fmt(plainL.length)),()=>{aside(plainL);again(()=>$('rcM2'))});bn.id='rcNone';bn.disabled=!plainL.length;row2.append(bn,bt);s2.append(row2);
      const x=E('div','rx');x.id='rcLeft';r.left.forEach((t,i)=>{const b=B('rlk',l.rcIgn,()=>{aside([t]);again(nextRow(i))});b.setAttribute('aria-label',l.rcIgn+': '+t);const d=pickRow(t,r.left,b),p0=d.firstChild,ck=E('label','ck'),cb=E('input');cb.type='checkbox';cb.addEventListener('change',()=>{cb.checked?tick.add(t):tick.delete(t);label()});ck.append(cb,E('span','',t));if(R.sign(t,D.own)){/* a line that may be a fault is decided by itself, never with others */p0.replaceWith(E('p','',t));d.insertBefore(E('p','note sign',l.rcSign),d.children[1]);d.dataset.sign='1'}else p0.replaceWith(ck);x.append(d)});s2.append(x)}
    h.append(s2)}
  if(INFO.length){const d=E('details','how');d.id='rcInfo';d.append(E('summary','',l.rcInfo.replace('{n}',fmt(INFO.length))));const x=E('div','rx');INFO.slice(0,100).forEach(t=>x.append(pickRow(t,INFO)));d.append(x);h.append(d)}
  if((r.done||[]).length){h.append(E('h3','',l.rcDone),E('p','note',l.rcDoneL));const x=E('div','rx');x.id='rcDone';r.done.slice(0,60).forEach(t=>x.append(pickRow(t,r.done)));h.append(x)}
  if(FINE.length){const d=E('details','how');d.append(E('summary','',l.rcFine.replace('{n}',fmt(FINE.length))));const x=E('div','rx');FINE.slice(0,60).forEach(t=>x.append(pickRow(t,FINE)));d.append(x);h.append(d)}
  const od=E('details','how');od.append(E('summary','',l.rcOwn),E('p','note',l.rcOwnL));const on=box('',{max:80}),ow=box('',{max:200}),om=E('p','note');om.setAttribute('role','status');const og=E('div','grid');og.append(lab(l.rcOwnN,on),lab(l.rcOwnW,ow));
  od.append(og,B('btn ghost',l.rcOwnB,()=>{const words=ow.value.split(/[,،]/).map(w=>w.trim()).filter(w=>w.length>1);if(!on.value.trim()||!words.length){om.textContent=l.rcOwnNo;return}const c=R.clean({own:[{id:'u'+now().toString(36)+Math.random().toString(36).slice(2,5),en:on.value.trim(),ar:on.value.trim(),words,v:false}]}).own[0];D.own.push(c);const o=R.read(r.left.join('\n'),[c]).hits.find(x=>x.f===c.id);if(o){R.merge(r.lines,[o]);r.left=r.left.filter(t=>!R.match(t,[c]).some(f=>f.id===c.id))}again()}),om);
  if(D.own.length){od.append(E('p','note',l.rcOwnMine));const x=E('div','rs');D.own.forEach(f=>x.append(B('',l.rcDelOwn.replace('{n}',nm(f)),()=>{for(const k in D.fav)D.fav[k].lines.forEach(z=>{if(z.f===f.id&&!z.txt.length)z.txt=[nm(f)]});D.own=D.own.filter(z=>z!==f);again()})));od.append(x)}h.append(od);
  /* 2 repairs */
  h.append(E('h3','',l.rcF),E('p','note',l.rcHn),E('p','note',l.bxRule));let ms=null;const g=E('div','grid');g.append(numF(l.rcRate,{top:2000,get:()=>r.rate,set:n=>{r.rate=n;r.mech='';if(ms)ms.value=''},after:update}));
  const withRate=D.mech.filter(m=>m.rate!==null);ms=withRate.length?sel([['',l.rcMech0],...withRate.map(m=>[m.id,m.name+' ('+money(m.rate)+l.mcH+')'])],r.mech,v=>{const m=D.mech.find(z=>z.id===v);r.mech=v;if(m)r.rate=m.rate;again()}):null;if(ms)g.append(lab(l.rcMech,ms));h.append(g);
  const ls=E('div');ls.id='rcLines';if(!r.lines.length)ls.append(E('p','note',l.rcF0));r.lines.forEach(x=>ls.append(lineCard(r,x,l)));h.append(ls);
  const as=sel(faultOpts(l),''),ad=E('div','row'),al=lab(l.rcAdd,as);al.style.flex='1 1 220px';as.id='rcAdd';ad.append(al,B('btn ghost',l.rcAddB,()=>{if(!as.value)return as.focus();r.lines.push(R.line(as.value));again()}));h.append(ad);
  /* 3 total */
  h.append(E('h3','',l.rcTot));const tb=E('div','rtot');tb.id='rcTot';h.append(tb);const bd=E('div');h.append(bd);
  const fill=()=>{const{nw,wr}=sums(r);tb.innerHTML='';tb.append(pair(nw.n?nw:{lo:0,hi:0,open:true},wr.used?wr:null,l));if(r.left.length){const w=E('p','rqw',l.rcWait.replace('{n}',fmt(r.left.length)));w.id='rcWait';tb.append(w)}
    const As=asideOf(r);if(As.length){const d=E('details','rqa');d.id='rcAside';d.append(E('summary','',l.rcAside.replace('{n}',fmt(As.length))+' '+l.rcAsideShow));const x=E('div','rx');As.forEach(t=>{const w=E('div');w.append(E('p','',t));const b=B('rlk',l.rcBack,()=>{bringBack(r,[t]);SKIPPED=null;again(()=>$('rcAside'))});b.setAttribute('aria-label',l.rcBack+': '+t);w.append(b);x.append(w)});if(As.length>1)x.append(B('btn ghost',l.rcBackAll,()=>{bringBack(r,As.slice());SKIPPED=null;again(nextRow(0))}));d.append(x);tb.append(d)}tb.append(E('p','rqg',l.rqGuide));if(nw.n){const p=[l.rcTn.replace('{t}',nw.typed).replace('{n}',nw.n).replace('{g}',nw.guide)];if(nw.none+nw.part)p.push(l.rcT0.replace('{n}',nw.none+nw.part));if(nw.vague)p.push(l.rcTv.replace('{n}',nw.vague));if(wr.used&&wr.useNew)p.push(l.rcTu.replace('{n}',wr.useNew));if(nw.open||wr.open)p.push(l.rcTp);tb.append(E('p','note',p.join(' ')))}
    bd.innerHTML='';const ty=aucTyp(a);if(a.p>0){const u=E('ul','zt'),q=(k,v)=>{const li=E('li');li.append(E('span','',k),E('b','',v));u.append(li)},c=a.p+aucFee(a);q(l.rcBid1,money(c));q(l.rcBid2,range({lo:c+nw.lo,hi:c+nw.hi,open:nw.open},l));if(ty)q(l.rcBid3,money(ty.med));bd.append(E('h3','',l.rcBid),u,E('p','note',l.rcBidN+' '+l.rqGuide))}};
  refresh.push(fill);fill();
  /* 4 status and notes */
  h.append(E('h3','',l.rcMy));const g4=E('div','grid'),dt=box(r.end);dt.type='datetime-local';dt.addEventListener('change',()=>{r.end=dt.value.slice(0,16);touch(r);sync();again();aucRender()});g4.append(lab(l.fvSt,status(r,l)),lab(l.rcEnd,dt));const nt=area(r.note,v=>{r.note=R.tidy(v).slice(0,4000);update()});nt.placeholder=l.rcNoteP;nt.dir='auto';const nl=lab(l.rcNote,nt);nl.style.marginTop='12px';h.append(g4,nl);
  /* 5 the mechanic */
  h.append(E('h3','',l.rcW),E('p','note',l.rcWl));const mt=area(askMech(r),()=>{mine=true},'msg');let mine=false;mt.id='rcMsg';mt.setAttribute('aria-label',l.rcW);refresh.push(()=>{if(!mine)mt.value=askMech(r)});const cm=E('span','note');cm.setAttribute('role','status');const cr=E('div','row');cr.append(B('btn',l.rcWc,()=>copy(mt,cm)),B('btn ghost',l.rcWr0,()=>{mine=false;mt.value=askMech(r)}),cm);h.append(mt,cr);
  const su=box(D.sub,{ph:l.rcMapP,max:60}),go=A('btn ghost',l.rcMapB+' \u2197',maps(D.sub));go.id='rcMap';go.style.textDecoration='none';su.addEventListener('input',()=>{D.sub=R.tidy(su.value);go.href=maps(su.value);store()});const mr=E('div','row'),sl=lab(l.rcMap,su);sl.style.flex='1 1 220px';mr.append(sl,go);h.append(mr,E('p','note',l.rcMapN))}
const status=(r,l)=>sel(R.ST.map(s=>[s,l['fvS_'+s]]),r.st,v=>{r.st=v;touch(r);sync();drawFav();if(rec()===r)drawCalc();aucRender()});

/* ---------- my auction cars ---------- */
function favCard(k,r,l,end){
  const a=r.a,c=E('article','auc');c.dataset.k=k;c.append(E('h3','',car(a)),E('p','sub',fmt(a.km)+' '+l.kmU+' \u00b7 '+AUHN[a.src]+(a.p?' \u00b7 '+l.auBid+' '+money(a.p):'')));
  c.append(E('p','sub'+(end?' end':''),end&&r.st==='lost'?l.fvLost:end&&r.over?l.auMarked:end&&r.gone&&!R.ended(R.favWhen(r,W),now())?l.fvGone:whenLine(a,l,r)[0]));
  if(end)c.append(E('p','sub',r.keep?l.fvKept:l.fvClr.replace('{d}',dayT((r.seen||now())+R.KEEP))));
  c.append(lab(l.fvSt,status(r,l)));
  if(r.lines.length){const{nw,wr}=sums(r);c.append(pair(nw,wr.used?wr:null,l),E('p','sub',l.rqGuide))}else c.append(E('p','sub',l.fvNoRep));if(r.left.length)c.append(E('p','sub end',l.rcWait.replace('{n}',fmt(r.left.length))));if(asideOf(r).length)c.append(E('p','sub',l.rcAside.replace('{n}',fmt(asideOf(r).length))));
  if(r.note)c.append(E('p','sub',r.note.length>160?r.note.slice(0,160)+'\u2026':r.note));
  const ac=E('div','auacts');if(!end&&R.favWhen(r,W).end===null)c.append(B('rlk',l.auMark,()=>setOver(a,true)));if(r.over)c.append(B('rlk',l.auUnmark,()=>setOver(a,false)));const b=B('btn',l.fvCalc,()=>open(k));b.dataset.open=k;ac.append(b,A('btn ghost',l.auOpen,aucUrl(a)));if(end)ac.append(B('btn ghost rc',r.keep?l.fvUnkeep:l.fvKeep,()=>{r.keep=!r.keep;if(!r.keep)r.seen=now();touch(r);drawFav()}));
  ac.append(B('btn ghost rc',l.fvUn,()=>drop(k)));c.append(ac);return c}
let fvOpen={};
function cards(l){const h=E('div');h.id='fvCards';
  const all=Object.entries(D.fav).sort((p,q)=>q[1].t-p[1].t),end=all.filter(([,r])=>R.isEnded(r,W,now())),live=all.filter(([,r])=>!R.isEnded(r,W,now()));
  const u=E('div','aul');u.id='fvL';if(live.length)live.forEach(([k,r])=>u.append(favCard(k,r,l,false)));h.append(live.length?u:E('p','note',l.fvEmpty));
  if(end.length){const e=E('div','aul');e.id='fvE';end.forEach(([k,r])=>e.append(favCard(k,r,l,true)));h.append(E('h3','',l.fvEndH),E('p','note',l.fvEndL),e)}
  return h}
function drawFav(){
  const h=$('fvIn'),l=L(),y=document.activeElement;if(h.contains(y)&&/^(INPUT|TEXTAREA)$/.test(y.tagName)&&y.type!=='file'&&y.value)return;
  h.innerHTML='';const no=E('p','fvmsg'+(canSave?' hide':''),l.fvNoSave);no.id='fvNo';h.append(no);
  const m=E('div','fvmsg');m.id='fvM';m.setAttribute('role','status');if(MSG){m.append(E('span','',MSG.t()));if(MSG.undo)m.append(B('rlk',l.fvUndo,MSG.undo))}h.append(m,cards(l));
  const det=(id,t,note)=>{const d=E('details','how');d.id=id;d.open=!!fvOpen[id];d.addEventListener('toggle',()=>{if(d.isConnected)fvOpen[id]=d.open});d.append(E('summary','',t),E('p','note',note));h.append(d);return d};
  drawMech(det('mcBox',l.mcT,l.mcL),l);
  const b=det('bkBox',l.fvBk,l.fvBkL),row=E('div','row'),fl=E('label','btn ghost rfile',l.fvIm),fi=E('input');fi.type='file';fi.id='fvFi';fi.accept='.json,application/json';fi.addEventListener('change',async()=>{const f=fi.files[0];fi.value='';if(!f)return;const o=f.size<5e6?R.importInto(D,await f.text().catch(()=>'')):null;MSG=o?{t:()=>L().fvImOk.replace('{a}',o.add).replace('{u}',o.upd).replace('{s}',o.same).replace('{m}',o.mech)}:{t:()=>L().fvImBad};if(o){sync();store()}drawFav();if(o){drawCalc();aucRender()}});fl.append(fi);
  const ex=B('btn ghost',l.fvEx,()=>{const u=URL.createObjectURL(new Blob([R.exportText(D)],{type:'application/json'})),z=E('a');z.href=u;z.download='belya-cars-'+new Date(now()+36e6).toISOString().slice(0,10)+'.json';document.body.append(z);z.click();z.remove();setTimeout(()=>URL.revokeObjectURL(u),10000);MSG={t:()=>L().fvExOk};drawFav()});ex.id='fvEx';row.append(ex,fl);b.append(row)}
function drawMech(d,l){
  if(!D.mech.length)d.append(E('p','note',l.mcEmpty));const x=E('div','rx');
  D.mech.forEach(m=>{const w=E('div');w.append(E('b','',m.name),E('p','',[m.sub,m.rate!==null?money(m.rate)+' '+l.mcH:'',m.stars?'\u2605'.repeat(m.stars)+'\u2606'.repeat(5-m.stars):'',m.ph].filter(Boolean).join(' \u00b7 ')));if(m.note)w.append(E('p','note',m.note));const s=E('div','rs');s.append(B('',l.mcEd,()=>{EDIT=m.id;DRAFT=null;drawFav();const n=$('mcN');if(n)n.focus()}),B('',l.mcDel,()=>{const i=D.mech.indexOf(m);D.mech.splice(i,1);store();MSG={t:()=>L().fvRem.replace('{c}',m.name),undo:()=>{D.mech.splice(i,0,m);MSG=null;store();drawFav();drawCalc()}};drawFav();drawCalc()}));w.append(s);x.append(w)});d.append(x);
  /* DRAFT: a half-filled form survives a redraw of this section */
  const e=DRAFT||D.mech.find(m=>m.id===EDIT)||{},g=E('div','grid');g.style.marginTop='14px';const n=box(e.name,{max:80});n.id='mcN';const p=box(e.ph,{max:40});p.type='tel';const s=box(e.sub,{max:60}),st=sel([['0',l.mcSt0],...[1,2,3,4,5].map(i=>[String(i),i+' / 5'])],String(e.stars||0)),o=box(e.note,{max:1000}),er=E('p','note');let mr=typeof e.rate==='number'?e.rate:null;const rw=numF(l.mcR,{top:2000,free:1,get:()=>mr,set:n=>{mr=n},after:()=>{}}),r=rw.querySelector('input');r.id='mcR';er.setAttribute('role','status');
  g.append(lab(l.mcN,n),lab(l.mcP,p),lab(l.mcS,s),rw,lab(l.mcSt,st),lab(l.mcO,o));g.addEventListener('input',()=>{DRAFT={id:EDIT,name:n.value,ph:p.value,sub:s.value,rate:mr,stars:+st.value,note:o.value}});const sv=B('btn ghost',l.mcAdd,()=>{if(!n.value.trim()){er.textContent=l.mcNo;return n.focus()}if(r.getAttribute('aria-invalid')==='true')return r.focus();const c=R.clean({mech:[{id:EDIT||'m'+now().toString(36)+Math.random().toString(36).slice(2,5),t:now(),name:n.value.trim(),ph:p.value.trim(),sub:s.value.trim(),rate:mr,stars:+st.value,note:o.value.trim()}]}).mech[0];const i=D.mech.findIndex(m=>m.id===c.id);if(i<0)D.mech.push(c);else D.mech[i]=c;EDIT='';DRAFT=null;store();sv.focus();drawFav();drawCalc()});sv.id='mcSave';const w=E('div','row');w.append(sv);d.append(g,w,er)}

function render(){pricedLeft();drawCalc();drawFav()}
/* another tab changed the list; or a minute has passed and an auction may have ended */
/* another tab saved something: it is added here. While a box is in use nothing is drawn again under the user's fingers; that waits until the box is left. */
const inUse=()=>OPEN&&$('rcBox').contains(document.activeElement)&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
addEventListener('storage',e=>{if(e.key!==R.KEY)return;const was=OPEN?JSON.stringify(D.fav[OPEN]):'',mine=OPEN?D.fav[OPEN]:null,busy=inUse();if(!e.newValue){D=R.load().d;LAST=null;if(OPEN&&!D.fav[OPEN])OPEN=''}else if(!absorb())return;
  /* removed in another tab while it is being typed in here: it stays, and the page says why */
  if(OPEN&&!D.fav[OPEN]&&busy&&mine){D.fav[OPEN]=mine;MSG={t:()=>L().fvKeptT}}
  if(OPEN&&!D.fav[OPEN]){OPEN='';drawCalc()}
  if(inUse()){if(JSON.stringify(D.fav[OPEN])!==was){PEND=true;refresh.forEach(f=>f());tellTab()}const c=$('fvCards'),m=$('fvM');if(c)c.replaceWith(cards(L()));if(m&&MSG)m.textContent=MSG.t();return aucRender()}
  render();if(OPEN&&JSON.stringify(D.fav[OPEN])!==was)tellTab();aucRender()});
$('rcBox').addEventListener('focusout',()=>setTimeout(()=>{if(PEND&&OPEN&&!inUse()){PEND=false;const y=scrollY;drawCalc();scrollTo({top:y,behavior:'instant'});tellTab()}},200));
let last='';const sign=()=>endedN()+'|'+Object.values(D.fav).map(r=>+R.isEnded(r,W,now())).join('');
function tick(){sync();const s=sign();if(s===last)return;last=s;pricedLeft();drawFav();aucRender()}
$('auOp').addEventListener('change',()=>{AU.n=24;aucRender()});$('auPr').addEventListener('change',()=>{autoPr=false;aucRender()});
sync();last=sign();setInterval(tick,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
return{render,listed,notes,card,button,tick,get data(){return D}}})();
if(window.BelyaRepairUI){document.querySelectorAll('[data-t]').forEach(e=>{const v=L()[e.dataset.t];if(typeof v==='string')e.textContent=v});BelyaRepairUI.render();aucRender()}
