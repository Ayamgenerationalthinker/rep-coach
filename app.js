{
/* =================== STATE =================== */
const KEY='repcoach.v1';
let mem=null;
const load=()=>{try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):mem}catch(e){return mem}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){mem=JSON.parse(JSON.stringify(S))}};
const monthBounds=()=>{const d=new Date();return[ds(new Date(d.getFullYear(),d.getMonth(),1)),ds(new Date(d.getFullYear(),d.getMonth()+1,0))]};
const fresh=()=>{const[a,b]=monthBounds();const st=today()>a?today():a;return{v:2,mode:'starter',start:st,end:b,off:'',sat:false,kpis:[],logs:{},calls:[],checks:{},refl:{},draft:{},score:{got:0,miss:0},deckScore:{},learned:{},know:{},customers:[],pin:null}};
let S=load()||fresh();
{const f=fresh();for(const k of Object.keys(f))if(S[k]===undefined)S[k]=f[k]}
/* Starter targets are monthly (about 22 work days); scale them to the period. */
const starterKpis=()=>{const n=workDays(S.start,S.end),r=n/22;return STARTER.map(k=>({...k,target:Math.max(1,Math.round(k.target*r))}))};
if(S.v!==2){const t=today();const early=Object.keys(S.logs).some(d=>d<t&&Object.values(S.logs[d]).some(Boolean))||S.calls.some(c=>c.date<t);if(!early&&S.start<t)S.start=t;S.v=2;if(S.mode==='starter')S.kpis=[]}


/* =================== CALC =================== */
const offSet=()=>new Set((S.off||'').split(/[,\s]+/).filter(Boolean));
const isWork=d=>{const w=d.getDay();if(w===0)return false;if(w===6&&!S.sat)return false;return!offSet().has(ds(d))};
const workList=(a,b)=>{const r=[];if(!a||!b||a>b)return r;for(let d=pd(a);d<=pd(b);d.setDate(d.getDate()+1))if(isWork(d))r.push(ds(d));return r};
const workDays=(a,b)=>workList(a,b).length;
const callsOn=d=>S.calls.filter(c=>c.date===d).length;
const isAuto=id=>!!S.kpis.find(x=>x.id===id&&x.auto);
const doneOn=(id,d)=>isAuto(id)?callsOn(d):((S.logs[d]&&S.logs[d][id])||0);
const doneRange=(id,a,b)=>{let n=0;if(isAuto(id)){S.calls.forEach(c=>{if(c.date>=a&&c.date<=b)n++});return n}for(const d in S.logs)if(d>=a&&d<=b)n+=S.logs[d][id]||0;return n};
const shift=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
function plan(k){
 const t=today(),tg=+k.target||0;
 const before=t>S.start?doneRange(k.id,S.start,shift(t,-1)):0;
 const left=Math.max(0,tg-before);
 const from=t<S.start?S.start:t;
 const ahead=from>S.end?[]:workList(from,S.end);
 const base=ahead.length?Math.floor(left/ahead.length):0,rem=ahead.length?left%ahead.length:0;
 const sched={};ahead.forEach((d,i)=>sched[d]=base+(i<rem?1:0));
 const total=doneRange(k.id,S.start,S.end);
 const all=workDays(S.start,S.end)||1;
 const elapsed=t<S.start?0:workDays(S.start,t>S.end?S.end:t);
 const elapsedDone=t<S.start?0:workDays(S.start,t>S.end?S.end:shift(t,-1));
 const rate=elapsedDone?before/elapsedDone:0;
 const proj=Math.round(before+rate*ahead.length+(ahead.length?0:0));
 return{todayTarget:sched[t]??(ahead.length?0:left),sched,total,pace:Math.min(1,(t<S.start?0:workDays(S.start,t>S.end?S.end:shift(t,-1)))/all),days:ahead.length,left,proj,before,elapsedDone};
}
const pctOf=k=>{const t=+k.target||0;return t?doneRange(k.id,S.start,S.end)/t:1};

