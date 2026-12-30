'use client'

import { useMemo, useState } from 'react'
import type { Bind, KeybindFile, Mod } from '@/lib/keybinds/types'
import { ShipScene, type View } from './ship-scene'
import { useT } from '@/i18n/client'
import '@/styles/key-guide.css'

// US ANSI layout, widths in key units (every row is 15 units, '_' is a gap); the game reads key positions, so AZERTY just relabels them
type K = [token: string, label: string, width?: number]
const ROWS: K[][] = [
  [
    ['Esc', 'Échap'],
    ['_', '', 1],
    ['F1', 'F1'],
    ['F2', 'F2'],
    ['F3', 'F3'],
    ['F4', 'F4'],
    ['_', '', 0.5],
    ['F5', 'F5'],
    ['F6', 'F6'],
    ['F7', 'F7'],
    ['F8', 'F8'],
    ['_', '', 0.5],
    ['F9', 'F9'],
    ['F10', 'F10'],
    ['F11', 'F11'],
    ['F12', 'F12'],
  ],
  [
    ['Backquote', '`'],
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
    ['4', '4'],
    ['5', '5'],
    ['6', '6'],
    ['7', '7'],
    ['8', '8'],
    ['9', '9'],
    ['0', '0'],
    ['Minus', '-'],
    ['Equals', '='],
    ['Backspace', '⌫', 2],
  ],
  [
    ['Tab', 'Tab', 1.5],
    ['Q', 'Q'],
    ['W', 'W'],
    ['E', 'E'],
    ['R', 'R'],
    ['T', 'T'],
    ['Y', 'Y'],
    ['U', 'U'],
    ['I', 'I'],
    ['O', 'O'],
    ['P', 'P'],
    ['LBracket', '['],
    ['RBracket', ']'],
    ['Backslash', '\\', 1.5],
  ],
  [
    ['CapsLock', 'Verr. maj', 1.75],
    ['A', 'A'],
    ['S', 'S'],
    ['D', 'D'],
    ['F', 'F'],
    ['G', 'G'],
    ['H', 'H'],
    ['J', 'J'],
    ['K', 'K'],
    ['L', 'L'],
    ['Semicolon', ';'],
    ['Quote', "'"],
    ['Enter', 'Entrée', 2.25],
  ],
  [
    ['LShift', 'Maj', 2.25],
    ['Z', 'Z'],
    ['X', 'X'],
    ['C', 'C'],
    ['V', 'V'],
    ['B', 'B'],
    ['N', 'N'],
    ['M', 'M'],
    ['Comma', ','],
    ['Period', '.'],
    ['Slash', '/'],
    ['RShift', 'Maj', 2.75],
  ],
  [
    ['LCtrl', 'Ctrl', 1.5],
    ['Win', '⊞', 1.25],
    ['LAlt', 'Alt', 1.5],
    ['Space', 'Espace', 6.25],
    ['RAlt', 'Alt Gr', 1.5],
    ['Menu', '☰', 1.25],
    ['RCtrl', 'Ctrl', 1.75],
  ],
]
// lined up with the main rows as on a real keyboard (nothing beside the function keys, a gap above the arrows)
const NAV: K[][] = [
  [['_', '', 3]],
  [
    ['Insert', 'Inser'],
    ['Home', 'Début'],
    ['PageUp', 'Pg↑'],
  ],
  [
    ['Delete', 'Suppr'],
    ['End', 'Fin'],
    ['PageDown', 'Pg↓'],
  ],
  [['_', '', 3]],
  [
    ['_', ''],
    ['Up', '↑'],
    ['_', ''],
  ],
  [
    ['Left', '←'],
    ['Down', '↓'],
    ['Right', '→'],
  ],
]
const AZERTY: Record<string, string> = {
  Q: 'A',
  W: 'Z',
  A: 'Q',
  Z: 'W',
  Semicolon: 'M',
  M: ',',
  Comma: ';',
  Period: ':',
  Slash: '!',
  Backquote: '²',
  '1': '&',
  '2': 'é',
  '3': '"',
  '4': "'",
  '5': '(',
  '6': '-',
  '7': 'è',
  '8': '_',
  '9': 'ç',
  '0': 'à',
  Minus: ')',
  LBracket: '^',
  RBracket: '$',
  Quote: 'ù',
  Backslash: '*',
}
const MOUSE: K[] = [
  ['Mouse1', 'Gauche'],
  ['Mouse2', 'Droit'],
  ['Mouse3', 'Molette'],
  ['WheelUp', 'Molette ↑'],
  ['WheelDown', 'Molette ↓'],
  ['Mouse4', 'Bouton 4'],
  ['Mouse5', 'Bouton 5'],
]
const MODS: { id: Mod; label: string }[] = [
  { id: null, label: 'Sans modificateur' },
  { id: 'LAlt', label: 'Alt gauche +' },
  { id: 'RAlt', label: 'Alt droit +' },
  { id: 'LCtrl', label: 'Ctrl gauche +' },
  { id: 'LShift', label: 'Maj gauche +' },
]
const KEY_NAME: Record<string, string> = {
  LAlt: 'Alt gauche',
  RAlt: 'Alt droit',
  LCtrl: 'Ctrl gauche',
  RCtrl: 'Ctrl droit',
  LShift: 'Maj gauche',
  RShift: 'Maj droite',
  Space: 'Espace',
  Mouse1: 'Clic gauche',
  Mouse2: 'Clic droit',
  Mouse3: 'Clic molette',
  WheelUp: 'Molette haut',
  WheelDown: 'Molette bas',
  Mouse4: 'Bouton 4',
  Mouse5: 'Bouton 5',
  Backspace: 'Retour arrière',
  Enter: 'Entrée',
  Esc: 'Échap',
  Tab: 'Tab',
  Up: '↑',
  Down: '↓',
  Left: '←',
  Right: '→',
  Semicolon: ';',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Quote: "'",
  Minus: '-',
  Equals: '=',
  LBracket: '[',
  RBracket: ']',
  Backslash: '\\',
  Backquote: '`',
  PageUp: 'Page haut',
  PageDown: 'Page bas',
  Insert: 'Inser',
  Delete: 'Suppr',
  Home: 'Début',
  End: 'Fin',
  CapsLock: 'Verr. maj',
}

