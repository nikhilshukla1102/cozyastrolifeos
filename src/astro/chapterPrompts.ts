import { RASHIS } from './constants';
import type { PlanetPosition } from './types';
import type { DailyWellnessLog, PlannerTask } from './plannerTypes';

// CozyAstro editorial choices. A supporting topic only applies when there is
// a specific D1 link. It doesn't count again towards agreement in the report.
type Prompt = [house:number, headline:string, action:string];
const alternatives:Record<string,Prompt[]> = {
  relationships:[
    [5,'Make room for affection','Ask which small gesture made your partner feel most appreciated recently'],
    [8,'Clarify what you share','Name a shared responsibility and ask where each of you wants more privacy'],
    [3,'How you start a difficult conversation','Rewrite a recent complaint as a request and ask what the other person heard'],
    [4,'Talk about ordinary life together','Describe an ideal evening at home and compare your need for quiet time'],
  ],
  money:[
    [8,'Check a shared commitment','Write down who pays one shared bill and how you will handle a change in cost'],
    [11,'Notice where income comes from','Trace the last three payments you received back to a skill or introduction'],
    [12,'Look for costs you no longer notice','Check a month of automatic payments for something you stopped using'],
    [6,'Make recurring costs easier to see','Put recurring bills and their due dates together on one calendar'],
  ],
  business:[
    [6,'Test the work behind a proposal','Time one trial delivery including preparation and follow-up'],
    [11,'Find out who needs the offer','Ask a past collaborator to introduce you to someone with the problem you solve'],
    [10,'Make responsibility visible','Draft a sample client update that names who owns delivery and sign-off'],
    [2,'Clarify what the quote covers','Review one proposal for unpriced revisions and write a scope limit'],
  ],
  education:[
    [4,'Protect a place to study','Test one quiet study session and record which interruptions still got through'],
    [5,'Find out what you can recall','Close your notes and solve a fresh version of yesterday’s hardest problem'],
    [3,'Practice explaining the method','Record a two-minute explanation and check where the argument breaks down'],
    [6,'Study the errors you repeat','Group errors from one practice test and repeat the smallest difficult section'],
  ],
  family:[
    [2,'Notice what family phrases carry','Ask about a household rule you inherited and decide whether it still helps'],
    [3,'Get a household agreement in writing','Write down a change in routines and ask everyone affected to check it'],
    [9,'Compare two generations of advice','Ask a relative what helped them through a similar change and what they would do differently'],
    [12,'Leave time to be alone','Agree on an uninterrupted half hour at home for each person who needs it'],
  ],
  travel:[
    [4,'What would make a new place feel like home?','List the support you rely on now and find a local equivalent in the new place'],
    [9,'Test what you hope to learn abroad','Ask a resident about the language, learning opportunities and daily adjustments'],
    [10,'Compare the working day','Sketch the same workday in both cities, including travel and time zones'],
    [3,'Check the ordinary journeys','Map the route from a possible home to three places you would visit often'],
  ],
  property:[
    [2,'Account for the everyday cost','Ask for a written breakdown of running costs before comparing two options'],
    [6,'Look beyond the first inspection','Collect service records and note the next three maintenance dates'],
    [8,'Make shared obligations explicit','List whose permission or contribution the arrangement would need'],
    [12,'Look for overlooked expenses','Ask about storage, access and any additional fees before your next visit'],
  ],
  self:[
    [10,'Notice what others rely on you for','Ask a colleague to describe a moment when your contribution mattered'],
    [5,'Look at what you make for its own sake','Identify a skill you use for pleasure and try it on a difficult task'],
    [7,'See yourself through a trusted relationship','Ask for one example of when you listened well and one when you rushed'],
    [9,'Notice whose example you follow','Describe one lesson from a mentor that you now apply in your own way'],
  ],
  community:[
    [3,'Follow up on an unfinished conversation','Send a specific update to someone whose advice you used'],
    [5,'Connect through a small project','Invite one friend to exchange drafts and ask for one piece of feedback'],
    [9,'Look for a learning partner','Invite a peer to teach each other one useful skill this week'],
    [7,'Go deeper with one person','Arrange a short one-to-one conversation after the next group meeting'],
  ],
  routine:[
    [12,'Leave space between commitments','Block a short break after the busiest part of your calendar'],
    [4,'Make a habit easier at home','Put the item you need for a morning routine where you will see it tonight'],
    [1,'Pick a routine that fits your priorities','Choose a small habit you would continue even without reminders'],
    [10,'Give the workday a clear ending','Set a stopping time and write tomorrow’s first task before you finish'],
  ],
  purpose:[
    [12,'Allow a little silence','Reserve ten minutes without a screen and write one question that surfaces'],
    [5,'Explore a value through creative work','Make a small sketch or written scene about a value you want to live by'],
    [11,'Put a value into practice with others','Offer a small, specific contribution to a group whose purpose you share'],
    [3,'Explain a belief in your own words','Write a paragraph about one belief that changed how you acted this week'],
  ],
  creativity:[
    [3,'Make an idea easier to share','Describe your idea in one paragraph and ask a reader what stayed with them'],
    [9,'Study the craft behind a piece you admire','Practice one technique from a teacher using a subject of your own'],
    [11,'Try a small audience','Send two versions to a trusted group and ask which idea came through more clearly'],
    [12,'Protect time for an unfinished draft','Set aside a private session to experiment before asking for feedback'],
  ],
};

