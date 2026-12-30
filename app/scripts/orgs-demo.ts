// demo organisation for trying the org pages locally, with the test accounts of lib/orgs/dev.ts
// runs only where devLogin allows (not in production, DEV_LOGIN=1, a database). Usage:
//   DATABASE_URL=… BETTER_AUTH_SECRET=… DEV_LOGIN=1 npm run orgs:demo
import { devLogin } from '../src/lib/account/config'
import { auth, db, ensureReady } from '../src/lib/account/server'
import { createOrg, joinByCode, orgAction } from '../src/lib/orgs/actions'
import { ensureOrgTables, type Viewer } from '../src/lib/orgs/db'
import { DEV_NAMES } from '../src/lib/orgs/dev'

const PASSWORD = 'citadelle-dev-password'
const FLEETS: Record<string, [string[], string[]]> = {
  Kael_Voss: [
    ['drak-cutlass-black', 'anvl-carrack', 'aegs-gladius', 'aegs-gladius', 'misc-prospector'],
    ['a03-sniper-rifle', 'artimex-arms-elysium'],
  ],
  'Mira.Tal': [
    ['argo-mole', 'drak-caterpillar', 'misc-prospector', 'crus-starlifter-c2'],
    ['a03-sniper-rifle', 'a03-lodestone-sniper-rifle'],
  ],
  Bex: [['anvl-arrow', 'drak-corsair', 'argo-raft'], []],
  Orrin: [['aegs-avenger-titan', 'anvl-hornet-f7c-mk2'], ['artimex-arms-elysium']],
}

async function account(name: string): Promise<Viewer> {
  const email = `${name.toLowerCase().replace(/[^a-z]/g, '')}@dev.local`
  const found = await db().query<{ id: string }>('select id from "user" where email = $1', [email])
  if (found.rows[0]) return { id: found.rows[0].id, name }
  const made = await auth().api.signUpEmail({ body: { email, password: PASSWORD, name } })
  return { id: made.user.id, name }
}

async function shareData(me: Viewer, ships: string[], plans: string[]) {
  const now = Date.now()
  const fleet = { v: 1, ships: ships.map((slug, i) => ({ id: `demo${i}`, slug, added: new Date().toISOString() })) }
  const doc = {
    local: { 'citadelle.fleet.v1': { value: JSON.stringify(fleet), at: now }, 'citadelle.blueprints.v1': { value: JSON.stringify({ owned: plans }), at: now } },
  }
  // never overwrite a player's data, only an empty account gets the demo fleet
  await db().query('insert into user_data (user_id, doc) values ($1, $2) on conflict (user_id) do nothing', [me.id, doc])
}

async function main() {
  if (!devLogin()) throw new Error('Test accounts only: set DEV_LOGIN=1, DATABASE_URL and BETTER_AUTH_SECRET, outside production')
  await ensureReady()
  await ensureOrgTables()
  const users: Record<string, Viewer> = {}
  for (const name of DEV_NAMES.filter((n) => FLEETS[n])) {
    users[name] = await account(name)
    await shareData(users[name], ...FLEETS[name])
  }
  const [kael, mira, bex, orrin] = [users.Kael_Voss, users['Mira.Tal'], users.Bex, users.Orrin]
  const { slug } = await createOrg(kael, {
    name: 'Escadron Nyx',
    tag: 'NYX',
    description: 'Orga de démonstration : minage en équipe le soir, escortes et sorties combat le week-end.\nAmbiance détendue, entraide avant tout.',
    website: 'https://example.org',
    discord: 'https://discord.gg/example',
  })
  const { code } = (await orgAction(kael, slug, 'invite', { days: 7, uses: 10 })) as { code: string }
  for (const u of [mira, bex, orrin]) await joinByCode(u, code)
  const ranks = await db().query<{ id: string; name: string }>('select r.id, r.name from org_rank r join org o on o.id = r.org_id where o.slug = $1', [slug])
  const officer = ranks.rows.find((r) => r.name === 'Officier')!.id
  await orgAction(kael, slug, 'set-rank', { userId: mira.id, rankId: officer })
  await orgAction(kael, slug, 'rank-create', { name: 'Mineur' })

  const day = 86_400_000
  const ev = (await orgAction(mira, slug, 'event-save', {
    title: 'Opération Aaron Halo',
    kind: 'minage',
    startsAt: new Date(Date.now() + 2 * day + 3 * 3_600_000).toISOString(),
    description: 'Minage de quantainium en groupe, escorte assurée.\nRendez-vous au hangar 10 minutes avant.',
    requirements: [
      { type: 'ship', link: { k: 'ship', t: 'ARGO MOLE', h: '/ships/argo-mole', i: null }, note: 'ou un Prospector' },
      { type: 'ship', link: { k: 'ship', t: 'MISC Prospector', h: '/ships/misc-prospector', i: null }, note: '' },
      { type: 'gear', link: null, note: 'Combinaison et casque' },
    ],
    slots: [
      { id: 'mine', name: 'Mineurs', size: 3 },
      { id: 'esc', name: 'Escorte', size: 2 },
    ],
  })) as { id: string }
  await orgAction(bex, slug, 'rsvp', { id: ev.id, status: 'yes', slot: 'esc' })
  await orgAction(orrin, slug, 'rsvp', { id: ev.id, status: 'maybe', slot: null })
  await orgAction(mira, slug, 'event-save', {
    title: 'Patrouille Stanton',
    kind: 'combat',
    startsAt: new Date(Date.now() + 5 * day).toISOString(),
    description: '',
    requirements: [],
    slots: [],
  })

  const ore = (await orgAction(mira, slug, 'request-save', {
    title: 'Quantainium pour le stock',
    item: { k: 'ore', t: 'Quantainium (brut)', h: '/minerals/quantainium-raw', i: null },
    quantity: 64,
    unit: 'SCU',
    note: 'Pour le projet de station.',
    urgent: true,
  })) as { id: string }
  await orgAction(kael, slug, 'request-save', {
    title: 'Fusils de précision',
    item: { k: 'blueprint', t: 'A03 Sniper Rifle', h: '/crafting/a03-sniper-rifle', i: null },
    quantity: 6,
    unit: 'u',
  })
  await orgAction(bex, slug, 'contribute', { id: ore.id, quantity: 16 })
  await orgAction(kael, slug, 'contribute', { id: ore.id, quantity: 8 })
  const bexPledge = await db().query<{ id: string }>('select id from org_contribution where user_id = $1 and request_id = $2', [bex.id, ore.id])
  await orgAction(mira, slug, 'contribution', { id: bexPledge.rows[0].id, op: 'deliver' })
  console.log(`Demo organisation ready: http://localhost:3000/orgs/${slug} (account Kael_Voss, founder)`)
  await db().end()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
