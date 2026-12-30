'use client'

import { useState } from 'react'
import { Icon } from '@/components/icon'
import { Select, type SelectOption } from '@/components/select'
import { StatGlyph } from '@/components/stat-glyph'
import { ShopRows } from '@/components/upgrade-dialog'
import { CartAdd } from '@/components/cart-buttons'
import { MOUNT_GLYPH } from '@/components/power-glyph'
import { bayTurret, unsold } from '@/lib/ships/build'
import { chooseTurretGun, mountTurret, useShipBuild } from '@/lib/ships/build-store'
import type { FitBay } from '@/lib/ships/fit'
import { shipUrlSlug } from '@/lib/ships/url'
import type { CartItem } from '@/lib/cart/types'
import { compact, nb, num } from '@/lib/ui'
import { useT } from '@/i18n/client'

// hull ports for turrets not fitted at the factory (the Hornet's nose and centre): mount one, then pick its guns;
// the build, its figures and link follow
export function Bays({ slug, bays }: { slug: string; bays: FitBay[] }) {
  const t = useT()
  return (
    <section id="weapons-bay" className="hp-group hp--bay" aria-labelledby="weapons-bay-t">
      <h3 className="hp-title" id="weapons-bay-t">
        <span className="hp-ico">
          <StatGlyph name={MOUNT_GLYPH.turret} size={15} />
        </span>
        {t('Tourelles en option')}
        <span className="hp-total">{nb(bays.length, 'emplacement', 'emplacements')}</span>
      </h3>
      <p className="hp-bay-lead muted">{t('Le jeu accepte une tourelle à ces emplacements, vides ou occupés par une autre pièce à la sortie d’usine.')}</p>
      <ul className="hp-list">
        {bays.map((bay) => (
          <BayCard key={bay.i} slug={slug} bay={bay} />
        ))}
      </ul>
    </section>
  )
}

function BayCard({ slug, bay }: { slug: string; bay: FitBay }) {
  const t = useT()
  const b = useShipBuild(slug)
  const [busy, setBusy] = useState(false)
  const pick = b.bays[bay.i]
  const d = b.d
  const tu = d ? bayTurret(d, bay.i, b.bays) : null
  const stockName = bay.stock === null ? t('Emplacement vide') : bay.stock || t('Pièce de série')
  const size = tu?.size ?? bay.size
  const options: SelectOption[] = [
    { value: '', label: t('Pas de tourelle'), icon: 'i-ship', desc: t('De série : {name}', { name: stockName }) },
    ...bay.turrets.map((x) => ({
      value: x.uuid,
      label: x.name,
      hint: x.price != null ? `${compact(x.price)} aUEC` : t('non vendue'),
      desc: t('Taille {size} · canons {guns}', { size: x.size, guns: x.guns }),
    })),
  ]
  const item: CartItem | null =
    tu && tu.offers.length
      ? {
          key: `component:turret-${tu.uuid}`,
          kind: 'component',
          name: tu.name,
          href: `/ships/${shipUrlSlug(slug)}#weapons-bay`,
          image: null,
          offers: tu.offers,
          for: d?.name,
        }
      : null
  return (
    <li className={`hp hp-bay${pick ? ' is-mod' : ''}`}>
      <span className="hp-size" title={t('Taille {n}', { n: size })} style={{ '--sz': Math.min(10, Math.max(1, size)) }}>
        <small>{t('Taille')}</small>
        <b>{size}</b>
      </span>
      <div className="hp-body">
        <p className="hp-mounts">
          <span className="hp-mount">
            <StatGlyph name={MOUNT_GLYPH.turret} size={13} />
            <span className="hp-mount-name">{bay.where}</span>
            <em>{t('Emplacement de tourelle')}</em>
          </span>
        </p>
        <div className="hp-part">
          <Select
            size="sm"
            className={`hp-bay-pick${busy ? ' is-busy' : ''}`}
            icon="i-target"
            value={pick?.t ?? ''}
            aria-label={t('Tourelle de l’emplacement {where}', { where: bay.where })}
            options={options}
            onChange={async (v) => {
              setBusy(true)
              await mountTurret(slug, bay.i, v || null)
              setBusy(false)
            }}
          />
        </div>
        {tu && d
          ? tu.guns.map((g, j) => {
              const chosen = pick?.g?.[j] ?? g.stock
              const part = d.parts[chosen]
              return (
                <div key={j} className="hp-bay-gun">
                  <b className="hp-count">{g.count}×</b>
                  <Select
                    size="sm"
                    value={chosen}
                    aria-label={t('Canons de la tourelle {where}, rangée {n}', { where: bay.where, n: j + 1 })}
                    options={g.options.map((o) => {
                      const p = d.parts[o]
                      return {
                        value: o,
                        label: p?.name ?? o,
                        hint: p?.stats.dps ? `${num(p.stats.dps)} DPS` : undefined,
                        desc: [`S${p?.size ?? g.size}`, p?.maker, o === g.stock ? t('de série') : null, unsold(p) ? t('non vendu') : null]
                          .filter(Boolean)
                          .join(' · '),
                      }
                    })}
                    onChange={(v) => void chooseTurretGun(slug, bay.i, j, v)}
                  />
                  {part?.stats.dps ? (
                    <span className="hp-meta">
                      <span className="hp-dps">{num(part.stats.dps * g.count)} DPS</span>
                    </span>
                  ) : null}
                </div>
              )
            })
          : null}
        {tu ? (
          item ? (
            <div className="hp-bay-shops">
              <details>
                <summary>
                  {t('En vente dès {price} aUEC', { price: num(tu.offers[0].price) })} · {nb(tu.offers.length, 'boutique', 'boutiques')}
                </summary>
                <ShopRows item={item} />
              </details>
              <CartAdd item={item} icon />
            </div>
          ) : (
            <p className="hp-bay-shops muted">{t('Aucune boutique connue ne la vend')}</p>
          )
        ) : null}
        <p className="hp-was">
          <span>{t('De série : {name}', { name: stockName })}</span>
          {pick ? (
            <button
              type="button"
              onClick={() => void mountTurret(slug, bay.i, null)}
              title={t('Remettre la pièce de série')}
              aria-label={t('Remettre la pièce de série')}
            >
              <Icon name="i-undo" size={12} />
            </button>
          ) : null}
        </p>
      </div>
      <span className="hp-gap" />
      <span className="hp-power-gap" />
    </li>
  )
}
