import Link from '@/components/link'
import { GuideHero } from '@/components/guide-hero'
import { ArmorLab } from '@/components/armor-lab'
import { HitMarkers, PatchTimeline, ShieldClasses, ShotPath, ThresholdLadder } from '@/components/armor-charts'
import { PierceMatrix } from '@/components/armor-matrix'
import { EmissionQuiz } from '@/components/emission-scan'
import { Icon } from '@/components/icon'
import { LIMITS, MYTHS, QUIZ, TACTICS } from '@/lib/guides/armor-content'
import { labGuns, labShips, shieldClasses, sizeTiers } from '@/lib/guides/armor-data'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

export const generateMetadata = staticMeta(() => ({
  title: t('Boucliers, blindage et déflexion : comment les dégâts passent'),
  description: t(
    'Guide Star Citizen 4.10 : bouclier, blindage et coque, le seuil de déflexion par vaisseau, énergie contre balistique, pénétration, points faibles, marqueurs d’impact. Labo : ton arme perce-t-elle ta cible ?',
  ),
  path: '/guides/armor',
}))

const TOC = [
  ['layers', 'Les couches'],
  ['deflection', 'La déflexion'],
  ['lab', 'Labo'],
  ['weapons', 'Armes et tailles'],
  ['shields', 'Boucliers'],
  ['markers', 'Marqueurs'],
  ['tactics', 'En combat'],
  ['history', 'Patch par patch'],
  ['quiz', 'Quiz'],
] as const

