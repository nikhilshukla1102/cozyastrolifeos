import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { makeBackup, readBackup } from '../astro/profileBackup';
import { birthplaceTimezone, validCoordinates } from '../astro/birthplace';
import { DEFAULT_CITIES } from '../astro/constants';
import type { BirthProfile } from '../astro/types';
import type { PlannerData } from '../useProfilePlanner';

type Restore = (profile:BirthProfile,data:PlannerData)=>void;

export function RestoreProfile({restore}:{restore:Restore}) {
  const [invalid,setInvalid]=useState(false);
  return <div className="text-center">
    <label className="astro-small cursor-pointer relative overflow-hidden"><Upload size={14}/> Import backup
      <input type="file" aria-label="Import backup" accept=".json,application/json" className="absolute inset-0 opacity-0 cursor-pointer w-full" onChange={async e=>{
        const file=e.target.files?.[0];
        e.target.value='';
        if(!file)return;
        try {
          if(file.size>8_000_000)throw Error();
          const {profile,data}=readBackup(await file.text());
          setInvalid(false);restore(profile,data);
        } catch {setInvalid(true);}
      }}/>
    </label>
    {invalid && <p className="astro-meta" role="alert">Invalid backup. Choose a CozyAstro JSON file under 8 MB.</p>}
  </div>;
}

function BirthTimeSettings({profile,update}:{profile:BirthProfile;update:(p:BirthProfile)=>void}) {
  const [time,setTime]=useState(profile.unknownBirthTime?'':profile.time);
  const [precision,setPrecision]=useState(profile.unknownBirthTime?-1:profile.uncertaintyMinutes??0);
  const unknown=precision<0;
  const birthTime=unknown?'12:00':time;
  const manual=profile.timezoneId==='Manual' || profile.timezoneLabel?.startsWith('Manual');
  const zone=birthplaceTimezone({...profile,manualOffset:manual?profile.utcOffsetMinutes:undefined},profile.date,birthTime);
  const valid=!!birthTime && Number.isInteger(zone.utcOffsetMinutes) && zone.utcOffsetMinutes>=-720 && zone.utcOffsetMinutes<=840;
  const changed=precision!==(profile.unknownBirthTime?-1:profile.uncertaintyMinutes??0) || birthTime!==profile.time;
  return <section className="astro-card glass-panel">
    <h2 className="font-display font-semibold text-xl">Birth time</h2>
    <p className="astro-copy">{profile.date} · {profile.placeName}. Updating the time recalculates your chart and future guidance. Saved readings and plans stay as written.</p>
    <label className="astro-meta">Birth time accuracy
      <select className="reading-field" value={precision} onChange={e=>setPrecision(Number(e.target.value))}>
        <option value={-1}>Unknown time</option><option value={0}>Recorded time</option>
        {[5,15,30,60,120].map(m=><option key={m} value={m}>Within ±{m} minutes</option>)}
      </select>
    </label>
    {!unknown && <label className="astro-meta">Local time at birth
      <input type="time" step={time.length>5?1:60} className="reading-field" value={time} onChange={e=>setTime(e.target.value)}/>
    </label>}
    <p className="astro-meta">{unknown?'Only stable signs are used for readings.':!birthTime?'Enter a local time to continue.':zone.timezoneLabel}</p>
    <button className="astro-button self-start" disabled={!valid || !changed}
      onClick={()=>update({...profile,...zone,time:birthTime,unknownBirthTime:unknown,uncertaintyMinutes:unknown?undefined:precision})}>
      Update birth time
    </button>
  </section>;
}

export function ReadingPreferences({profile,data,update,restore}:{profile:BirthProfile;data:PlannerData;update:(p:BirthProfile)=>void;restore:Restore}) {
  const place=profile.planningPlace??profile;
  const [city,setCity]=useState(place.placeName);
  const [lat,setLat]=useState(String(place.latitude));
  const [lon,setLon]=useState(String(place.longitude));
  const [error,setError]=useState('');
  function savePlace() {
    const coords={latitude:Number(lat),longitude:Number(lon),placeName:city.trim()};
    const zone=birthplaceTimezone(coords,new Date().toISOString().slice(0,10),'12:00');
    if(!city.trim() || !lat.trim() || !lon.trim() || !validCoordinates(coords.latitude,coords.longitude) || !Number.isFinite(zone.utcOffsetMinutes)) {
      setError('Check the place name and coordinates.');return;
    }
    setError('');update({...profile,planningPlace:{...coords,...zone}});
  }
  function backup(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([makeBackup(profile,data)],{type:'application/json'}));
    a.download='CozyAstro-profile.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }
  return <section className="grid md:grid-cols-2 gap-4 mb-5">
    <div className="astro-card glass-panel">
      <h2 className="font-display font-semibold text-xl">Planning location</h2>
      <p className="astro-copy">{place.placeName} · {place.timezoneId}. Changing this updates local dates, sunrise and timing. Your birth chart stays the same.</p>
      <select aria-label="Choose a city" defaultValue="" className="reading-field" onChange={e=>{
        const p=DEFAULT_CITIES[Number(e.target.value)];
        if(e.target.value && p){setCity(p.name);setLat(String(p.latitude));setLon(String(p.longitude));}
      }}><option value="">Choose a city or enter coordinates below</option>{DEFAULT_CITIES.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select>
      <label className="astro-meta">Current city<input className="reading-field" value={city} onChange={e=>setCity(e.target.value)}/></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="astro-meta">Latitude<input type="number" step="any" className="reading-field" value={lat} onChange={e=>setLat(e.target.value)}/></label>
        <label className="astro-meta">Longitude<input type="number" step="any" className="reading-field" value={lon} onChange={e=>setLon(e.target.value)}/></label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2"><button className="astro-button" onClick={savePlace}>Use location</button>
        {profile.planningPlace && <button className="astro-small" onClick={()=>update({...profile,planningPlace:undefined})}>Use birthplace</button>}</div>
    </div>
    <div className="space-y-4">
    <BirthTimeSettings key={profile.id+profile.time+profile.unknownBirthTime} profile={profile} update={update}/>
    <div className="astro-card cozy-tone-honey self-start">
      <h2 className="font-display font-semibold text-xl">Private backup</h2>
      <p className="astro-copy">Clearing site data removes your profiles. Your download includes this profile’s birth details, plans, habits, check-ins and journal in a readable file. Store it privately. Import creates a separate profile using your current chart settings.</p>
      <div className="flex flex-wrap gap-2 items-center"><button className="astro-button" onClick={backup}><Download size={15}/> Export backup</button><RestoreProfile restore={restore}/></div>
    </div>
    </div>
  </section>;
}
