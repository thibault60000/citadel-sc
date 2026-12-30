export type Tone = 'ink' | 'blue' | 'green' | 'amber' | 'violet'
export const RGB: Record<Tone, string> = {
  ink: 'var(--line-rgb)',
  blue: 'var(--blue-rgb)',
  green: 'var(--green-rgb)',
  amber: 'var(--amber-rgb)',
  violet: 'var(--violet-rgb)',
}
// general cards are drawn in ink, the others in their section's colour
export const toneVar = (tone: Tone) => (tone === 'ink' ? 'var(--ink-2)' : `var(--${tone})`)