/* =================== HEADER =================== */
function renderHeader(){
 $('hdrDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 let n=0,s=0;S.kpis.forEach(k=>{if(+k.target){n++;s+=Math.min(1,pctOf(k))}});
 const pct=n?Math.round(s/n*100):0;$('ringTxt').textContent=pct+'%';$('ringArc').setAttribute('stroke-dashoffset',339.3-339.3*pct/100);
 const t=today();let td=0;S.kpis.forEach(k=>{if(!k.auto)td+=doneOn(k.id,t)});
 $('hsToday').textContent=td;$('hsCalls').textContent=callsOn(t);
 $('hsDays').textContent=(t<S.start?workDays(S.start,S.end):workDays(t,S.end));
 const f=focusKpi();$('focusLine').innerHTML=f?`<strong>Today's focus: ${esc(f.name)}.</strong> ${esc(FOCUS[f.id]||'Make it the first thing you offer every customer today.')}`:'<strong>All targets met.</strong> Keep going and build a buffer.';
}
function focusKpi(){
 let best=null,gap=-1;S.kpis.forEach(k=>{const tg=+k.target||0;if(!tg)return;const p=plan(k);const exp=p.pace*tg;const g=(exp-p.total)/tg;if(p.total<tg&&g>gap){gap=g;best=k}});
 if(best)return best;return S.kpis.find(k=>(+k.target||0)>doneRange(k.id,S.start,S.end))||null;
}

/* =================== TODAY =================== */
function blocks(){
 const t=today(),w=pd(t).getDay(),field=w>=2&&w<=4;
 const callsK=S.kpis.find(k=>k.auto);const ct=callsK?plan(callsK).todayTarget:15;
 const f=focusKpi();
 return[
  ['08:00','Prepare: forms, flyers, phone; read circulars; check follow-ups due'],
  ['08:30','Morning rush: stand near the entrance. Offer GhanaPay, cards and *966# after every request'],
  ['10:30',`Calls: make ${ct||15} calls from your approved lists (Calls tab)`],
  ['12:00','Process forms; follow up pending cards and accounts'],
  ['13:00','Lunch break'],
  ['14:00',field?'Field visits for business products: shops, schools, churches (if agreed with your supervisor)':'Walk-ins and second round of calls'],
  ['15:30',`Walk-ins. Push today's focus${f?': '+f.name:''}`],
  ['16:30','Log everything, plan tomorrow, write your reflection']
 ];
}
function renderToday(){
 const t=today();
 $('kpiBanner').innerHTML=S.mode==='starter'?`<div class="banner"><strong>Using starter targets.</strong> <span class="muted">General targets to work with until you get your official KPIs. Enter them in My KPIs when you do.</span></div>`:'';
 {const m=motivation(t);$('motTxt').textContent=m[0]+' '+m[1];$('motAct').textContent=m[2];$('motLbl').textContent='Motivation for '+fmtD(t)}
 $('tipBox').innerHTML=`<strong>Tip of the day:</strong> ${esc(TIPS[Math.floor(pd(t)/864e5)%TIPS.length])}`;
 $('planNote').textContent=isWork(pd(t))?'':'Not a work day';
 $('todayList').innerHTML=S.kpis.map(k=>{const p=plan(k),d=doneOn(k.id,t),hit=d>=p.todayTarget;
  const pr=(+k.target)?Math.min(100,p.total/(+k.target)*100):0;return`<div class="kpiRow"><div><div class="nm">${esc(k.name)}</div><div class="muted">Today <strong>${d}</strong> of ${p.todayTarget} ${hit&&p.todayTarget?'<span class="pill g">Done</span>':''} · Period ${p.total}/${esc(k.target)}</div><div class="mini"><i class="${pr>=100?'ok':''}" style="width:${pr}%"></i></div></div>
  ${k.auto?`<button data-go="calls">Log call</button>`:`<div class="cnt"><button aria-label="Remove one ${esc(k.name)}" data-m="${esc(k.id)}">−</button><output>${d}</output><button class="plus" aria-label="Add one ${esc(k.name)}" data-p="${esc(k.id)}">+</button></div>`}</div>`}).join('');
 const now=new Date(),hm=pad(now.getHours())+':'+pad(now.getMinutes());const B=blocks();
 let cur=-1;B.forEach((b,i)=>{if(hm>=b[0])cur=i});
 $('dayBlocks').innerHTML=B.map((b,i)=>`<div class="blk${i===cur?' now':''}"><time>${b[0]}${i===cur?' · now':''}</time><span>${esc(b[1])}</span></div>`).join('');
 const due=S.calls.filter(c=>c.follow&&c.follow<=t&&!c.closed).sort((a,b)=>a.follow<b.follow?-1:1);
 const dueC=S.customers.filter(c=>c.follow&&c.follow<=t&&!c.closed);
 $('dueList').innerHTML=(due.length||dueC.length)?dueC.map(custHtml).join('')+due.map(callHtml).join(''):'<p class="muted">No follow-ups due. Set a follow-up date whenever a customer promises to come in.</p>';
 const ch=S.checks[t]||{};
 $('routine').innerHTML=ROUTINE.map((r,i)=>`<label class="chk"><input type="checkbox" data-r="${i}" ${ch[i]?'checked':''}><span>${esc(r)}</span></label>`).join('');
 const rf=S.refl[t]||{};for(const[id,k]of[['refWell','w'],['refMiss','m'],['refLearn','l']])if(document.activeElement!==$(id))$(id).value=rf[k]||'';
}

/* =================== PLAN =================== */
function renderPlan(){
 const t=today(),days=workList(S.start,S.end),K=S.kpis.filter(k=>+k.target);
 const P={};K.forEach(k=>P[k.id]=plan(k));
 const onTrack=K.filter(k=>P[k.id].total>=Math.round(P[k.id].pace*k.target)).length;
 $('planSummary').innerHTML=`<span class="pill">${days.length} work days in period</span><span class="pill">${P[K[0]?.id]?.days??0} left</span><span class="pill ${onTrack===K.length?'g':'w'}">${onTrack} of ${K.length} KPIs on pace</span>`;
 const head=`<tr><th>Day</th>${K.map(k=>`<th>${esc(k.name.split(' (')[0].replace('Bancassurance policies','Insurance').replace('Corporate Internet Banking','CIB').replace('Merchant Pay / POS merchants','Merchants').replace('Agency banking agents','Agents').replace('E-banking sign-ups','E-banking').replace('Customer calls','Calls').replace('Accounts opened','Accounts').replace('GhanaPay wallets','GhanaPay'))}</th>`).join('')}</tr>`;
 const rows=days.map(d=>{const past=d<t,isT=d===t;return`<tr style="${isT?'background:var(--red2)':''}"><td><strong>${esc(fmtD(d))}</strong>${isT?' <span class="pill r">Today</span>':''}</td>${K.map(k=>{const done=doneOn(k.id,d);if(past)return`<td>${done}</td>`;const tg=P[k.id].sched[d]??0;return`<td>${isT?`<strong>${done}</strong> / ${tg}`:tg?`${tg}`:'·'}</td>`}).join('')}</tr>`}).join('');
 $('planTable').innerHTML=days.length?`<table style="min-width:${140+K.length*86}px"><thead>${head}</thead><tbody>${rows}</tbody></table><p class="muted">Swipe sideways to see every KPI. Past days show what you did. Today shows done / target. Future days show the target needed to finish on time.</p>`:'<p class="muted">Set a valid period in My KPIs.</p>';
}

/* =================== CALLS =================== */
const listName=id=>(LISTS.find(l=>l.id===id)||{}).name||id;
const outc=id=>OUTCOMES.find(o=>o.id===id)||{name:id,c:''};
function callHtml(c){const o=outc(c.out);return`<div class="callItem"><div class="row" style="justify-content:space-between"><strong>${esc(c.cust)}</strong><span class="pill ${o.c}">${esc(o.name)}</span></div><div class="muted">${esc(c.date)} · ${esc(listName(c.list))}${c.follow?` · follow up ${esc(c.follow)}`:''}${c.closed?' · closed':''}</div>${c.notes?`<div>${esc(c.notes)}</div>`:''}<div class="row" style="margin-top:6px">${c.follow&&!c.closed?`<button data-cc="${c.id}">Mark follow-up done</button>`:''}<button data-cx="${c.id}">Delete</button></div></div>`}
function renderCalls(){
 const f=$('callFilter').value,t=today();
 let A=S.calls.slice().sort((a,b)=>b.ts-a.ts);
 if(f==='today')A=A.filter(c=>c.date===t);if(f==='follow')A=A.filter(c=>c.follow&&!c.closed);
 $('callList').innerHTML=A.length?A.slice(0,200).map(callHtml).join(''):'<p class="muted">No calls here yet. Log your first one in the form above.</p>';
 const tc=S.calls.filter(c=>c.date===t),pos=S.calls.filter(c=>outc(c.out).pos).length;
 $('callStats').innerHTML=`<span class="pill">Today: ${tc.length}</span><span class="pill">All: ${S.calls.length}</span><span class="pill g">Positive: ${S.calls.length?Math.round(pos/S.calls.length*100):0}%</span>`;
 const l=LISTS.find(x=>x.id===$('cList').value)||LISTS[0];
 $('scriptBox').innerHTML=`<p><strong>${esc(l.name)}</strong><br><span class="muted">Offer: ${esc(l.offer)}</span></p><div class="script">${esc(l.script)}</div>`;
}

/* =================== LEARN =================== */
let card=null,cardDeck='obj';
function deckCards(d){if(d==='all')return Object.keys(DECKS).flatMap(k=>DECKS[k].c().map(c=>({q:c[0],a:c[1],d:k})));return DECKS[d].c().map(c=>({q:c[0],a:c[1],d}))}
function nextCard(){const D=deckCards($('deck').value);card=D[Math.floor(Math.random()*D.length)];$('fq').textContent=card.q;$('fa').textContent=card.a;$('fa').hidden=true;$('fReveal').hidden=false}
function mark(got){if(!card)return;const k=card.d;S.deckScore[k]=S.deckScore[k]||{got:0,miss:0};S.deckScore[k][got?'got':'miss']++;S.score[got?'got':'miss']++;save();nextCard();renderCoach()}
function renderLearn(){
 const q=$('lSearch').value.trim().toLowerCase();let hits=0;
 $('learnBody').innerHTML=LEARN.map((s,i)=>{const txt=(s.t+' '+s.h.replace(/<[^>]+>/g,' ')).toLowerCase();const m=!q||txt.includes(q);if(q&&m)hits++;if(!m)return'';
  let h=s.h;if(q){const re=new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi');h=h.replace(/>([^<]+)</g,(a,b)=>'>'+b.replace(re,'<mark>$1</mark>')+'<')}
  return`<details class="mod" ${q?'open':''}><summary><span>${esc(s.t)}</span>${S.learned[i]?'<span class="pill g">Learned</span>':''}</summary>${h}<label class="chk" style="margin-top:12px!important"><input type="checkbox" data-learn="${i}" ${S.learned[i]?'checked':''}>I've learned this module</label></details>`}).join('');
 $('lHits').textContent=q?(hits?`${hits} module${hits>1?'s':''} match.`:'No matches. Try another word.'):'';
 document.querySelectorAll('[data-know]').forEach(c=>c.checked=!!S.know[c.dataset.know]);
 const n=LEARN.filter((s,i)=>S.learned[i]).length;$('learnPct').textContent=`${n} of ${LEARN.length} learned`;
}

/* =================== COACH =================== */
function analyse(){
 const t=today(),out=[];
 const K=S.kpis.filter(k=>+k.target);
 // KPI pace
 K.forEach(k=>{const p=plan(k),tg=+k.target,exp=Math.round(p.pace*tg),gap=exp-p.total;
  const proj=p.elapsedDone?Math.round(p.before/p.elapsedDone*(p.elapsedDone+p.days)):null;
  if(p.total>=tg)out.push({lv:'good',w:0,t:`${k.name}: target reached`,d:`${p.total} of ${tg}. Anything more is a bonus; shift effort to weaker KPIs.`});
  else if(gap>0&&gap/tg>=.15)out.push({lv:'bad',w:gap/tg*100+20,t:`${k.name}: behind by ${gap}`,d:`You should be near ${exp} by now; you're at ${p.total}${proj!==null?`, heading for about ${proj} of ${tg}`:''}. You now need about ${p.days?Math.ceil(p.left/p.days):p.left} a day. ${HOW[k.id]||''}`,k});
  else if(gap>0)out.push({lv:'mid',w:gap/tg*100,t:`${k.name}: slightly behind`,d:`${p.total} done, about ${exp} expected by now. A small push today closes the gap.`,k});
  else out.push({lv:'good',w:0,t:`${k.name}: on pace`,d:`${p.total} done, ${exp} expected by now.`});
 });
 // calls
 const C=S.calls.filter(c=>c.date>=S.start&&c.date<=S.end);
 if(C.length>=5){
  const pos=C.filter(c=>outc(c.out).pos).length,na=C.filter(c=>c.out==='na').length,no=C.filter(c=>c.out==='no').length;
  const pr=pos/C.length,nr=na/C.length,nor=no/C.length;
  if(pr<.2)out.push({lv:'bad',w:35,t:`Call conversion is low (${Math.round(pr*100)}%)`,d:'Fewer than 1 in 5 calls ends with a visit or sale. Lead with the customer\'s benefit in the first 15 seconds, ask for one small step (a visit), and offer a specific day: "Can you come Thursday morning?"'});
  else if(pr>=.35)out.push({lv:'good',w:0,t:`Strong call conversion (${Math.round(pr*100)}%)`,d:'Your calls work. Make more of them.'});
  if(nr>.4)out.push({lv:'mid',w:20,t:`Many unanswered calls (${Math.round(nr*100)}%)`,d:'Try 10:00 to 12:00 or 14:00 to 16:00, and retry no-answers at a different time of day before giving up.'});
  if(nor>.35)out.push({lv:'mid',w:18,t:`Many "not interested" answers (${Math.round(nor*100)}%)`,d:'Check you open with their benefit, not the product name, and reassure early that you won\'t ask for codes. Practise the Objections deck.'});
  const by={};C.forEach(c=>{by[c.list]=by[c.list]||{n:0,p:0};by[c.list].n++;if(outc(c.out).pos)by[c.list].p++});
  const ranked=Object.entries(by).filter(e=>e[1].n>=3).sort((a,b)=>b[1].p/b[1].n-a[1].p/a[1].n);
  if(ranked.length>1){const b=ranked[0],w=ranked[ranked.length-1];out.push({lv:'good',w:0,t:`Best call list: ${listName(b[0])}`,d:`${Math.round(b[1].p/b[1].n*100)}% positive. Ask your supervisor for more of this list. Weakest: ${listName(w[0])} at ${Math.round(w[1].p/w[1].n*100)}%.`})}
 }
 const callsK=S.kpis.find(k=>k.auto);
 const wk=workList(shift(t,-7),shift(t,-1)).filter(d=>d>=S.start);
 if(callsK&&wk.length){const avg=wk.reduce((n,d)=>n+callsOn(d),0)/wk.length;if(avg<10)out.push({lv:'bad',w:30,t:`Not enough calls (${avg.toFixed(1)} a day over recent work days)`,d:'Aim for 15 to 20 a day. Block 10:30 to 12:00 for calls and don\'t let walk-ins eat it all.'})}
 const overdue=S.calls.filter(c=>c.follow&&c.follow<t&&!c.closed).length;
 if(overdue)out.push({lv:overdue>3?'bad':'mid',w:15+overdue*3,t:`${overdue} overdue follow-up${overdue>1?'s':''}`,d:'Every promised visit you don\'t chase is a lost sale. Clear these first thing tomorrow.'});
 // consistency
 const past=workList(S.start,shift(t,-1));
 if(past.length>=3){const active=past.filter(d=>S.kpis.some(k=>doneOn(k.id,d)>0)).length,r=active/past.length;
  if(r<.7)out.push({lv:'bad',w:25,t:`Activity on only ${active} of ${past.length} work days`,d:'Zero days kill your numbers. Set a minimum of 3 sales and 10 calls every single day, even on busy CSU days.'});
  else out.push({lv:'good',w:0,t:`Consistent: active on ${active} of ${past.length} work days`,d:'Consistency is what wins KPIs. Keep it up.'});
  const rt=past.filter(d=>Object.values(S.checks[d]||{}).filter(Boolean).length>=7).length;
  if(rt/past.length<.5)out.push({lv:'mid',w:10,t:'Daily routine often incomplete',d:`You completed the routine on ${rt} of ${past.length} days. The routine is what creates the conversations; tick it as you go.`});
  const rf=past.filter(d=>S.refl[d]&&(S.refl[d].w||S.refl[d].m||S.refl[d].l)).length;
  if(rf/past.length<.4)out.push({lv:'mid',w:6,t:'Few end-of-day reflections',d:'Three lines a day is how you spot your own patterns. Do it before you leave.'});
 }
 // practice
 Object.entries(S.deckScore).forEach(([d,s])=>{const n=s.got+s.miss;if(n>=5){const r=s.got/n;if(r<.6)out.push({lv:'bad',w:22,t:`Weak topic: ${DECKS[d]?.n||d} (${Math.round(r*100)}% known)`,d:`Practise the ${DECKS[d]?.n||d} deck daily until you score above 80%, and read the matching Learn module.`});else if(r>=.85)out.push({lv:'good',w:0,t:`Strong topic: ${DECKS[d]?.n||d} (${Math.round(r*100)}%)`,d:'You know this well.'})}});
 const untouched=Object.keys(DECKS).filter(d=>!S.deckScore[d]||(S.deckScore[d].got+S.deckScore[d].miss)<5);
 if(untouched.length)out.push({lv:'mid',w:8,t:'Practice not done yet: '+untouched.map(d=>DECKS[d].n).join(', '),d:'Spend 5 minutes a day on flashcards. Coach uses your scores to find weak topics.'});
 const ln=LEARN.filter((s,i)=>S.learned[i]).length;if(ln<LEARN.length)out.push({lv:ln<5?'mid':'good',w:ln<5?9:0,t:`Course: ${ln} of ${LEARN.length} modules learned`,d:'Read one module a day in Learn and tick it off.'});
 const kt=KNOW.reduce((n,g)=>n+g.length-1,0),kd=Object.values(S.know).filter(Boolean).length;
 if(kd<kt)out.push({lv:kd<kt/2?'mid':'good',w:kd<kt/2?12:0,t:`Knowledge checklist: ${kd} of ${kt} covered`,d:'Work through Learn module 14 so you can answer any customer. Pick two items a day and ask a colleague.'});
 else out.push({lv:'good',w:0,t:'Knowledge checklist complete',d:'You can help almost anyone who walks in.'});
 return out;
}
function renderCoach(){
 const A=analyse(),fix=A.filter(a=>a.lv!=='good').sort((a,b)=>b.w-a.w).slice(0,3),good=A.filter(a=>a.lv==='good');
 $('topFix').innerHTML=fix.length?fix.map((a,i)=>`<div class="ins ${a.lv}"><strong>${i+1}. ${esc(a.t)}</strong>${esc(a.d)}</div>`).join(''):'<div class="ins good"><strong>No weak spots found yet.</strong>Keep logging sales and calls daily so Coach has data to analyse.</div>';
 const order={bad:0,mid:1,good:2};
 $('insights').innerHTML=(A.length?A.slice().sort((a,b)=>order[a.lv]-order[b.lv]):[]).map(a=>`<div class="ins ${a.lv}"><strong>${esc(a.t)}</strong>${esc(a.d)}</div>`).join('')||'<p class="muted">Log a few days of activity and Coach will analyse it here.</p>';
 $('progTitle').textContent=`Progress: ${fmtD(S.start)} to ${fmtD(S.end)}`;
 $('progList').innerHTML=S.kpis.map(k=>{const p=plan(k),tg=+k.target||0,r=tg?Math.min(1,p.total/tg):0,ok=tg&&p.total>=Math.round(p.pace*tg);const proj=p.elapsedDone?Math.round(p.before/p.elapsedDone*(p.elapsedDone+p.days)):null;
  return`<div style="margin:14px 0"><div class="row" style="justify-content:space-between"><strong>${esc(k.name)}</strong><span>${p.total} / ${esc(k.target)} ${tg?`<span class="pill ${ok?'g':'w'}">${ok?'On pace':'Behind'}</span>`:''}</span></div><div class="bar" style="margin-top:6px"><i style="width:${r*100}%"></i><b style="left:${p.pace*100}%"></b></div>${proj!==null&&tg?`<div class="muted">Heading for about ${proj}</div>`:''}</div>`}).join('');
 const t=today(),days=[];for(let i=13;i>=0;i--)days.push(shift(t,-i));
 const tot=d=>S.kpis.reduce((n,k)=>n+(k.auto?0:doneOn(k.id,d)),0)+callsOn(d);
 const vals=days.map(tot),mx=Math.max(1,...vals);
 $('hist').innerHTML=days.map((d,i)=>`<div title="${d}: ${vals[i]}" style="flex:1;height:${Math.max(3,vals[i]/mx*100)}%;background:${d===t?'var(--red)':'var(--soft)'};border-radius:4px 4px 0 0;opacity:${vals[i]?1:.3}"></div>`).join('');
 $('histLbl').innerHTML=days.map(d=>`<span style="flex:1;text-align:center;font-size:12px">${pd(d).getDate()}</span>`).join('');
 let st=0;for(let i=0;i<400;i++){const s=shift(t,-i),d=pd(s);if(!isWork(d))continue;if(tot(s)>0)st++;else if(s!==t)break}
 $('streak').textContent=st?`Streak: ${st} work day${st>1?'s':''} in a row with activity.`:'Log something today to start a streak.';
 const by={};S.calls.forEach(c=>{by[c.list]=by[c.list]||{n:0,p:0,na:0};by[c.list].n++;if(outc(c.out).pos)by[c.list].p++;if(c.out==='na')by[c.list].na++});
 const E=Object.entries(by).sort((a,b)=>b[1].n-a[1].n);
 $('listTable').innerHTML=E.length?`<table class="stack"><thead><tr><th>List</th><th>Calls</th><th>Positive</th><th>No answer</th></tr></thead><tbody>${E.map(([l,v])=>`<tr><td>${esc(listName(l))}</td><td>${v.n}</td><td>${Math.round(v.p/v.n*100)}%</td><td>${Math.round(v.na/v.n*100)}%</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No calls logged yet.</p>';
 const w0=shift(t,-6),lines=S.kpis.map(k=>`- ${k.name}: ${doneRange(k.id,w0,t)} this week, ${doneRange(k.id,S.start,S.end)} of ${k.target} for the period`);
 const wc=S.calls.filter(c=>c.date>=w0&&c.date<=t),wp=wc.filter(c=>outc(c.out).pos).length;
 renderReport();
}

/* =================== KPIS =================== */
function renderKpis(){
 $('modeStarter').className=S.mode==='starter'?'pri':'';$('modeGiven').className=S.mode==='given'?'pri':'';
 $('modeNote').textContent=S.mode==='starter'?'Starter targets are a general monthly plan for a new product rep (not official figures), scaled to the work days in this period. Replace them when you get your real KPIs.':'Enter the targets your supervisor gave you. Rename, add or remove lines to match your KPI sheet.';
 $('pStart').value=S.start;$('pEnd').value=S.end;if(document.activeElement!==$('offDays'))$('offDays').value=S.off||'';$('satWork').checked=!!S.sat;
 if(!$('kpiEdit').contains(document.activeElement))$('kpiEdit').innerHTML=S.kpis.map((k,i)=>`<div class="kpiRow"><div><input aria-label="KPI name" data-kn="${i}" value="${esc(k.name)}"></div><div class="row" style="flex-wrap:nowrap"><input aria-label="Target for ${esc(k.name)}" data-kt="${i}" type="number" min="0" inputmode="numeric" style="width:90px" value="${esc(k.target)}"><button aria-label="Remove ${esc(k.name)}" data-kd="${i}">×</button></div></div>`).join('');
 $('howTo').innerHTML=S.kpis.map(k=>`<p><strong>${esc(k.name)}:</strong> ${esc(HOW[k.id]||'Break it into a daily number, find the customers most likely to need it, and offer it to every one of them. Ask top performers what works.')}</p>`).join('');
 if(!$('fixDate').value)$('fixDate').value=shift(today(),-1);renderFix();
}
function renderFix(){const d=$('fixDate').value;if(!d)return;$('fixList').innerHTML=S.kpis.filter(k=>!k.auto).map(k=>`<div class="kpiRow"><div class="nm">${esc(k.name)}</div><div class="cnt"><button aria-label="Remove one" data-fm="${esc(k.id)}">−</button><output>${doneOn(k.id,d)}</output><button class="plus" aria-label="Add one" data-fp="${esc(k.id)}">+</button></div></div>`).join('')}


/* =================== CUSTOMERS =================== */
const kName=id=>(S.kpis.find(k=>k.id===id)||{}).name||id||'Other';
const kShort=id=>kName(id).split(' (')[0];
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
const waNum=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0'))d='233'+d.slice(1);return d};
function custHtml(c){const tel=String(c.phone||'').replace(/[^\d+]/g,'');return`<div class="cust"><div class="av">${esc(initials(c.name))}</div><div><div class="row" style="justify-content:space-between;gap:6px"><span class="nm">${esc(c.name)}</span><span class="pill">${esc(kShort(c.kpi))}</span></div><div class="muted">${esc(c.phone||'No number')} · ${esc(fmtD(c.date))}${c.follow?` · follow up ${esc(fmtD(c.follow))}`:''}${c.closed?' · done':''}</div>${c.notes?`<div style="margin-top:4px">${esc(c.notes)}</div>`:''}<div class="acts">${tel?`<a href="tel:${esc(tel)}">Call</a><a class="wa" href="https://wa.me/${esc(waNum(c.phone))}" target="_blank" rel="noopener">WhatsApp</a>`:''}${c.follow&&!c.closed?`<button data-cfd="${c.id}">Follow-up done</button>`:''}<button data-ce="${c.id}">Edit</button><button data-cdel="${c.id}">Delete</button></div></div></div>`}
function renderCust(){
 const f=$('custF'),cur=f.value;f.innerHTML='<option value="all">All products</option>'+S.kpis.filter(k=>!k.auto).map(k=>`<option value="${esc(k.id)}">${esc(kShort(k.id))}</option>`).join('');f.value=[...f.options].some(o=>o.value===cur)?cur:'all';
 $('cuKpi').innerHTML=S.kpis.filter(k=>!k.auto).map(k=>`<option value="${esc(k.id)}">${esc(kName(k.id))}</option>`).join('');
 const q=$('custQ').value.trim().toLowerCase(),w=$('custW').value,t=today(),wk=weekStart(t);
 let A=S.customers.slice().sort((a,b)=>b.ts-a.ts);
 if(f.value!=='all')A=A.filter(c=>c.kpi===f.value);
 if(w==='today')A=A.filter(c=>c.date===t);if(w==='week')A=A.filter(c=>c.date>=wk);if(w==='follow')A=A.filter(c=>c.follow&&!c.closed);
 if(q)A=A.filter(c=>(c.name+' '+c.phone+' '+kName(c.kpi)+' '+(c.notes||'')).toLowerCase().includes(q));
 $('custList').innerHTML=A.length?A.slice(0,300).map(custHtml).join(''):`<p class="muted" style="margin-top:14px">${S.customers.length?'No customers match.':'No customers yet. Tap + on Today after a sale, or Add customer above.'}</p>`;
 const wkN=S.customers.filter(c=>c.date>=wk).length,fu=S.customers.filter(c=>c.follow&&!c.closed).length;
 $('custStats').innerHTML=`<div class="stat"><strong>${S.customers.length}</strong><span>total</span></div><div class="stat"><strong>${wkN}</strong><span>this week</span></div><div class="stat"><strong>${fu}</strong><span>follow-ups</span></div>`;
}
let editId=null,fromPlus=false;
function openCust(kpi,c,plus){editId=c?c.id:null;fromPlus=!!plus;renderCust();
 $('custDlgT').textContent=c?'Edit customer':'Customer details';$('cuName').value=c?c.name:'';$('cuPhone').value=c?c.phone||'':'';$('cuNotes').value=c?c.notes||'':'';$('cuFollow').value=c?c.follow||'':'';
 if(kpi||c)$('cuKpi').value=c?c.kpi:kpi;$('cuCountWrap').hidden=!!(c||plus);$('cuCount').checked=true;
 try{$('custDlg').showModal()}catch(e){$('custDlg').setAttribute('open','')}setTimeout(()=>$('cuName').focus(),50)}
const closeDlg=()=>{try{$('custDlg').close()}catch(e){$('custDlg').removeAttribute('open')}};
$('cuCancel').onclick=closeDlg;
$('custForm').addEventListener('submit',e=>{e.preventDefault();const name=$('cuName').value.trim();if(!name){$('cuName').focus();return}
 const rec={name,phone:$('cuPhone').value.trim(),kpi:$('cuKpi').value,notes:$('cuNotes').value.trim(),follow:$('cuFollow').value};
 if(editId){Object.assign(S.customers.find(c=>c.id===editId)||{},rec)}else{S.customers.push({id:uid(),ts:Date.now(),date:today(),closed:false,...rec});if(!fromPlus&&$('cuCount').checked){S.logs[today()]=S.logs[today()]||{};S.logs[today()][rec.kpi]=(S.logs[today()][rec.kpi]||0)+1}}
 save();closeDlg();all();hideToast()});
$('custAdd').onclick=()=>openCust(null,null,false);
['custQ','custF','custW'].forEach(id=>$(id).addEventListener('input',renderCust));
let tT=null,tK=null;
function toast(kpi){tK=kpi;$('toastTxt').textContent='+1 '+kShort(kpi);$('toast').hidden=false;clearTimeout(tT);tT=setTimeout(hideToast,7000)}
function hideToast(){$('toast').hidden=true}
$('toastBtn').onclick=()=>{hideToast();openCust(tK,null,true)};
$('custCsv').onclick=()=>{const rows=[['Date','Name','Phone','Product','Notes','Follow-up']].concat(S.customers.map(c=>[c.date,c.name,c.phone,kName(c.kpi),c.notes||'',c.follow||'']));const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');copy(csv,'custMsg','Copied. Paste into Google Sheets or Excel.',()=>{$('custMsg').textContent='Copy blocked here.'})};
$('custOld').onclick=e=>{const b=e.target;const cut=shift(today(),-90),n=S.customers.filter(c=>c.date<cut).length;if(!n){$('custMsg').textContent='Nothing older than 90 days.';return}if(!b.dataset.sure){b.dataset.sure=1;b.textContent=`Tap again to delete ${n} record${n>1?'s':''}`;return}S.customers=S.customers.filter(c=>c.date>=cut);save();all();b.dataset.sure='';b.textContent='Clear records older than 90 days';$('custMsg').textContent='Old records cleared.'};

/* =================== REPORTS =================== */
const weekStart=d=>{const x=pd(d),w=(x.getDay()+6)%7;x.setDate(x.getDate()-w);return ds(x)};
function fillWeeks(){const sel=$('repWeek'),cur=sel.value,ws=weekStart(today());let h='';for(let i=0;i<12;i++){const a=shift(ws,-7*i);h+=`<option value="${a}">${i===0?'This week':i===1?'Last week':''}${i<2?' · ':''}${fmtD(a)} to ${fmtD(shift(a,6))}</option>`}sel.innerHTML=h;sel.value=cur&&[...sel.options].some(o=>o.value===cur)?cur:ws}
function buildReport(){
 const a=$('repWeek').value||weekStart(today()),b=shift(a,6),pa=shift(a,-7),pb=shift(a,-1),t=today(),end=b<t?b:t;
 const K=S.kpis.filter(k=>!k.auto&&+k.target);
 const rows=K.map(k=>({k,n:doneRange(k.id,a,b),p:doneRange(k.id,pa,pb),tot:doneRange(k.id,S.start,S.end)}));
 const C=S.calls.filter(c=>c.date>=a&&c.date<=b),pos=C.filter(c=>outc(c.out).pos).length,na=C.filter(c=>c.out==='na').length;
 const CU=S.customers.filter(c=>c.date>=a&&c.date<=b);
 const days=workList(a,end);const dayTot=days.map(d=>[d,K.reduce((n,k)=>n+doneOn(k.id,d),0)]);const best=dayTot.slice().sort((x,y)=>y[1]-x[1])[0];
 const total=rows.reduce((n,r)=>n+r.n,0),ptotal=rows.reduce((n,r)=>n+r.p,0);
 const refl=days.map(d=>S.refl[d]).filter(r=>r&&(r.w||r.l));
 const fix=analyse().filter(x=>x.lv!=='good').sort((x,y)=>y.w-x.w).slice(0,3);
 return{a,b,rows,C,pos,na,CU,days,dayTot,best,total,ptotal,refl,fix};
}
function reportText(R,names){
 const L=[];L.push(`WEEKLY REPORT · ${fmtD(R.a)} to ${fmtD(R.b)}`);L.push('E-business and product rep, Premier Towers');L.push('');
 L.push(`Total sales logged: ${R.total} (previous week: ${R.ptotal})`);L.push('');L.push('By KPI (this week · period to date / target):');
 R.rows.forEach(r=>L.push(`- ${r.k.name}: ${r.n} · ${r.tot}/${r.k.target}`));L.push('');
 L.push(`Calls: ${R.C.length} made, ${R.pos} positive (${R.C.length?Math.round(R.pos/R.C.length*100):0}%), ${R.na} unanswered`);
 L.push(`Customers captured: ${R.CU.length}`);
 if(names&&R.CU.length){R.CU.forEach(c=>L.push(`  · ${c.name}: ${kShort(c.kpi)}`))}
 if(R.best&&R.best[1])L.push(`Best day: ${fmtD(R.best[0])} (${R.best[1]} sales)`);
 L.push('');L.push('Focus next week:');(R.fix.length?R.fix:[{t:'Keep the pace on every KPI'}]).forEach(f=>L.push(`- ${f.t}`));
 if(R.refl.length){L.push('');L.push('Lessons noted:');R.refl.slice(-3).forEach(r=>L.push(`- ${r.l||r.w}`))}
 return L.join('\n');
}
function renderReport(){
 fillWeeks();const R=buildReport(),names=$('repNames').checked;
 $('repTitle').textContent='Weekly report';$('repRange').textContent=`${fmtD(R.a)} to ${fmtD(R.b)} · ${R.days.length} work day${R.days.length===1?'':'s'} so far`;
 const diff=R.total-R.ptotal,mx=Math.max(1,...R.dayTot.map(d=>d[1]));
 $('repView').innerHTML=`<div class="kgrid"><div class="kbox"><strong>${R.total}</strong><span>sales logged</span><br><em class="${diff>=0?'up':'down'}">${diff>=0?'+':''}${diff} vs last week</em></div><div class="kbox"><strong>${R.C.length}</strong><span>calls made</span><br><em>${R.C.length?Math.round(R.pos/R.C.length*100):0}% positive</em></div><div class="kbox"><strong>${R.CU.length}</strong><span>customers captured</span></div><div class="kbox"><strong>${R.best&&R.best[1]?esc(fmtD(R.best[0]).split(',')[0]):'·'}</strong><span>best day</span></div></div>
 <h4>By KPI</h4><div class="tbl"><table><thead><tr><th>KPI</th><th>This week</th><th>Last week</th><th>Period / target</th></tr></thead><tbody>${R.rows.map(r=>`<tr><td>${esc(r.k.name.split(' (')[0])}</td><td><strong>${r.n}</strong></td><td>${r.p}</td><td>${r.tot} / ${esc(r.k.target)}</td></tr>`).join('')}</tbody></table></div>
 <h4>Day by day</h4>${R.dayTot.length?R.dayTot.map(([d,n])=>`<div class="row" style="flex-wrap:nowrap;margin:6px 0"><span style="width:7.5em;flex:none" class="muted">${esc(fmtD(d))}</span><div class="bar" style="flex:1"><i style="width:${n/mx*100}%"></i></div><strong style="width:2.5em;text-align:right">${n}</strong></div>`).join(''):'<p class="muted">No work days yet this week.</p>'}
 ${names&&R.CU.length?`<h4>Customers</h4>${R.CU.map(c=>`<div class="muted">${esc(c.name)} · ${esc(kShort(c.kpi))}</div>`).join('')}`:''}
 <h4>Focus next week</h4><ul class="steps">${(R.fix.length?R.fix:[{t:'Keep the pace on every KPI'}]).map(f=>`<li>${esc(f.t)}</li>`).join('')}</ul>`;
 const txt=reportText(R,names);$('repView').dataset.txt=txt;
 $('repWa').innerHTML=`<a class="wa" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">WhatsApp</a>`;
 $('repShare').hidden=!navigator.share;
}
$('repWeek').addEventListener('change',renderReport);$('repNames').addEventListener('change',renderReport);
$('repCopy').onclick=()=>copy($('repView').dataset.txt,'repMsg','Report copied.',()=>{$('repMsg').textContent='Copy blocked here.'});
$('repShare').onclick=async()=>{try{await navigator.share({title:'Weekly report',text:$('repView').dataset.txt})}catch(e){}};
$('repPrint').onclick=()=>{try{window.print()}catch(e){$('repMsg').textContent='Saving as PDF works in the installed app or browser.'}};

/* =================== PIN LOCK =================== */
const hashPin=async(pin,salt)=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const lockNow=()=>{if(!S.pin)return;$('lock').hidden=false;$('lockPin').value='';$('lockMsg').textContent='';setTimeout(()=>$('lockPin').focus(),50)};
$('lockForm').addEventListener('submit',async e=>{e.preventDefault();try{if(await hashPin($('lockPin').value,S.pin.salt)===S.pin.h){$('lock').hidden=true}else{$('lockMsg').textContent='Wrong PIN. Try again.';$('lockPin').value=''}}catch(x){$('lock').hidden=true}});
$('pinSet').onclick=async()=>{const a=$('pin1').value,b=$('pin2').value;if(!/^\d{4,6}$/.test(a)){$('pinMsg').textContent='Use 4 to 6 digits.';return}if(a!==b){$('pinMsg').textContent='The PINs don\'t match.';return}try{const salt=uid()+uid();S.pin={salt,h:await hashPin(a,salt)};save();$('pin1').value=$('pin2').value='';$('pinMsg').textContent='PIN set. The app will ask for it next time.';$('lockBtn').hidden=false}catch(e){$('pinMsg').textContent='PIN lock isn\'t supported in this browser.'}};
$('pinOff').onclick=()=>{S.pin=null;save();$('pinMsg').textContent='PIN removed.';$('lockBtn').hidden=true};
$('lockBtn').onclick=lockNow;
let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(S.pin&&hiddenAt&&Date.now()-hiddenAt>300000)lockNow()});

/* =================== WIRING =================== */
const bump=(id,d,n)=>{if(!d)return;S.logs[d]=S.logs[d]||{};S.logs[d][id]=Math.max(0,(S.logs[d][id]||0)+n);save();all()};
function all(){renderHeader();renderToday();renderPlan();renderCust();renderCalls();renderCoach();renderKpis()}
const TABS=['today','plan','cust','calls','learn','coach','kpis'];
function show(t){document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('on',s.id==='t-'+t));if(location.hash!=='#'+t)history.replaceState(null,'','#'+t);window.scrollTo(0,0)}
document.querySelector('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.t)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
 if(D.p){bump(D.p,today(),1);toast(D.p)}if(D.m)bump(D.m,today(),-1);
 if(D.fp)bump(D.fp,$('fixDate').value,1);if(D.fm)bump(D.fm,$('fixDate').value,-1);
 if(D.go)show(D.go);
 if(D.kd){S.kpis.splice(+D.kd,1);S.mode='given';save();$('kpiEdit').innerHTML='';all()}
 if(D.ce){const c=S.customers.find(x=>x.id===D.ce);if(c)openCust(null,c,false)}
 if(D.cfd){const c=S.customers.find(x=>x.id===D.cfd);if(c){c.closed=true;save();all()}}
 if(D.cdel){if(D.sure){S.customers=S.customers.filter(x=>x.id!==D.cdel);save();all()}else{b.dataset.sure=1;b.textContent='Tap again to delete'}}
 if(D.cc){const c=S.calls.find(x=>x.id===D.cc);if(c){c.closed=true;save();all()}}
 if(D.cx){if(D.sure){S.calls=S.calls.filter(x=>x.id!==D.cx);save();all()}else{b.dataset.sure=1;b.textContent='Tap again to delete'}}
});
document.addEventListener('change',e=>{const el=e.target;
 if(el.dataset.r!==undefined){const t=today();S.checks[t]=S.checks[t]||{};S.checks[t][el.dataset.r]=el.checked;save();renderCoach()}
 if(el.dataset.know!==undefined){S.know[el.dataset.know]=el.checked;save();renderCoach()}
 if(el.dataset.learn!==undefined){S.learned[el.dataset.learn]=el.checked;save();renderLearn();renderCoach()}
});
$('modeStarter').onclick=()=>{S.mode='starter';S.kpis=starterKpis();save();$('kpiEdit').innerHTML='';all()};
$('modeGiven').onclick=()=>{S.mode='given';save();all()};
$('addKpi').onclick=()=>{S.kpis.push({id:'k'+uid(),name:'New KPI',target:0});S.mode='given';save();$('kpiEdit').innerHTML='';all()};
$('kpiEdit').addEventListener('input',e=>{const el=e.target;if(el.dataset.kn!==undefined)S.kpis[+el.dataset.kn].name=el.value;if(el.dataset.kt!==undefined)S.kpis[+el.dataset.kt].target=Math.max(0,+el.value||0);S.mode='given';save();renderHeader();renderToday();renderPlan();renderCoach();$('modeStarter').className='';$('modeGiven').className='pri'});
for(const id of['pStart','pEnd'])$(id).addEventListener('change',()=>{const a=$('pStart').value,b=$('pEnd').value;if(a&&b&&a<=b){S.start=a;S.end=b;if(S.mode==='starter')S.kpis=starterKpis();save();$('kpiEdit').innerHTML='';all()}});
$('offDays').addEventListener('change',()=>{S.off=$('offDays').value;if(S.mode==='starter')S.kpis=starterKpis();save();$('kpiEdit').innerHTML='';all()});
$('satWork').addEventListener('change',()=>{S.sat=$('satWork').checked;if(S.mode==='starter')S.kpis=starterKpis();save();$('kpiEdit').innerHTML='';all()});
for(const[id,k]of[['refWell','w'],['refMiss','m'],['refLearn','l']])$(id).addEventListener('input',()=>{const t=today();S.refl[t]=S.refl[t]||{};S.refl[t][k]=$(id).value;save();$('refSaved').textContent='Saved.'});
$('cList').innerHTML=LISTS.map(l=>`<option value="${l.id}">${esc(l.name)}</option>`).join('');
$('cOut').innerHTML=OUTCOMES.map(o=>`<option value="${o.id}">${esc(o.name)}</option>`).join('');
$('deck').innerHTML=Object.entries(DECKS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')+'<option value="all">Everything</option>';
const DF=['cCust','cList','cOut','cFollow','cNotes'];
DF.forEach(id=>{if(S.draft[id]!==undefined)$(id).value=S.draft[id]});
$('callForm').addEventListener('input',()=>{DF.forEach(id=>S.draft[id]=$(id).value);save()});
$('cList').addEventListener('change',renderCalls);
$('callFilter').addEventListener('change',renderCalls);
$('callForm').addEventListener('submit',e=>{e.preventDefault();const cust=$('cCust').value.trim();if(!cust)return;
 S.calls.push({id:uid(),ts:Date.now(),date:today(),cust,list:$('cList').value,out:$('cOut').value,follow:$('cFollow').value,notes:$('cNotes').value.trim()});
 S.draft={cList:$('cList').value};$('cCust').value='';$('cFollow').value='';$('cNotes').value='';save();all();$('callMsg').textContent='Call saved.';setTimeout(()=>$('callMsg').textContent='',2500)});
$('deck').addEventListener('change',nextCard);
$('fReveal').onclick=()=>{$('fa').hidden=false;$('fReveal').hidden=true};
$('fGot').onclick=()=>mark(true);$('fMiss').onclick=()=>mark(false);
$('lSearch').addEventListener('input',renderLearn);
$('fixDate').addEventListener('change',renderFix);
const copy=async(txt,msg,ok,fallback)=>{try{await navigator.clipboard.writeText(txt);$(msg).textContent=ok}catch(e){fallback()}};

$('bkCopy').onclick=()=>copy(JSON.stringify(S),'bkMsg','Backup copied. Paste it into a note or message to yourself.',()=>{$('bkText').value=JSON.stringify(S);$('bkText').select();$('bkMsg').textContent='Copy blocked here: your backup is in the box below. Select it and copy.'});
$('bkRestore').onclick=()=>{try{const d=JSON.parse($('bkText').value);if(!d||!Array.isArray(d.kpis))throw 0;S={...fresh(),...d};save();$('kpiEdit').innerHTML='';all();renderLearn();$('bkMsg').textContent='Restored.';$('bkText').value=''}catch(e){$('bkMsg').textContent='That doesn\'t look like a Rep coach backup.'}};
addEventListener('claude:export',e=>e.detail.setRows('#callList',S.calls.map(c=>({Date:c.date,Customer:c.cust,List:listName(c.list),Outcome:outc(c.out).name,'Follow-up':c.follow||'',Notes:c.notes||''}))));
if(!S.kpis.length)S.kpis=starterKpis();save();
if(S.pin){$('lockBtn').hidden=false;lockNow()}
renderLearn();all();nextCard();
const h0=(location.hash||'').slice(1);if(TABS.includes(h0))show(h0);
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h))show(h)});
setInterval(()=>{if(!document.activeElement||document.activeElement===document.body)renderToday()},60000);
if('serviceWorker' in navigator&&location.protocol==='https:'&&!location.hostname.endsWith('claude.ai')){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}

}