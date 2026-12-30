import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {computeFullChart,computeTransits,SAMPLE_PROFILES} from './engine';
import {catalogue,fiveYearQuery,makeBook,type ReportId} from './reportBook';
import {yearSections,yearWindows} from './reportYears';
import {pairTone,transitBindu,yogaKaraka} from './vedAstro';
import {periodAt,planningClock} from './chartGuidance';
import {renderBook} from './reportPdf';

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
  const pdf=await PDFDocument.load(await renderBook(book));
  assert.ok(pdf.getPageCount()>=30);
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
  assert.match(text,/Friendship/);
  assert.doesNotMatch(text,/Love & partnership/);
  const other=computeFullChart(SAMPLE_PROFILES[1]);
  assert.notDeepEqual(yearSections(c,d,'Exploring')[1],report(['annual'],2032,other).sections[1]);
});
test('unknown time withholds unstable houses and marriage dates',()=>{
  const uncertain=computeFullChart({...c.profile,unknownBirthTime:true});
  const b=report(['annual','traits','raj','dosha'],2032,uncertain);
  assert.doesNotMatch(JSON.stringify(b),/\bH\d+\b|Muntha|bindus|rupas|\bD9\b/);
  assert.match(JSON.stringify(b),/stable|consistent/);
});
test('empty, pre-birth and overflowing year selections return explicit errors',()=>{
  assert.throws(()=>report([]),/at least/);
  assert.throws(()=>report(['annual'],1900),/birth/);
  assert.throws(()=>report(['five'],9998),/starting year/);
});
