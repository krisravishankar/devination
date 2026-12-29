export const pointsPerBadge = 5
const ranks = ['Apprentice', 'Spellcaster', 'Sorcerer', 'Archmage', 'Oracle', 'The Chosen One'] as const

export function rankFor(score: number) {
  return ranks[Math.floor(score / 20)]
}

export function arcanaPower(badges: readonly { earned: boolean }[]) {
  const earned = badges.filter((b) => b.earned).length
  const score = earned * pointsPerBadge
  return {
    earned,
    score,
    rank: rankFor(score),
    diamonds: '◆'.repeat(earned) + '◇'.repeat(badges.length - earned),
  }
}
