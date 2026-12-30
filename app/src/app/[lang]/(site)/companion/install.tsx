import type { ReactNode } from 'react'
import { TelemetryLink } from '@/components/telemetry-link'
import { Section } from '@/components/section'
import type { Os, Setup } from '@/lib/desktop/setup'
import { t } from '@/i18n/runtime'
import { Download, mb } from './download-button'

function Platform({ os, s, title, needs, missing, children }: { os: Os; s: Setup | null; title: string; needs: string; missing: string; children: ReactNode }) {
  return (
    <section className="cmp-os" id={os} aria-labelledby={`cmp-${os}`}>
      <header>
        <p className="eyebrow">{needs}</p>
        <h3 id={`cmp-${os}`}>{title}</h3>
      </header>
      <div className="cmp-os-get">
        {s ? (
          <>
            <Download os={os} s={s} from="install" />
            <span className="cmp-os-ver">
              {t('Version {v}', { v: s.version })} · {mb(s.size)}
            </span>
          </>
        ) : (
          <span className="tag cmp-soon">{missing}</span>
        )}
      </div>
      <ol className="cmp-steps">{children}</ol>
      {s ? (
        <details className="cmp-sum">
          <summary>{t('Vérifier le fichier (SHA-256)')}</summary>
          <code>{s.sha256}</code>
        </details>
      ) : null}
    </section>
  )
}

export function Install({ win, linux }: { win: Setup | null; linux: Setup | null }) {
  return (
    <Section id="install" aria-labelledby="cmp-install" titleId="cmp-install" eyebrow={t('Installation')} title={t('Prête en deux minutes')}>
      <div className="cmp-oses">
        <Platform os="windows" s={win} title="Windows" needs={t('Windows 10 et 11')} missing={t('L’installateur Windows arrive très bientôt.')}>
          <li>{t('Télécharge l’installateur et lance-le.')}</li>
          <li>
            {t(
              'Windows affiche « Windows a protégé votre ordinateur » (l’app n’est pas encore signée) : clique « Informations complémentaires », puis « Exécuter quand même ».',
            )}{' '}
            <span className="muted">
              {t(
                'Si Windows la bloque sans proposer de l’exécuter, c’est Smart App Control : Sécurité Windows › Contrôle des applications et du navigateur › Paramètres de Smart App Control › Désactivé.',
              )}
            </span>
          </li>
          <li>
            {t('Au premier lancement, colle la passphrase du jeu : Options › FOIP › Game Telemetry Passphrase. Sans elle, l’app ne va pas plus loin.')}{' '}
            <TelemetryLink from="companion-install" hash="setup">
              {t('Ta configuration pas à pas')} →
            </TelemetryLink>
          </li>
          <li>{t('Dis oui ou non à l’overlay, puis ajoute jusqu’à 4 écrans en choisissant le moniteur de chacun.')}</li>
          <li>{t('Joue en fenêtré sans bordure pour garder l’overlay par-dessus le jeu.')}</li>
          <li>{t('Réglages › Démarrage : « Lancer Citadelle avec Windows » si tu la veux prête à chaque partie.')}</li>
        </Platform>
        <Platform os="linux" s={linux} title="Linux" needs={t('Bazzite, SteamOS, Fedora… (AppImage)')} missing={t('L’AppImage arrive très bientôt.')}>
          <li>
            {t(
              'Télécharge l’AppImage. Sur Bazzite, ouvre-la avec Gear Lever pour l’ajouter au menu des applications. Sinon : clic droit › Propriétés › Autoriser l’exécution, puis double-clic.',
            )}
          </li>
          <li>
            {t(
              'L’app cherche le jeu dans les préfixes Wine : LUG Helper, Lutris, Steam/Proton, Bottles, Heroic. Sinon : « Choisir le dossier… » et le dossier LIVE du jeu dans le préfixe.',
            )}
          </li>
          <li>
            {t('Ensuite, tout se passe comme sous Windows : la passphrase, l’overlay oui ou non, puis tes écrans.')}{' '}
            <TelemetryLink from="companion-install-linux" hash="setup">
              {t('Ta configuration pas à pas')} →
            </TelemetryLink>
          </li>
          <li>{t('L’overlay passe par-dessus le jeu en mode Bureau, pas en mode Jeu (gamescope) : garde alors tes widgets sur un écran en plus.')}</li>
          <li>
            {t('Si l’AppImage ne se lance pas (FUSE absent) :')} <code>./Citadelle-*.AppImage --appimage-extract-and-run</code>
          </li>
          <li>
            {t('Si elle se ferme aussitôt, ce fichier dit pourquoi :')} <code>~/.local/share/citadelle.log</code>
          </li>
        </Platform>
      </div>
      <p className="muted cmp-note">
        {t(
          'Pas de version Mac pour l’instant. Sous Windows, l’app se désinstalle depuis Paramètres › Applications ; sous Linux, il suffit de supprimer l’AppImage.',
        )}
      </p>
    </Section>
  )
}
