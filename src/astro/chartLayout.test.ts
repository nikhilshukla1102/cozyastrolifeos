import test from 'node:test';
import assert from 'node:assert/strict';
import { chartAspects, chartBodies, housePolygon, packHouse, type Point } from './chartLayout';
import { computeFullChart, computeTransits, SAMPLE_PROFILES } from './engine';
import { computeDivisionalSign } from './divisional';

const chart = computeFullChart(SAMPLE_PROFILES[0]);
const sky = computeTransits(new Date('2027-04-10T00:00Z')).planets;

test('all nine transits are projected into the chosen varga and counted from its ascendant', () => {
  for (const division of Object.values(chart.divisionalCharts)) {
    const bodies = chartBodies(division,chart.planets,sky);
    assert.equal(bodies.length,18);
    for (const b of bodies) {
      const sign = computeDivisionalSign(b.longitude,division.code);
      assert.equal(b.sign,sign);
      assert.equal(b.house,1+(12+sign-division.ascendantSignIndex)%12);
    }
    const aspects = chartAspects(bodies,false);
    assert.equal(aspects.length,15);
    assert.ok(aspects.every(a => !a.source.transit));
    for (const [planet, expected] of Object.entries({Mars:[4,7,8], Jupiter:[5,7,9], Saturn:[3,7,10], Moon:[7]})) {
      assert.deepEqual(aspects.filter(a => a.source.id===planet).map(a => (a.targetHouse-a.source.house+12)%12+1),expected);
    }
  }
});

test('the wheel includes conjunctions across the Aries boundary and counts each pair once', () => {
  const bodies = chartBodies(chart.divisionalCharts.D1,chart.planets,[]).slice(0,3);
  bodies[0].longitude=359;
  bodies[1].longitude=1;
  bodies[2].longitude=90;
  const aspects = chartAspects(bodies,true);
  assert.equal(aspects.length,3);
  assert.equal(aspects.filter(a => a.label.startsWith('Conjunction')).length,1);
  assert.equal(aspects.filter(a => a.label.startsWith('Square')).length,2);
});

function inside([x,y]: Point, poly: Point[]) {
  const sides = poly.map(([x0,y0],i) => {
    const [x1,y1]=poly[(i+1)%poly.length];
    return (x1-x0)*(y-y0) - (y1-y0)*(x-x0);
  });
  return sides.every(v=>v>=0) || sides.every(v=>v<=0);
}

test('badges stay inside each polygon without overlap, including an 18-body stress case', () => {
  for (const style of ['north','east','south','western'] as const) {
    for (let i=0;i<12;i++) {
      const poly=housePolygon(style,i+1,i);
      for (let count=0;count<=18;count++) {
        const {slots,label,width,height}=packHouse(poly,count);
        assert.equal(slots.length,count);
        slots.forEach(([x,y],j) => {
          for (const dx of [-width/2,width/2]) {
            for (const dy of [-height/2,height/2]) assert.ok(inside([x+dx,y+dy],poly));
          }
          assert.ok(Math.abs(y-label[1])>height);
          for (const [u,v] of slots.slice(j+1)) assert.ok(Math.abs(u-x)>width || Math.abs(v-y)>height);
        });
      }
    }
  }
});