export function relatedPrompt(id:string, asc:number, house:number, ruler:PlanetPosition, focus:PlanetPosition,
  indicators:string[], natal:PlanetPosition[], active:string[]) {
  const options=alternatives[id] ?? [];
  // Prefer a direct house-ruler link. Fall back to an active occupant or a
  // chapter indicator in the supporting house. No match leaves the base prompt.
  const links=options.map(([other,headline,action])=>{
    const lord=RASHIS[(asc+other-1)%12].lord;
    const occupant=natal.find(p=>p.houseNumber===other && indicators.includes(p.id) && active.includes(p.id))
      ?? natal.find(p=>p.houseNumber===other && indicators.includes(p.id));
    const reason=ruler.houseNumber===other ? [4,'H'+house+' ruler '+ruler.id+' is in H'+other] as const :
      focus.houseNumber===house && lord===focus.id ? [3,'H'+other+' ruler '+lord+' occupies H'+house] as const :
      occupant ? [active.includes(occupant.id)?2:1,occupant.id+' occupies H'+other+(active.includes(occupant.id)?' and is active in the current period':'')] as const : undefined;
    return reason && {priority:reason[0],fact:reason[1]+'.',headline,action,other};
  }).filter(link=>!!link);
  return links.sort((a,b)=>b.priority-a.priority)[0];
}

export interface RoutineContext {
  wellnessMap:Record<string,DailyWellnessLog>;
  tasks:PlannerTask[];
}

export function recentRoutine(context:RoutineContext|undefined, date:string) {
  if (!context) return [];
  const from=new Date(Date.parse(date+'T12:00:00Z')-6*86400000).toISOString().slice(0,10);
  const days=Object.entries(context.wellnessMap).filter(([ymd])=>ymd>=from && ymd<=date).map(([,log])=>log);
  const checked=days.filter(log=>log.checkInConfirmed===true);
  const done=days.filter(log=>log.completedHabitIds.length>0).length;
  const open=context.tasks.filter(t=>!t.done && t.dateYmd===date).length;
  const notes:string[]=[];
  if (checked.length) {
    const sleep=checked.reduce((sum,d)=>sum+d.sleepHours,0)/checked.length;
    const energy=checked.reduce((sum,d)=>sum+d.energy,0)/checked.length;
    notes.push('Your last seven days · '+checked.length+' confirmed check-in'+(checked.length===1?'':'s')+' averaging '+sleep.toFixed(1)+' hours of sleep and '+energy.toFixed(1)+'/5 energy.');
  }
  if (done) notes.push('You marked at least one habit complete on '+done+' of the last seven days.');
  if (open) notes.push('Your planner has '+open+' open '+(open===1?'task':'tasks')+' for '+date+'.');
  return notes;
}
