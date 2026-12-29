import { cards, type CardId } from './deck'
import { printFacts } from './facts'
import type { Reading } from './reading'

// The deck's original fortune is also in the pool for every card.
export const fortunes: Record<CardId, string[]> = {
  fool: [
    'Your throwaway prototype will celebrate its fifth birthday in production.',
    'A harmless little script is about to need a logo.',
    'You will buy the domain before you name the first variable.',
    'Your next great idea will arrive halfway through installing the last one.',
    'Someone will star your empty repo. Now you have a deadline.',
  ],
  magician: [
    'You will solve it by showing the model one example of what you hate.',
    'Your next great prompt will be shorter than its filename.',
    'Three words at the end of your brief will save an entire afternoon.',
    'You will write a prompt so good that a human can follow it.',
    'Your rubber duck will ask for a copy of your prompt.',
  ],
  emperor: [
    'A humble spreadsheet will challenge your entire architecture.',
    'Your whiteboard will run out of room before your database runs out of rows.',
    'The arrow between two boxes will take three sprints to build.',
    'Your next system diagram will need a map of its own.',
    'An intern will ask why you need a queue. Bring a chair.',
  ],
  lovers: [
    'Two assistants will suggest opposite fixes. Both will pass the tests.',
    'You will ask a third model to break a tie and get a fourth answer.',
    'One assistant will recognize its own code and demand a rewrite.',
    'Your next pair programming session will require three chairs.',
    'The real breakthrough will be in the question you ask the second time.',
  ],
  hermit: [
    'At 2 AM you will remember why that comment says “do not touch.”',
    'Your brightest idea will arrive at 3% battery.',
    'One last fix will come with a complimentary sunrise.',
    'You will solve it in the shower. The keyboard will have to wait.',
    'Your next breakthrough will wake the cat.',
  ],
  wheel: [
    'You will try four new frameworks and rediscover the humble HTML form.',
    'Your next dependency will bring forty friends.',
    'A package you installed yesterday will publish a migration guide today.',
    'The framework you left two years ago has been waiting for you.',
    'A new starter kit will finish installing just in time for its next release.',
  ],
  justice: [
    'An empty string will make an excellent witness.',
    'Your most useful test will be the one everyone called unnecessary.',
    'Someone will click twice. Your test suite will be ready.',
    'A leap year will finally vindicate your most unpopular test case.',
    'A single red check will earn you a very quiet weekend.',
  ],
  death: [
    'You will remove a feature and users will thank you for the speed boost.',
    'An ancient TODO will disappear along with the entire file.',
    'A function named temporary will finally find peace.',
    'Your most celebrated pull request will add zero lines.',
    'Your next great abstraction will be the delete key.',
  ],
  devil: [
    'Your next “one more thing” will need its own table of contents.',
    'Your coffee will go cold while your context window heats up.',
    'You will ask for a quick summary and receive a family tree.',
    'Your longest chat will develop a subplot.',
    'You will close thirty tabs and hear your laptop breathe again.',
  ],
  tower: [
    'The server will behave perfectly the moment you start recording.',
    'Your next mystery will end with a single invisible space.',
    'A log line you nearly deleted will crack the case.',
    'The culprit will be a file named final-final-v2.',
    'A timezone will be caught impersonating a database bug.',
  ],
  moon: [
    'You will move a button two pixels and restore balance to the universe.',
    'Your next design system will begin with “a little less purple.”',
    'One more round of feedback will bring you back to version one.',
    'Your best idea will begin as an accidental keyboard shortcut.',
    'A misplaced margin will inspire your best layout yet.',
  ],
  world: [
    'A stranger will use the thing you made and tell a friend.',
    'Your next release will beat the announcement post to the internet.',
    'A real user will discover a feature you never meant to build.',
    'Your first five-star review will come with a feature request.',
    'The progress bar will hit 100% and mean it.',
  ],
}

