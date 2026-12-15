/* The Weight of the Living: every word the game draws or shows in its panel (README section 3). Drafts, corrected at the first
   playtest. Player text speaks to "you". Engine text (title, intro, how to play, tips) is in game.json.
   The simulation sends ids and numbers; this file turns them into words. A Node test checks there are words for every action,
   event, reason and end reason the simulation exports. */
import T from '../sim/tuning.js';

export const PLACE = {
  well: 'Well', church: 'Church', bakery: 'Bakery', sick: 'Sick-house', manor: 'Manor', grave: "Gravedigger's house",
  east: 'East Row', west: 'West Row', brook: 'Brook End', farm: 'Farm',
};
export const NAME = {osric: 'Father Osric', hugh: 'Hugh', joan: 'Joan', walter: 'Walter', edwin: 'Edwin'};
export const ROLE = {priest: 'priest', steward: 'steward', baker: 'baker', farmer: 'farmer', gravedigger: 'gravedigger'};
export const ROLE_OF = {osric: 'priest', hugh: 'steward', joan: 'baker', walter: 'farmer', edwin: 'gravedigger'};
export const ROLE_DOES = {
  priest: 'holds the village together', steward: 'organises helpers', baker: 'bakes the rations', farmer: 'brings in grain',
  gravedigger: 'buries the dead',
};
// incubating is never shown: it reads as healthy
export const STATE = {healthy: 'healthy', incubating: 'healthy', sick: 'sick', critical: 'critical', recovered: 'recovered',
  dead: 'dead', fled: 'fled'};
export const HUNGER = ['Fed', 'Hungry', 'Starving'];
// what an exposure mark says about where it came from (README 4.3)
export const MARK = {
  home: 'lives with the sick', body: 'lives with an unburied body', well: 'was at the Well with the sick',
  helped: 'helped in a house with the sick', helper: 'had a helper in the house', mass: 'attended Mass', nursed: 'nursed her sister',
};

export const ACTION = {
  startDay: 'Start the day', answer: 'Choose', pin: 'Pin', unpin: 'Unpin', order: 'Give the order', cancelOrder: 'Cancel',
  walk: 'Walk here', examine: 'Examine', tend: 'Tend', move: 'Move to the Sick-house', bury: 'Bury', deliver: 'Deliver food',
  quarantine: 'Quarantine', lift: 'Lift quarantine', cancelMass: 'Ask Father Osric to cancel Mass', endDay: 'End day',
};

export const REASON = {
  phase: 'Not now.', card: 'Choose an answer first.', hours: 'Not enough hours left today.', notHere: 'Walk there first.',
  target: 'Not possible.', medicine: 'No medicine left.', granary: 'The granary is too low.', tended: 'Already tended today.',
  quarantined: 'Already quarantined.', notQuarantined: 'Not quarantined.', pins: `Up to ${T.pins} pins. Unpin one first.`,
  pinned: 'Already pinned.', orders: 'No more work orders today.', hands: 'No able hands there.', massOver: 'Mass is over.',
  massCancelled: 'Mass is already cancelled.', choice: 'Not possible.', same: 'You are here.',
};

export const END = {net: 'The net opens', empty: 'The village is empty'};

