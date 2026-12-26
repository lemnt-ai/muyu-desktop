import assert from 'node:assert/strict';
import test from 'node:test';
import { applyHit, emptyDay, localDate, nextCombo, weekDates, comboTitle } from '../src/domain.ts';
test('3 consecutive hits start combo, pause resets at 900 ms',()=>{
  assert.equal(nextCombo(0,-Infinity,100),1);
  assert.equal(nextCombo(2,100,999),3);
  assert.equal(nextCombo(3,100,1000),1);
  assert.equal(nextCombo(1,100,200,4),5);
  assert.equal(comboTitle(25),'心流');
});
test('totals distinguish keyboard and manual hits',()=>{
  let d=applyHit(emptyDay(),3,true,3); d=applyHit(d,2,false,5);
  assert.deepEqual(d,{total:5,keyboard:3,manual:2,bestCombo:5});
});
test('local weeks cross month and year without timezone conversion',()=>{
  const t=new Date(2026,0,2,0,1);
  assert.equal(localDate(t),'2026-01-02');
  assert.deepEqual(weekDates(t),['2025-12-27','2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02']);
});
