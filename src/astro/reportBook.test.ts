import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {computeFullChart,computeTransits,SAMPLE_PROFILES} from './engine';
import {catalogue,fiveYearQuery,makeBook,type ReportId} from './reportBook';
import {yearSections,yearWindows} from './reportYears';
import {pairTone,transitBindu,yogaKaraka} from './vedAstro';
import {periodAt,planningClock} from './chartGuidance';
import {renderBook} from './reportPdf';
import {signedDelta} from './timeAndAyanamsa';
import {birthDiagrams,diagramCells} from './reportCharts';
import {readMonths} from './reportMonths';

const c=computeFullChart(SAMPLE_PROFILES[0]);
const report=(ids:ReportId[],year=2032,chart=c)=>makeBook({chart,ids,year,work:'Exploring'});
const d=yearWindows(c,2032);
test('five-year chat follows an explicit year and puts the requested topic first',()=>{
  const q=fiveYearQuery('How is my career over the next five years from 2032?',2027);
  assert.deepEqual(q,{year:2032,focus:'career'});
  assert.equal(fiveYearQuery('career in the last five years',2027),undefined);
  assert.equal(fiveYearQuery('career in April 2032',2027),undefined);
  assert.match(yearSections(c,d,'Exploring',q?.focus)[1].blocks[0].title,/Career/);
});
test('VedAstro classifications are ordered and bindus are sign-specific',()=>{
  assert.equal(pairTone('Sun','Moon'),'supportive');
  assert.equal(pairTone('Moon','Sun'),'mixed');
  assert.equal(pairTone('Saturn','Moon'),'demanding');
  assert.equal(pairTone('invalid','Sun'),undefined);
  assert.deepEqual(yogaKaraka({...c,ascendantSignIndex:6}),['Moon','Mercury','Saturn']);
  for(let i=0;i<12;i++){
    const pts=c.ashtakavarga.bhinna.Jupiter[i];
    assert.equal(transitBindu(c,'Jupiter',i)?.value,pts*1.25-5);
  }
  assert.equal(transitBindu(c,'Rahu',0),undefined);
});
test('every half-open window agrees with the natal periods and the sky on both sides of each boundary',()=>{
  const clock=planningClock(c.profile);
  assert.equal(clock.localDate(new Date(d.from)),'2032-01-01');
  assert.equal(clock.localDate(new Date(d.until-1)),'2032-12-31');
  assert.equal(d.until-d.from,366*86400000);
  let cursor=d.from;
  for(const w of d.windows){
    assert.equal(w.start,cursor);
    assert.ok(w.end>w.start);
    cursor=w.end;
    assert.equal(w.phase?.label,periodAt(c,new Date(w.start)).label);
    for(const t of [w.start+1100,w.end-1100]){
      const sky=computeTransits(new Date(t),c.settings,c.ascendantSignIndex).planets;
      for(const p of w.sky){
        const check=sky.find(q=>q.id===p.id)!;
        assert.equal(check.signIndex,p.signIndex);
        assert.equal(check.isRetrograde,p.isRetrograde);
      }
    }
  }
  assert.equal(cursor,d.until);
});
test('custom five years include 35 areas and no duplicate first annual report',async()=>{
  const book=report(catalogue.map(row=>row[0]));
  const areas=book.sections.filter(s=>s.title==='Seven areas of life');
  assert.equal(areas.length,5);
  assert.equal(areas.flatMap(s=>s.blocks).length,35);
  areas.forEach((s,i)=>assert.ok(s.blocks.every(b=>b.date?.startsWith((2032+i)+'-'))));
  assert.equal(book.sections.filter(s=>s.title==='Marriage timing')[0].blocks.length,7);
  assert.ok(book.sections.some(s=>s.title==='Raj Yog'));
  assert.ok(book.sections.some(s=>s.title==='Dosha check'));
  assert.doesNotMatch(JSON.stringify(book),/undefined|NaN|Infinity/);
  assert.equal(book.sections.length,29);
  const months=book.sections.flatMap(sec=>sec.months??[]);
  assert.equal(months.length,60);
  assert.equal(months[0].key,'2032-01');
  assert.equal(months.at(-1)?.key,'2036-12');
  assert.equal(new Set(months.map(m=>m.key)).size,60);
  assert.equal(months[1].end-months[1].start,29*86400000);
  assert.ok(new Set(months.map(m=>m.lead.reading+' '+m.basis)).size>=55);
  const clock=planningClock(c.profile);
  for(const [i,m] of months.entries()){
    if(i)assert.equal(months[i-1].end,m.start);
    assert.ok(m.highlights.length>=1&&m.highlights.length<=3);
    assert.equal(m.chart?.bodies.length,9);
    assert.equal(m.chart?.highlight,m.lead.house);
    assert.equal(m.chart?.asc,c.ascendantSignIndex);
    assert.match(m.periods[0],new RegExp(periodAt(c,new Date(m.start)).label));
    for(const e of m.highlights){
      const at=new Date(e.iso);
      assert.equal(e.date,clock.localDate(at));
      assert.equal(e.date.slice(0,7),m.key);
      assert.ok(at.getTime()>=m.start&&at.getTime()<m.end);
      assert.equal(e.period,periodAt(c,at).label);
      const sky=computeTransits(at,c.settings,c.ascendantSignIndex).planets;
      const p=sky.find(p=>p.id===e.planet)!;
      assert.equal(p.houseNumber,e.house);
      if(e.iso===m.lead.iso){
        for(const body of m.chart!.bodies){
          assert.equal(body.sign,sky.find(x=>x.id===body.id)!.signIndex);
        }
      }
      if(e.kind==='contact'){
        const target=c.planets.find(p=>p.id===e.target)!;
        assert.ok(Math.abs(signedDelta(p.siderealLongitude+30*(e.distance!-1),target.siderealLongitude))<0.0001);
        assert.equal(e.receiving,target.houseNumber);
      }
    }
  }
  const pdf=await PDFDocument.load(await renderBook(book));
  assert.ok(pdf.getPageCount()>=90);
  assert.equal(pdf.getPage(1).node.Annots()?.size(),90);
  assert.match(pdf.getTitle()!,/2032 – 2036/);
});
test('single report excludes other chapters and private birth notes',()=>{
  const profile={...c.profile,notes:'secret journal'};
  const single=report(['finance'],2032,{...c,profile});
  assert.deepEqual(single.sections.map(s=>s.title),['Finance analysis']);
  assert.doesNotMatch(JSON.stringify(single),/secret journal|Marriag|Raj Yog/);
});
test('birth-year windows start at birth, and readings adjust for children and different charts',()=>{
  const start=yearWindows(c,+c.profile.date.slice(0,4));
  assert.equal(start.from,Date.parse(c.utcIso));
  const text=JSON.stringify(yearSections(c,start,'Exploring'));
  const partial=readMonths(c,start,'Exploring');
  assert.equal(partial[0].start,Date.parse(c.utcIso));
  assert.equal(partial.length,13-Number(c.profile.date.slice(5,7)));
  assert.match(text,/Friendship/);
  assert.doesNotMatch(text,/Love & partnership/);
  const other=computeFullChart(SAMPLE_PROFILES[1]);
  assert.notDeepEqual(yearSections(c,d,'Exploring')[1],report(['annual'],2032,other).sections[1]);
});
test('unknown time withholds unstable houses and marriage dates',()=>{
  const uncertain=computeFullChart({...c.profile,unknownBirthTime:true});
  const b=report(['annual','traits','raj','dosha'],2032,uncertain);
  assert.deepEqual(b.charts,[]);
  assert.equal(b.sections[0].months?.length,12);
  assert.ok(b.sections[0].months!.every(m=>!m.chart&&m.highlights.every(e=>!e.target&&!e.house)));
  assert.doesNotMatch(JSON.stringify(b),/\bH\d+\b|Muntha|bindus|rupas|\bD9\b/);
  assert.match(JSON.stringify(b),/stable|consistent/);
});
test('North Indian charts preserve all natal and divisional sign placements and highlight stable charts only',()=>{
  const charts=birthDiagrams(c);
  assert.equal(charts.length,4);
  charts.forEach((d,i)=>{
    const natal=c.divisionalCharts[(['D1','D9','D10','D2'] as const)[i]];
    assert.equal(d.asc,natal.ascendantSignIndex);
    assert.equal(d.bodies.length,9);
    for(const b of d.bodies)assert.equal(b.house,natal.placements.find(p=>p.id===b.id)?.houseNumber);
    const cells=diagramCells(d);
    assert.equal(cells.length,12);
    assert.equal(cells.flatMap(h=>h.labels).length,9);
  });
  const approx={...c,reliability:{...c.reliability,approximate:true,stableDivisions:['D1' as const]}};
  assert.equal(birthDiagrams(approx).length,1);
  assert.ok(birthDiagrams(approx)[0].bodies.every(b=>b.degree===undefined));
});
test('empty, pre-birth and overflowing year selections return explicit errors',()=>{
  assert.throws(()=>report([]),/at least/);
  assert.throws(()=>report(['annual'],1900),/birth/);
  assert.throws(()=>report(['five'],9998),/starting year/);
});
