import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elbowFor, monkPose, SHOULDER, GRASP_AT, PULL_AT, UPPER_ARM_LENGTH, FOREARM_LENGTH, MALLET_HEAD_OFFSET } from '../src/monkMotion.ts';
const distance = (a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
test('reach, grasp, pull and ready form one continuous trajectory', () => {
  assert.equal(monkPose(0).holding,false);
  assert.equal(monkPose(GRASP_AT).holding,true);
  assert.ok(monkPose(PULL_AT).mallet.x > monkPose(GRASP_AT).mallet.x);
  assert.ok(monkPose(1).mallet.y < monkPose(PULL_AT).mallet.y);
  for(const boundary of [GRASP_AT,PULL_AT]) {
    assert.ok(distance(monkPose(boundary-1e-5).hand,monkPose(boundary+1e-5).hand)<.01);
    assert.ok(distance(monkPose(boundary-1e-5).mallet,monkPose(boundary+1e-5).mallet)<.01);
  }
});
test('the mallet stays on the hand; elbow joints do not stretch', () => {
  for(let i=0;i<=100;i++) {
    const pose=monkPose(i/100);
    if(pose.holding) assert.equal(distance(pose.hand,pose.mallet),0);
    const elbow=elbowFor(pose.hand);
    assert.ok(Math.abs(distance(elbow,SHOULDER)-UPPER_ARM_LENGTH)<.01);
    assert.ok(Math.abs(distance(elbow,pose.hand)-FOREARM_LENGTH)<.01);
  }
  for(let i=0;i<=10;i++){
    const pose=monkPose(1,i/10);
    assert.equal(distance(pose.hand,pose.mallet),0);
    assert.ok(Math.abs(distance(elbowFor(pose.hand),pose.hand)-FOREARM_LENGTH)<.01);
  }
});
test('the striking head moves downward onto the wood rather than floating upward', () => {
  function head(impact:number) {
    const { mallet }=monkPose(1,impact);
    const a=mallet.angle*Math.PI/180;
    return {x:mallet.x-MALLET_HEAD_OFFSET*Math.cos(a),y:mallet.y-MALLET_HEAD_OFFSET*Math.sin(a)};
  }
  const raised=head(0), hit=head(1);
  assert.ok(hit.y>raised.y+20);
  assert.ok(hit.x>45&&hit.x<90);
  assert.ok(hit.y>90&&hit.y<107);
});

test('striking elbow stays below the shoulder and the withdrawn mallet clears the fish', () => {
  for(let i=0;i<=100;i++) {
    const elbow=elbowFor(monkPose(i/100).hand);
    assert.ok(elbow.y > SHOULDER.y, `elbow crossed shoulder at ${i}`);
  }
  const pulled=monkPose(PULL_AT).mallet;
  assert.ok(pulled.x-MALLET_HEAD_OFFSET-8.5>109);
  const ready=monkPose(1);
  const contact=monkPose(1,1);
  assert.ok(elbowFor(ready.hand).x>ready.hand.x);
  assert.ok(elbowFor(contact.hand).x>contact.hand.x);
});
