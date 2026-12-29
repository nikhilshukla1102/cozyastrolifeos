import test from 'node:test';
import assert from 'node:assert/strict';
import {computeFullChart,computeTransits,SAMPLE_PROFILES} from './engine';
import {computeYearAutoPlan} from './cosmicPlannerEngine';
import {forecastYears,makeForecasts,solarReturn} from './kundaliForecast';
import {requestFor,span,yearDate} from './readingRequest';
import {gochara,lordRole,transitWeight} from './readingRules';
import {periodAt,planningClock} from './chartGuidance';
import {signedDelta} from './timeAndAyanamsa';
import {chapters} from './lifeReport';

const c=computeFullChart(SAMPLE_PROFILES[0]);
const today='2026-02-15';
const day=span(today);
const year=span('2036-02-15','year');
const ask=(q:string)=>requestFor(q,day,today);
const plan=(year:number)=>computeYearAutoPlan(year,c,c.settings);
const plans=[plan(2026),plan(2036)];
test('dates in text override the calendar in both directions, including leap years',()=>{
  assert.deepEqual(ask('Career in 2036?').windows,[year]);
  assert.deepEqual(requestFor('Career in 2026?',year,today).windows,[span(today,'year')]);
  for(const value of ['2036-02-29','29 February 2036','Feb 29, 2036','29/02/2036']){
    assert.deepEqual(ask('Work on '+value).windows,[span('2036-02-29')]);
  }
  assert.equal(yearDate('2036-02-29',2037),'2037-02-28');
  assert.throws(()=>ask('career on 2035-02-29'));
  assert.throws(()=>ask('job 03/04/2036'),/two possible/);
  assert.throws(()=>ask('Tell me about pizza'));
});
test('month, year, rolling interval and comparison preserve intent',()=>{
  const previous=ask('career in 2036');
  const march=requestFor('What about March?',year,today,previous);
  assert.deepEqual(march.topics,['career']);
  assert.equal(march.windows[0].end,'2036-03-31');
  assert.deepEqual(ask('marriage from 2035-12-29 to 2036-01-03').windows,[span('2035-12-29','range','2036-01-03')]);
  assert.equal(ask('job next 12 months').windows[0].end,'2027-02-14');
  assert.deepEqual(ask('compare job in 2026 and 2036').windows,[span(today,'year'),year]);
  assert.deepEqual(ask('Should I relocate for a job in March?').topics,['career','travel']);
  assert.deepEqual(ask('What about the 10th house in 2036?').house,10);
  assert.deepEqual(ask('job 2026-02-15').windows,[day]);
});
test('common Hindi, Hinglish and Gujarati questions resolve local dates and topics',()=>{
  assert.equal(ask('Meri shaadi kab hogi in 2036?').topics[0],'relationships');
  assert.equal(ask('मेरी नौकरी मार्च २०३६').windows[0].end,'2036-03-31');
  assert.equal(ask('લગ્ન મે ૨૦૩૬').windows[0].start,'2036-05-01');
});
test('a full 2036 reading includes every smaller period and every relevant change stays in bounds',()=>{
  const result=makeForecasts(c,ask('career in 2036'),plans)[0];
  assert.equal(result.finding.date,year.start);
  assert.equal(result.finding.until,year.end);
  assert.deepEqual(result.stages.map(p=>p.date),['2036-01-01','2036-05-09','2036-06-30','2036-09-24','2036-11-24']);
  assert.ok(result.finding.changes.every(t=>t.date>=year.start&&t.date<=year.end));
  assert.ok(result.finding.changes.some(t=>t.date==='2036-02-29'&&t.planet==='Mercury'));
  assert.match(result.stages[3].reason,/Mars occupies Aquarius H10/);
  assert.ok(result.steps.some(s=>s.body.some(b=>b.includes('birth Moon'))));
  assert.ok(result.steps.some(s=>s.body.some(b=>b.includes('D10'))));
  assert.equal(new Set(result.stages.map(s=>s.theme)).size,5);
  assert.ok(result.stages.some(s=>s.transit));
  for (const s of result.stages) if(s.transit){
    const t=Date.parse(s.transit.iso);
    assert.ok(s.startMs<=t && t<s.endMs);
  }
});
test('projected dates change both the dasha and the explanation',()=>{
  const [one,two]=makeForecasts(c,ask('Compare career on 15 February 2026 and 15 February 2036'),plans);
  assert.equal(one.anchor,'Mars / Saturn / Jupiter');
  assert.equal(two.anchor,'Rahu / Saturn / Venus');
  assert.notEqual(one.finding.summary,two.finding.summary);
  const clock=planningClock(c.profile);
  assert.equal(two.anchor,periodAt(c,clock.noon('2036-02-15')).label);
});
test('solar return converges on the natal sidereal Sun, progresses Muntha and crosses calendar years',()=>{
  const sr=solarReturn(c,2036);
  const sun=sr.planets.find(p=>p.id==='Sun')!;
  assert.ok(Math.abs(signedDelta(sun.siderealLongitude,c.planets.find(p=>p.id==='Sun')!.siderealLongitude))<0.00001);
  assert.equal(sr.m,(c.ascendantSignIndex+46)%12);
  assert.deepEqual(forecastYears(c,ask('Varshaphal 2036')),[2036,2037]);
  assert.throws(()=>solarReturn(c,1989));
});
test('Rashisvara counts from the natal Moon, Jyotish assigns houses from the ascendant',()=>{
  const mercury=computeTransits(planningClock(c.profile).noon(today),c.settings,c.ascendantSignIndex).planets.find(p=>p.id==='Mercury')!;
  const go=gochara(c,mercury)!;
  assert.equal(go.fromAsc,10);
  assert.equal(go.fromMoon,3);
  assert.equal(go.supportive,false);
  assert.equal(lordRole(c,'Saturn',[10])?.linked,true);
  assert.match(lordRole(c,'Saturn',[10])!.description,/H9 and H10/);
  assert.ok(transitWeight('Moon','day')>transitWeight('Saturn','day'));
  assert.ok(transitWeight('Moon','year')<transitWeight('Saturn','year'));
});
test('limited birth time hides house-based predictions and the personal date timeline',()=>{
  const unknown=computeFullChart({...c.profile,unknownBirthTime:true,time:'12:00'});
  const limited=makeForecasts(unknown,ask('Career in 2036'),[computeYearAutoPlan(2036,unknown,unknown.settings)])[0];
  assert.equal(limited.stages.length,0);
  assert.equal(limited.finding.status,'Limited timing');
  assert.doesNotMatch(JSON.stringify(limited),/\bH\d+|\bD10\b|Rahu \/ Saturn/);
  assert.throws(()=>solarReturn(unknown,2036),/recorded/);
});
test('all topic cards carry dated, profile-specific evidence without undefined text',()=>{
  for(const ch of chapters){
    const req={...ask(ch.question),topics:[ch.id],windows:[year]};
    const [result]=makeForecasts(c,req,plans);
    assert.equal(result.finding.id,ch.id);
    assert.ok(result.stages.every(s=>s.reason&&s.action&&s.theme));
    assert.doesNotMatch(JSON.stringify(result),/undefined|NaN/);
  }
});
