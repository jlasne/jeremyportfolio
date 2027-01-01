/* jeremylasne.com/workout: the program both pages share, /workout (the 12 weeks)
   and /workout/v2 (the app): the lifts, the sessions, the maths, the videos. */

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* the five goal lifts; `body` lifts are logged as the weight added to me */
const LIFTS = [
  { id: 'pull-up',  name: 'Pull-up',  body: true,  alias: ['pullup', 'pull up', 'traction', 'tractions'] },
  { id: 'dip',      name: 'Dips',     body: true,  alias: ['dips'] },
  { id: 'squat',    name: 'Squat',    body: false, alias: [] },
  { id: 'deadlift', name: 'Deadlift', body: false, alias: ['dead lift', 'soulevé de terre'] },
  { id: 'bench',    name: 'Bench',    body: false, alias: ['bench press', 'développé couché'] },
];
const LIFT = new Map(LIFTS.map(l => [l.id, l]));
const liftOf = name => {
  const n = String(name || '').trim().toLowerCase();
  return LIFTS.find(l => l.id === n || l.name.toLowerCase() === n || l.alias.includes(n));
};

/* the three sessions: pull, push, legs */
const C = 'c', M = 'max';
const WRIST = 'Wrist warm-up, 6 kg', CORE = 'Core (gainage), 3 × 1 min';
const DAYS = [
  { id: 'pull', name: 'Pull', lifts: ['pull-up', 'deadlift'], list: [
    [WRIST, C], ['Pull-up', M], ['Pull-up, iso hold', C], ['Deadlift', M], ['Barbell row', C, 'Sets of 8, currently 60 kg'], [CORE, C]] },
  { id: 'push', name: 'Push', lifts: ['dip', 'bench'], list: [
    [WRIST, C], ['Push-ups, a few'], ['Dips', M], ['Dips, iso hold', C], ['Bench', M], ['Bench, iso hold', C], [CORE, C]] },
  { id: 'leg', name: 'Legs', lifts: ['squat'], list: [
    ['Squat', M], [WRIST, C], ['Pull-up, iso hold', C], ['Hip thrust', C], ['Dips, iso hold', C], ['Bench, iso hold', C], [CORE, C]] },
];
const DAY = new Map(DAYS.map(d => [d.id, d]));

/* two athletic sessions of 60 minutes, on the days without lifting. A, Sunday:
   jumps and reactivity. B, Thursday, after the squat: elasticity and rotation,
   no big jumps. Both at the gym, no resistance band. Not tracked: no max. */
const EXTRA = [
  { name: 'A, jump and react', day: 'Sunday', time: '60 min', list: [
    ['World\'s greatest stretch', 'Mobility', '2 × 5 per side, slow'],
    ['90/90 hip switches', 'Mobility', '2 × 10'],
    ['Cossack squat, 16 kg kettlebell', 'Mobility', '16 kg, 2 × 6 per side'],
    ['Pogo jumps', 'Reactivity', '3 × 20 s'],
    ['Side line hops', 'Reactivity', '3 × 15 s'],
    ['Ball drop and catch', 'Reactivity', '3 × 8'],
    ['Box jump', 'Explosivity', '5 × 3'],
    ['Broad jump', 'Explosivity', '4 × 3'],
    ['Skater jump', 'Explosivity', '3 × 6 per side'],
    ['Ball slam', 'Explosivity', '4 × 6'],
    ['Clap push-up', 'Explosivity', '4 × 5'],
    ['Landmine rotation, 20 kg', 'Core', '20 kg, 4 × 8 per side'],
    ['Kettlebell windmill, 12 kg', 'Core', '12 kg, 3 × 5 per side, slow'],
    ['Shuttle run', 'Cardio', '5 rounds, 30 s on, 30 s off'],
    ['Jump rope intervals', 'Cardio', '5 rounds, 30 s on, 30 s off']] },
  { name: 'B, elastic and rotate', day: 'Thursday', time: '60 min', list: [
    ['Jump rope', 'Cardio', '5 × 1 min'],
    ['Bear crawl', 'Cardio', '3 × 10 m'],
    ['Jefferson curl, 12 kg', 'Elasticity', '12 kg, 3 × 6, slow'],
    ['Deep squat to hamstring stretch', 'Elasticity', '3 × 8'],
    ['Stick shoulder pass-through', 'Elasticity', '3 × 10'],
    ['Couch stretch', 'Elasticity', '2 × 60 s per side'],
    ['Rotational ball throw', 'Power', '4 × 5 per side'],
    ['Ball chest pass', 'Power', '4 × 6'],
    ['Turkish get-up, 12 kg kettlebell', 'Core', '12 kg, 4 × 3 per side'],
    ['Landmine clean and press, 20 kg', 'Core', '20 kg, 4 × 6 per side'],
    ['Windshield wipers', 'Core', '3 × 6'],
    ['Copenhagen plank', 'Core', '3 × 20 s per side'],
    ['Sled push', 'Cardio', '4 × 20 m'],
    ['Battle rope', 'Cardio', '4 × 30 s']] },
];

