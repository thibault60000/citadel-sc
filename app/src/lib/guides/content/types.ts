export interface GuideStep {
  title: string
  text: string[]
  image?: string
  tip?: string
}

// the reputation to earn before the walkthrough, and the contracts that get there
export interface GuidePlan {
  goals: { faction: string; slug: string; rank: string; points: number; step: number; steps: number }[]
  scopes: { name: string; text: string }[]
  routes: GuideRoute[]
}

interface GuideRoute {
  title: string
  intro: string
  // the guild whose points the runs add up to
  guild: string
  // replaces another route instead of adding to it
  instead?: boolean
  jobs: {
    runs: number
    // english titles in the snapshot, any of them will do
    contracts: string[]
    scope: string
    text: string
    // guild points that open it
    opens?: number
    guild: number
    faction: [name: string, points: number]
  }[]
}

export interface PlayGuide {
  slug: string
  kind: 'activite' | 'lieu' | 'vehicule'
  title: string
  kicker: string
  summary: string
  cover: string
  // the cover is a cut-out render: shown whole, never cropped
  render?: boolean
  system: string
  // the short answers before the walkthrough
  facts: {
    label: string
    value: string
    tone?: 'green' | 'amber' | 'red' | 'violet'
  }[]
  plan?: GuidePlan
  gear: string[]
  steps: GuideStep[]
  rewards: string[]
  tips: string[]
  dangers?: string[]
  gallery?: { src: string; caption: string }[]
  // contracts of the snapshot linked to the activity, matched on their english title
  contracts?: RegExp
  links?: { href: string; label: string }[]
  // extra infographic drawn under the steps
  extra?: 'containers'
}