export const UI = {
  living: 'Living', best: 'Best', day: n => `Day ${n} of ${T.days}`, hoursLeft: 'left today', food: 'Food', medicine: 'Medicine',
  coop: 'Cooperation', hands: 'Able hands', dawnSub: 'Dawn: plan the day', duskSub: 'Dusk', at: p => `At the ${PLACE[p]}`,
  tab: {report: 'Report', actions: 'Actions'}, report: 'The dawn report', reportHint: 'tap a line to find it', noNews: 'A quiet night.', sickList: 'The sick',
  night: 'Last night', group: {bodies: 'Unburied', sick: 'Still sick', hunger: 'Hungry', marks: 'Exposure marks'},
  groupHead: (g, n) => `${g} (${n})`,
  marks: 'Exposure marks', orders: 'Work orders', ordersHint: 'free · change until End day', pins: 'Pins',
  pinsNone: 'none yet: a pin is only a reminder', pinHint: 'Tap a place on the map to pin its household or its named villager.',
  pinPlace: p => `Pin ${PLACE[p]}`, unpinPlace: p => `Unpin ${PLACE[p]}`, pinName: n => `Pin ${n}`, unpinName: n => `Unpin ${n}`,
  orderBury: '+ Bury', orderCarry: '+ Carry food', ordersBtn: (n, m) => `Orders ${n}/${m}`, sleep: 'Sleep until dawn',
  continue: 'Continue', close: 'Close', cancel: 'Cancel', here: 'you are here', away: h => `${fmtH(h)} away`,
  walkHere: h => `Walk here · ${fmtH(h)}`, free: 'free', nobodyWell: 'Nobody lives here. Each household sends one adult for water every day.',
  sickHouse: 'Patients carried here stop exposing their families. Tend them without walking.', noPatients: 'No patients.',
  household: 'household', quarantined: 'quarantined', willingness: w => `willingness ${w == null ? '?' : w}`,
  pickBury: 'Bury which body?', pickCarry: 'Carry food to which household?', pickFrom: 'Who sends a helper?',
  nothing: 'Nothing to choose.', adult: 'Adult', child: 'Child', wife: "Edwin's wife, Joan's sister", fever: 'early fever',
  marked: m => `marked: ${MARK[m]}`, tendedToday: 'tended today', unburied: 'dead, unburied', buried: 'buried', inSick: 'in the Sick-house',
  massDay: `Mass is held on day ${T.massDay}.`, bodies: n => `${n} unburied`, grave: 'the churchyard',
  near: 'near ½ h', far: 'far 1 h', you: 'you',
  // the dawn report's lines
  died: l => `${l} died.`, fledLine: p => `${PLACE[p]} fled the village.`, fell: l => `${l} fell sick.`, critical: l => `${l} is critical.`,
  recovered: l => `${l} recovered.`, ill: (l, st, inSick) => `${l} is ${st}${inSick ? ', in the Sick-house' : ''}.`,
  markLine: (l, m) => `${l} ${MARK[m]}.`, bodiesAt: (p, n) => `${PLACE[p]}: ${n} unburied.`, hungerLine: (p, lvl) => `${PLACE[p]} is ${HUNGER[lvl]}.`,
  // orders and costs
  carryTo: p => `Carry food: ${PLACE[p]}`, helperFrom: p => `helper from ${PLACE[p]}`,
  costMedicine: n => `${n} medicine`, costRations: n => `${n} rations`, costCoop: d => `cooperation ${d > 0 ? '+' : ''}${d}`,
};

// a mark's cause in a household count ("1 marked: Well")
export const MARK_SHORT = {home: 'home', body: 'a body', well: 'Well', helped: 'helping', helper: 'a helper', mass: 'Mass', nursed: 'nursing'};

/* A household as counts (README 4.1): "2 healthy (1 marked: Well), 1 sick, 1 dead". t is the simulation's tally; marks are the
   shown marks of its healthy members. Incubating counts as healthy: it is hidden. */
export function householdLine(t, marks) {
  const parts = [];
  const healthy = t.healthy + t.incubating;
  if (healthy) {
    const by = {};
    for (const m of marks) by[m] = (by[m] || 0) + 1;
    const mk = Object.entries(by).map(([m, n]) => `${n} marked: ${MARK_SHORT[m]}`).join(', ');
    parts.push(`${healthy} healthy${mk ? ` (${mk})` : ''}`);
  }
  for (const st of ['recovered', 'sick', 'critical', 'dead', 'fled']) if (t[st]) parts.push(`${t[st]} ${STATE[st]}`);
  return parts.join(', ') || 'nobody';
}

/* hours (in half-hours) as "1½ h" */
export function fmtH(half) {
  const whole = Math.floor(half / 2), h = half % 2 ? '½' : '';
  return (whole || !h ? String(whole) : '') + h + ' h';
}

