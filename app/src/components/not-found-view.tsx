'use client'

import Link from '@/components/link'
import { usePathname, useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { APPS, appOf } from '@/lib/apps'
import { Icon } from './icon'
import { openPages } from './nav/open'
import { useHref, useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'

// the 404 as a nav computer that lost the signal: the address shows as the destination, with a prefilled search,
// its section and the main places as jump points

// one or two per sector
const JUMPS = ['/play', '/events', '/ships', '/compare', '/gear', '/routes', '/minerals', '/map']

// « /ships/aegs-avenger-titn » → « aegs avenger titn »: the words of the last part of the address
function wordsOf(path: string): string {
  const last = decodeURIComponent(path.split('?')[0].split('/').filter(Boolean).pop() ?? '')
  return last
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_+.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

export function NotFoundView() {
  const t = useT()
  const href = useHref()
  // the address without its language prefix: the sections are known by their French paths
  const path = stripLang(usePathname() ?? '/')
  const router = useRouter()
  const [q, setQ] = useState(() => wordsOf(path))
  // the address's section, unless it is the home page
  const from = useMemo(() => {
    const a = path !== '/' ? appOf(path, null) : undefined
    return a && a.href !== path ? a : undefined
  }, [path])
  const jumps = JUMPS.map((h) => APPS.find((a) => a.href === h)).filter((a): a is NonNullable<typeof a> => Boolean(a))

  return (
    <div className="nf">
      <section className="nf-hero panel">
        <div className="nf-scope" aria-hidden="true">
          <svg viewBox="0 0 400 400" className="nf-radar">
            <defs>
              <radialGradient id="nf-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(85,180,224,0.18)" />
                <stop offset="70%" stopColor="rgba(85,180,224,0.04)" />
                <stop offset="100%" stopColor="rgba(85,180,224,0)" />
              </radialGradient>
              <linearGradient id="nf-trail" x1="0" x2="1">
                <stop offset="0%" stopColor="rgba(167,139,250,0)" />
                <stop offset="100%" stopColor="rgba(167,139,250,0.9)" />
              </linearGradient>
            </defs>
            <circle cx="200" cy="200" r="190" fill="url(#nf-glow)" />
            {[190, 145, 100, 55].map((r) => (
              <circle key={r} cx="200" cy="200" r={r} className="nf-ring" />
            ))}
            <path d="M200 10V390M10 200H390" className="nf-cross" />
            {Array.from({ length: 36 }, (_, i) => {
              const a = (i * Math.PI) / 18
              const long = i % 3 === 0
              return (
                <line
                  key={i}
                  x1={200 + Math.cos(a) * 190}
                  y1={200 + Math.sin(a) * 190}
                  x2={200 + Math.cos(a) * (long ? 176 : 183)}
                  y2={200 + Math.sin(a) * (long ? 176 : 183)}
                  className="nf-tick"
                />
              )
            })}
            {/* the sweep, turning */}
            <g className="nf-sweep">
              <path d="M200 200L200 10A190 190 0 0 1 334 66Z" className="nf-sweep-cone" />
              <line x1="200" y1="200" x2="200" y2="10" className="nf-sweep-line" />
            </g>
            {/* echoes fading as the sweep passes, nothing where the page should be */}
            <circle cx="282" cy="118" r="4" className="nf-blip" style={{ animationDelay: '0.5s' }} />
            <circle cx="96" cy="262" r="3" className="nf-blip" style={{ animationDelay: '2.4s' }} />
            <circle cx="248" cy="300" r="3.5" className="nf-blip" style={{ animationDelay: '3.1s' }} />
            {/* the broken-off jump: a trail, then where the destination should have been */}
            <path d="M44 330 C 110 300, 140 250, 168 222" className="nf-trail" />
            <g className="nf-lost">
              <path d="M188 204l14 14M202 204l-14 14" />
              <circle cx="195" cy="211" r="15" />
            </g>
          </svg>
          {/* the ship, adrift */}
          <svg viewBox="0 0 200 92" className="nf-ship">
            <use href="#sil-arrow" />
          </svg>
          <span className="nf-code">
            4<em>0</em>4
          </span>
          <span className="nf-readout nf-readout--tl">{t('SIGNAL PERDU')}</span>
          <span className="nf-readout nf-readout--br">X —.— · Y —.— · Z —.—</span>
        </div>

        <div className="nf-body">
          <p className="eyebrow">{t('Erreur 404 · saut quantique avorté')}</p>
          <h1>{t('Destination introuvable')}</h1>
          <p className="nf-lede">
            {t('Ton saut s’est interrompu en plein vide : cette page n’existe pas, ou plus. Son adresse a peut-être changé avec une mise à jour du jeu.')}
          </p>
          <div className="nf-dest">
            <span>{t('Destination demandée')}</span>
            <code title={path}>{path}</code>
          </div>
          <form
            className="nf-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              router.push(href(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search'))
            }}
          >
            <Icon name="i-search" size={16} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('Vaisseau, arme, lieu, minerai…')}
              aria-label={t('Rechercher dans le site')}
            />
            <button type="submit" className="btn btn--primary">
              {t('Rechercher')}
            </button>
          </form>
          <div className="nf-actions">
            {from ? (
              <Link href={from.href} className="btn" style={{ '--tone': `var(--${from.sector.tone})` }}>
                <Icon name={from.icon} size={15} /> {t('Retour à {section}', { section: t(from.label) })}
              </Link>
            ) : null}
            <Link href="/" className="btn btn--ghost">
              <Icon name="i-home" size={15} /> {t('Accueil')}
            </Link>
            <button type="button" className="btn btn--ghost" onClick={() => openPages()}>
              <Icon name="i-grid" size={15} /> {t('Toutes les pages')}
            </button>
          </div>
        </div>
      </section>

      <section className="nf-jumps">
        <h2>
          <Icon name="i-compass" size={18} /> {t('Points de saut')}
        </h2>
        <div className="nf-grid">
          {jumps.map((a) => (
            <Link key={a.href} href={a.href} className="nf-jump" style={{ '--tone': `var(--${a.sector.tone})` }}>
              <span className="nf-jump-ico">
                <Icon name={a.icon} size={18} />
              </span>
              <span className="nf-jump-txt">
                <b>{t(a.label)}</b>
                <small>{t(a.hint)}</small>
              </span>
              <Icon name="i-chevron" size={14} className="nf-jump-go" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
