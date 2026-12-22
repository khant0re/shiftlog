const $=id=>document.getElementById(id);
const key="shiftlog:16jun:v1";
const outcomes=["","Ложное срабатывание","Подтверждено","Штатная активность","Передано на проверку"];
let saved={},persistent=true;
try{saved=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{persistent=false}
const state={};
for(const c of cases){
  const item=saved[c.id];
  state[c.id]=item && phases.includes(item.phase) && outcomes.includes(item.outcome) && typeof item.note==="string"
    ? item : {phase:"Открыто",note:"",outcome:""};
}
let current=cases[0],bucket=null,dirty=false;
const visible=()=>cases.filter(c=>matches(c,$("query").value)&&(!$("phase").value||$("phase").value===state[c.id].phase)&&(!$("group").value||c.group===$("group").value));
function queue(){
  const rows=visible();
  $("count").textContent="Найдено "+rows.length+" из "+cases.length+" · Закрыто "+cases.filter(c=>state[c.id].phase==="Закрыто").length;
  $("queue").innerHTML=rows.map(c=>`<button class="ticket" data-id="${c.id}" aria-current="${c===current}">
    <div class="row"><b class="priority ${priority(c)}">${priority(c)}</b><span class="mono">#${c.id}</span><time>${clock(c.events.at(-1))}</time></div>
    <strong>${c.title}</strong><div class="row"><span class="mono">${c.subject}</span><span>${state[c.id].phase}</span></div></button>`).join("")||'<p class="empty">Ничего не найдено. Измени поиск или фильтр.</p>';
  for(const el of $("queue").querySelectorAll("button")) el.onclick=()=>{
    const next=cases.find(c=>c.id===el.dataset.id);
    if(next===current)return;
    if(dirty&&!confirm("Отбросить несохранённые изменения?"))return;
    current=next;render();queue();
    if(innerWidth<760)$("case").scrollIntoView({block:"start"});
  };
}
function bin(e){return Math.min(29,Math.floor((Date.parse(e.timestamp)-Date.parse("2026-06-16T08:00:00+05:00"))/300000))}
function label(n){return String(8+Math.floor(n/12)).padStart(2,"0")+":"+String(n%12*5).padStart(2,"0")}
function timeline(){
  const all=current.events,rows=all.filter(e=>bucket===null||bin(e)===bucket);
  const bins=Array.from({length:30},(_,i)=>all.filter(e=>bin(e)===i));
  const max=Math.max(...bins.map(b=>b.length));
  $("chart").innerHTML=bins.map((b,i)=>{
    const text=label(i)+"–"+label(i+1)+" · событий "+b.length;
    return `<button class="bar ${b.some(e=>e.rule.level>=10)?"hot":""} ${bucket===i?"chosen":""}" title="${text}" aria-label="${text}" aria-pressed="${bucket===i}" ${b.length?"":"disabled"}><span style="height:${Math.max(3,60*b.length/max)}px"></span></button>`;
  }).join("");
  [...$("chart").children].forEach((b,i)=>b.onclick=()=>{bucket=bucket===i?null:i;timeline()});
  $("total").textContent="События · "+rows.length;
  $("reset").hidden=bucket===null;
  $("reset").textContent=bucket===null?"":"Снять фильтр "+label(bucket)+"–"+label(bucket+1);
  $("reset").onclick=()=>{bucket=null;timeline()};
  $("events").innerHTML='<div class="event head"><span>Время</span><span>Код</span><span>Источник</span><span>Событие</span></div>'+rows.map(e=>
    `<button class="event" aria-expanded="false"><time>${clock(e)}</time><code>${code(e)}</code><span class="mono">${e.data.source}</span><span class="${e.rule.level>=10?"hottext":""}">${e.rule.description}</span></button><div hidden class="detail"><p>${e.data.detail}</p><p>Агент ${e.agent.name} · уровень ${e.rule.level} · ${e.id}</p><details><summary>Исходное событие JSON</summary><pre></pre></details></div>`).join("");
  $("events").querySelectorAll("button").forEach((b,i)=>{
    const d=b.nextElementSibling;
    d.querySelector("pre").textContent=JSON.stringify(rows[i],null,2);
    b.onclick=()=>{d.hidden=!d.hidden;b.setAttribute("aria-expanded",String(!d.hidden))};
  });
}
function render(){
  dirty=false;bucket=null;
  if(!current){$("case").innerHTML='<p class="empty">Нет дел по выбранным условиям.</p>';return}
  const c=current,s=state[c.id];
  $("case").innerHTML=`<div class="meta"><b class="priority ${priority(c)}">${priority(c)}</b><span>Дело #${c.id} / ${groups[c.group]}</span><span class="mono">${c.subject}</span></div>
    <h2>${c.title}</h2><p class="lead">${c.lead}</p>
    <div class="chart" id="chart"></div><div class="axis">${[0,6,12,18,24,30].map(n=>"<span>"+label(n)+"</span>").join("")}</div>
    <p class="hint">События за 5 минут · выбери столбец для фильтрации</p>
    ${intervals(c).map(r=>`<p class="pattern">${r.source} · ошибок входа — ${r.count}, интервал — ${r.minutes} мин.</p>`).join("")}
    <div class="section"><h3 id="total"></h3><button id="reset"></button></div>
    <div id="events"></div><div class="section"><h3>Передача смены</h3></div>
    <form id="edit"><div class="decision"><label>Статус<select id="status">${phases.map(p=>"<option>"+p+"</option>").join("")}</select></label>
    <label>Решение<select id="result">${outcomes.map(p=>'<option value="'+p+'">'+(p||"Не принято")+'</option>').join("")}</select></label></div>
    <label class="note">Заметка аналитика<textarea maxlength="2000" id="note" placeholder="Что проверено и что осталось выяснить?"></textarea></label>
    <div class="actions"><span role="status" id="feedback"></span><button class="save">Сохранить</button></div></form>`;
  timeline();
  $("status").value=s.phase;$("result").value=s.outcome;$("note").value=s.note;
  $("edit").oninput=()=>{dirty=true;$("feedback").textContent="Есть изменения"};
  $("edit").onsubmit=e=>{
    e.preventDefault();
    const next={phase:$("status").value,outcome:$("result").value,note:$("note").value.trim()};
    if(next.phase==="Закрыто"&&(!next.note||!next.outcome)){
      $("feedback").textContent="Для закрытия укажи решение и причину.";return;
    }
    state[c.id]=next;dirty=false;
    try{localStorage.setItem(key,JSON.stringify(state));persistent=true}catch{persistent=false}
    storage();
    $("feedback").textContent=persistent?"Сохранено в браузере":"Сохранено на время сеанса";
    filter();
  };
}
function storage(){$("storage").textContent=persistent?"Заметки хранятся в этом браузере":"Хранилище недоступно. Скачай сводку перед выходом."}
let previous=["","",""];
function filter(){
  const controls=[$("query"),$("phase"),$("group")],rows=visible();
  if(!rows.includes(current)){
    if(dirty&&!confirm("Отбросить несохранённые изменения?")){
      controls.forEach((el,i)=>el.value=previous[i]);return;
    }
    current=rows[0];render();
  }
  previous=controls.map(el=>el.value);queue();
}
for(const id of ["query","phase","group"])$(id).oninput=filter;
$("export").onclick=()=>{
  if(dirty){$("feedback").textContent="Сначала сохрани изменения.";$("feedback").scrollIntoView();return}
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([report(cases,state)],{type:"text/markdown;charset=utf-8"}));
  a.download="shift-2026-06-16.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});
storage();render();queue();
