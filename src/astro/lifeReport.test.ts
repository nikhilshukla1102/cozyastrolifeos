import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeFullChart, computeTransits, DEFAULT_SETTINGS, SAMPLE_PROFILES } from './engine';
import { answerQuestion, questions, lifeChapters, buildLifeReport, chapters, matchChapters } from './lifeReport';
import { computeCareerPathVerdict, computeDayCosmicSchedule, computeWeeklyCosmicPlan, computeYearAutoPlan } from './cosmicPlannerEngine';
import { makeBackup, readBackup } from './profileBackup';
import { periodAt, planningClock } from './chartGuidance';

const [a,b]=SAMPLE_PROFILES.map(p=>computeFullChart(p));
const plan=computeYearAutoPlan(2027,a,DEFAULT_SETTINGS);

// JPL Horizons observer quantity 31, CENTER=500@399, noon UT on 2000-01-01..04,
// Sun 10, Moon 301, Mars 499, Jupiter 599. Apparent ecliptic longitude of date.
// https://ssd-api.jpl.nasa.gov/doc/horizons.html
test('geocentric tropical positions agree with 16 JPL checks within one arcminute',()=>{
  const reference=[
    [280.3689092,223.3237860,327.9632921,25.2530685],
    [281.3883885,235.2809284,328.7389777,25.2955215],
    [282.4079450,247.1464353,329.5146759,25.3413305],
    [283.4275560,258.9692328,330.2903683,25.3904862],
  ];
  for (const [index,row] of reference.entries()) {
    const sky=computeTransits(new Date(Date.UTC(2000,0,index+1,12))).planets;
    for(const [i,id] of ['Sun','Moon','Mars','Jupiter'].entries()) {
      const p=sky.find(p=>p.id===id)!;
      assert.ok(Math.abs(p.tropicalLongitude-row[i])<1/60,id+' at '+index);
    }
  }
});

test('30 charts allow close results and multiple paths without a forced 90% match',()=>{
  const samples=Array.from({length:30},(_,i)=>computeFullChart({
    ...a.profile,time:String(i%24).padStart(2,'0')+':00',date:i<24?a.profile.date:'2004-02-29',
  }));
  const results=samples.map(computeCareerPathVerdict);
  assert.ok(new Set(results.map(v=>v.winningMode)).size===3);
  assert.ok(new Set(results.map(v=>v.modes[0].score)).size>10);
  assert.ok(results.some(v=>v.close) && results.some(v=>!v.close));
  for(const c of samples) {
    assert.equal(c.ashtakavarga.totalBindus,337);
    assert.ok(c.planets.every(p=>p.houseNumber>=1 && p.houseNumber<=12));
  }
});

test('same ascendant and sky, different career evidence, D10 and actions',()=>{
  const one=buildLifeReport(a,'2027-02-15',plan);
  const two=buildLifeReport(b,'2027-02-15',computeYearAutoPlan(2027,b,DEFAULT_SETTINGS));
  assert.equal(a.ascendantSignIndex,b.ascendantSignIndex);
  assert.equal(one.length,13);
  assert.match(one[0].summary,/Mars and Saturn meet in D10 H2/);
  assert.match(two[0].evidence.join(' '),/D10 · Saturn in Aquarius H6/);
  assert.notEqual(one[0].action,two[0].action);
  for (const id of ['business','relationships','money','education','family','property']) {
    assert.notEqual(one.find(r=>r.id===id)!.action,two.find(r=>r.id===id)!.action,id);
  }
  assert.match(one[0].timing,/Mars \/ Mercury \/ Saturn/);
  assert.match(two[0].timing,/Mercury \/ Mercury \/ Jupiter/);
  const renamed={...a,profile:{...a.profile,name:'Name has no effect'}};
  assert.deepEqual(buildLifeReport(renamed,'2027-02-15',plan),one);
  assert.notEqual(buildLifeReport(a,'2027-02-15',plan,'Employed')[0].action,one[0].action);
  assert.ok(one.every(r=>r.evidence.length>=3 && r.action && r.caution && r.headline && r.timing));
  const topics=(c:typeof a)=>computeWeeklyCosmicPlan('2027-01-01',c,DEFAULT_SETTINGS).days.map(d=>d.reading.topic);
  assert.notDeepEqual(topics(a),topics(b));
});

test('unknown and approximate times suppress unstable placements and narrow period claims',()=>{
  const unknown=computeFullChart({...a.profile,unknownBirthTime:true,time:'12:00'});
  assert.equal(unknown.reliability.limited,true);
  const report=buildLifeReport(unknown,'2027-02-15',plan);
  assert.ok(report.every(r=>r.status==='Limited timing' && !r.changes.length && !/\b[HD]\d+/.test(r.evidence.join(' '))));
  assert.deepEqual(periodAt(unknown,new Date('2027-02-15')).lords,[]);
  const approx=computeFullChart({...a.profile,uncertaintyMinutes:30});
  assert.ok(!approx.reliability.stableDivisions.includes('D10'));
  assert.ok(!buildLifeReport(approx,'2027-02-15',plan)[0].basis.includes('D10'));
});

