import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localDay,shiftDay,summary,streak,validateBackup} from '../dist/model.js';
const today=localDay(),yesterday=shiftDay(today,-1);
const goal={id:'a',title:'Чтение',kind:'daily',target:3,unit:'страницы',created:yesterday,archived:null};
test('unfinished today keeps yesterday’s completed streak; before creation has no denominator',()=>{const entries={[yesterday+'|a']:3};assert.equal(streak([goal],entries,today),1);assert.equal(summary([goal],entries,shiftDay(yesterday,-1)).total,0);entries[today+'|a']=3;assert.equal(streak([goal],entries,today),2);});
test('archived history remains and one-off goals only occur on their date',()=>{assert.equal(summary([{...goal,archived:yesterday}],{},today).total,0);assert.equal(summary([{...goal,archived:yesterday}],{},yesterday).total,1);assert.equal(summary([{...goal,kind:'once',date:today}],{},yesterday).total,0);});
test('backup rejects impossible dates, duplicate entries and excess counts before restore',()=>{const data={app:'moy-ritm',version:1,goals:[goal],entries:[{key:today+'|a',goalId:'a',day:today,value:2}]};assert.equal(validateBackup(data),data);assert.throws(()=>validateBackup({...data,entries:[...data.entries,...data.entries]}));assert.throws(()=>validateBackup({...data,entries:[{...data.entries[0],value:4}]}));assert.throws(()=>validateBackup({...data,goals:[{...goal,created:'2026-02-30'}]}));});
test('date stepping handles year and leap day boundaries',()=>{assert.equal(shiftDay('2026-12-31',1),'2027-01-01');assert.equal(shiftDay('2024-02-28',1),'2024-02-29');});
