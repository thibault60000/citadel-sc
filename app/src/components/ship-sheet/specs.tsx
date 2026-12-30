import Link from '@/components/link'
import { StatGlyph } from '@/components/cards'
import { Icon } from '@/components/icon'
import { Stat } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { duration } from '@/lib/ships/compare'
import type { CrossCheckField } from '@/lib/ships/crosscheck'
import { shipUrlSlug } from '@/lib/ships/url'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { CROSS_LABEL, crossNoteFor, type Rank } from './figures'

// « Recoupé » or « À vérifier » beside the title, from the independent reading of the game files
function CrossBadge({ s }: { s: Ship }) {
  const cc = s.crossCheck
  const crossLabels = (fields: CrossCheckField[]) => fields.map((f) => t(CROSS_LABEL[f])).join(', ')
  return cc?.verdict === 'recoupe' ? (
    <span className="chip mini chip--green xcheck" title={t('{fields} : confirmés par un relevé indépendant', { fields: crossLabels(cc.confirmed) })}>
      <Icon name="i-check" size={11} /> {t('Recoupé')}
    </span>
  ) : cc?.verdict === 'a-verifier' ? (
    <span
      className="chip mini chip--amber xcheck"
      title={t('Un relevé indépendant donne autre chose pour : {fields}. Survole la valeur pour le détail.', {
        fields: crossLabels((Object.keys(cc.fields) as CrossCheckField[]).filter((f) => cc.fields[f]?.status === 'diverge')),
      })}
    >
      <Icon name="i-alert" size={11} /> {t('À vérifier')}
    </span>
  ) : null
}

export function InsurancePanel({ s, rank }: { s: Ship; rank: Rank }) {
  if (!s.insurance) return null
  return (
    <section className="panel block">
      <h2>
        <Icon name="i-clock" size={18} /> {t('Assurance')}
      </h2>
      <div className="sstats sstats--side">
        <Stat
          icon="claim"
          label={t('Réclamation')}
          value={duration(s.insurance.claim)}
          sub={t('pour le récupérer')}
          st={rank((x) => x.insurance?.claim, true)}
          verb={t('revient plus vite que')}
        />
        {s.insurance.expedite ? (
          <Stat
            icon="boost"
            tone="amber"
            label={t('Accélérée')}
            value={duration(s.insurance.expedite)}
            sub={s.insurance.cost ? t('contre {cost} aUEC', { cost: num(s.insurance.cost) }) : undefined}
          />
        ) : null}
      </div>
    </section>
  )
}

export function SpecsPanel({ s, crew, loaners }: { s: Ship; crew: string | null; loaners: Ship[] }) {
  const crossNote = crossNoteFor(s)
  return (
    <section className="panel block">
      <h2>
        <Icon name="i-ship" size={18} /> {t('Fiche technique')} <CrossBadge s={s} />
      </h2>
      <dl className="specs">
        {crew ? (
          <>
            <dt>
              <StatGlyph name="crew" size={14} /> {t('Équipage')}
            </dt>
            <dd>{crew}</dd>
          </>
        ) : null}
        {s.crew.weapon ? (
          <>
            <dt>
              <StatGlyph name="turret" size={14} /> {t('Dont artilleurs')}
            </dt>
            <dd>{s.crew.weapon}</dd>
          </>
        ) : null}
        {s.dims ? (
          <>
            <dt>
              <StatGlyph name="dims" size={14} /> {t('Dimensions')}
            </dt>
            <dd
              title={
                (
                  [
                    ['length', 'Longueur'],
                    ['beam', 'Largeur'],
                    ['height', 'Hauteur'],
                  ] as const
                )
                  .map(([field, label]) => {
                    const note = crossNote(field, (x) => num(x, 1))
                    return note ? `${t(label)} : ${note}` : null
                  })
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
            >
              {num(s.dims.length, 1)} × {num(s.dims.beam, 1)} × {num(s.dims.height, 1)} m
            </dd>
          </>
        ) : null}
        {s.mass ? (
          <>
            <dt>
              <StatGlyph name="mass" size={14} /> {t('Masse')}
            </dt>
            <dd title={crossNote('mass', (x) => t('{n} t à vide', { n: num(x / 1000, 1) }))}>{num(s.mass / 1000)} t</dd>
          </>
        ) : null}
      </dl>
      {loaners.length ? (
        <p className="loaners">
          <span className="muted">{t('Prêtés en attendant qu’il vole :')}</span>
          {loaners.map((x) => (
            <Link key={x.slug} href={`/ships/${shipUrlSlug(x.slug)}`} className="chip">
              {x.name}
            </Link>
          ))}
        </p>
      ) : null}
    </section>
  )
}
