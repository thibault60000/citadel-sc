import type { ReactNode } from 'react'
import { Glyph, type GlyphName } from '@/components/telemetry/glyph'
import { t } from '@/i18n/runtime'
import { Head } from './parts'

function Check({ no, glyph, title, ok, ko, only }: { no: number; glyph: GlyphName; title: string; ok: string; ko: ReactNode; only?: string }) {
  return (
    <li className="tlm-check">
      <span className="tlm-check-node" aria-hidden="true">
        <Glyph name={glyph} size={18} />
      </span>
      <div>
        <h3>
          <span className="tlm-check-no">{no}</span>
          {title}
          {only ? <span className="tlm-only">{only}</span> : null}
        </h3>
        <p className="tlm-check-ok">
          <span className="tlm-led tlm-led--ok" aria-hidden="true" />
          {ok}
        </p>
        <p className="tlm-check-ko">
          <span className="tlm-led tlm-led--ko" aria-hidden="true" />
          {ko}
        </p>
      </div>
    </li>
  )
}

export function Troubleshooting() {
  return (
    <section id="fix" className="tlm-sec" aria-labelledby="tlm-fix-title">
      <Head
        id="fix"
        no={5}
        title={t('Si ça ne marche pas')}
        lead={t(
          'La pastille en haut de l’app dit où en est la liaison. Pour le détail, Réglages › Avancé › Connexion au jeu vérifie chaque maillon dans l’ordre : le premier qui reste rouge est le bon endroit où chercher.',
        )}
      />
      <ol className="tlm-chain">
        <Check
          no={1}
          glyph="g-file"
          title={t('Le dossier du jeu')}
          ok={t('Trouvé tout seul, avec son Game.log.')}
          ko={t('Réglages › Le jeu › « Choisir le dossier… », vers le dossier LIVE.')}
        />
        <Check
          no={2}
          glyph="g-file"
          title={t('Les options du jeu')}
          ok={t('Game Telemetry et Game Telemetry Actions allumées (Options › FOIP).')}
          ko={t('Allume-les dans le jeu, puis relance-le.')}
        />
        <Check
          no={3}
          glyph="g-server"
          title={t('Le jeu démarre son service')}
          ok={t('Le Game.log de la dernière session le confirme.')}
          ko={t('Rien à faire de ton côté si tout est vert au-dessus : l’app se reconnecte seule dès que le jeu ouvre son service.')}
        />
        <Check
          no={4}
          glyph="g-signal"
          title={t('Le port {addr} répond', { addr: '127.0.0.1:2942' })}
          ok={t('Lu dans Game.log, sinon 2942.')}
          ko={t('Un autre programme sur le port ? Ferme-le et relance le jeu.')}
        />
        <Check
          no={5}
          glyph="g-key"
          title={t('La passphrase')}
          ok={t('Pastille « Acceptée » : le jeu la reconnaît.')}
          ko={t('Pastille « Refusée » et cadenas sur les widgets : elle a changé dans le jeu. Copie la nouvelle et recolle-la depuis le bandeau rouge.')}
        />
        <Check
          no={6}
          glyph="g-pulse"
          title={t('Les données arrivent')}
          ok={t('Les widgets bougent.')}
          ko={t('Rien tant que tu es au menu : rejoins l’univers. Le vaisseau n’apparaît qu’assis aux commandes.')}
        />
      </ol>
      <div className="tlm-tips">
        <div>
          <Glyph name="g-record" size={18} />
          <p>
            <b>{t('Après un patch')}</b>{' '}
            {t(
              '« Enregistrer une capture » (Connexion au jeu) garde chaque image reçue dans un fichier JSON : le meilleur moyen de nous signaler ce qui a changé.',
            )}
          </p>
        </div>
        <div>
          <Glyph name="g-hud" size={18} />
          <p>
            <b>{t('L’overlay passe sous le jeu')}</b> {t('Mode fenêtré sans bordure. Sous Linux, en mode Bureau seulement, pas en mode Jeu.')}
          </p>
        </div>
        <div>
          <Glyph name="g-file" size={18} />
          <p>
            <b>{t('Des textes cassés dans le jeu')}</b>{' '}
            {t(
              'Une ancienne traduction ou un mod de textes ne suit pas les nouvelles missions : Réglages › Le jeu › « Réparer les traductions » remet ceux du jeu.',
            )}
          </p>
        </div>
      </div>
    </section>
  )
}
