import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GUIDES } from '../src/lib/guides/content'

for (const g of GUIDES) {
  if (!g.plan) continue
  const { goals, routes } = g.plan

  test(`${g.slug} : chaque parcours atteint le rang de sa guilde, sans contrat de trop`, () => {
    for (const r of routes) {
      const goal = goals.find((x) => x.faction === r.guild)
      assert.ok(goal, r.guild)
      let points = 0
      for (const j of r.jobs) {
        assert.ok(points >= (j.opens ?? 0), `${j.contracts[0]} s’ouvre à ${j.opens}, atteint ${points}`)
        points += j.runs * j.guild
      }
      assert.ok(points >= goal.points, `${r.title} : ${points}`)
      assert.ok(points - r.jobs.at(-1)!.guild < goal.points, `${r.title} : un contrat de trop`)
    }
  })

  test(`${g.slug}: the other reputations follow`, () => {
    for (const goal of goals.filter((x) => !routes.some((r) => r.guild === x.faction))) {
      const points = routes.flatMap((r) => r.jobs).reduce((n, j) => n + (j.faction[0] === goal.faction ? j.runs * j.faction[1] : 0), 0)
      assert.ok(points >= goal.points, `${goal.faction} : ${points}`)
    }
  })
}