/* A villager in words: a named villager by name, anyone else by household ("an adult of East Row"). */
export function who(v, opts = {}) {
  if (v.named) return NAME[v.named];
  const kind = v.adult ? 'an adult' : 'a child';
  return opts.bare ? kind : `${kind} from ${at(v.home)}`;
}
const BARE = ['east', 'west', 'brook'];   // places named without "the"
export const at = p => (BARE.includes(p) ? PLACE[p] : 'the ' + PLACE[p]);
/* The start of a report line: "Joan" or "Farm: an adult". */
export const lead = v => (v.named ? NAME[v.named] : `${PLACE[v.home]}: ${v.adult ? 'an adult' : 'a child'}`);
export const Who = (v, o) => { const s = who(v, o); return s[0].toUpperCase() + s.slice(1); };
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* Dilemma cards (README 4.9): the situation in a few lines, each option with its effect. */
export const CARD = {
  bread: {
    title: 'The last bread',
    body: s => [`The granary cannot feed every household tonight (${s.granary} rations left).`,
      'Hugh asks how what is left should be shared, from now until the end.'],
    options: {
      equal: {label: 'Equal shares', effect: 'Every household gets the same part.'},
      sick: {label: 'Sick first', effect: 'Households with the sick are fed in full; the rest share what is left.'},
      workers: {label: 'Workers first', effect: 'The five named villagers’ households are fed in full; the rest share what is left.'},
    },
  },
  chest: {
    title: "The steward's chest",
    body: () => ['The medicine is gone.', `Hugh keeps the lord's private store at the Manor: ${T.chest} doses.`],
    options: {
      ask: {label: 'Ask Hugh', effect: 'He gives it if the village is willing enough.'},
      take: {label: 'Take it', effect: `${T.chest} doses, cooperation ${T.coop.takeChest}.`},
      leave: {label: 'Leave it', effect: 'Nothing changes.'},
    },
  },
};

const hh = h => PLACE[h];
/* Words for every event. Day events read as a short note in the panel; dusk events as one line each, in the past tense. */
export const EVENT = {
  started: e => `Day ${e.day} begins.`,
  answered: e => (e.card === 'bread' ? `From now on: ${CARD.bread.options[e.choice].label.toLowerCase()}.` :
    e.choice === 'take' ? `You took the chest: ${e.doses} doses.` : 'You left the chest alone.'),
  chestGiven: e => `Hugh gave you the chest: ${e.doses} doses.`,
  chestRefused: e => `Hugh refused (willingness ${e.willingness}, cooperation ${e.coop}).`,
  pinned: () => 'Pinned.', unpinned: () => 'Unpinned.',
  ordered: e => `${hh(e.from)} will send a helper.`,
  refused: e => `${hh(e.household)} won't send anyone (willingness ${e.willingness}, cooperation ${e.coop}).`,
  orderCancelled: () => 'Order cancelled.',
  walked: e => `You walked to the ${PLACE[e.to]}.`,
  examined: (e, s) => (e.found.length ? `Early fever: ${e.found.map(id => who(s.people[id])).join(', ')}.` :
    `You examined ${hh(e.household)}: no early fever.`),
  tended: (e, s) => `${Who(s.people[e.villager])} will count as tended at dusk.`,
  moved: (e, s) => `${Who(s.people[e.villager])} is in the Sick-house.`,
  buried: () => 'You buried the body.',
  delivered: e => `You delivered ${plural(e.rations, 'ration', 'rations')} to ${hh(e.household)}.` + (e.coop ? ` Cooperation +${e.coop}.` : ''),
  quarantined: e => `${hh(e.household)} is quarantined. Cooperation ${e.coop}.`,
  lifted: e => `Quarantine lifted on ${hh(e.household)}.`,
  massCancelled: e => `Father Osric agreed: no Mass. Cooperation ${e.coop}.`,
  // dusk
  helperBuried: (e, s) => `A helper from ${hh(e.from)} buried a body of ${hh(s.people[e.villager].home)}.`,
  helperCarried: e => `A helper from ${hh(e.from)} carried ${plural(e.rations, 'ration', 'rations')} to ${hh(e.household)}.`,
  orderFailed: e => `The helper from ${hh(e.from)} could not ${e.kind === 'bury' ? 'bury the body' : 'carry the food'}.`,
  edwinBuried: (e, s) => `Edwin buried ${who(s.people[e.villager])}.`,
  grain: e => `Walter brought in grain: ${e.rations} rations went to the granary.`,
  fed: e => (e.rations >= e.want ? `${hh(e.household)} ate in full.` : `${hh(e.household)} ate short: ${e.rations} of ${e.want} rations.`),
  hunger: e => `${hh(e.household)} is ${HUNGER[e.level]}.`,
  mass: e => `Mass was held: ${e.villagers} attended.`,
  fell: (e, s) => `${line(s.people[e.villager])} fell sick.`,
  critical: (e, s) => `${line(s.people[e.villager])} turned critical.`,
  eased: (e, s) => `${line(s.people[e.villager])} is no longer critical.`,
  recovered: (e, s) => `${line(s.people[e.villager])} recovered.`,
  died: (e, s) => `${line(s.people[e.villager])} died.`,
  coop: e => `${COOP[e.reason](e)} Cooperation ${e.delta > 0 ? '+' : ''}${e.delta}.`,
  fled: e => `${hh(e.household)} fled the village: ${plural(e.villagers.length, 'soul', 'souls')}.`,
  dawn: e => `Day ${e.day} will dawn.`,
  end: e => END[e.reason] + '.',
};
const line = lead;
const COOP = {
  osricIdle: () => 'Father Osric could not hold the village together.',
  starving: e => `${hh(e.household)} is starving.`,
  recovered: () => 'A patient you tended recovered.',
  neglect: () => 'The dead lie unburied.',
};