// one colour and one pictogram per mode, so the tabs read at a glance
const CONTEXT_STYLE: Record<string, { color: string; icon: string; hint: string }> = {
  vol: { color: '#55b4e0', icon: 'M32 6 40 26l18 10-18 6-8 16-8-16-18-6 18-10Z', hint: 'Piloter et manœuvrer' },
  combat: { color: '#ef7a6f', icon: 'M32 8v12M32 44v12M8 32h12M44 32h12M32 32m-14 0a14 14 0 1 0 28 0 14 14 0 1 0-28 0', hint: 'Armes, missiles, leurres' },
  atterrissage: { color: '#ee8d45', icon: 'M32 8v26m-10-10 10 10 10-10M12 50h40M18 56h28', hint: 'Train, amarrage, quantique' },
  systemes: { color: '#a890e8', icon: 'M36 6 18 36h14l-4 22 20-32H34Z', hint: 'Énergie, boucliers, portes' },
  minage: { color: '#f5b583', icon: 'M14 50 34 30m-6-6 18-14 8 8-14 18Zm-8 2 10 10', hint: 'Laser, modules, extraction' },
  salvage: { color: '#74c27a', icon: 'M22 22 32 10l10 12M32 10v20M50 40l-6 14H30M14 40l8 14h8', hint: 'Faisceaux, fracture' },
  pied: { color: '#ece6d8', icon: 'M32 14m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M24 26h16l2 18h-4l-2 14h-8l-2-14h-4Z', hint: 'Combat à pied, EVA' },
  interface: { color: '#8c8577', icon: 'M10 14h44v30H10Zm12 30-4 10h28l-4-10M18 22h28M18 30h18', hint: 'mobiGlas, carte, chat' },
  vehicule: { color: '#ee8d45', icon: 'M10 38l6-14h32l6 14v10H10Zm8 10a5 5 0 1 0 0 1M46 48a5 5 0 1 0 0 1M16 30h32', hint: 'ROC, Ursa, motos' },
}
const ctxStyle = (id: string) => CONTEXT_STYLE[id] ?? { color: '#55b4e0', icon: CONTEXT_STYLE.vol.icon, hint: '' }

function Pictogram({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={d} />
    </svg>
  )
}

