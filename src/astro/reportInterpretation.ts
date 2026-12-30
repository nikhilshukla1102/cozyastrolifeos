import type {ClassicalPlanetId as Planet} from './types';
import type {Passage} from './reportPassages';

// Interpret the house receiving the contact, then the nature of the moving
// planet. These are scenarios for reflection, never guaranteed events.
const movers:Planet[]=['Sun','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
const scenarios:Record<number,string[]>={
  1:[
    'Someone may expect you to take the lead before the scope of the role is clear',
    'How you introduce yourself could change which opportunities people bring to you',
    'A desire to be liked may make it harder to name your own preference',
    'The urge to act independently could run ahead of the support you have arranged',
    'A new mentor or responsibility may widen your sense of what you can do',
    'A promise made to someone else may reveal where you need a firmer limit',
    'An unfamiliar role could feel more appealing than the work it actually involves',
    'You might feel ready to let go of a label others still use for you'],
  2:[
    'Who gets the final say on a family expense could become more important than the amount',
    'A difference between a quoted price and the written terms could change your budget',
    'A modest comfort purchase could become a regular expense',
    'A rushed purchase or a sharp reply about money could put pressure on a family discussion',
    'A skill you already use informally could become part of a conversation about pay',
    'A fixed payment may reveal how much of your income is already committed',
    'An attractive offer may depend on an assumption about future earnings',
    'An unused subscription or possession may be taking up more room than it deserves'],
  3:[
    'A request to speak for a group could bring your own views into focus',
    'A message, draft or application may depend on one detail the reader cannot infer',
    'A creative collaboration could begin with a casual introduction',
    'A short deadline may bring a useful burst of effort and a risk of speaking too soon',
    'Explaining a skill to someone else could expose a gap worth studying',
    'A writing or practice schedule could be tested by repeated interruptions',
    'An unfamiliar medium might reach people outside your usual circle',
    'A stalled exchange may be easier to finish in a shorter format'],
  4:[
    'A decision at home may raise the question of whose priorities determine the schedule',
    'A change in household plans could turn on a message, document or travel time',
    'A shared activity may make a difficult family conversation easier to start',
    'An unfinished repair or rearrangement could become a source of friction',
    'An invitation to study or host someone could change how you use your space',
    'A recurring duty at home may need a more sustainable division of effort',
    'A different living arrangement could look attractive before its daily demands are clear',
    'A wish for more privacy may be mistaken for distance by someone close'],
  5:[
    'Showing your work publicly could raise a question of credit',
    'Feedback on a draft may reveal which part of your idea needs a clearer explanation',
    'A shared interest could make affection easier to express',
    'Competition may sharpen a creative effort while making it harder to hear criticism',
    'A teacher or experienced peer could help turn an experiment into a longer project',
    'Progress may depend on whether you can keep practising after the initial excitement fades',
    'A novel idea could be more exciting than the work you have already promised',
    'An abandoned project may be worth revisiting with a smaller scope'],
  6:[
    'A change in who supervises a task could expose unclear responsibilities',
    'A recurring mistake may be traceable to a missing instruction in a routine',
    'A colleague or friend may make a difficult habit easier to maintain',
    'A demanding task could compete with time you normally leave for recovery',
    'A small improvement in how you learn a task may reduce repeated effort',
    'A backlog may reveal that the current routine asks too much on busy days',
    'A new tool could add more steps than it removes',
    'Dropping a redundant task may help a routine fit into the day'],
  7:[
    'A joint decision could bring different ideas of leadership into the open',
    'A conversation may expose two different meanings of the same promise',
    'A gesture of affection could open a discussion about what makes time together feel worthwhile',
    'One person may want a decision before the other has had time to respond',
    'A shared ambition could lead to a more serious conversation about commitment',
    'The practical test of an agreement may be whether both people have time to keep it',
    'An unfamiliar connection could move quickly while intentions are still uncertain',
    'A need for personal space could be misread as a change of heart'],
  8:[
    'A shared responsibility could reveal who has authority to change an agreement',
    'A missing record or unspoken condition could delay a joint decision',
    'A difference in how two people value a shared expense could become clearer',
    'An urgent request may reveal a dependency that has no backup',
    'Someone with experience may help clarify how to share a complex responsibility',
    'A long-standing obligation could limit the flexibility of a new plan',
    'An appealing shortcut could hide a commitment to someone else',
    'A responsibility you assumed informally may need to be handed back'],
  9:[
    'A teacher or decision-maker may ask you to defend your own approach',
    'A course, application or longer journey could hinge on a written requirement',
    'A different cultural or creative perspective may change what you want to study',
    'A difference of opinion with a mentor may help narrow a question worth testing',
    'A chance to teach, travel or study may widen the range of options you can see',
    'A qualification or long journey may require more preparation than expected',
    'A path outside your familiar environment may look especially compelling',
    'An old belief about the right path may no longer fit your experience'],
  10:[
    'A review may put your individual contribution in front of someone who can change your role',
    'A proposal or interview may depend on how clearly you explain a result',
    'Recognition could depend on how a collaborator describes your work',
    'A delayed project may create an opening to lead, with a tight deadline attached',
    'Teaching or advising someone could bring a wider responsibility into view',
    'A temporary duty may be turning into a permanent part of your role',
    'An unusual assignment could offer visibility without clear authority',
    'A handover could free time for a role you have been postponing'],
  11:[
    'A group may ask you to represent its interests or take responsibility for a result',
    'One introduction could be more useful than a broad request for help',
    'A friend may invite you into a project built around a common interest',
    'A team goal could be tested by disagreement over who acts first',
    'A community or mentor could connect a long-term goal with a practical opening',
    'A recurring commitment to a group may need a realistic limit',
    'A new network may bring more invitations than you can evaluate properly',
    'A goal set by your peers may matter less to you than it once did'],
  12:[
    'Time away from public duties may make a private priority easier to recognise',
    'A delayed reply or a difference in time zones could change your schedule',
    'A quiet setting may help you reconnect without pressure to make plans',
    'An unfinished task may intrude on time you had set aside to rest',
    'An opportunity to learn away from familiar surroundings may deserve a closer look',
    'A demanding schedule could reveal the cost of repeatedly postponing rest',
    'A distant opportunity may involve hidden travel, timing or communication demands',
    'Stepping back from one obligation could clarify what you want to keep']
};
const detail:Record<Planet,string>={
  Sun:'who owns the final decision',Moon:'the support you need',Mars:'what needs action first',
  Mercury:'the exact wording of the agreement',Jupiter:'whose advice would change your view',
  Venus:'what a fair exchange would look like',Saturn:'what can realistically be sustained',
  Rahu:'which assumption still needs checking',Ketu:'what can be left out'
};
const steps:Record<number,string>={
  1:'Before saying yes to a new role, write down',2:'When you compare costs with someone, clarify',
  3:'Before sending the next message, decide',4:'In the next conversation at home, name',
  5:'Before sharing a personal project, consider',6:'At the end of a busy day, note',
  7:'When you discuss expectations together, ask about',8:'Before taking on a shared duty, confirm',
  9:'Before committing to a longer plan, ask',10:'In your next work or study review, explain',
  11:'When you speak with the group, establish',12:'Before rearranging your time away, check'
};
export function interpretation(e:Passage,h:number,child:boolean){
  if(child){
    const activity=['','a personal choice','an everyday purchase','a message to a friend','a family plan','a game or creative project','a school routine','a friendship','a shared task','a new subject','a presentation','a group activity','quiet time'][h];
    return 'Use '+activity+' to talk together about '+detail[e.target??e.planet]+'.';
  }
  return scenarios[h][movers.indexOf(e.planet)]+'.';
}
export function stepFor(h:number,planet:Planet){
  return steps[h]+' '+detail[planet]+'.';
}
export const targetTheme:Record<Planet,string>={
  Sun:'recognition',Moon:'emotional needs',Mercury:'communication',Mars:'initiative',
  Venus:'shared values',Jupiter:'guidance',Saturn:'commitments',Rahu:'ambition',Ketu:'letting go'
};
