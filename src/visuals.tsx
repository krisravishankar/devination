import type { CSSProperties } from 'react'
import { cards, type CardId, type Service } from '../core/deck'
import claude from '@lobehub/icons-static-svg/icons/claude.svg'
import copilot from '@lobehub/icons-static-svg/icons/githubcopilot.svg'
import codex from '@lobehub/icons-static-svg/icons/codex.svg'

declare global {
  interface Window {
    art?: Record<string, string>
  }
}
export const art = (id: string) => window.art?.[id] ?? './art/' + id + '.webp'
export function Icon({ s }: { s: Service }) {
  return <img src={{ claude, copilot, codex }[s]} className="brandIcon" alt="" />
}
export function Star({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C13.2 9.7 14.5 10.7 23 12 14.5 13.3 13.2 14.3 12 24 10.8 14.3 9.5 13.3 1 12 9.5 10.7 10.8 9.7 12 0Z" />
    </svg>
  )
}
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size * 1.14}
      height={size}
      viewBox="-30 -26 60 52"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
    >
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={'M0 ' + (14 + 4 * Math.abs(Math.sin((i * Math.PI) / 16))) + ' V' + (i % 2 ? 20 : 24)}
          transform={'rotate(' + i * 11.25 + ')'}
        />
      ))}
      <path d="M-23 0Q0-23 23 0Q0 23-23 0Z" fill="var(--ink)" strokeWidth="1.8" />
      <circle r="9.4" />
      <circle r="6.4" fill="currentColor" />
      <path d="M0-6Q.5-.7 5.4 0Q.5.7 0 6Q-.7.6-5.4 0Q-.7-.6 0-6" fill="var(--ink)" stroke="none" />
      <path d="m0-24v10m0 28v10M-29 0h6m46 0h6" />
    </svg>
  )
}
export function Ornament() {
  return (
    <span className="ornament" aria-hidden="true">
      <i />
      <Star size={9} />
      <Star size={18} />
      <Star size={9} />
      <i />
    </span>
  )
}
export function Sky() {
  return (
    <div className="sky" aria-hidden="true" style={{ backgroundImage: 'url("' + art('sky') + '")' }}>
      <div className="haze" />
      {Array.from({ length: 72 }, (_, i) => (
        <i
          className="spark"
          key={i}
          style={
            {
              left: 0.5 + ((i * 739) % 991) / 10 + '%',
              top: ((i * i * 39 + 53) % 997) / 10 + '%',
              animationDelay: -(i % 11) * 0.5 + 's',
              animationDuration: 3 + (i % 4) + 's',
              opacity: 0.3 + (i % 5) * 0.09,
            } as CSSProperties
          }
        >
          {i % 4 === 0 ? <Star size={4 + (i % 8)} /> : null}
        </i>
      ))}
    </div>
  )
}
function CardBack() {
  return (
    <>
      <span className="insignia">
        <Logo size={60} />
      </span>
      <svg className="engraving" viewBox="0 0 210 351" fill="none" stroke="currentColor" strokeWidth=".8">
        <ellipse cx="105" cy="154" rx="84" ry="127" strokeDasharray="1 4" strokeLinecap="round" />
        <circle cx="105" cy="154" r="87" strokeDasharray="1 3" />
        {[0, 180].map((angle) => (
          <g key={angle} transform={'rotate(' + angle + ' 105 154)'}>
            <path d="M14 124Q84 109 105 13Q126 109 196 124M15 56Q72 56 105 12Q138 56 195 56" />
            <path d="M39 16Q52 54 94 75M171 16Q158 54 116 75" strokeDasharray="2 3" />
            <path d="M95 47A12 12 0 1 0 115 47A11 11 0 0 1 95 47" fill="currentColor" />
            {[
              [34, 46, 1],
              [56, 66, 0.7],
              [175, 46, 1],
              [155, 66, 0.7],
              [105, 30, 0.65],
              [34, 93, 0.65],
              [176, 93, 0.65],
            ].map(([x, y, z]) => (
              <path
                key={x + '-' + y}
                transform={'translate(' + x + ' ' + y + ') scale(' + z + ')'}
                d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z"
                fill="currentColor"
              />
            ))}
          </g>
        ))}
      </svg>
      <span className="caption">Devination</span>
    </>
  )
}
export function Tarot({ id, back = false }: { id: CardId; back?: boolean }) {
  const [number, name] = cards[id]
  return (
    <span className={'tarot' + (back ? ' back' : '')} aria-hidden="true">
      {back ? (
        <CardBack />
      ) : (
        <>
          <img className="art" src={art(id)} alt="" draggable="false" />
          <span className="caption" style={name.length > 16 ? { fontSize: '5.1cqw' } : undefined}>
            {name}
          </span>
        </>
      )}
      <svg className="engraving" viewBox="0 0 210 351" fill="none" stroke="currentColor" strokeWidth=".92">
        <rect x="4" y="4" width="202" height="343" rx="9" />
        <rect x="7" y="7" width="196" height="337" rx="6" strokeWidth=".6" />
        <path
          d="M11 25Q25 25 25 11H185Q185 25 199 25V282Q185 282 185 296H25Q25 282 11 282Z"
          strokeWidth="1.1"
        />
        {[
          [0, 0, 1, 1],
          [210, 0, -1, 1],
          [0, 307, 1, -1],
          [210, 307, -1, -1],
        ].map(([x, y, a, b], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ') scale(' + a + ' ' + b + ')'}>
            <path fill="#1d102a" d="M8 8H28Q28 28 8 28Z" stroke="none" />
            <path d="M29 9Q28 28 9 29M24 9Q20 11 20 16Q20 20 12 22M11 11L22 22" />
            <path
              d="m14 9 1.5 4L20 14l-4.5 1.5L14 20l-1.5-4.5L8 14l4.5-1Z"
              fill="currentColor"
              stroke="none"
            />
          </g>
        ))}
        <path d="M8 301H202M8 339H202" strokeWidth=".75" />
        {[20, 190].map((x) => (
          <path
            key={x}
            transform={'translate(' + x + ' 320)'}
            d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7Z"
            fill="currentColor"
            stroke="none"
          />
        ))}
        {!back && (
          <>
            <path d="M75 7H135Q127 9 124 17Q105 42 86 17Q83 9 75 7Z" fill="#170e23" />
            <text
              x="105"
              y="20.3"
              fontFamily="Cinzel,serif"
              textAnchor="middle"
              fontSize="12"
              fill="currentColor"
              stroke="none"
            >
              {number}
            </text>
          </>
        )}
      </svg>
    </span>
  )
}
export function Fan({ choose }: { choose: (id: CardId) => void }) {
  return (
    <div className="fan">
      <div className="halo" />
      <div className="glisten">
        {[
          [3, 32, 16],
          [19, 2, 10],
          [78, 2, 17],
          [96, 54, 11],
          [8, 73, 9],
          [29, 87, 13],
          [2, 57, 7],
          [89, 17, 8],
        ].map(([x, y, n], i) => (
          <span key={i} style={{ left: x + '%', top: y + '%', animationDelay: i * 0.56 + 's' }}>
            <Star size={n} />
          </span>
        ))}
      </div>
      {(['moon', 'hermit', 'magician'] as CardId[]).map((id, i) => (
        <button
          key={id}
          className={'fan-card pos' + i}
          aria-label={'Explore ' + cards[id][1]}
          onClick={() => choose(id)}
        >
          <Tarot id={id} />
        </button>
      ))}
    </div>
  )
}
