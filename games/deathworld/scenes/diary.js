/* Wildward: the diary that tells the story (README section 24). The author read the pages before they
   were built; two of the last lines in fate() are newer. A settler writes down what they see and does not understand it yet. Its first page is the start screen's `intro` (../game.json). DIARY: for each chapter a page before each of
   its waves and one for its end. A page's title is its day. */
export const DIARY = [
  {pages: [
    {title: 'Day 3', page: ['Something big came down the trail last night. It walked along the fence and sniffed at the gate.', 'Nobody slept. We are putting up two lights, to see what is out there.']},
    {title: 'Day 9', page: ['The herds love our lights. They stand around them half the night. The hunters love the herds.', 'There are seeds all along the fence, where the animals rub against it. I sweep them up every morning.', 'We built a siren. It is very loud.']},
    {title: 'Day 16', page: ['A hunter sat outside the gate all day and looked in. There was no herd near it. It was very thin.', 'We are putting steel on the fence.']},
  ], end: {title: 'Day 20', page: ['A second ship came today. The new people asked if it is safe here. I showed them the lights, the siren and the steel, and they stopped asking.', 'At night I hear the herds on the trails. They all want to go south.']}},
  {pages: [
    {title: 'Day 34', page: ['The wall is closed now, all the way round.', 'The animals don’t come alone any more. When one group is at the gate, the next is already on the trail.', 'The valley is losing its colour. We think it is the season.']},
    {title: 'Day 58', page: ['The forest has turned black. Nobody knows why.', 'We built towers. The more we build, the more of them come.', 'Somebody said that the planet hates us. Nobody laughed.']},
    {title: 'Day 71', page: ['They should have moved on by now. They turn round, and then they try again.', 'I swept the gate this morning. Seeds again, a whole bucket. I threw them in the fire.']},
  ], end: {title: 'Day 77', page: ['I told the new people that this valley was green once. They didn’t believe me, so I read them my first page.', 'Last night there was a light far up the trail. It was not one of ours.']}},
];
/* The last line of a chapter's end: were people lost in the chapter, and before it? */
export const fate = (chapter, lost, before) => {
  if (!lost) return before ? 'There are no new names on the wall.' : 'We are all still here.';
  if (before) return 'There are more names on the wall.';
  return chapter ? 'There are names on the wall now.' : 'Not all of us are here to meet them. I wrote the names on the wall.';
};
/* When the town is lost. */
export const EMPTY = 'The next page is empty.';
