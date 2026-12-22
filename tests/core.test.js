const test = require("node:test");
const assert = require("node:assert/strict");
const cases = require("../fixtures/shift.json");
const {matches, intervals, priority, report} = require("../src/core");
const first = cases[0];
test("search matches across the full case",()=>{
  assert.deepEqual(cases.filter(c=>matches(c,"PRINT-03 4740")).map(c=>c.id),["184"]);
  assert.equal(matches(first,"vpn-01"),false);
});
test("periodicity remains visible across an unlock",()=>{
  assert.deepEqual(intervals(first),[{source:"print-03",minutes:15,count:6}]);
});
test("two attempts do not form a pattern",()=>{
  assert.deepEqual(intervals({events:first.events.slice(2,4)}),[]);
});
test("irregular times do not qualify",()=>{
  const c=structuredClone(first);
  c.events[2].timestamp="2026-06-16T09:01:01+05:00";
  assert.deepEqual(intervals(c),[]);
});
test("priority follows highest event level",()=>{
  assert.deepEqual(cases.map(priority),["P1","P1","P2","P3","P2","P3"]);
});
test("all events are distinct and ordered",()=>{
  const events=cases.flatMap(c=>c.events);
  assert.equal(new Set(events.map(e=>e.id)).size,events.length);
  for(const c of cases)assert.deepEqual(c.events.map(e=>e.timestamp),c.events.map(e=>e.timestamp).sort());
});
test("handover preserves analyst notes",()=>{
  const text=report([first],{"184":{phase:"В работе",note:"Проверить HD-482",outcome:""}});
  assert.match(text,/Проверить HD-482/);
  assert.match(text,/В работе/);
});
