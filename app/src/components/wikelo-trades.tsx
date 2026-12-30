import { WikeloCard } from '@/components/cards'
import { Block } from '@/components/page-layout'
import { wikeloTradesAt } from '@/lib/links'
import { t } from '@/i18n/runtime'
import { Section } from '@/components/section'

// Wikelo trades that ask for or give what a sheet shows, matched by its address
// a Wikelo object that is a part or tool has no page, so its trades are listed here
export function WikeloTrades({ href }: { href: string }) {
  const { asks, gives } = wikeloTradesAt(href)
  const list = (id: string, title: string, items: typeof asks) =>
    items.length ? (
      <Block id={id} label={title}>
        <Section eyebrow="Wikelo" amber title={title}>
          <div className="grid">
            {items.map((c) => (
              <WikeloCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      </Block>
    ) : null
  return (
    <>
      {list('wikelo-asks', t('Wikelo en réclame'), asks)}
      {list('wikelo-gives', t('Obtenu chez Wikelo'), gives)}
    </>
  )
}
