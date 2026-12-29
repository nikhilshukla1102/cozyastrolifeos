import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {minimumDate,maximumDate,validDay} from '../astro/readingRequest';

export function YearInput({year,change,label='Reading year'}:{year:number;change:(v:number)=>void;label?:string}){
  const [value,set]=useState(String(year));
  useEffect(()=>set(String(year)),[year]);
  return <div className="inline-flex items-center gap-1">
    <button type="button" className="astro-icon" aria-label="Previous year" disabled={year<=1000} onClick={()=>change(year-1)}><ChevronLeft size={16}/></button>
    <input type="text" className="astro-small text-center w-[5rem] font-mono" inputMode="numeric" value={value} aria-label={label} maxLength={4}
      onFocus={e=>e.target.select()} onBlur={()=>set(String(year))}
      onChange={e=>{const s=e.target.value.replace(/\D/g,'');set(s);if(s.length===4&&+s>=1000&&+s<9999)change(+s)}}/>
    <button type="button" className="astro-icon" aria-label="Next year" disabled={year>=9998} onClick={()=>change(year+1)}><ChevronRight size={16}/></button>
  </div>;
}

export function DateField({value,change,label='Reading date'}:{value:string;change:(s:string)=>void;label?:string}){
  const [draft,setDraft]=useState(value);
  useEffect(()=>setDraft(value),[value]);
  return <label className="astro-meta flex gap-2 flex-wrap items-center">{label}
    <input type="date" aria-label={label} className="astro-small min-w-0" min={minimumDate} max={maximumDate} value={draft}
      onBlur={()=>setDraft(value)}
      onChange={e=>{const d=e.target.value;setDraft(d);if(validDay(d))change(d)}}/>
  </label>;
}

export function ReadingDate({day,today,change,zone}:{day:string;today:string;change:(d:string)=>void;zone:string}){
  return <div className="flex gap-2 flex-wrap items-center justify-between">
    <DateField value={day} change={change}/>
    <div className="flex gap-2 items-center flex-wrap">
      <span className="astro-meta">{zone}</span>
      {day!==today&&<button type="button" className="astro-small" onClick={()=>change(today)}>Use today</button>}
    </div>
  </div>;
}
