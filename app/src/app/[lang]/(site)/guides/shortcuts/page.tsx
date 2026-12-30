import { TelemetryCta } from '@/components/telemetry-cta'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import Link from '@/components/link'
import { KeyGuide } from '@/components/key-guide'
import binds from '@/lib/keybinds/binds.json'
import type { KeybindFile } from '@/lib/keybinds/types'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Raccourcis clavier Star Citizen (AZERTY) : toutes les touches'),
  description: t(
    'Les raccourcis clavier et souris de Star Citizen en français, mode par mode : vol, combat, minage, à pied. Touches par défaut, maintenir ou appuyer, modificateurs.',
  ),
  path: '/guides/shortcuts',
}))

const TIPS = [
  {
    title: 'Trois modes de vol',
    text: 'Couplé (le vaisseau freine seul), découplé (il garde son élan, pour tourner autour d’une cible) et croisière (vitesse constante pour les longues distances).',
  },
  {
    title: 'Maintenir ou appuyer',
    text: 'Beaucoup de touches ont deux usages : un appui court bascule, un appui long ouvre un menu ou active tant que tu tiens (le saut quantique se maintient).',
  },
  {
    title: 'Les modificateurs',
    text: 'Alt gauche et Alt droit doublent le clavier : Alt droit + R allume tous les systèmes, Alt gauche + 1/2/3 gère les modules de minage.',
  },
  {
    title: 'Personnaliser',
    text: 'Échap > Options > Commandes : tout se change, et on peut sauvegarder un profil. Commence par les valeurs par défaut, les guides les supposent.',
  },
]

export default async function KeybindsPage() {
  await initLang()
  const data = binds as KeybindFile
  return (
    <>
      <WidePage />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>
      <PageHead eyebrow={t('Commandes par défaut · clavier et souris')} title={t('Raccourcis clavier')} />

      <section className="guide-facts">
        {TIPS.map((tip) => (
          <div key={tip.title} className="guide-fact">
            <span>{t(tip.title)}</span>
            <b style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink-2)' }}>{t(tip.text)}</b>
          </div>
        ))}
      </section>

      <KeyGuide data={data} />
      <TelemetryCta
        from="shortcuts"
        title={t('Ces touches, d’un clic sur tes écrans')}
        lead={t(
          'Citadelle envoie au jeu le train, le mode NAV ou SCM, l’alimentation ou les portes depuis un widget, par-dessus le jeu ou sur un écran tactile, et l’allume quand le jeu confirme.',
        )}
      />
    </>
  )
}