// keys are small: keep the gist of the action ("Roulis à gauche" -> "Roulis gauche")
function short(label: string) {
  return (
    label
      .replace(/\s*\(.*?\)\s*/g, ' ')
      // \b does not see accented letters: match the small words between spaces
      .replace(/(^|\s)(le|la|les|du|de|des|d’|un|une|à|au|aux|en)(?=\s)/gi, '$1')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

export function KeyGuide({ data }: { data: KeybindFile }) {
  const t = useT()
  const [ctx, setCtx] = useState(data.contexts[0]?.id ?? 'vol')
  const [mod, setMod] = useState<Mod>(null)
  const [layout, setLayout] = useState<'qwerty' | 'azerty'>('azerty')
  const [view, setView] = useState<View>('ext')
  const [active, setActive] = useState<Bind | null>(null)
  const [pinned, setPinned] = useState<Bind | null>(null)

  const binds = useMemo(() => data.binds.filter((b) => b.context === ctx), [data, ctx])
  const style = ctxStyle(ctx)
  const keyName = (k: string) => (layout === 'azerty' && AZERTY[k] ? AZERTY[k].toUpperCase() : KEY_NAME[k] ? t(KEY_NAME[k]) : k)
  // texts name keys as {W}, shown in the chosen layout like the keyboard
  const say = (s: string) => t(s).replace(/\{(\w+)\}/g, (_, k: string) => keyName(k))

  // what a key does with the chosen modifier, and whether it does something with another
  const onKey = (k: string) => binds.find((b) => b.keys.includes(k) && b.mod === mod)
  const elsewhere = (k: string) => binds.some((b) => b.keys.includes(k) && b.mod !== mod)
  const shown = active ?? pinned ?? binds.find((b) => b.anim) ?? binds[0] ?? null

  // a key spans its width in quarter units of the row grid
  const span = (w: number) => ({ gridColumn: `span ${Math.round(w * 4)}` })
  const keyCap = ([tok, label, w = 1]: K, i: number) => {
    if (tok === '_') return <span key={`gap-${i}`} className="kb-gap" style={span(w)} />
    const b = onKey(tok)
    const isMod = mod === tok
    const cls = ['kb-key', b ? 'is-bound' : '', isMod ? 'is-mod' : '', !b && elsewhere(tok) ? 'has-other' : '', shown && b === shown ? 'is-active' : '']
      .filter(Boolean)
      .join(' ')
    const text = layout === 'azerty' && AZERTY[tok] ? AZERTY[tok] : t(label)
    return (
      <button
        key={`${tok}-${i}`}
        type="button"
        className={cls}
        style={span(w)}
        // the stage keeps the last key shown until the pointer leaves the whole keyboard, so it does not flicker between keys
        onMouseEnter={() => b && setActive(b)}
        onFocus={() => b && setActive(b)}
        onClick={() => {
          if (tok === 'LAlt' || tok === 'RAlt' || tok === 'LCtrl' || tok === 'LShift') setMod(mod === tok ? null : (tok as Mod))
          else if (b) setPinned(b)
        }}
        aria-label={b ? t('{key} : {action}', { key: text, action: t(b.label) }) : text}
        title={b ? t(b.label) : undefined}
      >
        <span className="kb-cap">{text}</span>
        {b ? <span className="kb-act">{b.cap ? t(b.cap) : short(t(b.label))}</span> : null}
      </button>
    )
  }

  return (
    <div className="kg" style={{ '--ctx': style.color }}>
      <div className="kg-modes" role="tablist" aria-label={t('Modes')}>
        {data.contexts.map((c) => {
          const s = ctxStyle(c.id)
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === ctx}
              className={`kg-mode${c.id === ctx ? ' is-on' : ''}`}
              style={{ '--m': s.color }}
              onClick={() => {
                setCtx(c.id)
                setMod(null)
                setPinned(null)
                setActive(null)
              }}
            >
              <span className="kg-mode-icon">
                <Pictogram d={s.icon} />
              </span>
              <span className="kg-mode-text">
                <b>{t(c.label)}</b>
                <small>{t(s.hint)}</small>
              </span>
              <span className="kg-mode-count">{data.binds.filter((b) => b.context === c.id).length}</span>
            </button>
          )
        })}
      </div>

      <div className="kg-stage" aria-live="polite">
        <div className="kg-stage-scene">
          {shown ? <ShipScene key={`${shown.label}-${view}`} anim={shown.anim} view={view} label={t(shown.label)} /> : null}
          <div className="kg-view">
            <button type="button" className={view === 'ext' ? 'is-on' : ''} onClick={() => setView('ext')}>
              {t('Vue extérieure')}
            </button>
            <button type="button" className={view === 'int' ? 'is-on' : ''} onClick={() => setView('int')}>
              {t('Vue cockpit')}
            </button>
          </div>
        </div>
        {shown ? (
          <div className="kg-info">
            <span className="kg-mode-tag">
              <Pictogram d={style.icon} size={16} /> {t(data.contexts.find((c) => c.id === ctx)?.label ?? '')}
            </span>
            <div className="kg-combo">
              {shown.mod ? (
                <>
                  <kbd>{keyName(shown.mod)}</kbd>+
                </>
              ) : null}
              {shown.keys.map((k, i) => (
                <span key={k}>
                  {i ? '/' : null}
                  <kbd>{keyName(k)}</kbd>
                </span>
              ))}
              {shown.hold ? <span className="chip">{t('maintenir')}</span> : null}
              {shown.tap === 'double' ? <span className="chip">{t('double appui')}</span> : null}
            </div>
            <b className="kg-title">{t(shown.label)}</b>
            <p>{say(shown.explain)}</p>
            <span className="muted kg-en">{t('Dans le jeu : {action}', { action: shown.actionEn })}</span>
          </div>
        ) : (
          <p className="muted">{t('Survole une touche colorée.')}</p>
        )}
      </div>

      <div className="kg-bar">
        <div className="kg-seg" aria-label={t('Modificateur')}>
          {MODS.filter((m) => m.id === null || binds.some((b) => b.mod === m.id)).map((m) => (
            <button key={m.label} type="button" className={mod === m.id ? 'is-on' : ''} onClick={() => setMod(m.id)}>
              {t(m.label)}
            </button>
          ))}
        </div>
        <div className="kg-seg" aria-label={t('Disposition')}>
          <button type="button" className={layout === 'azerty' ? 'is-on' : ''} onClick={() => setLayout('azerty')}>
            AZERTY
          </button>
          <button type="button" className={layout === 'qwerty' ? 'is-on' : ''} onClick={() => setLayout('qwerty')}>
            QWERTY
          </button>
        </div>
      </div>

      <div className="kb" aria-label={t('Clavier')} onMouseLeave={() => setActive(null)}>
        <div className="kb-block">
          {ROWS.map((row, r) => (
            <div key={r} className="kb-row">
              {row.map(keyCap)}
            </div>
          ))}
        </div>
        <div className="kb-block kb-nav">
          {NAV.map((row, r) => (
            <div key={r} className="kb-row">
              {row.map(keyCap)}
            </div>
          ))}
        </div>
        <div className="kb-mouse">
          <span className="eyebrow">{t('Souris')}</span>
          {MOUSE.map(keyCap)}
        </div>
      </div>

      <p className="muted kg-note">
        <span className="kg-dot" /> {t('la touche sert aussi avec un modificateur : clique Alt, Ctrl ou Maj pour voir ces combinaisons')}
        {mod ? ` (${t('affichées : {mod}', { mod: t(MODS.find((m) => m.id === mod)?.label ?? '').replace(' +', '') })})` : ''}.
        {layout === 'azerty' ? ` ${t('En AZERTY, les touches sont à leur place physique (ZQSD pour les WASD des guides anglais).')}` : ''}
      </p>

      <div className="kg-list" onMouseLeave={() => setActive(null)}>
        {binds.map((b) => (
          <button
            key={`${b.label}-${b.keys.join('')}-${b.mod}`}
            type="button"
            className={`kg-row${shown === b ? ' is-active' : ''}`}
            onMouseEnter={() => setActive(b)}
            onClick={() => {
              setPinned(b)
              setMod(b.mod)
            }}
          >
            <span className="kg-keys">
              {b.mod ? <kbd>{keyName(b.mod)}</kbd> : null}
              {b.mod ? '+' : null}
              {b.keys.map((k) => (
                <kbd key={k}>{keyName(k)}</kbd>
              ))}
            </span>
            <span className="kg-label">
              <b>{t(b.label)}</b>
              <span>{say(b.explain)}</span>
            </span>
            {b.hold ? <span className="chip">{t('maintenir')}</span> : b.tap === 'double' ? <span className="chip">{t('double appui')}</span> : null}
          </button>
        ))}
      </div>
    </div>
  )
}
