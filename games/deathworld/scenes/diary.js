/* Wildward: the diary that tells the story (README section 24). The author read the pages before they
   were built; two of the last lines in fate(), the `gentle` pages and the words of the offers are newer. A settler writes down what they see and does not understand it yet. DIARY: for each chapter a page before each of
   its waves and one for its end. A page's title is its day; `gentle` is the page when less than half of the possible harm is done;
   `fire` is its first line, dark and gentle, when the people have burned a forest. */

const SHAKING = 'The cups on the table were shaking this morning. Sam put a hand on the floor and said that something is coming, slowly, from below.';
/* The first page, on the start screen or, with a saved game, where a new one begins (menu.js). */
export const FIRST_PAGE = [
  'We came down at dawn, twenty of us and one ship.',
  'The valley is green and quiet. Old trails run through it from every side, and where they meet, the ground is flat and hard. We will build there.',
  'I think we will be happy here.',
];
export const DIARY = [
  {pages: [
    {title: 'Day 3', page: ['Something big came down the trail last night. It walked along the fence and sniffed at the gate.', 'Nobody slept. We are putting up two lights, to see what is out there.']},
    {title: 'Day 9', page: ['The herds love our lights. They stand around them half the night. The hunters love the herds.', 'There are seeds all along the fence, where the animals rub against it. I sweep them up every morning.', 'We built a siren. It is very loud.']},
    {title: 'Day 16', page: ['A hunter sat outside the gate all day and looked in. There was no herd near it. It was very thin.', 'We are putting steel on the fence.']},
  ], end: {title: 'Day 20', page: ['A second ship came today. The new people asked if it is safe here. I showed them the lights, the siren and the steel, and they stopped asking.', 'At night I hear the herds on the trails. They all want to go south.']}},
  {pages: [
    {title: 'Day 34', page: ['The wall is closed now, all the way round.', 'The animals don’t come alone any more. When one group is at the gate, the next is already on the trail.', 'The valley is losing its colour. We think it is the season.']},
    {title: 'Day 58', page: ['The forest has turned black. Nobody knows why.', 'We built towers. The more we build, the more of them come.', 'Somebody said that the planet hates us. Nobody laughed.'],
      fire: ['The other forests have turned black too. We only burned one.', 'The other forests are losing their leaves. We only burned one.'],
      gentle: ['The forest by the river is losing its leaves. Nobody knows why.', 'We built towers. The more we build, the more of them come.', 'Somebody said that the planet hates us. Nobody laughed.']},
    {title: 'Day 71', page: ['Something heavy lives by the middle bridge. I think it was here long before us. It leaves us alone, as long as we leave it alone.', 'They should have moved on by now. They turn round, and then they try again.', 'I swept the gate this morning. Seeds again, a whole bucket. I threw them in the fire.']},
  ], end: {title: 'Day 77', page: ['I told the new people that this valley was green once. They didn’t believe me, so I read them my first page.', 'Last night there was a light far up the trail. It was not one of ours.'],
    gentle: ['The new people asked if the valley was always this pale. I read them my first page, and they went quiet.', 'Last night there was a light far up the trail. It was not one of ours.']}},
  {pages: [
    {title: 'Day 92', page: ['The light on the trail was a person, alone and on foot. His name is Sam Strong, and he grew up with herds, far from here. No animal had touched him on the way.', 'We built a trap, and we are proud of it. What it catches is not hurt.', 'Sam walked round it twice and asked what it was for.']},
    {title: 'Day 105', page: ['We tried the trap last night. It caught one grazer. It cried until morning, and hunters came from every side.', '“That is not anger,” Sam said. Nobody asked what it was.', 'We have a second siren now, so that we don’t have to hear the crying.']},
    {title: 'Day 119', page: [SHAKING, 'Nothing is green any more. We burn the dry grass round the wall every evening, so that nothing can hide in it.', 'Sam swept the gate today. He didn’t throw the seeds in the fire. He put them in a pocket, one by one.'],
      gentle: [SHAKING, 'There is still some green by the river. Sam goes there every evening and comes back with mud on his boots.', 'Sam swept the gate today. He didn’t throw the seeds in the fire. He put them in a pocket, one by one.']},
  ], end: {title: 'Day 124', page: ['Sam spoke to all of us tonight. “They are not coming for you,” he said. “They want to get past you.”', 'Nobody wrote it down, so I do it here.', 'Later something called, far up the valley. It was very big. All the herds stood still and listened.']}},
  {pages: [
    {title: 'Day 131', page: ['The call came again last night, closer. They arrive in three groups now, one behind the other, and the trails are never empty.', 'Sam took me up on the wall. “Don’t watch the siren,” he said. “Watch them.” When it sounded, I saw them change.', 'I have sounded it every night for months.']},
    {title: 'Day 140', page: ['Everything that lives in this valley is on the trails now. Not even Sam has seen them walk together before.', 'I asked him if they hate us. “Switch something off,” he said, “and see.” Nobody dared.']},
    {title: 'Day 152', page: ['We felt it before we heard it. The water in the bucket made rings all day.', 'The herds don’t graze any more. They run south, and the town stands in their way.', 'Everybody has a place on the wall tonight. Sam didn’t take his. He is down at the gate, and he has nothing in his hands.']},
  ], end: {title: 'Day 153', page: ['We switched everything off. I have never heard it so quiet here.', 'They stood in front of the broken gate and looked at us, and we looked at them. Then they went round the town, very carefully, and were gone.', 'There are seeds all over the square. Nobody swept them up.']}},
];
/* What Sam says after a wave, by what he saw in it (sim/sam.js). The author has read these. */
export const SAYS = {
  turn: 'Did you see? It only wanted to get past.',
  shot: 'They were not angry when they came. They are now.',
  siren: 'It hurts their ears. They didn’t know where to run.',
  cries: 'It called the others all night.',
  raged: 'The big one only wants to be left alone.',
  rested: 'The herd by the light was calm. It only wanted to rest.',
  passed: 'They were not looking at us. They were looking past us.',
};
/* What the settlers can build between waves (README section 26): its picture (howto.js; what changes the land is shown on a small map instead), its name, what it does, and what the
   diary's next page says of it. `ask` is the line above the two, by the first of them. The author has not read these yet. */
