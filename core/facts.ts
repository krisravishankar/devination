import type { Reading } from './reading'

type Fact = { title: string; detail: string; quip: string }
const amount = (n: number, word: string) => n.toLocaleString('en-US') + ' ' + word + (n === 1 ? '' : 's')

// The same three facts appear in the preview and both print sizes. Only counts and
// fixed phrases are eligible, so a transcript cannot accidentally become a caption.
export function printFacts(s: Reading['summary']): Fact[] {
  if (!s.n) return []
  const battle =
    s.maxThread > 1
      ? {
          title: s.maxThread >= 10 ? 'Boss battle' : 'Encore',
          detail: amount(s.maxThread, 'prompt') + ' in your longest thread.',
          quip:
            s.maxThread >= 10
              ? 'That boss had a second health bar.'
              : 'You had a follow-up to the follow-up.',
        }
      : { title: 'One and done', detail: 'One prompt per conversation.', quip: 'You travel light.' }
  if (s.maxThread === 2) battle.quip = 'One more thing…'
  const hour = s.peakHour
  const clock = (hour % 12 || 12) + (hour < 12 ? ' AM' : ' PM')
  const timing =
    s.nightCount > 0 && s.nightCount / s.n >= 0.1
      ? {
          title: 'Night shift',
          detail: amount(s.nightCount, 'prompt') + ' between 10 PM and 5 AM.',
          quip: 'Sleep left the chat.',
        }
      : {
          title: 'Power hour',
          detail: amount(s.peakCount, 'prompt') + ' in the ' + clock + ' hour.',
          quip:
            hour < 5
              ? 'The moon was on code review.'
              : hour < 12
                ? 'Your keyboard gets the first coffee.'
                : hour < 17
                  ? 'The afternoon slump filed a bug.'
                  : 'The evening build is brewing.',
        }
  let habit: Fact
  if (s.council)
    habit = {
      title: 'The council',
      detail: amount(s.council, 'prompt') + ' sent to multiple AIs.',
      quip: 'You called in a second opinion.',
    }
  else if (s.tags.polite)
    habit = {
      title: 'The diplomat',
      detail: amount(s.tags.polite, 'prompt') + ' with polite words.',
      quip: 'The robots will remember you.',
    }
  else if (s.maxWords >= 45)
    habit = {
      title: 'The novelist',
      detail: amount(s.maxWords, 'word') + ' in your longest prompt.',
      quip: 'The specification has lore.',
    }
  else if (s.tags.bug)
    habit = {
      title: 'Bug whisperer',
      detail: amount(s.tags.bug, 'prompt') + ' with debugging clues.',
      quip: 'The stack trace is your treasure map.',
    }
  else if (s.tools.length > 2)
    habit = {
      title: 'Stack collector',
      detail: s.tools.length + ' technologies spotted.',
      quip: 'Your lockfile needs a passport.',
    }
  else if (s.short)
    habit = {
      title: 'Short spell',
      detail: amount(s.short, 'prompt') + ' of eight words or fewer.',
      quip: 'You let the cursor do the talking.',
    }
  else
    habit = {
      title: 'The scribe',
      detail: amount(s.maxWords, 'word') + ' in your longest prompt.',
      quip: 'You came prepared.',
    }
  return [battle, timing, habit]
}