const punchlines: Record<string, string[]> = {
  'Boss battle': [
    'The side quest got a sequel.',
    'The scroll bar lost this round.',
    'Even the bug needed a break.',
  ],
  Encore: ['One more tiny change.', 'The first answer was a draft.', 'You came back for seconds.'],
  'One and done': ['No sequel necessary.', 'Mic dropped. Thread closed.', 'You keep the credits short.'],
  'Night shift': [
    'The moon approved your PR.',
    'Your keyboard knows the stars.',
    'Dark mode earned its keep.',
  ],
  'Power hour': [
    'Your keyboard has a rush hour.',
    'The cursor hit its stride.',
    'Your calendar knows the spell.',
  ],
  'The council': [
    'The jury is still prompting.',
    'Trust, but ask another bot.',
    'You convened a panel of experts.',
  ],
  'The diplomat': [
    'Manners made the changelog.',
    'Your bots felt appreciated.',
    'Good karma, neatly formatted.',
  ],
  'The novelist': [
    'Your prompt needs a bookmark.',
    'The appendix comes out Friday.',
    'A brief in three acts.',
  ],
  'Bug whisperer': ['The bugs know you by name.', 'No typo sleeps safely.', 'The debugger owes you rent.'],
  'Stack collector': [
    'A buffet of dependencies.',
    'Your toolbox has a toolbox.',
    'One stack was never enough.',
  ],
  'Short spell': [
    'Tiny prompts, big ambitions.',
    'You pay by the syllable.',
    'Brevity is your superpower.',
  ],
  'The scribe': ['Ink well spent.', 'You gave the model a map.', 'You know how to set the scene.'],
}

const challenges: Record<Reading['power']['rank'], string[]> = {
  Apprentice: [
    'Every final boss started with hello world.',
    'Your rivals left the tutorial early. Take notes.',
    'The deck is shuffled. Make the first commit.',
    'Underdogs get the best origin stories.',
  ],
  Spellcaster: [
    'Your rivals just turned on branch protection.',
    'Someone in the group chat is counting badges.',
    'The build is green. Time to make them jealous.',
    'Your spells compile. That puts the other wizards on notice.',
  ],
  Sorcerer: [
    'Your keyboard fears you. Your rivals should too.',
    'The other sorcerers are reading your commit history.',
    'Your side project has entered the tournament.',
    'A rival just asked for your dotfiles.',
  ],
  Archmage: [
    'Even the stars are checking your GitHub.',
    'Your rivals just scheduled a strategy meeting.',
    'The guild wants a rematch. Bring your laptop.',
    'They studied the docs. You wrote the docs.',
  ],
  Oracle: [
    'You saw their next move in the pull request.',
    'Your rivals are trying to fork your luck.',
    'The final boss just requested a code review.',
    'The prophecy has your name in CODEOWNERS.',
  ],
  'The Chosen One': [
    'You have completed the prophecy.',
    'All twenty badges. You are the final boss.',
    'Your rivals can only hope for a tie.',
    'The prophecy shipped. No patches required.',
  ],
}

function choose(pool: readonly string[], last?: string) {
  const options = pool.filter((x) => x !== last)
  return options[Math.floor(Math.random() * options.length)]
}
export function fortune(id: CardId, last?: string) {
  return choose([cards[id][6], ...fortunes[id]], last)
}
export type Edition = { remark: string; quotes: string[]; facts: ReturnType<typeof printFacts> }
export function composeEdition(r: Reading, previous?: Edition): Edition {
  const remarks = challenges[r.power.rank]
  return {
    remark: choose(
      r.power.score === 75 ? [...remarks, 'Five more points and the Oracle awaits.'] : remarks,
      previous?.remark,
    ),
    quotes: r.spread.map(({ id }, i) => fortune(id, previous?.quotes[i])),
    facts: printFacts(r.summary).map((f, i) => ({
      ...f,
      quip: choose([f.quip, ...(punchlines[f.title] ?? [])], previous?.facts[i].quip),
    })),
  }
}
