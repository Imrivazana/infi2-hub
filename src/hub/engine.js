// Course hub engine: renders and updates the hub markup (markup.ts) from the study state.
// Ported from the claude.ai artifact; storage and calendar now go through `io` (see HubApp.tsx).
/* eslint-disable */
import {OP,L,mmnUrl,solUrl,exUrl,MISS,ALLM,MT,hrs,rng,UNIT_A,UNIT_B,U,W,PLAN,EX,RG,SIT,sits,GR,DT,LONG,THM,IV} from "../content/course";

/**
 * @param {HTMLElement} root
 * @param {{persist:(s:object)=>void, reconnect:()=>void}} io
 */
export function mountHub(root, io){
const offs=[];const on=(t,f)=>{root.addEventListener(t,f);offs.push(()=>root.removeEventListener(t,f))};
const seen=x=>!!((S.lec||{})[x.k]||(S.lec||{})["r"+x.n]);
const nextSit=u=>sits(u).find(x=>!seen(x));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pd=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const days=d=>Math.round((d-today())/864e5);
const fmt=d=>`${d.getDate()}/${d.getMonth()+1}`;
const DEF={g:{},w:{},ex:{},next:{m:"סיור",t:"כל 7 היחידות – כותרות, משפטים עם שם, תרגילי סיום",s:"לפתוח את כרך א בתוכן העניינים",w:"היום"},log:[]};
let S=JSON.parse(JSON.stringify(DEF));
try{const c=JSON.parse(localStorage.getItem("hub20475")||"null");if(c)S=Object.assign(S,c)}catch(e){}
let dayType=null;try{const d=JSON.parse(localStorage.getItem("hubDay")||"null");if(d&&d.date===today().toDateString())dayType=d.t}catch(e){}
let calType=null,editing=false,selWeek=null,dbRef=null,writing=false,pending=false;
const $=id=>document.getElementById(id);
const done=(u,i)=>!!(S.g[u]&&S.g[u][i]);
const uPct=u=>MISS.reduce((a,_,i)=>a+(done(u,i)?1:0),0)/6;
const practiced=()=>U.filter(u=>done(u.n,4)).length;
const curWeek=()=>{const t=today();for(const w of W){if(t<=pd(w[2]))return t<pd(w[1])?W[0]:w}return null};
const focus=()=>{for(const u of U){const i=MISS.findIndex((_,k)=>!done(u.n,k));if(i>=0)return{u,i}}return null};
function res(u,i){const m=MISS[i];
 if(m==="סיור")return[`לדפדף ביחידה ${u.n} (${u.b}): כותרות, משפטים עם שם, תרגילי סיום`,L.books,"ספרי הקורס"];
 if(m==="תדריך"){const nx=nextSit(u.n);return[nx?`הישיבה הבאה: רגב ${nx.lab} (${nx.rg} בהקלטה) · ${SIT[u.n].length} ישיבות ביחידה`:`כל ${SIT[u.n].length} הישיבות של היחידה נצפו`,L.regev,"להקלטות של רגב"]};
 if(m==="פירוק")return[`קריאה פעילה ביחידה ${u.n} עם עט, כל דוגמה מחדש`,L.books,"ספרי הקורס"];
 if(m==="חיקוי")return[`דוגמאות פתורות ביחידה ${u.n}; גרינשטיין ${u.g[0]}–${u.g[1]}`,L.green,"להקלטות של גרינשטיין"];
 if(m==="תרגול")return[`תרגילי הסיום של יחידה ${u.n}, קודם להתאמץ`,L.books,"ספרי הקורס"];
 return[`ממ"ן 0${u.n} כתרגול, ובדיקה מול הפתרון הרשמי`,mmnUrl(u.n),`ממ"ן 0${u.n} (PDF)`]}
function save(){try{localStorage.setItem("hub20475",JSON.stringify(S))}catch(e){}
 io.persist(JSON.parse(JSON.stringify(S)))}
function counts(){const e=days(pd("2027-02-18")),c=days(pd("2027-01-10")),w=curWeek();
 $("counts").innerHTML=`<div class="count exam"><b>${Math.max(0,e)}</b><span>ימים לבחינה</span></div><div class="count cp"><b>${Math.max(0,c)}</b><span>ימים לנקודת ההחלטה</span></div><div class="count"><b>${w?w[0]:"—"}/11</b><span>השבוע בתוכנית</span></div><div class="count"><b>${practiced()}/7</b><span>יחידות תורגלו</span></div><div class="count"><b>${(sumMin(weekStart())/60).toFixed(1)}</b><span>שעות למידה השבוע</span></div>`}
function hand(){const h=$("hand"),n=S.next,f=focus(),t=dayType||calType||"off";
 let sug="";if(f){const[txt,url,lab]=res(f.u,f.i),mm=MISS[f.i];const tight=["wk","an","bad"].includes(t)&&LONG.includes(mm);
  const fs=subOf(f.u.n,f.i).filter(Boolean).length;
  const kd=kqDue();
  sug=`<div class="sug">${kd.length?`<p class="ev" style="margin:0 0 12px">שאלת מפתח לחזרה היום: ${esc(kd[0].t)}${kd.length>1?` (ועוד ${kd.length-1})`:""}</p>`:""}<p class="lab">באזור הלמידה</p><p><b>יחידה ${f.u.n} · ${esc(f.u.t)} → ${esc(mm)}</b> · ${esc(MT[mm].t)} · ${fs} מתוך ${MT[mm].s.length} שלבים</p>${tight?`<p class="muted">היום קצר מדי ל${esc(mm)}. לך על שליפה של יחידות קודמות, ותשאיר את ${esc(mm)} לחלון ארוך.</p>`:""}<div class="row"><a class="btn" href="#learn" style="text-decoration:none;display:inline-flex;align-items:center">לאזור הלמידה</a></div></div>`}
 else sug=`<div class="sug"><p><b>כל 7 היחידות סומנו.</b> עכשיו: ערבוב ואש חיה מהבחינות הקודמות.</p></div>`;
 if(editing||!n){h.innerHTML=`<p class="lab">המשימה הבאה</p><h3 style="font-size:28px">מה עושים בפעם הבאה שמתיישבים?</h3>
 <form class="edit" id="ef"><label>משימה<select id="fm">${ALLM.map(m=>`<option${n&&n.m===m?" selected":""}>${esc(m)}</option>`).join("")}</select></label>
 <label>יעד<input id="ft" value="${esc(n?n.t:"")}" placeholder="למשל: יחידה 2, שיטות אינטגרציה"></label>
 <label>צעד ראשון קטנטן<input id="fs" value="${esc(n?n.s:"")}" placeholder="למשל: לפתוח את כרך א בעמוד של יחידה 2"></label>
 <label>מתי<input id="fw" value="${esc(n?n.w:"")}" placeholder="למשל: מחר בבוקר לפני משמרת ערב"></label>
 <div class="row"><button class="btn solid" type="submit">שמירה</button>${n?`<button class="btn" type="button" id="cancel">ביטול</button>`:""}</div></form>${sug}`;
  $("ef").onsubmit=e=>{e.preventDefault();const v=x=>$(x).value.trim();S.next={m:v("fm"),t:v("ft"),s:v("fs"),w:v("fw")};S.ns=[];editing=false;save();render()};
  if($("cancel"))$("cancel").onclick=()=>{editing=false;render()}}
 else{h.innerHTML=`<p class="lab">עכשיו · המשימה שכתבת בסוף הישיבה הקודמת</p><div class="mis"><h3>${esc(n.m)}</h3><span class="tgt">${esc(n.t)}</span></div>
 <p class="step"><b>צעד ראשון:</b> ${esc(n.s||"—")}</p><p class="muted" style="margin:8px 0 0">מתי: ${esc(n.w||"—")}</p>${MT[n.m]?`<div class="meta"><span class="pill t">${esc(MT[n.m].t)}</span><span class="pill">${(S.ns||[]).filter(Boolean).length} מתוך ${MT[n.m].s.length} שלבים</span></div><ul class="steps">${MT[n.m].s.map((x,i)=>`<li class="${S.ns&&S.ns[i]?"ok":""}"><input type="checkbox" id="ns${i}" data-ns="${i}"${S.ns&&S.ns[i]?" checked":""}><label for="ns${i}">${esc(x)}</label></li>`).join("")}</ul>`:""}
 <div class="row"><button class="btn solid" type="button" id="hdone">בוצע · לכתוב את הבאה</button><button class="btn" type="button" id="hedit">עריכה</button></div>${sug}
 ${S.log.length?`<ul class="log">${S.log.slice(0,4).map(l=>`<li>${esc(l.d)} · ${esc(l.m)} · ${esc(l.t)}</li>`).join("")}</ul>`:""}`;
  $("hdone").onclick=()=>{S.ns=[];S.log.unshift({d:fmt(today()),m:n.m,t:n.t});S.log=S.log.slice(0,20);const f2=focus();S.next=f2?{m:MISS[f2.i],t:`יחידה ${f2.u.n} – ${f2.u.t}`,s:"",w:""}:{m:"אש חיה",t:"בחינה קודמת",s:"",w:""};editing=true;save();render();$("fs").focus()};
  $("hedit").onclick=()=>{editing=true;render()}}
 if($("markSug"))$("markSug").onclick=()=>{const f2=focus();if(!f2)return;S.g[f2.u.n]=S.g[f2.u.n]||{};S.g[f2.u.n][f2.i]=true;save();render()}}
function day(){const t=dayType||calType||"off",d=DT[t];$("dayTitle").textContent=d[0];$("slot").textContent=d[1];$("advice").textContent=d[2];
 $("chips").innerHTML=Object.keys(DT).map(k=>`<button class="chip" type="button" data-k="${k}" aria-pressed="${k===t}">${DT[k][0]}</button>`).join("")}
function curve(){const box=$("curve"),cw=curWeek(),ci=cw?cw[0]-1:10;
 const Wd=box.clientWidth,H=box.clientHeight,ml=34,mr=12,mt=16,mb=28,iw=Wd-ml-mr,ih=H-mt-mb;
 const x=i=>Wd-mr-(i/10)*iw,y=v=>mt+ih-(v/7)*ih;
 const plan=PLAN.map((v,i)=>`${x(i)},${y(v)}`).join(" ");
 const act=Math.min(7,practiced()+U.reduce((a,u)=>a+(done(u.n,4)?0:uPct(u.n)*0.8),0));
 const ax=x(ci),ay=y(act);
 const area=`M${x(0)},${y(0)} L${x(0)},${y(Math.min(act,PLAN[0]))} L${ax},${ay} L${ax},${y(0)} Z`;
 let g="";for(let v=0;v<=7;v++)g+=`<line x1="${ml}" x2="${Wd-mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/>`+(v%(Wd<520?2:1)===0?`<text x="${ml-8}" y="${y(v)+4}" text-anchor="end">${v}</text>`:"");
 for(let i=0;i<11;i+=(Wd<520?2:1))g+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${i+1}</text>`;
 box.innerHTML=`<svg role="img" direction="ltr" style="direction:ltr" aria-label="יחידות שתורגלו מול התוכנית">${g}
 <path d="${area}" fill="var(--blue)" opacity=".85"/>
 <polyline points="${plan}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>
 <line x1="${x(10)}" x2="${x(10)}" y1="${mt}" y2="${mt+ih}" stroke="var(--red)" stroke-width="3"/>
 <line x1="${x(5)}" x2="${x(5)}" y1="${mt}" y2="${mt+ih}" stroke="var(--amber)" stroke-width="2" stroke-dasharray="3 4"/>
 <text x="${x(10)+8}" y="${mt+12}" text-anchor="start" style="fill:var(--red);font-weight:700">בחינה</text>
 <text x="${x(5)-6}" y="${mt+12}" text-anchor="end" style="fill:var(--amber);font-weight:700">החלטה</text>
 <circle cx="${ax}" cy="${ay}" r="6" fill="var(--blue)" stroke="var(--paper)" stroke-width="3"/>
 <text x="${ax-10}" y="${Math.max(mt+30,ay-12)}" text-anchor="end" style="fill:var(--blue);font-weight:700">עכשיו: ${act.toFixed(1)} יחידות</text>
 <text x="${x(2)}" y="${y(PLAN[2])-12}" text-anchor="middle">הקצב המתוכנן</text></svg>`}
const ro=new ResizeObserver(()=>curve());ro.observe($("curve"));
function weeks(){const cw=curWeek();if(!selWeek)selWeek=cw?cw[0]:11;
 $("weeks").innerHTML=W.map(w=>{const t=S.w[w[0]]||{},all=w[5].every((_,i)=>t[i]);return`<button class="wk${all?" done":""}${cw&&cw[0]===w[0]?" cur":""}${selWeek===w[0]?" sel":""}" type="button" data-w="${w[0]}" aria-label="שבוע ${w[0]}">${w[0]}</button>`}).join("");
 const w=W[selWeek-1],t=S.w[w[0]]||{};
 $("roadTitle").textContent=cw?`שבוע ${cw[0]} מתוך 11 · ${cw[3]}`:"הדרך לבחינה";
 $("wkd").innerHTML=`<p class="lab">שבוע ${w[0]} · ${fmt(pd(w[1]))}–${fmt(pd(w[2]))}${cw&&cw[0]===w[0]?" · השבוע":""}</p><h3>יחידות ${esc(w[4])}</h3><p style="margin:8px 0"><span class="ph">${esc(w[3])}</span></p>
 ${w[6]?`<p class="ev">${esc(w[6])}</p>`:""}<ul class="tasks">${w[5].map((k,i)=>`<li class="${t[i]?"ok":""}"><input type="checkbox" id="wt${w[0]}_${i}" data-w="${w[0]}" data-i="${i}"${t[i]?" checked":""}><label for="wt${w[0]}_${i}"><span>${esc(k)}</span></label></li>`).join("")}</ul>`}
function units(){const f=focus();$("unitsTitle").textContent=`7 יחידות · ${practiced()} תורגלו`;
 $("ut").innerHTML=`<thead><tr><th>יחידה</th>${MISS.map(m=>`<th>${m}<small>${rng(MT[m].a,MT[m].b)}</small></th>`).join("")}<th>התקדמות</th><th>חומרים</th></tr></thead><tbody>${U.map(u=>{const sa=today()>=pd(u.s);
 return`<tr><td class="nm"><b>${u.n}. ${u.t}</b><span>${u.b}${u.x?" · "+u.x:""}</span></td>${MISS.map((m,i)=>`<td><button class="tog" type="button" data-u="${u.n}" data-i="${i}" aria-pressed="${done(u.n,i)}" aria-label="${m} ביחידה ${u.n}"${f&&f.u.n===u.n&&f.i===i?' style="border-color:var(--blue);color:var(--blue)"':""}>${m}</button></td>`).join("")}
 <td class="pr"><div class="bar"><i style="width:${Math.round(uPct(u.n)*100)}%"></i></div></td>
 <td class="lks"><div class="lk"><a href="${L.regev}" target="_blank" rel="noopener">רגב ${u.r[0]}–${u.r[1]}</a><a href="${L.green}" target="_blank" rel="noopener">גרינשטיין ${u.g[0]}–${u.g[1]}</a><a href="${mmnUrl(u.n)}" target="_blank" rel="noopener">ממ"ן 0${u.n}</a>${u.n<=2?`<a href="${solUrl(u.n)}" target="_blank" rel="noopener">פתרון</a>`:sa?`<a href="${L.sol}" target="_blank" rel="noopener">פתרון</a>`:`<span class="off">פתרון מ-${fmt(pd(u.s))}</span>`}</div></td></tr>`}).join("")}</tbody>`}
function exams(){const sc=EX.map(e=>S.ex[e[0]]&&S.ex[e[0]].s).filter(v=>v!==undefined&&v!==""&&!isNaN(v)).map(Number);
 const avg=sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):"—";
 $("ecounts").innerHTML=`<div class="count"><b>${EX.filter(e=>S.ex[e[0]]&&S.ex[e[0]].d).length}/18</b><span>בוצעו</span></div><div class="count"><b>${avg}</b><span>ממוצע</span></div>`;
 $("et").innerHTML=`<thead><tr><th>#</th><th>בחינה</th><th>שימוש</th><th>קבצים</th><th>בוצע</th><th>ציון</th></tr></thead><tbody>${EX.map((e,i)=>{const st=S.ex[e[0]]||{},use=i<8?["t1","לפי נושא"]:i<16?["t2","אש חיה"]:["t3","שמורה"];
 return`<tr><td class="muted">${i+1}</td><td><b>${e[0]}</b></td><td class="us"><span class="tag ${use[0]}">${use[1]}</span></td><td class="ln"><div class="lk"><a href="${exUrl(e[1],e[0])}" target="_blank" rel="noopener">בחינה</a><a href="${exUrl(e[2],"solution-"+e[0])}" target="_blank" rel="noopener">פתרון</a></div></td>
 <td><button class="tog" type="button" data-e="${e[0]}" aria-pressed="${!!st.d}" aria-label="בחינה ${e[0]} בוצעה">${st.d?"בוצע":"—"}</button></td><td><input class="sc" type="number" min="0" max="100" inputmode="numeric" id="sc_${e[0]}" data-s="${e[0]}" value="${esc(st.s??"")}" aria-label="ציון ${e[0]}"></td></tr>`}).join("")}</tbody>`}
function lectures(){$("lg").innerHTML=`<div class="card lec"><h3>נתנאל רגב · 2023א</h3><p class="muted" style="margin:4px 0 0">14 מפגשים של 3 שעות, וכל מפגש מתחלק ל-2 ישיבות של כשעה במהירות 1.5. החלוקה ליחידות לפי תוכנית השיעורים של רגב.</p><ol>${RG.map(r=>`<li>${esc(r[1])} <small>· יחידה ${r[0]}</small></li>`).join("")}</ol><p><a href="${L.regev}" target="_blank" rel="noopener">לאוסף ההקלטות</a></p></div>
 <div class="card lec"><h3>ודים גרינשטיין · 2021א</h3><p class="muted" style="margin:4px 0 0">14 מפגשים של 3 שעות, מרכז ההוראה של הקורס</p><ol>${GR.map(r=>`<li>${esc(r[1])} <small>· יחידה ${r[0]}</small></li>`).join("")}</ol><p><a href="${L.green}" target="_blank" rel="noopener">לאוסף ההקלטות</a></p></div>
 <div class="card lec"><h3>דניאל רבייב · 2027א</h3><p class="muted" style="margin:4px 0 0">ההנחיה המוגברת של הסמסטר הנוכחי, מפגש כל יום שני. עד 6.12 עלו 6 מפגשים.</p><p><a href="${L.rab}" target="_blank" rel="noopener">לאוסף ההקלטות</a></p><details><summary>גם באתר: זיו הופרט · 2025ב</summary><p class="muted">הנחיה רגילה. נמצא באותו מסך, בבחירת האוסף.</p></details></div>`}
function tiles(){const T=[["אתר הקורס","הדף הראשי באופל",L.home],["שאילתא","הרשמה לבחינה, מועדים",L.sheilta],["בחינות קודמות","כל הבחינות עם פתרונות",L.exams],["ממ\"נים","7 המטלות של 2027א",L.mmn],["פתרונות ממ\"נים","עולים 3 ימים אחרי מועד ההגשה",L.sol],["ספרי הקורס","גרסה דיגיטלית, כל הכרכים",L.books],["לוח זמנים","מטלות ותנאי הקורס",L.sched],["חומר עזר מותר","מה מותר להכניס לבחינה",L.allowed],["חומרים נוספים","כלל השרשרת, מפתח מונחים",L.extra],["מכתב פתיחה","ממרכז ההוראה",L.letter],["פורומים","שאלות לסגל ולסטודנטים",L.forum],["דרישות הקורס","האתר האקדמי של האו\"פ",L.req]];
 $("tiles").innerHTML=T.map(t=>`<a class="tile" href="${t[2]}" target="_blank" rel="noopener"><b>${t[0]}</b><span>${t[1]}</span></a>`).join("")}

let lu=null,lm=null,fcI=null,fcShow=false,qTimer=null;
const isoD=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const weekStart=()=>{const t=today();return new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay())};
const sumMin=from=>(S.sess||[]).filter(x=>pd(x.d)>=from).reduce((a,x)=>a+(x.min||0),0);
const hm=m=>m<60?`${m} דק'`:`${Math.floor(m/60)}:${String(m%60).padStart(2,"0")} ש'`;
const subOf=(u,i)=>((S.sub||{})[u]||{})[i]||[];
const subFrac=(u,i)=>{if(done(u,i))return 1;const a=subOf(u,i),n=MT[MISS[i]].s.length;return a.filter(Boolean).length/n};
const unitLeft=u=>MISS.reduce((x,m,i)=>x+(i===1?(done(u,1)?0:sits(u).filter(y=>!seen(y)).length*67.5):((MT[m].a+MT[m].b)/2)*(1-subFrac(u,i))),0);
function learn(){const f=focus();if(lu===null)lu=f?f.u.n:1;const u=U[lu-1];
 if(lm===null||lm>5){const i=MISS.findIndex((_,k)=>!done(lu,k));lm=i<0?5:i}
 $("uchips").innerHTML=U.map(x=>{const c=MISS.filter((_,i)=>done(x.n,i)).length;return`<button class="uchip${c===6?" full":""}" type="button" data-lu="${x.n}" aria-pressed="${x.n===lu}">${x.n}. ${x.t}<small>${c}/6</small></button>`}).join("");
 $("lTitle").textContent=`אזור למידה · יחידה ${u.n}`;
 const m=MISS[lm],d=MT[m],sub=subOf(lu,lm),ok=done(lu,lm),cnt=sub.filter(Boolean).length,[txt,url,lab]=res(u,lm),allSub=cnt===d.s.length;
 $("lnow").innerHTML=`<p class="lab">${ok?"המשימה סומנה כגמורה":"עכשיו ביחידה "+u.n}</p><h3>${esc(m)}</h3><p class="sub">${esc(u.t)} · ${esc(u.b)}</p>
 <div class="meta"><span class="pill t">${esc(d.t)}</span><span class="pill">${ok?d.s.length:cnt} מתוך ${d.s.length} שלבים</span><span class="pill">${esc(d.w)}</span></div>
 ${lm===1&&!ok?"":`<p class="res">${esc(txt)} · <a href="${url}" target="_blank" rel="noopener">${esc(lab)}</a></p>`}
 ${lm===1&&!ok?(()=>{const nx=nextSit(lu),all=sits(lu),w=all.filter(seen).length;const pa=(S.pg||{})["r"+nx.n+"a"],start=nx.p==="b"&&pa?`מתחילים מעמוד ${Number(pa)+1} בקובץ המפגש`:nx.p==="a"?"מתחילים מעמוד 1 בקובץ המפגש":"";return nx?`<div class="step" style="margin-top:12px"><b>הישיבה הבאה:</b> ${esc(nx.lab)} · ${nx.rg} בהקלטה · כשעה במהירות 1.5${start?`<br><b>${esc(start)}</b>`:""}<br><span class="muted">${esc(RG[nx.n-1][1])} · נצפו ${w} מתוך ${all.length} ישיבות</span><div class="row" style="margin-top:10px"><label class="pgin" for="sitPg">הגעתי עד עמוד<input type="number" min="1" max="200" inputmode="numeric" id="sitPg"></label><button class="btn solid" type="button" data-sit="${nx.k}">צפיתי בישיבה הזו</button><a class="btn" href="${L.regev}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center">לפתיחת ההקלטה</a></div></div>`:`<p class="step">כל ${all.length} הישיבות של היחידה נצפו.</p>`})():""}
 <ul class="steps">${d.s.map((x,i)=>{const c=ok||sub[i];return`<li class="${c?"ok":""}"><input type="checkbox" id="ls${i}" data-lsub="${i}"${c?" checked":""}${ok?" disabled":""}><label for="ls${i}">${esc(x)}</label></li>`}).join("")}</ul>
 <div class="row">${ok?`<button class="btn" type="button" id="lUndo">החזרה ללא גמור</button>`:`<button class="btn${allSub?" solid":""}" type="button" id="lDone">סיימתי את ה${esc(m)}</button>`}${S.tm?"":`<button class="btn" type="button" id="lStart">טיימר ל${esc(m)}</button>`}</div>`;
 const left=unitLeft(lu);
 $("lpath").innerHTML=`<p class="lab">מה נשאר ביחידה ${u.n}</p><h3 style="font-size:24px">${MISS.filter((_,i)=>!done(lu,i)).length?`${MISS.filter((_,i)=>!done(lu,i)).length} משימות · כ-${Math.max(1,Math.round(left/60*2)/2)} שעות`:"היחידה הושלמה"}</h3>
 <ul class="path6">${MISS.map((x,i)=>{const fr=subFrac(lu,i),dn=done(lu,i);return`<li><button class="prow${i===lm?" sel":""}" type="button" data-lm="${i}"><span class="dot${dn?" ok":fr>0?" go":""}">${dn?"✓":i+1}</span><span>${esc(x)}</span><span class="tt">${i===1?`${SIT[lu].length} ישיבות · ${rng(SIT[lu].length*60,SIT[lu].length*75)}`:rng(MT[x].a,MT[x].b)}</span><span class="mini"><i style="width:${Math.round(fr*100)}%"></i></span></button></li>`}).join("")}</ul>
 <p class="lab" style="margin-top:16px">ישיבות הקלטה ליחידה · רגב · ${sits(lu).filter(seen).length} מתוך ${SIT[lu].length}</p><ul class="lecs">${sits(lu).map(x=>`<li><input type="checkbox" id="lec_${x.k}" data-lec="${x.k}"${seen(x)?" checked":""}><label for="lec_${x.k}">${esc(x.lab)} · ${x.rg}${(S.pg||{})[x.k]?` · עד עמ' ${esc((S.pg||{})[x.k])}`:""} <small>· ${esc(RG[x.n-1][1])}${(x.n===2&&lu===1)||(x.n===12&&lu===6)?" · החלק של היחידה הזו":""}${(x.n===2&&lu===2)||(x.n===12&&lu===7)?" · ממשיך מהיחידה הקודמת":""}</small></label></li>`).join("")}</ul>
 <details><summary>חלופה: גרינשטיין ${u.g[0]}–${u.g[1]}</summary><ul class="lecs">${Array.from({length:u.g[1]-u.g[0]+1},(_,k)=>u.g[0]+k).map(n=>`<li><input type="checkbox" id="lecg${n}" data-lec="g${n}"${(S.lec||{})["g"+n]?" checked":""}><label for="lecg${n}">מפגש ${n} · ${esc(GR[n-1][1])} <small>· 2 ישיבות של כשעה</small></label></li>`).join("")}</ul></details>`;
 timer();flash();kq();
 const q=$("qnote");if(document.activeElement!==q)q.value=((S.q||{})[lu])||"";q.dataset.u=lu}
function timer(){const tm=S.tm,wk=sumMin(weekStart()),td=sumMin(today()),pct=v=>Math.min(100,v/960*100);
 const run=tm?Math.max(0,Math.floor((Date.now()-tm.st)/1000)):0,mm=String(Math.floor(run/60)).padStart(2,"0"),ss=String(run%60).padStart(2,"0");
 $("ltimer").innerHTML=`<p class="lab">טיימר לימוד${tm?` · ${esc(tm.m)} ביחידה ${tm.u}`:""}</p><div class="clock${tm?" on":""}" id="tClock">${tm?`${mm}:${ss}`:"00:00"}</div>
 <div class="row" style="margin-top:6px">${tm?`<button class="btn solid" type="button" id="tStop">עצירה ושמירה</button><button class="btn" type="button" id="tCancel">ביטול</button>`:`<button class="btn solid" type="button" id="tGo">התחלה · ${esc(MISS[lm])}</button>`}</div>
 <div class="man"><input type="number" min="1" max="600" inputmode="numeric" id="manMin" placeholder="דקות" aria-label="דקות להוספה ידנית"><button class="btn" type="button" id="manAdd">הוספה ידנית</button></div>
 <p style="margin:16px 0 0"><b>היום:</b> ${hm(td)} · <b>השבוע:</b> ${hm(wk)}</p>
 <div class="meter" aria-label="שעות השבוע מול היעד"><i style="width:${pct(wk)}%"></i><span style="inset-inline-start:${pct(90)}%"></span><b style="inset-inline-start:${pct(90)}%">מינימום</b><span style="inset-inline-start:${pct(660)}%"></span><b style="inset-inline-start:${pct(660)}%">11 ש'</b><b style="inset-inline-start:96%">16 ש'</b></div>
 <p class="src" style="margin-top:2px">יעד במעבר הראשון: 11–16 שעות בשבוע. שבוע רע: לפחות 90 דקות.</p>
 ${(S.sess||[]).length?`<ul class="log">${S.sess.slice(0,4).map(x=>`<li>${esc(fmt(pd(x.d)))} · ${esc(x.m)} · יחידה ${esc(x.u)} · ${hm(x.min)}</li>`).join("")}</ul>`:""}`}
function pickFc(){const list=THM.map((t,i)=>({t,i})).filter(x=>x.t[0]===lu);if(!list.length)return null;
 const sc=x=>{const r=(S.fc||{})["t"+x.i];return r?(r.r?2:1)*1e13+(r.l||0):0};list.sort((a,b)=>sc(a)-sc(b));return list[0].i}
function flash(){if(fcI===null||THM[fcI][0]!==lu){fcI=pickFc();fcShow=false}
 const box=$("lfc");if(fcI===null){box.innerHTML="";return}
 const t=THM[fcI],mine=THM.map((x,i)=>i).filter(i=>THM[i][0]===lu),kn=mine.filter(i=>((S.fc||{})["t"+i]||{}).r).length;
 box.innerHTML=`<p class="lab">שליפה מהירה · יחידה ${lu} · ידעת ${kn} מתוך ${mine.length}</p><p class="q">${esc(t[1])}</p>
 ${fcShow?`<div class="a">${esc(t[2])}<small>תנאים: ${esc(t[3])}</small></div><div class="row" style="margin-top:4px"><button class="btn solid" type="button" data-fc="ok">ידעתי</button><button class="btn" type="button" data-fc="no">עוד לא</button></div>`:`<p class="muted" style="margin:0">נסח לעצמך את המשפט ואת התנאים שלו, ורק אז תציץ.</p><div class="row" style="margin-top:4px"><button class="btn" type="button" data-fc="show">הצגת הניסוח</button><button class="btn" type="button" data-fc="skip">הבא</button></div>`}`}
const tick=setInterval(()=>{if(S.tm&&$("tClock")){const r=Math.max(0,Math.floor((Date.now()-S.tm.st)/1000));$("tClock").textContent=`${String(Math.floor(r/60)).padStart(2,"0")}:${String(r%60).padStart(2,"0")}`}},1000);
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const kDue=q=>q.last?addDays(pd(q.last),IV[Math.min(q.st||0,4)]):addDays(pd(q.add||isoD(today())),1);
const kqDue=()=>(S.kq||[]).filter(q=>kDue(q)<=today());
function kq(){const box=$("lkq"),list=(S.kq||[]).filter(q=>q.u===lu).sort((a,b)=>kDue(a)-kDue(b));
 box.innerHTML=`<p class="lab">שאלות מפתח · יחידה ${lu}</p><p class="muted" style="margin:0;font-size:14px">שאלות שחייבים לדעת לפתור לבד. פותרים מאפס בלי להציץ, והאתר קובע מתי לחזור: אחרי יום, 3, 7, 14 ו-30 ימים.</p>
 ${list.length?`<ul class="kq">${list.map(q=>{const d=kDue(q),late=d<=today();return`<li><div class="kt">${esc(q.t)}<span class="due${late?"":" ok"}">${late?"לחזרה היום":"הבא: "+fmt(d)}</span></div><div class="ks">${esc(q.src||"")}${q.st?` · נפתרה לבד ${q.st} פעמים`:""}</div>${q.note?`<details><summary>הרעיון של הפתרון</summary><p>${esc(q.note)}</p></details>`:""}<div class="row" style="margin-top:8px"><button class="btn${late?" solid":""}" type="button" data-kq="ok" data-id="${esc(q.id)}">פתרתי לבד מאפס</button><button class="btn" type="button" data-kq="no" data-id="${esc(q.id)}">נתקעתי</button></div></li>`}).join("")}</ul>`:`<p class="muted">אין עדיין שאלות מפתח ביחידה הזו.</p>`}
 <div class="kadd"><input id="kqT" placeholder="שאלה חשובה (למשל: אינטגרביליות של …)" aria-label="שאלת מפתח חדשה"><input id="kqS" placeholder="מקור (מפגש, עמוד, בחינה)" aria-label="מקור השאלה"><button class="btn" type="button" id="kqAdd">הוספת שאלת מפתח</button></div>`}
function logMin(min,u,m){if(!(min>0))return;S.sess=S.sess||[];S.sess.unshift({d:isoD(today()),u,m,min:Math.round(min)});S.sess=S.sess.slice(0,400)}
function totals(){const left=U.reduce((x,u)=>x+unitLeft(u.n),0);
 $("tot").innerHTML=`<span>יחידה מלאה: <b>${rng(UNIT_A,UNIT_B)}</b></span><span>מסלול מקוצר: <b>6–7 ש'</b></span><span>נשאר בכל היחידות: <b>כ-${Math.round(left/60)} שעות</b></span>`}
function missions(){$("mg").innerHTML=ALLM.map(m=>{const d=MT[m];return`<div class="card mc ${d.k}"><h3>${esc(m)}</h3><p class="tm">${esc(d.t)}</p><p class="wh">${esc(d.w)}</p><p class="cnt">${d.s.length} שלבים</p><ol>${d.s.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></div>`}).join("")}
function render(){counts();hand();day();learn();weeks();units();totals();exams();curve()}
on("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.reconnect!==undefined){io.reconnect();return}
 if(b.dataset.k){dayType=b.dataset.k;try{localStorage.setItem("hubDay",JSON.stringify({date:today().toDateString(),t:dayType}))}catch(x){}hand();day()}
 else if(b.dataset.u){const u=b.dataset.u,i=b.dataset.i;S.g[u]=S.g[u]||{};S.g[u][i]=!S.g[u][i];save();render()}
 else if(b.dataset.w){selWeek=Number(b.dataset.w);weeks()}
 else if(b.dataset.e){const k=b.dataset.e;S.ex[k]=S.ex[k]||{};S.ex[k].d=!S.ex[k].d;save();exams()}
 else if(b.dataset.lu){lu=Number(b.dataset.lu);lm=null;fcI=null;learn()}
 else if(b.dataset.lm!==undefined){lm=Number(b.dataset.lm);learn()}
 else if(b.dataset.fc){const a=b.dataset.fc;if(a==="show"){fcShow=true;flash()}else if(a==="skip"){S.fc=S.fc||{};const k="t"+fcI;S.fc[k]=Object.assign({},S.fc[k],{l:Date.now()});fcI=null;save();flash()}else{S.fc=S.fc||{};const k="t"+fcI,r=a==="ok"?1:0;S.fc[k]={r,l:Date.now(),n:((S.fc[k]||{}).n||0)+1};fcI=null;save();flash()}}
 else if(b.dataset.sit){S.lec=S.lec||{};S.lec[b.dataset.sit]=true;const pgv=Number(($("sitPg")||{}).value);if(pgv>0){S.pg=S.pg||{};S.pg[b.dataset.sit]=pgv}save();learn();hand();totals()}
 else if(b.dataset.kq){const q=(S.kq||[]).find(x=>x.id===b.dataset.id);if(q){q.st=b.dataset.kq==="ok"?(q.st||0)+1:0;q.last=isoD(today());save();kq();hand()}}
 else if(b.id==="kqAdd"){const t=$("kqT").value.trim();if(t){S.kq=S.kq||[];S.kq.push({id:"k"+Date.now(),u:lu,t,src:$("kqS").value.trim(),note:"",st:0,last:null,add:isoD(today())});save();kq()}}
 else if(b.id==="lDone"){S.g[lu]=S.g[lu]||{};S.g[lu][lm]=true;lm=null;save();render()}
 else if(b.id==="lUndo"){S.g[lu]=S.g[lu]||{};S.g[lu][lm]=false;save();render()}
 else if(b.id==="lStart"||b.id==="tGo"){S.tm={st:Date.now(),u:lu,m:MISS[lm]};save();learn()}
 else if(b.id==="tStop"){const t=S.tm;S.tm=null;logMin((Date.now()-t.st)/60000,t.u,t.m);save();counts();learn()}
 else if(b.id==="tCancel"){S.tm=null;save();learn()}
 else if(b.id==="manAdd"){const v=Number($("manMin").value);if(v>0&&v<=600){logMin(v,lu,MISS[lm]);save();counts();learn()}}
 else if(b.id==="copyPath"){navigator.clipboard?.writeText($("fpath").textContent).then(()=>{b.textContent="הנתיב הועתק"},()=>{b.textContent="סמן את הנתיב והעתק ידנית"})}});
on("change",e=>{const t=e.target;
 if(t.dataset.w&&t.type==="checkbox"){const w=t.dataset.w;S.w[w]=S.w[w]||{};S.w[w][t.dataset.i]=t.checked;save();weeks()}
 if(t.dataset.lsub!==undefined&&t.type==="checkbox"){S.sub=S.sub||{};S.sub[lu]=S.sub[lu]||{};const a=(S.sub[lu][lm]||[]).slice();a[Number(t.dataset.lsub)]=t.checked;S.sub[lu][lm]=a;save();learn();hand();return}
 if(t.dataset.lec&&t.type==="checkbox"){S.lec=S.lec||{};S.lec[t.dataset.lec]=t.checked;if(!t.checked&&/^r\d+$/.test(t.dataset.lec)===false){const n=t.dataset.lec.replace(/^r(\d+)[ab]$/,"r$1");if(n!==t.dataset.lec)delete S.lec[n]}save();learn();hand();totals();return}
 if(t.dataset.ns!==undefined&&t.type==="checkbox"){S.ns=S.ns||[];S.ns[Number(t.dataset.ns)]=t.checked;save();hand();return}
 if(t.dataset.s){const k=t.dataset.s;S.ex[k]=S.ex[k]||{};const v=t.value.trim();S.ex[k].s=v===""?"":Math.max(0,Math.min(100,Number(v)));save();exams()}});
on("input",e=>{const t=e.target;if(t.id!=="qnote")return;clearTimeout(qTimer);$("qsaved").textContent="שומר…";qTimer=setTimeout(()=>{S.q=S.q||{};S.q[t.dataset.u]=t.value;save();$("qsaved").textContent="נשמר."},800)});
lectures();tiles();missions();render();

function busy(){const a=document.activeElement;return editing||!!(a&&root.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))}
function applyRemote(d){S=Object.assign(JSON.parse(JSON.stringify(DEF)),JSON.parse(JSON.stringify(d||{})));try{localStorage.setItem("hub20475",JSON.stringify(S))}catch(e){}
 if(!busy())render()}
function setCal(k,note){calType=k;$("calNote").textContent=note;if(!dayType){hand();day()}}
function setCalReconnect(){$("calNote").innerHTML='יומן Google צריך אישור מחדש. <button type="button" class="linkbtn" data-reconnect>לחיבור היומן</button>'}
function setSync(t){$("sync").textContent=t}
return {applyRemote,setCal,setCalReconnect,setSync,busy,getState:()=>JSON.parse(JSON.stringify(S)),
 destroy(){offs.forEach(f=>f());ro.disconnect();clearInterval(tick);clearTimeout(qTimer);clearTimeout(save.t)}}
}
