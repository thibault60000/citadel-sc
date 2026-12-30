import Link, { MoreLink } from '@/components/link'
import { findsAt, findsInZone, type Find } from '@/lib/wikelo/sources'
import { Icon } from './icon'
import { Pic } from './pic'
import { SOURCE_KIND } from './where'
import { t } from '@/i18n/runtime'
import { nb } from '@/lib/ui'
import { gameName } from '@/lib/game-name'
import { wikeloItemPage } from '@/lib/links'
import { Section } from '@/components/section'

function Tile({ f }: { f: Find }) {
  const k = SOURCE_KIND[f.source.kind] ?? SOURCE_KIND.loot
  return (
    <Link href={wikeloItemPage(f.item)} className="wf-tile">
      <span className="wf-pic">
        <Pic src={f.item.image} alt="" tone="amber" icon="i-box" width={72} />
      </span>
      <span className="wf-body">
        <b>{gameName(f.item.name, f.item.nameFr)}</b>
        <span className="wf-how">
          <Icon name={k.icon} size={12} /> {t(k.label)}
          {f.asks ? <em>{t('Wikelo en veut · {n}', { n: nb(f.asks, 'échange') })}</em> : null}
        </span>
        <span className="wf-text">{t(f.source.text)}</span>
      </span>
    </Link>
  )
}

// items worth bringing back to Wikelo from a star map body or place, here first then nearby
export function WikeloFinds({ slug, name }: { slug: string; name: string }) {
  const { here, around, aroundName } = findsAt(slug)
  if (!here.length && !around.length) return null
  return (
    <Section
      eyebrow={t('Pour Wikelo')}
      amber
      title={here.length ? t('À trouver ici, sur {name}', { name: t(name) }) : t('À trouver autour, sur {name}', { name: t(aroundName) })}
      aside={<MoreLink href="/wikelo">{t('Échanges Wikelo')}</MoreLink>}
    >
      <div className="wf-grid">
        {(here.length ? here : around).map((f) => (
          <Tile key={f.item.id} f={f} />
        ))}
      </div>
      {here.length && around.length ? (
        <>
          <p className="wf-around">{t('Dans les environs, sur {name}', { name: t(aroundName) })}</p>
          <div className="wf-grid">
            {around.map((f) => (
              <Tile key={f.item.id} f={f} />
            ))}
          </div>
        </>
      ) : null}
    </Section>
  )
}

// same list for a contested zone, without nearby places
export function ZoneFinds({ slug }: { slug: string }) {
  const list = findsInZone(slug)
  if (!list.length) return null
  return (
    <Section eyebrow={t('Pour Wikelo')} amber title={t('À trouver dans cette zone')}>
      <div className="wf-grid">
        {list.map((f) => (
          <Tile key={f.item.id} f={f} />
        ))}
      </div>
    </Section>
  )
}
