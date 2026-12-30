import { Section } from '@/components/section'
import { CROSS_FIELDS, type CrossCheckField, type CrossCheckStats } from '@/lib/ships/crosscheck'
import { num, pct, plural, Tile } from './shared'

const FIELD_LABEL: Record<CrossCheckField, string> = {
  scmSpeed: 'Vitesse SCM',
  maxSpeed: 'Vitesse max',
  length: 'Longueur',
  beam: 'Largeur',
  height: 'Hauteur',
  mass: 'Masse à vide',
  cargo: 'Soute',
  crew: 'Équipage',
}

// ship stats checked against two independent readings, and a third that shares the shown values' origin
export function CrossCheckPanel({ x }: { x: CrossCheckStats }) {
  return (
    <Section
      aria-labelledby="sv-cross"
      titleId="sv-cross"
      title="Croisement des vaisseaux"
      intro="Les stats affichées (star-citizen.wiki) comparées à deux relevés indépendants : FleetYards (son propre analyseur des fichiers du jeu) et le Ship Matrix RSI. Tolérances : masse 2 %, dimensions 5 %, vitesses 1 %, soute et équipage exacts. scunpacked-data sort de la même extraction que le wiki : il sert à repérer une extraction cassée, jamais de confirmation. FleetYards ne dit pas de quel build viennent ses valeurs."
    >
      <ul className="glance-grid sv-tiles">
        <Tile icon="i-check" label="Recoupés" tone="green">
          <p className="gl-value">
            <b>{num(x.recoupe)}</b>
            <small>sur {num(x.checked)}</small>
          </p>
          <p className="gl-detail">au moins 3 stats confirmées, aucune contredite</p>
        </Tile>
        <Tile icon="i-alert" label="À vérifier" tone={x.aVerifier ? 'amber' : 'green'}>
          <p className="gl-value">
            <b>{num(x.aVerifier)}</b>
            <small>vaisseaux</small>
          </p>
          <p className="gl-detail">une stat au moins qu’aucun relevé indépendant ne confirme</p>
        </Tile>
        <Tile icon="i-db" label="FleetYards">
          <p className="gl-value">
            <b>{pct(x.byReference.fleetyards.agree, x.byReference.fleetyards.compared)}</b>
            <small>d’accord</small>
          </p>
          <p className="gl-detail">
            {plural(x.byReference.fleetyards.ships, 'vaisseau trouvé', 'vaisseaux trouvés')} par classe, {num(x.byReference.fleetyards.compared)} valeurs
            comparées
          </p>
        </Tile>
        <Tile icon="i-db" label="Ship Matrix RSI">
          <p className="gl-value">
            <b>{pct(x.byReference.rsi.agree, x.byReference.rsi.compared)}</b>
            <small>d’accord</small>
          </p>
          <p className="gl-detail">
            {plural(x.byReference.rsi.ships, 'vaisseau trouvé', 'vaisseaux trouvés')} par nom, {num(x.byReference.rsi.compared)} valeurs comparées
          </p>
        </Tile>
        <Tile icon="i-swap" label="Même extraction" tone={x.game.compared && x.game.same / x.game.compared < 0.95 ? 'amber' : undefined}>
          <p className="gl-value">
            <b>{pct(x.game.same, x.game.compared)}</b>
            <small>identiques</small>
          </p>
          <p className="gl-detail">scunpacked-data, {plural(x.game.ships, 'vaisseau')} : sous 95 %, une des deux extractions a cassé</p>
        </Tile>
      </ul>
      <div className="panel sv-xwrap">
        <table className="sv-xtable">
          <thead>
            <tr>
              <th>Stat</th>
              <th>Comparées</th>
              <th>Confirmées</th>
            </tr>
          </thead>
          <tbody>
            {CROSS_FIELDS.filter((f) => x.byField[f]).map((f) => (
              <tr key={f}>
                <td>
                  {FIELD_LABEL[f]}
                  {f === 'crew' ? <span className="muted"> · écart connu, jamais compté contre le vaisseau</span> : null}
                </td>
                <td className="mono">{num(x.byField[f]!.compared)}</td>
                <td className="mono">{pct(x.byField[f]!.agree, x.byField[f]!.compared)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}
