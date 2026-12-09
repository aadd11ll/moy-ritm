export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function dayNumber(day) { return Date.parse(day+'T12:00:00Z')/86400000; }
export function shiftDay(day,n) { return new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10); }
export function validDay(day) { return typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(dayNumber(day)) && new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day; }
export function scheduled(goal,day) { return day>=goal.created && (!goal.archived || day<=goal.archived) && (goal.kind==='daily' || goal.date===day); }
export function summary(goals,entries,day) {
  const items=goals.filter(g=>scheduled(g,day));
  const done=items.filter(g=>(entries[day+'|'+g.id]||0)>=g.target).length;
  return {total:items.length,done,percent:items.length?Math.round(done/items.length*100):0};
}
export function streak(goals,entries,today) {
  const full=d=>{const s=summary(goals,entries,d);return s.total>0&&s.done===s.total;};
  let day=full(today)?today:shiftDay(today,-1),n=0;
  while(n<36600 && full(day)){n++;day=shiftDay(day,-1);}return n;
}
export function validateBackup(data) {
  if(data?.app!=='moy-ritm'||data.version!==1||!Array.isArray(data.goals)||!Array.isArray(data.entries)||data.goals.length>1000||data.entries.length>200000) throw Error('Это не резервная копия «Мой ритм» версии 1.');
  const ids=new Map();
  for(const g of data.goals){
    if(!g||typeof g.id!=='string'||! /^[\w-]{1,80}$/.test(g.id)||ids.has(g.id)||typeof g.title!=='string'||!g.title.trim()||g.title.length>100||!['daily','once'].includes(g.kind)||!Number.isInteger(g.target)||g.target<1||g.target>10000||typeof g.unit!=='string'||g.unit.length>24||!validDay(g.created)||(g.archived!==null&&(!validDay(g.archived)||g.archived<g.created))||(g.kind==='once'&&(!validDay(g.date)||g.date<g.created)))throw Error('В копии есть некорректная цель.');
    ids.set(g.id,g);
  }
  const seen=new Set();
  for(const e of data.entries){const g=ids.get(e?.goalId);if(!g||!validDay(e.day)||e.day>localDay()||!scheduled(g,e.day)||e.key!==e.day+'|'+g.id||seen.has(e.key)||!Number.isInteger(e.value)||e.value<0||e.value>g.target)throw Error('В копии есть некорректная отметка.');seen.add(e.key);}
  return data;
}
