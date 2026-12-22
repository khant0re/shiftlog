const phases = ["Открыто", "В работе", "Закрыто"];
const groups = {identity:"Доступ", network:"Сеть", files:"Файлы", health:"Агенты"};
const clock = e => e.timestamp.slice(11,19);
const code = e => e.data.win?.system.eventID || e.data.kind;
const level = c => Math.max(...c.events.map(e => e.rule.level));
const priority = c => level(c)>=10 ? "P1" : level(c)>=6 ? "P2" : "P3";
function matches(c, query) {
  const values = [c.id, c.title, c.subject, groups[c.group], priority(c)];
  for (const e of c.events) values.push(clock(e),code(e),e.rule.description,e.data.source,e.agent.name,e.data.detail);
  const hay = values.join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => hay.includes(word));
}
function intervals(c) {
  const buckets = new Map();
  for(const e of c.events.filter(e=>code(e)==="4625")){
    const key=e.data.source;
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(Date.parse(e.timestamp));
  }
  return [...buckets].flatMap(([source,times])=>{
    const gaps=times.slice(1).map((t,i)=>(t-times[i])/60000);
    return gaps.length>=2 && gaps[0]>0 && gaps.every(n=>n===gaps[0]) ?
      [{source,minutes:gaps[0],count:times.length}] : [];
  });
}
function report(cases,state) {
  return ["# Передача смены · 16.06.2026 · UTC+5","Учебные события, без производственных данных.",
    ...cases.map(c=>{
      const s=state[c.id];
      return ["","## "+c.id+" · "+c.title, priority(c)+" / "+s.phase+" / "+c.subject,
        "Событий: "+c.events.length+" · "+clock(c.events[0])+"–"+clock(c.events.at(-1)),
        "Решение: "+(s.outcome||"не принято"),"Заметка: "+(s.note.trim()||"нет")].join("\n");
    })].join("\n");
}
if(typeof module!=="undefined") module.exports={matches,intervals,priority,report};
