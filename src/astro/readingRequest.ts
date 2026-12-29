import { chapters, matchChapters } from './lifeReport';

export type Horizon = 'day'|'week'|'month'|'year'|'range'|'return';
export type Window = {start:string;end:string;kind:Horizon};
export type Request = {question:string;topics:string[];windows:Window[];planet?:string;house?:number;focus?:'dasha'|'transit'|'why'|'action'};
export const minimumDate='1000-01-01', maximumDate='9998-12-31';
export const ymd=(d:Date)=>d.toISOString().slice(0,10);
export const plusDays=(d:string,n:number)=>ymd(new Date(Date.parse(d+'T12:00Z')+n*86400000));
export const validDay=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>=minimumDate&&s<=maximumDate&&Number.isFinite(Date.parse(s))&&ymd(new Date(s))===s;
export function yearDate(day:string,year:number){
  const next=year+day.slice(4);
  return validDay(next)?next:year+'-02-28';
}
export function span(date:string,kind:Horizon='day',through=date):Window {
  if(!validDay(date))throw Error('Choose a valid four-digit year and calendar date.');
  const y=date.slice(0,4), m=date.slice(0,7);
  if(kind==='year'||kind==='return')return {start:y+'-01-01',end:y+'-12-31',kind};
  if(kind==='month')return {start:m+'-01',end:ymd(new Date(Date.UTC(+y,+date.slice(5,7),0))),kind};
  const end=kind==='range'?through:kind==='week'?plusDays(date,6):date;
  if(!validDay(end)||end<date)throw Error('The end date must be a valid date on or after the start.');
  if(+end.slice(0,4)-Number(y)>4)throw Error('Use up to five calendar years per range, or compare two individual years.');
  return {start:date,end,kind};
}