export const OFFER = {
  party: {picture: 'party', name: 'A hunting party', does: 'One Hunter fewer in the next wave.', page: 'Six of us went out at dawn. One hunter will not come to the gate again.', ask: 'We have one day. Some want to go out with guns, some want to put wheels under everything.'},
  move: {picture: 'move', name: 'Wheels', does: 'One more move in the next wave.', page: 'We put everything on wheels for tonight.'},
  turret: {picture: 'turret', name: 'A turret at a gate', does: 'It shoots what attacks that gate, in every wave.', page: 'There is a gun over the gate now. It turns by itself.', ask: 'There is steel for one thing. We argued about it until morning.'},
  burn: {name: 'A fire in the forest', does: 'It is gone for good. Light shines across, and no herd can hide there.', page: 'We burned the forest above the bridge. It took one night. The seeds went up like sparks.', ask: 'Somebody brought fuel for the forest. Somebody else brought a bucket of seeds.'},
  plant: {name: 'A new meadow', does: 'Herds find grass here too, far from the town.', page: 'We threw a bucket of seeds on the bare ground across the river. It was green before we had packed up.'},
  electric: {picture: 'electric', name: 'An electric gate', does: 'What attacks that gate gets a shock and runs. Then it has to charge.', page: 'There is a hum at the gate now. My teeth can feel it.', ask: 'The gates have had hard nights. We can mend them, or we can make them bite.'},
  mend: {picture: 'gate', name: 'Mended gates', does: 'Both gates are whole again.', page: 'We mended the gates. In the wood we found claws, and more seeds.'},
  blast: {picture: 'blast', name: 'A second horn', does: 'One more blast of the siren in every wave.', page: 'The siren has a second horn. It can be heard at the other end of the valley.'},
};
/* What a mended gate is worth now: `least` is the strength of the weaker one, 0 to 1. */
export const worn = least => least < 1 ? `Now the weaker one has ${Math.floor(least * 100)}% left.` : 'They have no damage now.';
export const HARMS = 'Harms the valley. It gets darker, and more Hunters come later.';
export const FIRED = 'The gun fired in the night. Nobody went to look.';
/* The last line of a chapter's end: were people lost in the chapter, and before it? */
export const fate = (chapter, lost, before) => {
  if (!lost) return before ? 'There are no new names on the wall.' : 'We are all still here.';
  if (before) return 'There are more names on the wall.';
  return chapter ? 'There are names on the wall now.' : 'Not all of us are here to meet them. I wrote the names on the wall.';
};
/* The dark ending (README section 34): the page has no day. */
export const DARK = {page: ['The ship was made for twenty. Most of the seats were empty.', 'From above, the valley is black from one end to the other. I looked for the place where we came down, and I couldn’t find it.', 'Sam stayed.'], button: 'Go back to that night'};
/* When the town is lost. */
export const EMPTY = 'The next page is empty.';