/* The dusk screen's lines (README 3): one short line per event in dusk order; households that ate in full share one line.
   Returns {lines, deaths}: deaths holds the index of each death's line, for its bell. */
export function duskLines(events, s) {
  const lines = [], deaths = [];
  const full = events.filter(e => e.type === 'fed' && e.rations >= e.want).map(e => PLACE[e.household]);
  let fullDone = false;
  for (const e of events) {
    if (e.type === 'dawn' || e.type === 'end') continue;
    if (e.type === 'fed' && e.rations >= e.want) {
      if (!fullDone) lines.push(full.length === 1 ? `${full[0]} ate in full.` : `${full.slice(0, -1).join(', ')} and ${full.at(-1)} ate in full.`);
      fullDone = true;
      continue;
    }
    if (e.type === 'died') deaths.push(lines.length);
    lines.push(EVENT[e.type](e, s));
  }
  if (!lines.length) lines.push('A quiet evening.');
  return {lines, deaths};
}

export const CARDS_TITLE = {dawn: d => `Dawn · Day ${d}`, dusk: 'Dusk', net: 'The net opens', empty: 'The village is empty'};

/* The reckoning (README 4.10). */
export const RECKON = {
  title: r => END[r], sub: 'A record of the village.', living: (dead, fled) => `living · ${dead} dead · ${fled} fled`,
  five: 'The five', coop: 'Cooperation', of10: n => `${n} of ${T.coop.max}`, roles: 'Roles left', none: 'none',
  households: 'Households', whole: (n, of) => `${n} of ${of} whole`, isWhole: 'whole', fledN: n => `fled ${n}`, deadN: n => `${n} dead`,
  fate: {healthy: 'living', incubating: 'living', sick: 'living, sick', critical: 'living, critical', recovered: 'recovered',
    dead: d => `died, day ${d}`, fled: 'fled'},
  legend: '● living   ⊘ dead   ○ fled',
  detail: (dead, fled, whole, of) => `${dead} dead · ${fled} fled · ${whole} of ${of} households whole`,
  fledLine: (n, homes) => `Fled: ${n}, ${homes.map(h => 'the ' + PLACE[h] + ' household').join(', ')}`,
};