const months='january february march april may june july august september october november december'.split(' ');
const monthNames=months.flatMap(m=>[m,m.slice(0,3)]).concat('sept').join('|');
const pad=(n:number)=>String(n).padStart(2,'0');
const monthNo=(name:string)=>months.findIndex(m=>m.slice(0,3)===name.slice(0,3))+1;
const names:Record<string,string>={
  career:'naukri|nokri|kaam|job|promotion|office|career|नौकरी|करियर|નોકરી|કારકિર્દી',
  business:'business|vyapar|karobar|व्यापार|बिजनेस|વ્યવસાય|ધંધો',
  relationships:'shaadi|shadi|vivah|pyaar|breakup|divorce|शादी|विवाह|प्यार|લગ્ન|પ્રેમ',
  money:'paisa|paise|धन|पैसे|પૈસા|finances|salary|savings',
  education:'padhai|exam|पढ़ाई|शिक्षा|પરીક્ષા',family:'ghar|parivar|परिवार|કુટુંબ',
  travel:'relocat\\w*|videsh|विदेश|વિદેશ',purpose:'dharma|धर्म|ધર્મ',routine:'सेहत|આરોગ્ય|overload|burnout',
  self:'life|personal|kundali|kundli|future|forecast|prediction|rashifal|कुंडली|કુંડળી'
};
const grahas:Record<string,string>={
  Sun:'sun|surya|सूर्य|સૂર્ય',Moon:'moon|chandra|चंद्र|ચંદ્ર',Mars:'mars|mangal|मंगल|મંગળ',
  Mercury:'mercury|budh|बुध|બુધ',Jupiter:'jupiter|guru|brihaspati|गुरु|ગુરુ',Venus:'venus|shukra|शुक्र|શુક્ર',
  Saturn:'saturn|shani|शनि|શનિ',Rahu:'rahu|राहु|રાહુ',Ketu:'ketu|केतु|केतુ'
};
const contains=(t:string,words:string)=>new RegExp('(?:^|[^\\p{L}\\p{M}])(?:'+words+')(?![\\p{L}\\p{M}])','u').test(t);
function parseDates(t:string,base:string,today:string,defaultWindow:Window) {
  const localMonths=['जनवरी|જાન્યુઆરી','फरवरी|फ़रवरी|ફેબ્રુઆરી','मार्च|માર્ચ','अप्रैल|એપ્રિલ','मई|મે','जून|જૂન','जुलाई|જુલાઈ','अगस्त|ઑગસ્ટ|ઓગસ્ટ','सितंबर|सितम्बर|સપ્ટેમ્બર','अक्टूबर|ઓક્ટોબર','नवंबर|नवम्बर|નવેમ્બર','दिसंबर|दिसम्बर|ડિસેમ્બર'];
  localMonths.forEach((name,i)=>{t=t.replace(new RegExp('(?<![\\p{L}\\p{M}])(?:'+name+')(?![\\p{L}\\p{M}])','gu'),months[i])});
  const fullYear=t.match(/\b[1-9]\d{3}\b/)?.[0]??base.slice(0,4);
  const found:{pos:number;window:Window}[]=[];
  const collect=(re:RegExp,make:(match:RegExpExecArray)=>Window)=>{
    let m;
    while((m=re.exec(t))){
      found.push({pos:m.index,window:make(m)});
      t=t.slice(0,m.index)+' '.repeat(m[0].length)+t.slice(m.index+m[0].length);
    }
  };
  collect(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/g,m=>span(m[1]+'-'+pad(+m[2])+'-'+pad(+m[3])));
  collect(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/g,m=>{
    if(+m[1]<=12&&+m[2]<=12&&m[1]!==m[2])throw Error('That date has two possible meanings. Write the month in words or use YYYY-MM-DD.');
    const us=+m[2]>12;return span(m[3]+'-'+pad(+m[us?1:2])+'-'+pad(+m[us?2:1]));
  });
  const wordDate=new RegExp('\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+)?('+monthNames+')\\b(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b)?(?:,?\\s+(\\d{4}))?','g');
  collect(wordDate,m=>{
    const d=m[1]||m[3];
    return span((m[4]||fullYear)+'-'+pad(monthNo(m[2]))+'-'+pad(Number(d||1)),d?'day':'month');
  });
  collect(/\b(\d{4})-(\d{2})\b/g,m=>span(m[1]+'-'+m[2]+'-01','month'));
  collect(/\b([1-9]\d{3})\b/g,m=>span(m[1]+'-01-01','year'));
  if(found.length){
    const times=found.sort((a,b)=>a.pos-b.pos).map(x=>x.window);
    if(times.length>2)throw Error('Ask about one period or compare two dates at a time.');
    if(times.length===2 && !/\b(vs|versus|compare|comparison|or|better|rather)\b/.test(t) && /\b(to|until|through|from|between)\b|[-–—]/.test(t))return [span(times[0].start,'range',times[1].end)];
    return times;
  }
  if(/\d+[/-]\d+/.test(t))throw Error('Please enter a full date such as 2036-02-15.');
  if(/\b(?:today|right now|current (?:dasha|transits?))\b|aaj|आज|આજે/.test(t))return [span(today)];
  if(/\b(tomorrow|yesterday)\b/.test(t))return [span(plusDays(today,t.includes('tomorrow')?1:-1))];
  const rel=t.match(/\b(next|this|current|last|previous|following)\s+(?:(\d+)\s+)?(days?|weeks?|months?|years?)\b/);
  if(rel){
    const dir=/last|previous/.test(rel[1])?-1:/this|current/.test(rel[1])?0:1;
    const date=dir===0?today:base;
    const n=Number(rel[2]||1);
    if(!Number.isFinite(n)||n<1||n>1826)throw Error('Please specify a shorter period.');
    const [y,m]=date.split('-').map(Number);
    if(rel[2]){
      const end=rel[3].startsWith('month')?ymd(new Date(Date.UTC(y,m-1+n,Math.min(+date.slice(8),new Date(Date.UTC(y,m+n,0)).getUTCDate())))):
        rel[3].startsWith('year')?yearDate(date,y+n):plusDays(date,n*(rel[3].startsWith('week')?7:1));
      if(dir<0)throw Error('Please use an explicit start and end date for a past range.');
      return [span(date,'range',plusDays(end,-1))];
    }
    if(rel[3]==='month')return [span(ymd(new Date(Date.UTC(y,m-1+dir,1))),'month')];
    if(rel[3]==='year')return [span((y+dir)+'-01-01','year')];
    if(rel[3]==='week')return [span(plusDays(date,dir*7),'week')];
    return [span(plusDays(date,dir))];
  }
  return [defaultWindow];
}
export function requestFor(input:string,chosen:Window,today:string,last?:Request,matchedTopic?:string):Request {
  const question=input.trim();
  const t=question.toLowerCase().replace(/[०-९૦-૯]/g,v=>String(v.charCodeAt(0)-(v<'૦'?2406:2790)));
  const focus=contains(t,'dasha|dasa|dashas|mahadasha|antardasha|pratyantardasha|दशा|દશા')?'dasha':contains(t,'transits?|gochar|गोचर|ગોચર')?'transit':
    /\b(why|explain|reason)\b/.test(t)?'why':/\b(action|prepare|steps|do next)\b/.test(t)?'action':undefined;
  const planet=Object.keys(grahas).find(id=>contains(t,grahas[id]));
  const h=t.match(/\b(?:house|h|bhava)\s*(\d+)\b|\b(\d+)(?:th|st|rd|nd)?\s+(?:house|bhava)/);
  const house=h?Number(h[1]||h[2]):undefined;
  if(house!=null&&(house<1||house>12))throw Error('Choose a house between 1 and 12.');
  const solar=/varsha\s*phal|solar return|वर्षफल|વર્ષફળ/.test(t);
  let windows=parseDates(t.replace(/\bmay (i|we|my|the|be)\b/g,'$1'),chosen.start,today,chosen);
  if(solar)windows=windows.map(w=>span(w.start,'return'));
  const topics=new Set(matchChapters(question).map(c=>c.id));
  if(/\b(?:love|marriage|arranged|spouse|wedding)\b/.test(t))topics.add('relationships');
  if(/\b(study|school|exam|college|university)\b/.test(t))topics.add('education');
  for(const [id,keys] of Object.entries(names))if(contains(t,keys))topics.add(id);
  if(house)topics.add(chapters.find(c=>c.house===house)?.id||'self');
  if(topics.size>1)topics.delete('self');
  if(/business partnership/i.test(question))topics.delete('relationships');
  if(/\b(?:salary|income)\b/i.test(question)&&!/(job|career|promotion|review)/i.test(question))topics.delete('career');
  const follow=!topics.size && !!last && (focus||planet||house||windows[0]!==chosen||/what about|that|then|more detail|compare|and |when|how so|what else/.test(t));
  if(follow)last.topics.forEach(id=>topics.add(id));
  if(follow&&last&&last.windows.length===2&&windows[0]===chosen&&chosen.start===last.windows[0].start&&chosen.end===last.windows[0].end)windows=last.windows;
  if(!topics.size&&(planet||focus==='dasha'||focus==='transit'||solar||(/^\s*(?:in |for |on )?\d{4}/.test(t)&&windows[0]!==chosen)))topics.add('self');
  if(!topics.size&&!last&&windows[0]!==chosen&&/\b(year|month|date|period|how|what|when|outlook)\b/.test(t))topics.add('self');
  if(!topics.size&&chapters.some(ch=>ch.id===matchedTopic))topics.add(matchedTopic!);
  if(!topics.size)throw Error('Which part of your chart should I read? Try a life topic, a planet or a house.');
  if(topics.size>3)throw Error('Choose up to three life areas to compare in detail.');
  return {question,windows,topics:[...topics],focus,planet:planet??(follow?last?.planet:undefined),house:house??(follow?last?.house:undefined)};
}
