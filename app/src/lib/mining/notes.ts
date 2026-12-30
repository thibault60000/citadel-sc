// checked facts per ore the data cannot give, shown in the "how to get it" steps
interface OreNote {
  tone: 'red' | 'amber' | 'cyan'
  title: string
  text: string
}

export const ORE_NOTES: Record<string, OreNote[]> = {}