test('Mercury turns retrograde before midnight in India and returns through the same sign',()=>{
  const changes=plan.months.flatMap(m=>m.changes);
  const station=changes.find(e=>e.date==='2027-02-09' && e.planet==='Mercury' && e.kind==='station')!;
  assert.match(station.time,/^23:/);
  const mercury=(ms:number)=>computeTransits(new Date(Date.parse(station.iso)+ms)).planets.find(p=>p.id==='Mercury')!;
  assert.equal(mercury(-60000).isRetrograde,false);
  assert.equal(mercury(60000).isRetrograde,true);
  assert.ok(changes.filter(t=>t.title.includes('Mercury enters Aquarius')).length>=2);
  assert.ok(plan.followingChanges.every(e=>e.date.startsWith('2028-')));
  assert.ok(buildLifeReport(a,'2027-12-31',plan)[0].changes.some(e=>e.date.startsWith('2028-')));
  for(const event of changes.filter(e=>e.kind==='period')) {
    assert.equal(periodAt(a,new Date(event.iso)).antar,event.planet);
  }
});

test('moving the planning location changes sunrise and date without moving the natal chart',()=>{
  const moved=computeFullChart({...a.profile,planningPlace:{placeName:'New York',latitude:40.71,longitude:-74,timezoneId:'America/New_York',utcOffsetMinutes:-300}});
  assert.deepEqual(moved.planets,a.planets);
  assert.equal(planningClock(moved.profile).noon('2027-07-01').getUTCHours(),16);
  assert.notEqual(computeDayCosmicSchedule('2027-07-01',a,a.settings).sunriseLocal,computeDayCosmicSchedule('2027-07-01',moved,moved.settings).sunriseLocal);
});

test('Kundali search exposes supported, ambiguous and unsupported questions',()=>{
  for(const ch of chapters)assert.equal(matchChapters(ch.question)[0].id,ch.id);
  assert.equal(matchChapters('when could I marry?')[0].id,'relationships');
  assert.equal(matchChapters('career or business').length,2);
  assert.equal(matchChapters('pizza').length,0);
});

test('backup import makes a fresh profile and rejects invalid coordinates or format',()=>{
  const data={tasks:[],customHabits:[],executionGoals:[],journal:[],wellnessMap:{},work:'Employed' as const};
  const result=readBackup(makeBackup(a.profile,data));
  assert.notEqual(result.profile.id,a.profile.id);
  assert.deepEqual(result.data,data);
  assert.throws(()=>readBackup('{}'));
  assert.throws(()=>readBackup(makeBackup({...a.profile,latitude:101},data)));
});

test('focused questions provide comparison, interview, strength and timing answers',()=>{
  const findings=buildLifeReport(a,'2027-02-15',plan);
  for(const question of questions) {
    const topics=matchChapters(question);
    assert.equal(topics.length,1,question);
    const chapter=findings.find(r=>r.id===topics[0].id)!;
    const answer=answerQuestion(question,chapter,a,plan);
    assert.equal(answer.question,question);
    assert.ok(answer.evidence.length>0);
  }
  assert.notEqual(answerQuestion(questions[1],findings[0],a,plan).action,answerQuestion(questions[2],findings[0],a,plan).action);
  assert.equal(lifeChapters(a).length,a.vimshottariDashas.length);
});

test('only confirmed, recent check-ins for this profile contribute to the routine chapter',()=>{
  const log={
    dateYmd:'2027-02-15',waterGlasses:7,gymMinutes:40,gymType:'Strength' as const,
    sleepHours:6,sleepQuality:5,mood:'focused' as const,energy:3,noPhoneMorning:true,
    journalEntry:'Private note',completedHabitIds:[],checkInConfirmed:true,
  };
  const report=buildLifeReport(a,'2027-02-15',plan,'Exploring',{tasks:[],wellnessMap:{
    '2027-02-15':log,'2027-02-14':{...log,checkInConfirmed:false,sleepHours:9},
    '2027-02-08':{...log,sleepHours:4},'2027-02-16':{...log,sleepHours:10},
  }});
  const routine=report.find(r=>r.id==='routine')!;
  assert.match(routine.checkIns!.join(' '),/1 confirmed check-in averaging 6.0 hours/);
  assert.doesNotMatch(JSON.stringify(report),/Private note/);
  assert.doesNotMatch(JSON.stringify(buildLifeReport(b,'2027-02-15',plan)),/confirmed check-in/);
});

test('Ask keeps upcoming changes inside the requested week, month or year',()=>{
  const self=buildLifeReport(a,'2027-02-25',plan).find(r=>r.id==='self')!;
  for (const horizon of ['week','month','year']) {
    const answer=answerQuestion('What should I focus on this '+horizon+'?',self,a,plan);
    assert.ok(answer.changes.every(e=>e.date>=self.date && e.date<=answer.until));
    if (horizon==='month') assert.equal(answer.until,'2027-02-28');
    if (horizon==='year') assert.equal(answer.until,'2027-12-31');
  }
});
