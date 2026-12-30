import assert from 'node:assert/strict'
import { test } from 'node:test'
import { change, monthly, sameMonths, yearMonths, yearsOf, type FundingMonth } from '../src/lib/funding'
import { findIssues, type JumpPointIssue } from '../src/lib/jump-point'

const MONTHS: FundingMonth[] = [
  ['2025-11', 200, 10],
  ['2025-12', 100, null],
  ['2026-11', 300, 40],
  ['2026-12', 5, 45],
]

test('new citizens: from one end of month to the next, unknown when an end is', () => {
  assert.deepEqual([...monthly(MONTHS, 'citizens').values()], [10, null, null, 5])
  assert.deepEqual([...monthly(MONTHS, 'usd').values()], [200, 100, 300, 5])
  assert.deepEqual(yearsOf(MONTHS), [2025, 2026])
})

test('two years compare over the months they share, the one under way aside', () => {
  const by = monthly(MONTHS, 'usd')
  const [now, then] = [yearMonths(by, 2026), yearMonths(by, 2025)]
  assert.deepEqual(sameMonths(now, then, 11), [300, 200])
  assert.deepEqual(sameMonths(now, then, null), [305, 300])
  assert.equal(change(300, 200), 50)
  assert.equal(change(300, undefined), null)
  assert.equal(change(300, 0), null)
})

test('an issue is found by what it is about, accents and case aside', () => {
  const issue = (id: string, date: string, title: string, articles: JumpPointIssue['articles']): JumpPointIssue => ({
    id,
    n: 1,
    date,
    title,
    pages: 1,
    url: null,
    articles,
  })
  const list = [issue('14-06', '2026-12-18', 'Luminalia', [['behind', 'Gatac Hyün']]), issue('05-11', '2017-11-18', 'Expanding', [['ship', 'Pioneer']])]
  assert.deepEqual(
    findIssues(list, 'gatac HYUN', '', '').map((i) => i.id),
    ['14-06'],
  )
  assert.equal(findIssues(list, '05-11', '2017', 'ship').length, 1)
  assert.equal(findIssues(list, '', '2017', 'story').length, 0)
})