/* every day, 15 minutes, three routines in turn: day 1, day 2, day 3, then again.
   5 stretches each, 2 holds of 45 s. */
const STR = 'Stretch';
const DAILY = [
  { name: 'Day 1: hips and legs', time: '15 min', list: [
    ['Couch stretch (hip flexors)', STR, '2 × 45 s per side'],
    ['Standing forward fold (hamstrings)', STR, '2 × 45 s'],
    ['Pigeon stretch (glutes)', STR, '2 × 45 s per side'],
    ['Butterfly stretch (adductors)', STR, '2 × 45 s'],
    ['Calf stretch on a wall', STR, '2 × 45 s per side']] },
  { name: 'Day 2: chest, shoulders, arms', time: '15 min', list: [
    ['Doorway chest stretch', STR, '2 × 45 s per side'],
    ['Child\'s pose with side reach (lats)', STR, '2 × 45 s per side'],
    ['Cross-body shoulder stretch', STR, '2 × 45 s per side'],
    ['Overhead triceps stretch', STR, '2 × 45 s per side'],
    ['Wrist flexor and extensor stretch', STR, '2 × 45 s each way']] },
  { name: 'Day 3: spine and full body', time: '15 min', list: [
    ['Cat-cow', STR, '2 × 10 slow reps'],
    ['Open book (upper back)', STR, '2 × 8 slow per side'],
    ['Supine spinal twist', STR, '2 × 45 s per side'],
    ['Cobra stretch', STR, '2 × 45 s'],
    ['Seated straddle stretch', STR, '2 × 45 s']] },
];

const repsText = r => r === 0 ? 'Light' : r === 1 ? '1 rep' : `${r} reps`;
const kgText = (l, kg) => `${l.body && kg > 0 ? '+' : ''}${kg} kg`;

/* ── the maths: Epley, as maximehouel.com/myprogress estimates its maxes ──

   A set of `reps` at `kg` is worth a 1-rep max of kg × (1 + reps ÷ 30); one
   rep is the max itself. On a pull-up or a dip the load is my body plus the
   belt: (BW + kg) × (1 + reps ÷ 30), then BW comes off, so the max reads as
   the weight added, the way street lifting counts it. Read backwards, the
   same line gives the most I should lift for any number of reps. */
const BW = 85;
const factor = reps => reps <= 1 ? 1 : 1 + reps / 30;
const half = x => Math.round(x * 2) / 2;
const est = (l, kg, reps) => l.body ? (BW + kg) * factor(reps) - BW : kg * factor(reps);
const repMax = (l, e, reps) => l.body ? (BW + e) / factor(reps) - BW : e / factor(reps);
/* to 0.05 kg: the exact number, to load the bar as I can */
const exact = v => Math.round(v * 20) / 20;

/* a video and images for each move of the two mobility and core sessions: a
   YouTube and an image search for its form, so no link goes dead */
