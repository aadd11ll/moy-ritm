import { scheduled, localDay } from './model.js';
const request = r => new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const opening=indexedDB.open('moy-ritm',1);
opening.onupgradeneeded=()=>{opening.result.createObjectStore('goals',{keyPath:'id'});opening.result.createObjectStore('entries',{keyPath:'key'});};
const database=request(opening);
async function transaction(names,mode,work){const db=await database;const tx=db.transaction(names,mode);const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Изменение отменено'));tx.onerror=()=>{};});try{const result=await work(tx);await done;return result;}catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}}
export const readAll=()=>transaction(['goals','entries'],'readonly',async tx=>{const [goals,entries]=await Promise.all([request(tx.objectStore('goals').getAll()),request(tx.objectStore('entries').getAll())]);return {goals,entries};});
export const saveGoal=goal=>transaction(['goals'],'readwrite',tx=>tx.objectStore('goals').put(goal));
export const renameGoal=(id,title)=>transaction(['goals'],'readwrite',async tx=>{const s=tx.objectStore('goals'),g=await request(s.get(id));if(g){g.title=title;s.put(g);}});
export const archiveGoal=(id,day)=>transaction(['goals'],'readwrite',async tx=>{const s=tx.objectStore('goals'),g=await request(s.get(id));if(g){g.archived=day;s.put(g);}});
export const adjust=(id,day,delta)=>transaction(['goals','entries'],'readwrite',async tx=>{
  const g=await request(tx.objectStore('goals').get(id));if(!g)throw Error('Цель уже удалена.');
  if(day>localDay()||!scheduled(g,day))throw Error('Эта дата недоступна.');
  const s=tx.objectStore('entries'),key=day+'|'+id,old=await request(s.get(key));
  const value=Math.min(g.target,Math.max(0,(old?.value||0)+delta));s.put({key,goalId:id,day,value});
});
export const restore=data=>transaction(['goals','entries'],'readwrite',tx=>{for(const name of ['goals','entries']){const s=tx.objectStore(name);s.clear();for(const item of data[name])s.put(item);}});