export default async function ArmorGuidePage() {
  await initLang()
  const ships = labShips()
  const guns = labGuns()
  const tiers = sizeTiers(ships)
  const classes = shieldClasses()
  const quiz = QUIZ.map((x) => ({ ...x, q: t(x.q), options: x.options.map((o) => t(o)), why: t(x.why) }))
  return (
    <>
      <WidePage />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>
      <GuideHero
        art="armor"
        eyebrow={t('Guide avancé · combat spatial 5.0')}
        title={t('Boucliers, blindage et déflexion')}
        points={[
          { label: t('Bouclier'), text: t('Boit l’énergie, arrête jusqu’à 80 % du balistique') },
          { label: t('Blindage'), text: t('Arrête tout projectile sous son seuil'), tone: 'amber' },
          { label: t('Coque'), text: t('Reçoit ce qui a traversé le blindage'), tone: 'green' },
          { label: t('La règle d’or'), text: t('Le dégât par projectile compte plus que le DPS'), tone: 'red' },
        ]}
      >
        {t(
          'Depuis l’ingénierie, un tir ne fait plus simplement baisser une barre de vie. Il traverse un bouclier, se heurte à un blindage qui peut l’arrêter net, puis atteint la coque et les composants. Comprends ce que fait chaque type d’arme, pourquoi tes tirs sont parfois « déviés », et teste ton arme contre n’importe quel vaisseau.',
        )}
      </GuideHero>

      <nav className="emi-toc" aria-label={t('Sommaire')}>
        {TOC.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="chip">
            {t(label)}
          </a>
        ))}
      </nav>

      <Section id="layers" title={t('Les couches d’un vaisseau')}>
        <p className="muted arm-lead">
          {t(
            'Chaque tir rencontre dans l’ordre le bouclier, le blindage, la coque, puis les composants derrière le point d’impact. Chaque type de dégât s’y comporte différemment : la barre montre la part qui continue.',
          )}
        </p>
        <ShotPath />
      </Section>

      <Section id="deflection" title={t('La déflexion : le seuil par projectile')}>
        <div className="arm-explain">
          <div className="panel arm-explain-card">
            <h3>{t('Le principe')}</h3>
            <p>
              {t(
                'Chaque vaisseau a deux seuils, un balistique et un énergie. Un projectile qui frappe un blindage intact avec moins de dégâts que le seuil est',
              )}{' '}
              <b>{t('dévié')}</b> {t(': zéro dégât au blindage, à la coque et aux composants. Au-dessus, il compte en entier : le seuil ne se soustrait pas.')}
            </p>
          </div>
          <div className="panel arm-explain-card">
            <h3>{t('Il baisse quand le blindage s’use')}</h3>
            <p>
              {t(
                'Un blindage entamé laisse passer des projectiles plus petits. Commence avec une arme qui perce, et les plus petites suivront. À zéro, le blindage ne retient plus rien du tout (depuis la 4.10).',
              )}
            </p>
          </div>
          <div className="panel arm-explain-card">
            <h3>{t('Les points faibles')}</h3>
            <p>
              {t(
                'Tourelles, propulseurs et autres sous-parties ont un seuil réduit. Un chasseur qui ne perce pas la coque d’un capital peut encore lui arracher ses tourelles et ses moteurs.',
              )}
            </p>
          </div>
        </div>
        <h3 className="guide-h2 arm-h3">{t('Le seuil, taille par taille')}</h3>
        <p className="muted arm-lead">
          {t(
            'Seuils de déflexion d’usine des {n} vaisseaux (version 5.0). Ils montent à chaque taille : il y a environ ×100 entre un petit chasseur et un très grand vaisseau.',
            { n: ships.length },
          )}
        </p>
        <ThresholdLadder tiers={tiers} />
      </Section>

      <Section id="lab" title={t('Labo : ton arme perce-t-elle ?')}>
        <p className="muted arm-lead">
          {t(
            'Choisis une arme et une cible. Le labo compare le dégât de chaque projectile au seuil d’un blindage intact, puis montre ce qui use le blindage et ce qui passe à la coque.',
          )}
        </p>
        {guns.length && ships.length ? <ArmorLab guns={guns} ships={ships} /> : null}
      </Section>

      <Section id="weapons" title={t('Armes et tailles : qui perce quoi')}>
        <p className="muted arm-lead">
          {t(
            'Pour chaque taille d’arme, la part qui perce chaque catégorie de vaisseau à blindage intact. La famille compte autant que la taille : un canon frappe bien plus fort par projectile qu’un répéteur de même taille. Clique sur une case pour voir lesquelles.',
          )}
        </p>
        <PierceMatrix guns={guns} tiers={tiers} />
      </Section>

      <Section id="shields" title={t('Boucliers : tenir ou revenir vite')}>
        <div className="arm-explain">
          <div className="panel arm-explain-card">
            <h3>{t('Ce qu’ils arrêtent')}</h3>
            <p>
              {t(
                'Un bouclier absorbe en entier l’énergie et la distorsion, et jusqu’à 80 % de chaque obus : le reste traverse vers le blindage. Il protège par faces (une bulle, avant et arrière, ou quatre quadrants) : une face tombée laisse ce côté à nu.',
              )}
            </p>
          </div>
          <div className="panel arm-explain-card">
            <h3>{t('Le délai qui compte')}</h3>
            <p>
              {t(
                'Après un tir reçu, il attend quelques secondes avant de se recharger. S’il tombe, l’attente double. Pendant ce temps, ce côté du vaisseau n’est protégé que par son blindage.',
              )}
            </p>
          </div>
        </div>
        <ShieldClasses classes={classes} />
      </Section>

      <Section id="markers" title={t('Lire les marqueurs d’impact')}>
        <p className="muted arm-lead">{t('Depuis la 4.9, le réticule et un son disent ce que fait chaque tir. Le plus utile : savoir quand tu es dévié.')}</p>
        <HitMarkers />
      </Section>

      <Section id="tactics" title={t('En combat')}>
        <div className="emi-check">
          {TACTICS.map((c) => (
            <label key={c.title} className="panel emi-check-item">
              <input type="checkbox" />
              <b>{t(c.title)}</b>
              <span>{t(c.text)}</span>
            </label>
          ))}
        </div>
        <h3 className="guide-h2 arm-h3">{t('Idées reçues')}</h3>
        <div className="emi-myths">
          {MYTHS.map((m) => (
            <div key={m.myth} className="panel emi-myth">
              <b>{t(m.myth)}</b>
              <p>{t(m.truth)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="history" title={t('Patch par patch')}>
        <PatchTimeline />
      </Section>

      <Section id="quiz" title={t('Teste-toi')}>
        <EmissionQuiz items={quiz} />
      </Section>

      <Section
        title={
          <>
            <Icon name="i-compass" size={18} /> {t('Aller plus loin')}
          </>
        }
      >
        <div className="guide-links">
          <Link href="/components?type=shield" className="btn btn--ghost">
            {t('Boucliers')} →
          </Link>
          <Link href="/components" className="btn btn--ghost">
            {t('Armes et composants')} →
          </Link>
          <Link href="/ships" className="btn btn--ghost">
            {t('Vaisseaux')} →
          </Link>
          <Link href="/compare" className="btn btn--ghost">
            {t('Comparer des vaisseaux')} →
          </Link>
        </div>
      </Section>

      <Section
        title={
          <>
            <Icon name="i-bookmark" size={18} /> {t('Limites')}
          </>
        }
      >
        <div className="panel emi-sources">
          {LIMITS.map((s) => (
            <span key={s.label}>
              <b>{t(s.label)}</b> · {t(s.note)}
            </span>
          ))}
          <span>
            <b>{t('À lire aussi')}</b> · <Link href="/guides/emissions">{t('Émissions et scan')}</Link>
            {t(', pour ne pas être vu avant d’avoir à encaisser.')}
          </span>
        </div>
      </Section>
    </>
  )
}