const VIDEO = {
  'Couch stretch (hip flexors)': 'couch stretch hip flexor tutorial', 'Standing forward fold (hamstrings)': 'standing forward fold hamstring stretch',
  'Pigeon stretch (glutes)': 'pigeon stretch tutorial', 'Butterfly stretch (adductors)': 'butterfly stretch adductors',
  'Calf stretch on a wall': 'wall calf stretch', 'Doorway chest stretch': 'doorway chest stretch tutorial',
  'Child\'s pose with side reach (lats)': 'child pose side reach lat stretch', 'Cross-body shoulder stretch': 'cross body shoulder stretch',
  'Overhead triceps stretch': 'overhead triceps stretch', 'Wrist flexor and extensor stretch': 'wrist flexor extensor stretch',
  'Cat-cow': 'cat cow stretch tutorial', 'Open book (upper back)': 'open book thoracic rotation stretch',
  'Supine spinal twist': 'supine spinal twist stretch', 'Cobra stretch': 'cobra stretch tutorial', 'Seated straddle stretch': 'seated straddle stretch',
  'Dips': 'weighted dips proper form', 'Bench': 'bench press proper form', 'Pull-up': 'weighted pull up proper form',
  'Deadlift': 'deadlift proper form', 'Barbell row': 'barbell row proper form',
  'Squat': 'back squat proper form', 'Hip thrust': 'barbell hip thrust proper form',
  'World\'s greatest stretch': 'worlds greatest stretch tutorial', '90/90 hip switches': '90 90 hip switches tutorial',
  'Kettlebell windmill, 12 kg': 'kettlebell windmill proper form', 'Cossack squat, 16 kg kettlebell': 'kettlebell cossack squat',
  'Dead bug': 'dead bug exercise proper form', 'Side plank': 'side plank proper form',
  'Landmine rotation, 20 kg': 'landmine rotation core', 'Turkish get-up, 12 kg kettlebell': 'turkish get up proper form',
  'Pogo jumps': 'pogo jumps tutorial',
  'Side line hops': 'lateral line hops drill',
  'Ball drop and catch': 'reaction ball drop catch drill',
  'Box jump': 'box jump proper form',
  'Broad jump': 'broad jump proper form',
  'Skater jump': 'skater jumps proper form',
  'Ball slam': 'medicine ball slam proper form',
  'Clap push-up': 'clap push up tutorial',
  'Shuttle run': 'shuttle run drill',
  'Jump rope intervals': 'jump rope intervals',
  'Jump rope': 'jump rope basics',
  'Bear crawl': 'bear crawl proper form',
  'Jefferson curl, 12 kg': 'jefferson curl tutorial',
  'Deep squat to hamstring stretch': 'deep squat to hamstring stretch',
  'Stick shoulder pass-through': 'broomstick shoulder pass through',
  'Couch stretch': 'couch stretch hip flexor tutorial',
  'Rotational ball throw': 'rotational medicine ball throw',
  'Ball chest pass': 'explosive medicine ball chest pass',
  'Landmine clean and press, 20 kg': 'landmine clean and press proper form',
  'Windshield wipers': 'hanging windshield wipers tutorial',
  'Copenhagen plank': 'copenhagen plank proper form',
  'Sled push': 'sled push proper form',
  'Battle rope': 'battle rope exercise',
};
const vid = n => {
  const q = VIDEO[n];
  if (!q) return '';
  const e = encodeURIComponent(q);
  return `<a class="vid" href="https://www.youtube.com/results?search_query=${e}" target="_blank" rel="noopener" aria-label="Video: ${esc(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>Video</a>`
    + `<a class="vid" href="https://www.google.com/search?tbm=isch&q=${e}" target="_blank" rel="noopener" aria-label="Images: ${esc(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zm2 12h12l-4-5-3 4-2-2.5z"/></svg>Images</a>`;
};

export { esc, LIFTS, LIFT, liftOf, C, M, WRIST, CORE, DAYS, DAY, EXTRA, STR, DAILY, repsText, kgText, BW, factor, half, est, repMax, exact, VIDEO, vid };
