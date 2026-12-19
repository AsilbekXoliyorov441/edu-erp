import { useId } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/* "Warriors" piece set, drawn for this app on a 45×45 grid: a soldier, a stone golem tower,
 * an armoured war horse, a mage, a warrior queen and a king with a sword. White's army wears
 * the Order of Justice (azure, gold, silver), black's are the Destroyers (obsidian, violet,
 * blood-red, horns and burning eyes). */

const INK = '#2b1d17'
const TEAMS = {
  /* the Order of Justice: radiant azure, holy gold and polished silver */
  w: { main: '#2f6fd6', mainDark: '#1d4a99', trim: '#f7cf55', trimDark: '#c9951c', metal: '#eef3fb', metalDark: '#a3b0c8', glow: '#ffe27a', eye: '#2a6fd0' },
  /* the Destroyers: obsidian and shadow-violet, blood-red trim, cursed iron, burning red eyes */
  b: { main: '#3a2650', mainDark: '#22152f', trim: '#d0342c', trimDark: '#8a1616', metal: '#6a6f80', metalDark: '#30333f', glow: '#ff3030', eye: '#ff2020', evil: true },
}

/** A detailed face: eyes with whites, coloured irises, pupils and catch-lights, lids and
 * shaped brows, plus a nose and rosy cheeks. */
function Eyes({ x = 22.5, y, gap = 2.6, iris = '#5a3a22' }) {
  return (
    <g>
      {[-1, 1].map((s) => {
        const cx = x + s * gap
        return (
          <g key={s}>
            <ellipse cx={cx} cy={y} rx="1.35" ry="1.15" fill="#fff" stroke={INK} strokeWidth="0.27" />
            <circle cx={cx + s * -0.1} cy={y + 0.1} r="0.82" fill={iris} />
            <circle cx={cx + s * -0.1} cy={y + 0.1} r="0.42" fill={INK} />
            <circle cx={cx + s * -0.1 + 0.32} cy={y - 0.28} r="0.28" fill="#fff" />
            <circle cx={cx + s * -0.1 - 0.25} cy={y + 0.38} r="0.13" fill="#fff" opacity=".8" />
            {/* upper lid */}
            <path d={`M${cx - 1.45} ${y - 0.2} Q${cx} ${y - 1.55} ${cx + 1.45} ${y - 0.2}`} stroke={INK} strokeWidth="0.36" fill="none" strokeLinecap="round" />
            {/* brow: thick, angled in for a determined look */}
            <path
              d={`M${cx + s * 1.7} ${y - 2.15} Q${cx + s * 0.4} ${y - 2.7} ${cx - s * 1.3} ${y - 1.7} L${cx - s * 1.2} ${y - 1.25} Q${cx + s * 0.4} ${y - 2.05} ${cx + s * 1.65} ${y - 1.7}z`}
              fill={INK}
            />
          </g>
        )
      })}
      {/* nose */}
      <path d={`M${x - 0.1} ${y + 0.4} Q${x + 0.6} ${y + 1.7} ${x - 0.15} ${y + 2.1}`} stroke="#b9785a" strokeWidth="0.55" fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <ellipse cx={x - gap - 0.6} cy={y + 1.9} rx="1.1" ry="0.6" fill="#ff8a8a" opacity=".45" />
      <ellipse cx={x + gap + 0.6} cy={y + 1.9} rx="1.1" ry="0.6" fill="#ff8a8a" opacity=".45" />
    </g>
  )
}

/** A firm little mouth for characters without a beard. */
function Mouth({ x = 22.5, y, smile = 0.5 }) {
  return (
    <g>
      <path d={`M${x - 1.3} ${y} Q${x} ${y + smile * 1.6} ${x + 1.3} ${y}`} stroke={INK} strokeWidth="0.36" fill="none" strokeLinecap="round" />
      <path d={`M${x - 0.6} ${y + 0.75 + smile * 0.3} Q${x} ${y + 1 + smile * 0.3} ${x + 0.6} ${y + 0.75 + smile * 0.3}`} stroke="#c47c62" strokeWidth="0.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Ears on either side of a head. */
function Ears({ x = 22.5, y, r }) {
  return [-1, 1].map((s) => <ellipse key={s} cx={x + s * r} cy={y + 0.6} rx="1" ry="1.4" fill="#e7b58b" stroke={INK} strokeWidth="0.42" />)
}

function Base({ t }) {
  return (
    <>
      <ellipse cx="22.5" cy="42" rx="13.5" ry="2.2" fill="#000" opacity=".28" />
      <path d="M10 39.6v1.2c0 1.6 5.6 2.9 12.5 2.9S35 42.4 35 40.8v-1.2z" fill={t.f.trimDark} stroke={INK} strokeWidth="0.66" strokeLinejoin="round" />
      <ellipse cx="22.5" cy="39.6" rx="12.5" ry="2.4" fill={t.f.trim} stroke={INK} strokeWidth="0.66" />
      <path d="M13 39c2.4-1 5.8-1.5 9.5-1.5" stroke="#fff" strokeWidth=".8" strokeLinecap="round" opacity=".7" />
      <path d="M22.5 40.6l1.1 1.1-1.1 1.1-1.1-1.1z" fill={t.f.gem} stroke={INK} strokeWidth="0.3" />
    </>
  )
}

/** The Destroyers' mark: curved horns and burning red eye-glow, placed per piece. */
const EVIL = {
  p: { horns: null, eyes: [[20.2, 22.6], [24.8, 22.6]], fangs: [22.5, 25.4, 1] },
  r: { horns: null, eyes: [[18.7, 22], [26.3, 22]], fangs: [22.5, 27, 1.2] },
  n: { horns: null, eyes: [[22.8, 5.4]] },
  b: { horns: null, eyes: [[20.4, 20.4], [24.6, 20.4]] },
  q: { horns: null, eyes: [[20.1, 19.2], [24.9, 19.2]] },
  k: { horns: null, eyes: [[20.9, 12.9], [24.1, 12.9]], fangs: [22.5, 16.1, .8] },
}
function EvilMark({ type, t }) {
  const m = EVIL[type]
  return (
    <g>
      {m.horns && [-1, 1].map((d) => {
        const [cx, cy, w, k] = m.horns
        const x = cx + d * w
        const P = (dx, dy) => `${x + d * dx * k} ${cy + dy * k}`
        return (
          <g key={d}>
            {/* long ridged horn sweeping out and up to a wicked point */}
            <path d={`M${P(-.6, .6)}C${P(2.4, 0)} ${P(4.4, -2.4)} ${P(3.8, -7.4)}C${P(3.2, -4.8)} ${P(1.6, -3)} ${P(.2, -2.2)}z`} fill={'#1c1222'} stroke={INK} strokeWidth=".45" strokeLinejoin="round" />
            <path d={`M${P(.6, -1.4)}C${P(2.6, -2)} ${P(3.6, -4)} ${P(3.7, -6.6)}`} stroke="#6a5878" strokeWidth=".35" fill="none" strokeLinecap="round" />
            {[0.5, 1.4, 2.3, 3].map((u, i) => (
              <path key={i} d={`M${P(u * .9, -u * 1.3 + .6)}l${d * .9 * k} ${-.5 * k}`} stroke={INK} strokeWidth=".3" strokeLinecap="round" />
            ))}
            <path d={`M${P(3.5, -6)}L${P(3.8, -7.4)}`} stroke={t.glow} strokeWidth=".4" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 .6px ${t.glow})` }} />
          </g>
        )
      })}
      {m.eyes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="1.5" fill={t.glow} opacity=".5" style={{ filter: `blur(.7px)` }} />
          <ellipse cx={x} cy={y} rx=".75" ry=".6" fill="#ffd23a" />
          <ellipse cx={x} cy={y} rx=".16" ry=".55" fill="#120006" />
        </g>
      ))}
      {/* sunken dark sockets and glowing red curse-cracks spreading from the eyes */}
      {m.eyes.map(([x, y], i) => (
        <g key={`c${i}`}>
          <ellipse cx={x} cy={y + .2} rx="1.5" ry="1.25" fill="#12000a" opacity=".35" />
          <path d={`M${x + (i ? .6 : -.6)} ${y + .8}l${i ? .5 : -.5} 1.1l${i ? -.3 : .3} .9M${x + (i ? 1 : -1)} ${y - .9}l${i ? .7 : -.7} -.9`} stroke={t.glow} strokeWidth=".22" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 .5px ${t.glow})` }} />
        </g>
      ))}
      {m.fangs && (() => {
        const [x, y, k] = m.fangs
        return [-1, 1].map((d) => (
          <path key={d} d={`M${x + d * .55 * k} ${y}l${d * .35 * k} ${1.2 * k}l${d * .3 * k} ${-1.2 * k}z`} fill="#fffaf0" stroke={INK} strokeWidth=".2" strokeLinejoin="round" />
        ))
      })()}
    </g>
  )
}

const shapes = {
  p: (t) => (
    <>
      <Base t={t} />
      {/* spear: ash shaft with a steel leaf blade and a team tassel */}
      <path d="M33.6 39V9" stroke="#6b4329" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M33.3 38V10" stroke="#a8754a" strokeWidth=".6" strokeLinecap="round" />
      {t.evil ? (
        <>
          {/* cursed glaive: hooked, serrated black blade with a glowing edge */}
          <path d="M33.6 1.4c2.6 1.4 3.4 3.6 2.6 5.4l-.9-.2.7 1.2-1 .6-.6-.6.2 1.4-1 .9-1-.9.2-1.4-.6.6-1-.6.7-1.2-.9.2c-.4-2 .6-4 2.6-5.4z" fill="#1c1622" stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
          <path d="M33.8 2.2c1.8 1.2 2.4 2.8 1.9 4.2" stroke={t.glow} strokeWidth=".4" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 .8px ${t.glow})` }} />
          <path d="M31.4 9.6c-1.6-.4-2.4-1.6-2.2-3 .8.8 1.6 1.2 2.6 1.2z" fill="#1c1622" stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M33.6 2.6c1.6 2 2.3 4 2 6.4l-2 1.6-2-1.6c-.3-2.4.4-4.4 2-6.4z" fill={t.f.metal} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
          <path d="M33.6 3.8v6" stroke={t.metalDark} strokeWidth=".45" />
        </>
      )}
      <path d="M32.2 10.8h2.8" stroke={t.trimDark} strokeWidth="1.3" strokeLinecap="round" />
      {t.evil ? (
        <path d="M33.6 11.4l-1.2 2.2.6.4-.8 2.6M33.6 11.4l.9 1.8-.5.6.6 2.4" stroke={t.trimDark} strokeWidth=".8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M33.6 11.4c-1.4 1.6-1.6 3.6-.8 5.4M33.6 11.4c.9 1.8.7 3.6-.2 5" stroke={t.main} strokeWidth="1.1" fill="none" strokeLinecap="round" />
      )}
      {/* body: chainmail under a team tabard */}
      <path d="M15 38.6c0-6.6 2.6-10.9 7.5-10.9s7.5 4.3 7.5 10.9z" fill={t.f.metal} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M16.4 33.2h12.2M15.9 35.8h13.2" stroke={t.metalDark} strokeWidth=".45" strokeDasharray=".9 .5" />
      <path d="M18.6 28.6c1.2.6 2.5.9 3.9.9s2.7-.3 3.9-.9l.9 10H17.7z" fill={t.f.main} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M22.5 31.2l1 1.9 2.1.3-1.5 1.5.4 2.1-2-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" fill={t.f.trim} stroke={INK} strokeWidth=".35" strokeLinejoin="round" />
      {/* belt */}
      <path d="M16.2 32.4h12.6" stroke="#5a3a22" strokeWidth="1.3" />
      <rect x="21.6" y="31.6" width="1.8" height="1.6" rx=".3" fill={t.f.trim} stroke={INK} strokeWidth=".35" />
      {/* shoulder guards */}
      <path d="M15.6 30.6c.2-2 1.4-3.2 3.2-3.4l.8 2.6c-1.4.2-2.6.6-4 .8z" fill={t.f.metal} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M29.4 30.6c-.2-2-1.4-3.2-3.2-3.4l-.8 2.6c1.4.2 2.6.6 4 .8z" fill={t.f.metal} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      {/* spear hand */}
      <path d="M28.6 30.4l4.2 1" stroke={t.mainDark} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="33.6" cy="31.4" r="1.25" fill={t.f.skin} stroke={INK} strokeWidth=".5" />
      {/* neck + head */}
      <path d="M20.8 26.6h3.4v1.8h-3.4z" fill={t.f.skin} stroke={INK} strokeWidth=".45" />
      <Ears y={21.6} r={5.6} />
      <circle cx="22.5" cy="21.6" r="5.7" fill={t.f.skin} stroke={INK} strokeWidth=".7" />
      <Eyes y={22.6} gap={2.3} iris={t.eye} />
      <Mouth y={25.5} smile={-0.25} />
      {/* helmet: dome, brow band, cheek guards and a team plume */}
      <path d="M14.4 9.6c3-2.6 7-3.1 10.2-1.6 2.6 1.2 4 3.3 4.6 5.2-2.6-1.6-5.6-2-8.4-1.4-2.6.5-4.8.1-6.4-2.2z" fill={t.f.main} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M16.8 9.6c2.4-1 5-1 7.4 0M18 11.2c2-.6 4-.6 6 .2" stroke={t.mainDark} strokeWidth=".45" fill="none" />
      <path d="M16.4 20.6c-.3-5.4 2.4-8.8 6.1-8.8s6.4 3.4 6.1 8.8z" fill={t.f.metal} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M18.4 15c1.1-1.4 2.5-2.1 4.1-2.1" stroke="#fff" strokeWidth=".7" strokeLinecap="round" opacity=".8" />
      <path d="M16.3 19.4h12.4v1.6H16.3z" fill={t.f.trim} stroke={INK} strokeWidth=".5" />
      <path d="M16.6 21v4.3c0 .8.6 1.4 1.4 1.6l.6-5.9zM28.4 21v4.3c0 .8-.6 1.4-1.4 1.6l-.6-5.9z" fill={t.f.metal} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M22.5 21v2.6" stroke={t.metalDark} strokeWidth="1.1" strokeLinecap="round" />
      {/* round shield with boss, rim rivets and the team crest */}
      <circle cx="13.2" cy="31.6" r="5.6" fill={t.f.trim} stroke={INK} strokeWidth=".7" />
      <circle cx="13.2" cy="31.6" r="4.4" fill={t.f.main} stroke={INK} strokeWidth=".45" />
      {[0, 60, 120, 180, 240, 300].map((d) => (
        <circle key={d} cx={13.2 + Math.cos((d * Math.PI) / 180) * 5} cy={31.6 + Math.sin((d * Math.PI) / 180) * 5} r=".32" fill={t.trimDark} />
      ))}
      {t.evil ? (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => {
            const a = (d * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a)
            return <path key={`sp${d}`} d={`M${13.2 + c * 5.3 - sn * .7} ${31.6 + sn * 5.3 + c * .7}L${13.2 + c * 7} ${31.6 + sn * 7}L${13.2 + c * 5.3 + sn * .7} ${31.6 + sn * 5.3 - c * .7}z`} fill="#1c1622" stroke={INK} strokeWidth=".3" strokeLinejoin="round" />
          })}
          <path d="M10.4 31.6q2.8-2.6 5.6 0q-2.8 2.6-5.6 0z" fill="#12000a" stroke={t.trimDark} strokeWidth=".4" />
          <ellipse cx="13.2" cy="31.6" rx="1.2" ry="1" fill="#ffd23a" style={{ filter: `drop-shadow(0 0 1px ${t.glow})` }} />
          <ellipse cx="13.2" cy="31.6" rx=".28" ry=".9" fill="#120006" />
        </>
      ) : (
        <>
          <path d="M13.2 27.6v8M9.2 31.6h8" stroke={t.f.trim} strokeWidth="1" />
          <circle cx="13.2" cy="31.6" r="1.5" fill={t.f.metal} stroke={INK} strokeWidth=".45" />
        </>
      )}
      <path d="M11.4 28.6c.8-.6 1.8-.9 2.8-.8" stroke="#fff" strokeWidth=".6" strokeLinecap="round" opacity=".7" />
    </>
  ),
  r: (t) => (
    <>
      <Base t={t} />
      {/* stone arms: shoulder, forearm and a heavy fist on each side */}
      {[-1, 1].map((d) => (
        <g key={d}>
          <path d={`M${22.5 + d * 8.4} 22.4c${d * 2.4} .2 ${d * 3.6} 1.6 ${d * 3.8} 3.8l${d * .2} 3.4h${-d * 3}l${-d * .6} -3`} fill={t.f.stone} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
          <rect x={d < 0 ? 9.1 : 32.3} y="28.6" width="3.6" height="3.6" rx="1.2" fill={t.f.stoneLight} stroke={INK} strokeWidth=".6" />
          <path d={`M${d < 0 ? 9.6 : 32.8} 30h2.6M${d < 0 ? 9.6 : 32.8} 31.1h2.6`} stroke="#6f7584" strokeWidth=".4" />
        </g>
      ))}
      {/* tower body, slightly tapered */}
      <path d="M13.4 38.6l1.3-19.4h15.6l1.3 19.4z" fill={t.f.stone} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      {/* staggered brick courses */}
      <g stroke="#5f6575" strokeWidth=".45" opacity=".85">
        <path d="M14.5 23.2h16M14.3 27.2h16.4M14 31.2h17M13.8 35.2h17.4" />
        <path d="M18.6 19.2v4M26.4 19.2v4M15.4 23.2v4M22.5 23.2v4M29.6 23.2v4M18.4 27.2v4M26.6 27.2v4M15.2 31.2v4M29.8 31.2v4M19 35.2v3.4M26 35.2v3.4" />
      </g>
      {/* light catching the brick tops */}
      <path d="M15.2 23.7h6.6M23.4 27.7h6.4M15 31.7h5" stroke="#fff" strokeWidth=".4" opacity=".5" />
      {/* arched gate with iron studs */}
      <path d="M19.6 38.6v-4.4c0-1.8 1.3-3.1 2.9-3.1s2.9 1.3 2.9 3.1v4.4z" fill="#3a2a1e" stroke={INK} strokeWidth=".55" />
      <path d="M22.5 31.3v7.3M20.2 34.6h4.6M20.1 36.8h4.8" stroke="#1f1610" strokeWidth=".35" />
      <circle cx="21.3" cy="35.7" r=".25" fill={t.trim} />
      <circle cx="23.7" cy="35.7" r=".25" fill={t.trim} />
      {/* glowing rune crack */}
      <path d="M28.2 24.2l-1.1 1.8 1.2 1-1 2.2" stroke={t.glow} strokeWidth=".55" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 .8px ${t.glow})` }} />
      {/* face: glowing slit eyes under a heavy brow stone */}
      <path d="M16 19.8h13" stroke={INK} strokeWidth=".8" strokeLinecap="round" />
      <path d="M16.6 21.2l4.2.6-.2 1.6-4-.4z" fill={t.f.glow} stroke={INK} strokeWidth=".4" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1px ${t.glow})` }} />
      <path d="M28.4 21.2l-4.2.6.2 1.6 4-.4z" fill={t.f.glow} stroke={INK} strokeWidth=".4" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1px ${t.glow})` }} />
      <path d="M20 27.1c1.6-.6 3.4-.6 5 0" stroke={INK} strokeWidth=".6" fill="none" strokeLinecap="round" />
      {/* corbelled ledge under the battlements */}
      <path d="M12.2 19.4h20.6l-1.2 1.4H13.4z" fill={t.f.stoneLight} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M12.6 17.8h19.8v1.6H12.6z" fill={t.f.trim} stroke={INK} strokeWidth=".5" />
      {/* battlements with depth */}
      <path d="M11.8 17.8V11.2h4v2.4h2.8v-2.4h4v2.4h2.8v-2.4h4v2.4H32v-2.4h1.2v6.6z" fill={t.f.stoneLight} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M12.4 11.8h3M19.2 11.8h3M26 11.8h3" stroke="#fff" strokeWidth=".5" opacity=".7" />
      <path d="M15.8 13.6v4.2M22.6 13.6v4.2M29.4 13.6v4.2" stroke="#6f7584" strokeWidth=".4" />
      {/* moss */}
      <path d="M13.4 38.4c.6-1.4 1.6-1.6 2.4-.8.6-.9 1.6-.8 2 .2" fill="#4e7a3a" opacity=".85" />
      <path d="M30.6 18.9c.5.9.2 1.9-.6 2.3" stroke="#4e7a3a" strokeWidth=".8" strokeLinecap="round" fill="none" />
      {/* waving team banner */}
      <path d="M22.5 11.2V2.4" stroke="#5a3a22" strokeWidth="1" strokeLinecap="round" />
      <circle cx="22.5" cy="2.2" r=".7" fill={t.f.trim} stroke={INK} strokeWidth=".35" />
      <path d="M23 3.2c2.2-.8 3.8.8 6.2 0v4.2c-2.4.8-4-.8-6.2 0z" fill={t.f.main} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M25.2 4.6l.5 1 1.1.1-.8.7.2 1.1-1-.5-.9.5.2-1.1-.8-.7 1.1-.1z" fill={t.trim} />
    </>
  ),
  n: (t) => (
    <>
      <Base t={t} />
      {/* ===== the Arabian war horse: upright swan neck, proud chest, rounded haunch, fine jointed legs ===== */}
      {(() => {
        /* a leg: joints from the body to the hoof; thick forearm/gaskin, slim cannon, fine pastern */
        const leg = (pts, fill, key, rot) => {
          const W = [2.5, 1.45, 1.15]
          const segs = pts.slice(1).map((p2, i) => [pts[i], p2, W[i]])
          return (
            <g key={key}>
              {segs.map(([a, b, w], i) => (
                <path key={`o${i}`} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={INK} strokeWidth={w + 0.7} strokeLinecap="round" />
              ))}
              {segs.map(([a, b, w], i) => (
                <path key={`f${i}`} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={fill} strokeWidth={w} strokeLinecap="round" />
              ))}
              {/* knee / hock and fetlock joints */}
              <circle cx={pts[1][0]} cy={pts[1][1]} r=".95" fill={fill} />
              <circle cx={pts[2][0]} cy={pts[2][1]} r=".72" fill={fill} stroke={INK} strokeWidth=".3" />
              {/* hoof */}
              <path d={`M${pts[3][0] - 1.05} ${pts[3][1] + 0.55}l.35-1.2h1.4l.35 1.2z`} fill={t.f.trim} stroke={INK} strokeWidth=".3" strokeLinejoin="round" transform={rot ? `rotate(${rot} ${pts[3][0]} ${pts[3][1]})` : undefined} />
            </g>
          )
        }
        return (
          <>
            {/* far legs, in shade */}
            {leg([[17.8, 23.8], [17.6, 30], [17.4, 35.2], [17.8, 36.6]], t.mainDark, 'ff')}
            {leg([[31, 24], [32.2, 29.4], [31.4, 35.2], [31.8, 36.6]], t.mainDark, 'fh')}
            {/* tail carried high, then cascading */}
            <path d="M36.6 17c1.6-2.4 4-3.4 5.2-2 1 1.6 0 4 .2 7 .2 2 .8 3.6 1.4 5-1.8-.6-3-2-3.4-3.8-.4 1.2-.4 2.4 0 3.6-1.4-1.2-1.8-3.2-1.4-5.4.4-1.8 0-3.4-2-4.4z" fill={t.f.glow} stroke={INK} strokeWidth=".45" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1.2px ${t.glow})` }} />
            {/* body: a long head set at an angle, a deep neck that widens to the chest, short back, round croup */}
            <path d="M4.6 11.4c-.4 1.2.2 2.2 1.4 2 1.6-.2 3-.8 4-1.8.6-.4 1.2-.8 1.6-1-.2 3-.6 6-.4 8.4.2 2.2 1.4 4 3.4 4.8.8.4 1.6.6 2.4.6h12.8c1.4-.2 2.4-.6 3.2-1 1 1.6 2.8 1.8 4 .4 1.4-1.8 1.6-5 .2-6.8-1.2-1.4-3-1.8-5-1.4-3 .6-6.4.8-9.4.4-1.6-.2-2.6-.4-3.4-.8C18.6 10.4 16.4 5.8 12.8 3.6c-.8-.4-1.6-.4-2.4 0-1 .4-1.6 1.2-2 2.2-1 2-2.6 3.8-3.8 5.6z" fill={t.f.main} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
            {/* head: round cheek, jaw; neck: crest muscle and jugular groove */}
            <path d="M9.8 11.4c.8-1.4.6-3-.6-3.8" stroke={t.mainDark} strokeWidth=".45" fill="none" strokeLinecap="round" />
            <path d="M12.6 6.4c2.2 3 3.8 6 4.6 9M11.8 12.4c1.8 1.4 3.2 3 4.2 5" stroke={t.mainDark} strokeWidth=".45" fill="none" strokeLinecap="round" />
            <path d="M13.4 5c1.8 1.6 3.2 3.6 4.2 5.8" stroke="#fff" strokeWidth=".55" fill="none" opacity=".5" strokeLinecap="round" />
            {/* proud chest, shoulder, ribs, round haunch */}
            <path d="M11.4 17.4c-.2 1.8.2 3.4 1.4 4.6" stroke="#fff" strokeWidth=".6" fill="none" opacity=".55" strokeLinecap="round" />
            <path d="M15.6 19.4c.6 1.6.6 3.2 0 4.6" stroke={t.mainDark} strokeWidth=".45" fill="none" strokeLinecap="round" />
            <path d="M21.4 20.8c2.2.6 4.8.6 7 0" stroke={t.mainDark} strokeWidth=".4" fill="none" opacity=".7" />
            <path d="M31.6 16.4c2.8.2 4.8 2 5 4.6.2 1.6-.4 3-1.4 3.8" stroke={t.mainDark} strokeWidth=".5" fill="none" strokeLinecap="round" />
            <path d="M33 17.4c1.6.4 2.6 1.4 3 2.8M20 15.6c4 .8 8.4.8 12.4-.2" stroke="#fff" strokeWidth=".5" fill="none" opacity=".6" strokeLinecap="round" />
            {/* near legs: the foreleg raised high, the hind leg planted */}
            {leg([[15.6, 23.6], [13.2, 27.6], [14.8, 30.6], [15.6, 31.6]], t.main, 'nf', 38)}
            {leg([[33.8, 24.2], [35.2, 29.6], [34.4, 35.2], [34.8, 36.6]], t.main, 'nh')}
            {/* silky mane down the crest */}
            <path d="M11.8 3.8c2.4-.2 4.4 1.8 5.6 4.6-.8-.2-1.4-.4-2-.8 1.2 1.6 2 3.4 2.4 5.2-.8-.2-1.4-.6-2-1.2.6 1.2.8 2.4.8 3.6-1.8-1-3-2.8-3.6-4.8-.6-2.2-1-4.4-1.2-6.6z" fill={t.f.glow} stroke={INK} strokeWidth=".45" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1.2px ${t.glow})` }} />
            <path d="M9.8 4.4c.8-.4 1.6-.5 2.4-.3" stroke={t.f.glow} strokeWidth=".9" strokeLinecap="round" />
            {/* thick, flowing mane: a darker back layer for volume, then a full front layer of silky locks */}
            {Array.from({ length: 11 }, (_, i) => {
              const u = i / 10
              const x0 = 11.4 + u * 6.8, y0 = 3.2 + u * 8.6
              const x1 = x0 + 5 - u * 1.4, y1 = y0 + 0.6 + u * 3.2
              return (
                <path key={`b${i}`} d={`M${x0} ${y0}C${x0 + 1.8} ${y0 - 2.2} ${x1 - 1.6} ${y1 - 2.2} ${x1 + .6} ${y1 + .2}c.4.9-.4 1.6-1.2 1.2C${x1 - 2.6} ${y1 + .8} ${x0 + 1.2} ${y0 + 1.4} ${x0 - .2} ${y0 + 1.8}z`} fill={t.f.glowDark ?? t.mainDark} stroke={INK} strokeWidth=".3" strokeLinejoin="round" />
              )
            })}
            {Array.from({ length: 10 }, (_, i) => {
              const u = i / 9
              const x0 = 11.6 + u * 6.4, y0 = 3.4 + u * 8.2
              const x1 = x0 + 4.2 - u * 1.2, y1 = y0 + 0.2 + u * 2.6
              return (
                <g key={`f${i}`}>
                  <path d={`M${x0} ${y0}C${x0 + 1.6} ${y0 - 2} ${x1 - 1.8} ${y1 - 1.8} ${x1} ${y1}c.6.6.1 1.5-.8 1.3C${x1 - 2.4} ${y1 + .6} ${x0 + 1.4} ${y0 + 1} ${x0 + .2} ${y0 + 1.6}z`} fill={t.f.glow} stroke={INK} strokeWidth=".3" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 .8px ${t.glow})` }} />
                  <path d={`M${x0 + .4} ${y0 + .3}C${x0 + 1.6} ${y0 - 1.2} ${x1 - 1.6} ${y1 - 1} ${x1 - .2} ${y1 + .3}`} stroke="#fff" strokeWidth=".2" fill="none" opacity=".75" strokeLinecap="round" />
                  <path d={`M${x0 + .4} ${y0 + 1}C${x0 + 1.6} ${y0 - .2} ${x1 - 1.8} ${y1 - .2} ${x1 - .6} ${y1 + .9}`} stroke={INK} strokeWidth=".14" fill="none" opacity=".35" strokeLinecap="round" />
                </g>
              )
            })}
            {/* forelock falling over the brow */}
            <path d="M10.8 3.6c-1.2.6-1.8 1.8-1.6 3.4.6-.4 1-1 1.2-1.8.2 1 .2 1.8-.2 2.8 1-.6 1.6-1.6 1.6-3 .2.6.2 1.2 0 1.8.8-.8 1-2 .6-3.2z" fill={t.f.glow} stroke={INK} strokeWidth=".3" strokeLinejoin="round" />
            {/* small, inward-curved ears */}
            <path d="M11.2 3.6c-.2-1.2.2-2.4 1.1-3 .3 1 .3 2.2-.2 3z" fill={t.f.main} stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
            {/* large dark eye, flared nostril, fine muzzle */}
            <ellipse cx="8.9" cy="6.6" rx=".85" ry=".62" fill="#1b1210" transform="rotate(-48 8.9 6.6)" />
            <circle cx="9.1" cy="6.35" r=".22" fill="#fff" />
            <path d="M8.4 5.8c.4-.5 1-.7 1.6-.6" stroke={INK} strokeWidth=".3" fill="none" strokeLinecap="round" />
            <path d="M5.1 10.6c.3-.4.8-.4 1.1-.1" stroke={INK} strokeWidth=".45" strokeLinecap="round" fill="none" />
            <path d="M4.7 12.5l1.1.3" stroke={INK} strokeWidth=".32" strokeLinecap="round" />
            {/* fine bridle with gold studs and reins to the rider */}
            <path d="M5.8 10l1.4 2.6M7 12.2L11.4 4M7.2 12.6l14.4 0" stroke={t.trim} strokeWidth=".42" fill="none" />
            <circle cx="7.1" cy="12.4" r=".45" fill={t.f.trim} stroke={INK} strokeWidth=".22" />
          </>
        )
      })()}
      {/* saddle cloth with gold scallops */}
      <path d="M18.8 16.8c3.4.6 7 .8 10.8.4l.4 7.6H19.4z" fill={t.f.mainDark} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M19.4 24.8q1.3 1.2 2.6 0t2.6 0 2.6 0 2.6 0" stroke={t.trim} strokeWidth=".7" fill="none" />
      <path d="M26.4 20.6l.6 1.2 1.3.2-1 .9.3 1.3-1.2-.6-1.2.6.3-1.3-1-.9 1.3-.2z" fill={t.f.trim} stroke={INK} strokeWidth=".25" />
      {/* ===== the rider: an elegant armoured lancer, upright in the saddle ===== */}
      {/* flowing cape behind */}
      <path d="M26.6 8.8c3 .6 5.6 2.6 7.2 5.6 1 1.8 1.4 3.8 1.2 5.6-1.2-1-2.4-1.4-3.8-1.4.4.8.6 1.6.4 2.4-1.6-1.4-3.4-2.2-5.4-2.4z" fill={t.f.mainDark} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M28.4 10.6c2 1.2 3.6 3 4.4 5.2" stroke={t.main} strokeWidth=".45" fill="none" opacity=".8" strokeLinecap="round" />
      {/* armoured leg: cuisse, knee cop, greave, sabaton in the stirrup */}
      <path d="M22.6 17.6l-1.6 8.8" stroke={t.trim} strokeWidth=".35" />
      <path d="M24 17.2l-3.4 2.4" stroke={INK} strokeWidth="3.1" strokeLinecap="round" />
      <path d="M24 17.2l-3.4 2.4" stroke={t.metal} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20.6 19.6l.6 5.8" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20.6 19.6l.6 5.8" stroke={t.metal} strokeWidth="1.75" strokeLinecap="round" />
      <path d="M21.4 20.6l.4 3.8" stroke="#fff" strokeWidth=".35" opacity=".8" strokeLinecap="round" />
      <circle cx="20.6" cy="19.6" r="1.15" fill={t.f.metal} stroke={INK} strokeWidth=".4" />
      <circle cx="20.6" cy="19.6" r=".4" fill={t.f.trim} />
      <path d="M21.6 25.2l-2.8.6c-.6.2-.6 1 0 1.1l3.2.1z" fill={t.f.metal} stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
      <path d="M18.8 26.9h3.4" stroke={t.trim} strokeWidth=".7" strokeLinecap="round" />
      {/* tabard skirt over the saddle */}
      <path d="M21.4 15.8c1.8.6 3.6.8 5.4.4l.8 3.2c-1 .8-2.4 1.2-3.8 1.2l-1.2-1.8-1.6 1.4c-.6-1.4-.4-3 .4-4.4z" fill={t.f.main} stroke={INK} strokeWidth=".45" strokeLinejoin="round" />
      <path d="M22 19.2l1-1.4M25 20.2l.2-2.6" stroke={t.mainDark} strokeWidth=".35" />
      {/* sculpted breastplate */}
      <path d="M21.2 9.4c1.2-.8 3-1.2 4.6-.8 1.2.3 1.8 1.2 1.6 2.4l-1 5.2c-1.6.6-3.4.6-4.8 0-1-2.2-1.2-4.6-.4-6.8z" fill={t.f.metal} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M21.8 10.2c.8-.5 1.8-.7 2.8-.7M22 11.4c.2 1.4.6 2.8 1.2 3.8" stroke="#fff" strokeWidth=".5" fill="none" opacity=".9" strokeLinecap="round" />
      <path d="M24.4 9v6.8" stroke={t.metalDark} strokeWidth=".35" />
      <path d="M21.4 13.6c1.6.4 3.4.4 5.2 0" stroke={t.metalDark} strokeWidth=".3" fill="none" />
      <path d="M23.4 10.8l.6.6.6-.6-.6 1.4z" fill={t.trim} />
      <path d="M21.4 16c1.7.6 3.4.6 5 0" stroke={t.trim} strokeWidth=".85" strokeLinecap="round" fill="none" />
      <circle cx="23.9" cy="16.25" r=".45" fill={t.f.gem} stroke={INK} strokeWidth=".2" />
      {/* gorget */}
      <path d="M22 8c1.4.5 3 .5 4.4 0l.2 1c-1.6.6-3.2.6-4.8 0z" fill={t.f.metal} stroke={INK} strokeWidth=".35" />
      {/* lance arm: layered pauldron, couter at the elbow, vambrace, gauntlet */}
      <path d="M27 9.6l-.4 3.8" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      <path d="M27 9.6l-.4 3.8" stroke={t.metal} strokeWidth="1.65" strokeLinecap="round" />
      <path d="M26.6 13.4l-4 -.8" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M26.6 13.4l-4 -.8" stroke={t.metal} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M25.8 12.9l-2.4-.5" stroke="#fff" strokeWidth=".3" opacity=".8" strokeLinecap="round" />
      <circle cx="26.6" cy="13.4" r=".95" fill={t.f.metal} stroke={INK} strokeWidth=".35" />
      <circle cx="26.6" cy="13.4" r=".35" fill={t.f.trim} />
      <path d="M25 8.4c1.2-.6 2.6-.4 3.4.6.4.6.4 1.4 0 2-1.2.2-2.4 0-3.4-.6z" fill={t.f.metal} stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
      <path d="M25.4 9.8c1 .4 2 .5 3 .3M25.6 9c.8-.3 1.6-.2 2.2.2" stroke={t.trim} strokeWidth=".35" fill="none" />
      <rect x="20.8" y="11.4" width="2.2" height="2" rx=".7" transform="rotate(48 21.9 12.4)" fill={t.f.metal} stroke={INK} strokeWidth=".4" />
      {/* great helm: rounded crown, visor with breaths, gold circlet, flowing plume */}
      <path d="M23.4 1.8c1.6-1.6 4.4-1.8 6.2-.4-1 .2-1.8.6-2.4 1.2 1.2 0 2.4.6 3.2 1.6-1.8.2-3.4 0-5-.6z" fill={t.f.main} stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
      <path d="M21.2 6.8c-.4-2.8 1-5 3.2-5s3.4 1.8 3.2 4l-.4 1.8c-1.8.6-4 .6-5.6 0z" fill={t.f.metal} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M21.6 3.6c.8-1 1.8-1.4 2.8-1.4" stroke="#fff" strokeWidth=".5" opacity=".9" strokeLinecap="round" fill="none" />
      <path d="M21.3 4.3c1.9-.5 4-.5 6 0" stroke={t.trim} strokeWidth=".6" fill="none" />
      <path d="M21.2 5.4h3.2" stroke={INK} strokeWidth=".8" strokeLinecap="round" />
      <path d="M21.4 5.4h2.6" stroke={t.glow} strokeWidth=".32" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 .7px ${t.glow})` }} />
      <path d="M22.4 6.6v.5M23.2 6.6v.5M24 6.6v.5" stroke={t.metalDark} strokeWidth=".28" strokeLinecap="round" />
      <path d="M24.4 1.8v5.8" stroke={t.metalDark} strokeWidth=".3" opacity=".7" />
    </>
  ),
  b: (t) => (
    <>
      <Base t={t} />
      {/* staff: twisted wood crowned with a glowing crystal in a gold claw */}
      <circle cx="34" cy="8.4" r="5.2" fill={t.glow} opacity=".22" />
      <circle cx="34" cy="8.4" r="3.4" fill={t.glow} opacity=".25" />
      <path d="M34 39V12" stroke="#5a3a22" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M33.2 37c1.2-1.4 1.2-2.8 0-4.2s-1.2-2.8 0-4.2 1.2-2.8 0-4.2-1.2-2.8 0-4.2 1.2-2.8 0-4.2" stroke="#8a5a32" strokeWidth=".55" fill="none" />
      <path d="M31.6 12.4c-.8-1.6-.6-3.4.6-4.6M36.4 12.4c.8-1.6.6-3.4-.6-4.6M34 12.6V10" stroke={t.trim} strokeWidth=".9" fill="none" strokeLinecap="round" />
      {t.evil ? (
        <>
          {/* skull wreathed in red soul-fire */}
          <path d="M34 .6c1.2 1.4.4 2.4 1.4 3.4.4-1 1.4-1.4 1.4-1.4-.2 2 1 3 .2 5H31c-.8-2 .4-3 .2-5 0 0 1 .4 1.4 1.4 1-1 .2-2 1.4-3.4z" fill={t.f.glow} opacity=".9" style={{ filter: `drop-shadow(0 0 1.4px ${t.glow})` }} />
          <path d="M31.4 8.6c0-2 1.2-3.4 2.6-3.4s2.6 1.4 2.6 3.4c0 1-.5 1.6-1 2v1.2h-3.2v-1.2c-.5-.4-1-1-1-2z" fill="#e8e0d6" stroke={INK} strokeWidth=".45" strokeLinejoin="round" />
          <ellipse cx="33.1" cy="8.6" rx=".6" ry=".7" fill="#12000a" />
          <ellipse cx="34.9" cy="8.6" rx=".6" ry=".7" fill="#12000a" />
          <circle cx="33.1" cy="8.7" r=".25" fill={t.glow} />
          <circle cx="34.9" cy="8.7" r=".25" fill={t.glow} />
          <path d="M33.3 11.8v-.8M34 11.8v-.8M34.7 11.8v-.8" stroke={INK} strokeWidth=".25" />
        </>
      ) : (
        <>
          <path d="M34 4.2l2.4 4.2-2.4 4.2-2.4-4.2z" fill={t.f.glow} stroke={INK} strokeWidth=".5" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1.6px ${t.glow})` }} />
          <path d="M34 4.2v8.4M31.6 8.4h4.8" stroke="#fff" strokeWidth=".35" opacity=".8" />
          <path d="M33.2 6.2l.6-1" stroke="#fff" strokeWidth=".5" strokeLinecap="round" />
        </>
      )}
      {/* robe: layered, flaring, with gold hems and a rune-stitched panel */}
      <path d="M12.2 38.6c.6-6.4 2.6-11 5.4-13.4h9.8c2.8 2.4 4.8 7 5.4 13.4z" fill={t.f.mainDark} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M15.4 38.6c.8-6 2.8-10.4 7.1-12.4 4.3 2 6.3 6.4 7.1 12.4z" fill={t.f.main} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M12.4 38c3.2.9 6.6 1.3 10.1 1.3s6.9-.4 10.1-1.3" stroke={t.trim} strokeWidth="1" fill="none" />
      <path d="M21 27.4h3v11.2h-3z" fill={t.f.trim} stroke={INK} strokeWidth=".4" />
      <path d="M22.5 29.4l.7.8-.7.8-.7-.8zM22.5 32.6l.7.8-.7.8-.7-.8zM22.5 35.8l.7.8-.7.8-.7-.8z" fill={t.mainDark} />
      <path d="M17.4 31c.8-2.2 2-3.8 3.4-4.6" stroke="#fff" strokeWidth=".5" fill="none" opacity=".5" strokeLinecap="round" />
      {/* casting arm: wide sleeve raised, hand holding a spell orb */}
      <path d="M17.6 26.6c-2.6.6-4.6 2.4-5.8 5l2.6 1.6c.8-1.4 2-2.4 3.4-3z" fill={t.f.main} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M11.6 31.4l2.8 1.8" stroke={t.trim} strokeWidth=".8" />
      <circle cx="11.6" cy="29.4" r="1.2" fill={t.f.skin} stroke={INK} strokeWidth=".45" />
      <circle cx="10.6" cy="26.6" r="3" fill={t.glow} opacity=".25" />
      <circle cx="10.6" cy="26.6" r="1.7" fill={t.f.glow} stroke={INK} strokeWidth=".35" style={{ filter: `drop-shadow(0 0 1.4px ${t.glow})` }} />
      <circle cx="10.1" cy="26.1" r=".5" fill="#fff" />
      {/* staff arm */}
      <path d="M27.4 26.4c2.4.4 4.2 1.8 5.4 3.8" stroke={t.mainDark} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <circle cx="34" cy="30.6" r="1.25" fill={t.f.skin} stroke={INK} strokeWidth=".45" />
      {/* face */}
      <circle cx="22.5" cy="20.6" r="5" fill={t.f.skin} stroke={INK} strokeWidth=".65" />
      <Eyes y={20.4} gap={2.1} iris={t.eye} />
      {/* long flowing beard and moustache */}
      <path d="M18.4 22.4c-.2 3.4.8 6.6 2.6 8.8.4.5 1 1.6 1.5 3 .5-1.4 1.1-2.5 1.5-3 1.8-2.2 2.8-5.4 2.6-8.8-1.2.8-2.6 1.2-4.1 1.2s-2.9-.4-4.1-1.2z" fill="#eef0f4" stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M20.4 25.4c.4 2 1 3.6 1.8 5M24.6 25.4c-.4 2-1 3.6-1.8 5M22.5 25v6" stroke="#b9bfcc" strokeWidth=".4" fill="none" strokeLinecap="round" />
      <path d="M19.2 23.2c1-.9 2.2-1 3.3-.2 1.1-.8 2.3-.7 3.3.2-1 .6-2.2.7-3.3.2-1.1.5-2.3.4-3.3-.2z" fill="#fff" stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
      {/* tall pointed hat, crooked tip, gold band with a rune gem, stars and a moon */}
      <path d="M15 18.6c2-3.2 3.4-7.4 4.4-11.6.6-2.4 2-4.6 4.4-5.6 1.8-.8 3.6-.4 4.8.8-1.8-.2-3.2.6-4 2-1 1.8-1 4.4-.4 7.4.6 2.6 1.6 5 2.8 7z" fill={t.f.main} stroke={INK} strokeWidth=".7" strokeLinejoin="round" />
      <path d="M20.6 8.4c.6-2.4 1.8-4.6 3.6-5.6" stroke="#fff" strokeWidth=".55" fill="none" opacity=".55" strokeLinecap="round" />
      <path d="M13.2 19.6c3-1.6 6-2.2 9.3-2.2s6.3.6 9.3 2.2c-.4.9-1.4 1.4-2.4 1.2-2.2-.6-4.6-.9-6.9-.9s-4.7.3-6.9.9c-1 .2-2-.3-2.4-1.2z" fill={t.f.mainDark} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M15.8 17.4c2.2-.7 4.4-1 6.7-1s4.5.3 6.7 1v1.4c-2.2-.6-4.4-.9-6.7-.9s-4.5.3-6.7.9z" fill={t.f.trim} stroke={INK} strokeWidth=".4" />
      <path d="M22.5 16.6l1 1.1-1 1.1-1-1.1z" fill={t.f.glow} stroke={INK} strokeWidth=".3" />
      <path d="M21.2 12.2l.4.9.9.1-.7.6.2.9-.8-.5-.8.5.2-.9-.7-.6.9-.1z" fill={t.trim} />
      <path d="M24.4 8.2l.3.6.6.1-.4.4.1.6-.6-.3-.5.3.1-.6-.4-.4.6-.1z" fill={t.trim} />
      <path d="M19.8 15.2a1.3 1.3 0 1 0 .9-2.1 1.6 1.6 0 1 1-.9 2.1z" fill={t.trim} />
      {/* floating magic sparkles */}
      {[[8.4, 21.4, 0.9], [13.6, 23.2, 0.6], [37.6, 14.4, 0.8], [30.4, 4.2, 0.6]].map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r * 1.6}l${r * 0.4} ${r * 1.2} ${r * 1.2} ${r * 0.4} -${r * 1.2} ${r * 0.4} -${r * 0.4} ${r * 1.2} -${r * 0.4} -${r * 1.2} -${r * 1.2} -${r * 0.4} ${r * 1.2} -${r * 0.4}z`} fill="#fff" style={{ filter: `drop-shadow(0 0 .8px ${t.glow})` }} />
      ))}
    </>
  ),
  q: (t) => (
    <>
      <Base t={t} />
      <g transform="translate(22.5 38.6) scale(1.02 1.13) translate(-22.5 -38.6)">
      <circle cx="22.5" cy="14" r="10" fill={t.glow} opacity=".1" />
      <circle cx="22.5" cy="9" r="6" fill="#ffe9a8" opacity=".18" />
      {/* short ermine capelet over the shoulders */}
      <path d="M16.2 23.6c-1.8 1.8-2.8 4.2-3 7 3 1 6.1 1.5 9.3 1.5s6.3-.5 9.3-1.5c-.2-2.8-1.2-5.2-3-7z" fill={t.f.mainDark} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M13.4 30.4c2.9.9 5.9 1.3 9.1 1.3s6.2-.4 9.1-1.3" stroke="#f7f3ea" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {[14.6, 17.4, 20.4, 24.6, 27.6, 30.4].map((x) => (
        <path key={x} d={`M${x} 30.5v.9`} stroke={INK} strokeWidth=".35" strokeLinecap="round" />
      ))}
      {/* gown flowing to the base */}
      <path d="M18.2 25.4c1.3-.7 2.8-1 4.3-1s3 .3 4.3 1l-1.6 5.8h-5.4z" fill={t.f.main} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M19.8 31.2c-.4 2.4-1.8 4.2-3.8 5.4-1.6.9-3.4 1.5-5.4 2h23.8c-2-.5-3.8-1.1-5.4-2-2-1.2-3.4-3-3.8-5.4z" fill={t.f.main} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M15.4 38.4c2.2-1.6 3.8-3.8 4.8-6.6M29.6 38.4c-2.2-1.6-3.8-3.8-4.8-6.6M19 38.6c1.2-1.8 2-4 2.2-6.6M26 38.6c-1.2-1.8-2-4-2.2-6.6" stroke={t.mainDark} strokeWidth=".45" fill="none" strokeLinecap="round" />
      <path d="M10.8 38.5c3.8.6 7.7.9 11.7.9s7.9-.3 11.7-.9" stroke={t.trim} strokeWidth=".9" fill="none" />
      <path d="M13.6 37.4c2.9.5 5.9.7 8.9.7s6-.2 8.9-.7" stroke={t.trim} strokeWidth=".35" fill="none" strokeDasharray=".6 .7" />
      {[[17.4, 36.2], [27.6, 36.2], [22.5, 36.4], [20.4, 34], [24.6, 34], [14.8, 37.4], [30.2, 37.4]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y - 0.55}l.17.38.38.17-.38.17-.17.38-.17-.38-.38-.17.38-.17z`} fill={t.trim} />
      ))}
      {/* gold breastplate with filigree and a gem */}
      <path d="M19 25.4c1.1-.7 2.2-1 3.5-1s2.4.3 3.5 1l-.8 4.4c-.8.8-1.7 1.2-2.7 1.2s-1.9-.4-2.7-1.2z" fill={t.f.trim} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M20 26.4c.9 1.2 1.6 1.6 2.5 1.6s1.6-.4 2.5-1.6M22.5 28v2.6" stroke={t.trimDark} strokeWidth=".4" fill="none" strokeLinecap="round" />
      <path d="M19.6 25.6c.8-.4 1.6-.6 2.4-.6" stroke="#fff" strokeWidth=".45" opacity=".8" strokeLinecap="round" />
      <path d="M22.5 28.6l.8.9-.8.9-.8-.9z" fill={t.f.gem} stroke={INK} strokeWidth=".3" />
      <path d="M19.9 31.2h5.2" stroke={t.trimDark} strokeWidth="1" strokeLinecap="round" />
      <path d="M22.5 30.6l.6.6-.6.6-.6-.6z" fill={t.f.gem} stroke={INK} strokeWidth=".25" />
      {/* pauldrons */}
      <path d="M15.8 26.4c.4-1.6 1.6-2.4 3.2-2.4l.6 2.4c-1.4.2-2.6.4-3.8 0z" fill={t.f.metal} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M29.2 26.4c-.4-1.6-1.6-2.4-3.2-2.4l-.6 2.4c1.4.2 2.6.4 3.8 0z" fill={t.f.metal} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      {/* long hair falling behind the shoulders */}
      <path d="M16.6 19.6c-.6-5 2-8.6 5.9-8.6s6.5 3.6 5.9 8.6c-.2 2.6.6 4.6 1.4 6.2-1.6.4-3 0-4-1.2h-6.6c-1 1.2-2.4 1.6-4 1.2.8-1.6 1.6-3.6 1.4-6.2z" fill="#5a2a16" stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M17.8 22.4c-.2 1.2 0 2.2.4 3M27.2 22.4c.2 1.2 0 2.2-.4 3" stroke="#8a4a2a" strokeWidth=".5" fill="none" strokeLinecap="round" />
      <path d="M17.4 15.4c.4-1.8 1.4-3.2 2.8-4M27.4 15.4c-.2-1.4-.8-2.6-1.8-3.4" stroke="#b8774a" strokeWidth=".55" fill="none" strokeLinecap="round" />
      {/* braid with gold rings over the shoulder */}
      {[23.6, 25, 26.4].map((y, i) => (
        <ellipse key={y} cx={17 - i * 0.3} cy={y} rx=".95" ry=".8" fill="#6b341c" stroke={INK} strokeWidth=".35" />
      ))}
      <path d="M16.2 24.3h1.6M15.9 25.7h1.6" stroke={t.trim} strokeWidth=".35" />
      {/* neck + necklace */}
      <path d="M21.2 23.4h2.6v1.6h-2.6z" fill={t.f.skin} />
      <path d="M20.6 24.6c1.2.8 2.6.8 3.8 0" stroke={t.trim} strokeWidth=".45" fill="none" />
      <circle cx="22.5" cy="25.3" r=".45" fill={t.f.gem} />
      {/* face: heart-shaped, finer features; un-stretched so it keeps natural proportions */}
      <g transform="translate(22.5 19.6) scale(1 .9) translate(-22.5 -19.6)">
        <path d="M18.6 18.6c0-3 1.7-5 3.9-5s3.9 2 3.9 5c0 2.4-.8 4.2-2 5.4-.6.6-1.2.9-1.9.9s-1.3-.3-1.9-.9c-1.2-1.2-2-3-2-5.4z" fill={t.f.skin} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
        <path d="M19.6 16.4c.6-1.2 1.6-1.9 2.8-2" stroke="#fff" strokeWidth=".45" fill="none" opacity=".55" strokeLinecap="round" />
        {/* forehead jewel hanging from the crown */}
        <path d="M22.5 13.6v1.3" stroke={t.trim} strokeWidth=".3" />
        <path d="M22.5 14.9l.5.6-.5.7-.5-.7z" fill={t.f.gem} stroke={t.trimDark} strokeWidth=".2" />
        {/* earrings */}
        <path d="M18.8 20.6v.8M26.2 20.6v.8" stroke={t.trim} strokeWidth=".3" />
        <path d="M18.8 21.4l.45.6-.45.8-.45-.8zM26.2 21.4l.45.6-.45.8-.45-.8z" fill={t.f.gem} stroke={t.trimDark} strokeWidth=".2" />
        {[-1, 1].map((d) => {
          const x = 22.5 + d * 1.65
          return (
            <g key={d}>
              <path d={`M${x - 1.3} 19q1.3-1.4 2.6 0q-1.3-.5-2.6 0z`} fill={t.main} opacity=".28" />
              <path d={`M${x - 1.2} 19.25q1.2-1.45 2.4 0q-1.2 1.05-2.4 0z`} fill="#fff" />
              <circle cx={x} cy="19.2" r=".74" fill={t.evil ? t.eye : '#2f8a57'} />
              <circle cx={x} cy="19.2" r=".74" fill="none" stroke="#1d4d31" strokeWidth=".14" />
              <circle cx={x} cy="19.25" r=".34" fill={INK} />
              <circle cx={x + 0.25} cy="18.95" r=".2" fill="#fff" />
              <circle cx={x - 0.22} cy="19.5" r=".09" fill="#fff" opacity=".85" />
              <path d={`M${x - d * 1.25} 19.3q${d * 1.25} -1.5 ${d * 2.5} -.1l${d * 0.4} -.3`} stroke={INK} strokeWidth=".3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M${x + d * 1.05} 18.75l${d * 0.3} -.3`} stroke={INK} strokeWidth=".2" strokeLinecap="round" />
              <path d={`M${x - 1} 18.35q1-.8 2-.05`} stroke="#b9785a" strokeWidth=".16" fill="none" />
              <path d={`M${x - d * 1.1} 17.55q${d * 1} -.75 ${d * 2.2} -.1`} stroke="#4a2212" strokeWidth=".32" fill="none" strokeLinecap="round" />
            </g>
          )
        })}
        {/* nose with a highlight */}
        <path d="M22.55 19.6q.35 1.1-.05 1.45q-.3.1-.55-.05" stroke="#c98d62" strokeWidth=".3" fill="none" strokeLinecap="round" />
        <path d="M22.45 19.4v1" stroke="#fff" strokeWidth=".2" opacity=".6" strokeLinecap="round" />
        {/* soft blush and a beauty mark */}
        <ellipse cx="20.1" cy="21" rx=".9" ry=".45" fill="#ff7f8a" opacity=".35" />
        <ellipse cx="24.9" cy="21" rx=".9" ry=".45" fill="#ff7f8a" opacity=".35" />
        <circle cx="25.3" cy="21.7" r=".13" fill="#5a2a16" />
        {/* lips (mostly behind the fan) */}
        <path d="M21.4 22.5q.55-.35 1.1-.05q.55-.3 1.1.05q-.55.6-1.1.6t-1.1-.6z" fill="#c43a4a" stroke="#8a2030" strokeWidth=".2" strokeLinejoin="round" />
      </g>
      {/* fan arm */}
      <path d="M28.4 26.4c.4.4.4.8 0 1.2" stroke={t.mainDark} strokeWidth="1.9" strokeLinecap="round" fill="none" />
      {/* war fan with spear-tipped ribs, raised to veil the lower face */}
      <g>
        <path d="M19.92 27.60L18.73 26.84L20.13 26.63L20.25 27.17z M20.47 25.69L19.54 24.63L20.94 24.81L20.91 25.36z M21.52 24.00L20.92 22.73L22.22 23.29L22.04 23.81z M23.00 22.67L22.77 21.28L23.87 22.17L23.55 22.62z M24.79 21.80L24.96 20.40L25.76 21.56L25.33 21.90z M26.75 21.45L27.29 20.16L27.75 21.49L27.24 21.70z M28.73 21.66L29.61 20.56L29.68 21.97L29.13 22.04z M30.57 22.41L31.73 21.59L31.40 22.97L30.86 22.88z" fill={t.f.metal} stroke={INK} strokeWidth=".35" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 .7px ${t.glow})` }} />
        {t.evil ? (
          <path d="M27 28.6 L20.06 27.12 Q21.15 26.99 22.24 26.87 L20.73 25.27 Q21.82 25.45 22.90 25.63 L21.89 23.67 Q22.89 24.14 23.88 24.61 L23.45 22.45 Q24.28 23.18 25.10 23.91 L25.28 21.71 Q25.88 22.64 26.47 23.56 L27.25 21.50 Q27.56 22.56 27.88 23.61 L29.19 21.85 Q29.20 22.95 29.22 24.05 L30.97 22.71 z" fill="#1c1222" stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
        ) : (
          <path d="M27.00 28.60 L20.06 27.12 A7.1 7.1 0 0 1 30.97 22.71 z" fill={t.f.main} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
        )}
        <path d="M27.00 28.60L20.06 27.12M27.00 28.60L20.73 25.27M27.00 28.60L21.89 23.67M27.00 28.60L23.45 22.45M27.00 28.60L25.28 21.71M27.00 28.60L27.25 21.50M27.00 28.60L29.19 21.85M27.00 28.60L30.97 22.71" stroke={t.mainDark} strokeWidth=".35" />
        {!t.evil && <path d="M20.06 27.12 A7.1 7.1 0 0 1 30.97 22.71" stroke={t.trim} strokeWidth=".75" fill="none" />}
        <path d="M21.62 27.46 A5.5 5.5 0 0 1 30.08 24.04" stroke={t.evil ? t.glow : t.trim} strokeWidth=".35" fill="none" strokeDasharray=".5 .5" />
        <circle cx="27.00" cy="28.60" r="1.3" fill={t.f.skin} stroke={INK} strokeWidth=".4" />
        <circle cx="27.00" cy="28.60" r=".55" fill={t.f.gem} stroke={t.trimDark} strokeWidth=".25" />
        <path d="M27.00 29.20q-.6 1.6-.2 3" stroke={t.trim} strokeWidth=".45" fill="none" strokeLinecap="round" />
        <circle cx="26.80" cy="32.40" r=".5" fill={t.f.trim} />
      </g>
      {/* side-swept fringe */}
      <path d="M18.6 17c.6-2.8 2.4-4.4 4.8-4.4 2.2 0 3.8 1.4 4.2 3.6-1.8-1.2-3.8-1.4-5.8-.6-1.2.5-2.2 1-3.2 1.4z" fill="#6b341c" stroke={INK} strokeWidth=".45" strokeLinejoin="round" />
      {/* tall jewelled crown */}
      <path d="M18.4 13.6l-.6-5 2 1.8 1.2-3.6 1.5 2.8 1.5-2.8 1.2 3.6 2-1.8-.6 5c-2.7-.8-5.5-.8-8.2 0z" fill={t.f.trim} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M18.5 13.4c2.6-.7 5.4-.7 8 0v1c-2.6-.7-5.4-.7-8 0z" fill={t.f.trimDark} stroke={INK} strokeWidth=".35" />
      <circle cx="17.8" cy="8.4" r=".55" fill="#fff" stroke={INK} strokeWidth=".3" />
      <circle cx="27.2" cy="8.4" r=".55" fill="#fff" stroke={INK} strokeWidth=".3" />
      <circle cx="21" cy="6.6" r=".5" fill="#fff" stroke={INK} strokeWidth=".3" />
      <circle cx="24" cy="6.6" r=".5" fill="#fff" stroke={INK} strokeWidth=".3" />
      <path d="M22.5 10.6l.9 1.1-.9 1.1-.9-1.1z" fill={t.f.gem} stroke={INK} strokeWidth=".3" />
      <path d="M19.2 11.2l.3 1.6M25.8 11.2l-.3 1.6" stroke="#fff6c8" strokeWidth=".45" strokeLinecap="round" />
      <circle cx="19.9" cy="13.1" r=".35" fill="#e0314b" />
      <circle cx="25.1" cy="13.1" r=".35" fill="#2fb36d" />
      <path d="M20.6 11.6q.9-1 1.9-.2M24.4 11.6q-.9-1-1.9-.2" stroke={t.trimDark} strokeWidth=".3" fill="none" />
      <path d="M22.5 3.6l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z" fill="#fff" style={{ filter: 'drop-shadow(0 0 .8px #ffd257)' }} />
      {[[13.6, 13], [30.6, 16.6], [12.4, 21.6]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 0.9}l.25.65.65.25-.65.25-.25.65-.25-.65-.65-.25.65-.25z`} fill="#fff" style={{ filter: `drop-shadow(0 0 .6px ${t.glow})` }} />
      ))}
      </g>
    </>
  ),
  k: (t) => (
    <>
      <Base t={t} />
      {/* light of the sword of justice */}
      <circle cx="22.5" cy="31" r="7.5" fill="#ffe9a8" opacity=".18" />
      <circle cx="22.5" cy="9" r="7" fill={t.glow} opacity=".1" />
      {/* royal cape: falls from the shoulders to the ground, ermine-lined, gold-embroidered */}
      <path d="M14.4 20.8c-3.6 4-5.4 10-5.2 17.8h26.6c.2-7.8-1.6-13.8-5.2-17.8z" fill={t.f.mainDark} stroke={INK} strokeWidth=".65" strokeLinejoin="round" />
      <path d="M12.8 25c-1.4 3.4-2 7.6-1.8 12.6M32.2 25c1.4 3.4 2 7.6 1.8 12.6" stroke={t.main} strokeWidth=".5" fill="none" opacity=".7" />
      {/* ermine border along the edges and hem */}
      <path d="M9.9 37.8c-.2-6.4 1.2-11.8 4.2-15.8M35.1 37.8c.2-6.4-1.2-11.8-4.2-15.8" stroke="#f7f3ea" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M9.6 38.2c4.2.8 8.5 1.1 12.9 1.1s8.7-.3 12.9-1.1" stroke="#f7f3ea" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {[[10, 35.6], [10.3, 31.6], [11.4, 27.6], [35, 35.6], [34.7, 31.6], [33.6, 27.6], [13.6, 38.8], [17.6, 39.2], [27.4, 39.2], [31.4, 38.8]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y - 0.45}v.9M${x - 0.28} ${y + 0.35}h.56`} stroke={INK} strokeWidth=".32" strokeLinecap="round" />
      ))}
      {/* gold fleur embroidery scattered on the cape */}
      {[[12.4, 30], [13.2, 34.6], [32.6, 30], [31.8, 34.6]].map(([x, y]) => (
        <path key={`f${x}${y}`} d={`M${x} ${y - 0.9}c.5.5.5 1.1 0 1.6-.5-.5-.5-1.1 0-1.6zM${x - 0.9} ${y + 0.1}c.6-.1 1 .2 .9.8-.6.1-1-.2-.9-.8zM${x + 0.9} ${y + 0.1}c-.6-.1-1 .2-.9.8.6.1 1-.2.9-.8z`} fill={t.trim} />
      ))}
      {/* tabard skirt flaring from a narrow waist */}
      <path d="M20.2 29c-.6 3.4-2 6.4-4.4 9.6h13.4c-2.4-3.2-3.8-6.2-4.4-9.6z" fill={t.f.main} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M16.2 38.2c2.1.6 4.2.9 6.3.9s4.2-.3 6.3-.9" stroke={t.trim} strokeWidth=".9" fill="none" />
      <path d="M19.6 37.6c.8-2.4 1.4-5 1.6-7.8M25.4 37.6c-.8-2.4-1.4-5-1.6-7.8" stroke={t.mainDark} strokeWidth=".45" fill="none" />
      {/* V-shaped torso: broad shoulders to a slim waist, plain polished steel */}
      <path d="M14.2 20.6c2.4-1.2 5.4-1.8 8.3-1.8s5.9.6 8.3 1.8l-4.6 8.8h-7.4z" fill={t.f.metal} stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M22.5 19v10.2" stroke={t.metalDark} strokeWidth=".45" />
      <path d="M16.4 21.2c1.6-.6 3.4-1 5.2-1.1M18.4 23.8l2.2 4.4" stroke="#fff" strokeWidth=".65" fill="none" opacity=".9" strokeLinecap="round" />
      <path d="M26.2 21.4l-1.6 5.6" stroke="#fff" strokeWidth=".35" opacity=".5" strokeLinecap="round" />
      {/* narrow team tabard down the chest */}
      <path d="M20.6 20.2c1.2.3 2.6.3 3.8 0l-.6 9h-2.6z" fill={t.f.main} stroke={INK} strokeWidth=".4" strokeLinejoin="round" />
      <path d="M20.9 20.8l.5 8.2M24.1 20.8l-.5 8.2" stroke={t.trim} strokeWidth=".35" />
      <path d="M22.5 21.6l.5 1 1.1.15-.8.75.2 1.1-1-.5-1 .5.2-1.1-.8-.75 1.1-.15z" fill={t.trim} />
      <path d="M19.4 29.2h6.2" stroke={t.trim} strokeWidth="1.1" strokeLinecap="round" />
      {/* gorget */}
      <path d="M19.2 19.2c2.2.8 4.4.8 6.6 0l.2 1.3c-2.3.8-4.7.8-7 0z" fill={t.f.metal} stroke={INK} strokeWidth=".4" />
      {/* great rounded pauldrons with a thin gold rim */}
      {[-1, 1].map((d) => (
        <g key={d}>
          <path d={`M${22.5 + d * 4.4} 19.8c${d * 2.8} -1 ${d * 5.6} -.4 ${d * 6.8} 1.8.5.9.4 1.9-.2 2.6-${d > 0 ? '' : '-'}2.4.8-5 .6-7.2-.6z`} fill={t.f.metal} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
          <path d={`M${22.5 + d * 5} 22.9c${d * 2.2} .9 ${d * 4.6} 1 ${d * 6.6} .3`} stroke={t.trim} strokeWidth=".55" fill="none" strokeLinecap="round" />
          <path d={`M${22.5 + d * 6} 20.4c${d * 1.6} -.3 ${d * 3} 0 ${d * 3.8} .9`} stroke="#fff" strokeWidth=".55" fill="none" opacity=".9" strokeLinecap="round" />
        </g>
      ))}
      {/* cape clasps joined by a gold chain */}
      <path d="M16.6 20.6q5.9 2.6 11.8 0" stroke={t.trim} strokeWidth=".55" fill="none" strokeDasharray=".8 .45" />
      <circle cx="16.4" cy="20.6" r=".95" fill={t.f.trim} stroke={INK} strokeWidth=".35" />
      <circle cx="28.6" cy="20.6" r=".95" fill={t.f.trim} stroke={INK} strokeWidth=".35" />
      <circle cx="16.4" cy="20.6" r=".4" fill={t.f.gem} />
      <circle cx="28.6" cy="20.6" r=".4" fill={t.f.gem} />
      {/* arms coming down and in to the hilt */}
      {[-1, 1].map((d) => (
        <g key={d}>
          <path d={`M${22.5 + d * 9.4} 23.4c${d * 0.4} 1.6 ${d * 0.2} 2.8 ${-d * 0.6} 3.8l${-d * 6.4} 1`} stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d={`M${22.5 + d * 9.4} 23.4c${d * 0.4} 1.6 ${d * 0.2} 2.8 ${-d * 0.6} 3.8l${-d * 6.4} 1`} stroke={t.metal} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx={22.5 + d * 9.2} cy="27.1" r=".8" fill={t.f.trim} stroke={INK} strokeWidth=".35" />
        </g>
      ))}
      {/* the great sword of justice, planted at his centre */}
      {t.evil ? (
        <>
          {/* the blade of tyranny: jagged black steel with burning runes */}
          <circle cx="22.5" cy="33" r="8" fill={t.glow} opacity=".12" />
          <path d="M20.4 30.4h4.2l-.5 1.4.7 1.2-.6 1.4.6 1.4-.6 1.6.2 1.4-1.9 2.6-1.9-2.6.2-1.4-.6-1.6.6-1.4-.6-1.4.7-1.2z" fill="#1c1622" stroke={INK} strokeWidth=".55" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1.6px ${t.glow})` }} />
          <path d="M22.5 31.2l.5 1-.5 1 .5 1-.5 1 .5 1-.5 1" stroke={t.glow} strokeWidth=".45" fill="none" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 1px ${t.glow})` }} />
        </>
      ) : (
        <>
          <circle cx="22.5" cy="31" r="9" fill="#ffe9a8" opacity=".14" />
          <path d="M20.6 30.4h3.8l-.15 7.4-1.75 2.8-1.75-2.8z" fill={t.f.metal} stroke={INK} strokeWidth=".55" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 2.4px #ffe9a8)' }} />
          <path d="M22.5 30.8v7.2" stroke="#ffe9a8" strokeWidth=".8" style={{ filter: 'drop-shadow(0 0 1.4px #ffd257)' }} />
          <path d="M21.3 31v6.4" stroke="#fff" strokeWidth=".35" opacity=".85" />
          <path d="M23.7 31v6.4" stroke={t.metalDark} strokeWidth=".3" opacity=".7" />
        </>
      )}
      <path d="M14.8 28.8h15.4c.9 0 .9 1.9 0 1.9H14.8c-.9 0-.9-1.9 0-1.9z" fill={t.evil ? '#1c1622' : t.f.trim} stroke={INK} strokeWidth=".55" />
      {t.evil && <path d="M14.2 29.75l-2.2-1.6.6 2.4zM30.8 29.75l2.2-1.6-.6 2.4zM17.6 28.8l.6-1.4.6 1.4zM27.2 28.8l-.6-1.4-.6 1.4z" fill="#1c1622" stroke={INK} strokeWidth=".3" strokeLinejoin="round" />}
      <path d="M14.8 29.75c-1.7 0-2.3-1.5-1.5-2.7M30.2 29.75c1.7 0 2.3-1.5 1.5-2.7" stroke={t.trim} strokeWidth="1" fill="none" strokeLinecap="round" />
      <circle cx="13.4" cy="26.9" r=".55" fill={t.f.gem} />
      <circle cx="31.6" cy="26.9" r=".55" fill={t.f.gem} />
      <path d="M22.5 28.6l1.1 1.15-1.1 1.15-1.1-1.15z" fill={t.f.gem} stroke={INK} strokeWidth=".3" />
      <path d="M22.5 23.6V29" stroke="#4a2e1c" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M22.5 24.4v.5M22.5 25.6v.5" stroke={t.trim} strokeWidth="2.2" />
      {/* both gauntlets clasped on the grip */}
      <rect x="20" y="26.2" width="2.6" height="2.4" rx=".9" fill={t.f.metal} stroke={INK} strokeWidth=".45" />
      <rect x="22.4" y="26.2" width="2.6" height="2.4" rx=".9" fill={t.f.metal} stroke={INK} strokeWidth=".45" />
      <path d="M20.4 27h1.8M22.8 27h1.8M20.4 27.7h1.8M22.8 27.7h1.8" stroke={t.metalDark} strokeWidth=".28" />
      <circle cx="22.5" cy="22.6" r="1.45" fill={t.f.gem} stroke={t.trimDark} strokeWidth=".5" style={{ filter: `drop-shadow(0 0 1.2px ${t.glow})` }} />
      <circle cx="22" cy="22.1" r=".4" fill="#fff" />
      {/* strong neck */}
      <path d="M20.8 16.8h3.4v2.6h-3.4z" fill={t.f.skin} stroke={INK} strokeWidth=".35" />
      {/* serious young face, square jaw */}
      <path d="M18.5 12.6c0-2.9 1.8-4.7 4-4.7s4 1.8 4 4.7c0 2.2-.5 3.8-1.3 4.8-.8.9-1.7 1.2-2.7 1.2s-1.9-.3-2.7-1.2c-.8-1-1.3-2.6-1.3-4.8z" fill={t.f.skin} stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
      <path d="M19.4 10.4c.6-1 1.6-1.6 2.8-1.7" stroke="#fff" strokeWidth=".4" fill="none" opacity=".55" strokeLinecap="round" />
      <ellipse cx="18.4" cy="13.2" rx=".6" ry=".95" fill="#e7b58b" stroke={INK} strokeWidth=".35" />
      <ellipse cx="26.6" cy="13.2" rx=".6" ry=".95" fill="#e7b58b" stroke={INK} strokeWidth=".35" />
      {[-1, 1].map((d) => {
        const x = 22.5 + d * 1.6
        return (
          <g key={d}>
            <path d={`M${x - 1} 12.9q1-.8 2 0q-1 .65-2 0z`} fill="#fff" />
            <circle cx={x} cy="12.9" r=".55" fill={t.eye} />
            <circle cx={x} cy="12.9" r=".26" fill={INK} />
            <circle cx={x + 0.18} cy="12.72" r=".14" fill="#fff" />
            <path d={`M${x - 1.05} 12.85q1.05-.75 2.1 0`} stroke={INK} strokeWidth=".38" fill="none" strokeLinecap="round" />
            {/* heavy brows drawn down: stern resolve */}
            <path d={`M${x + d * 1.2} 11.2L${x - d * 1.15} 11.85`} stroke="#3a2214" strokeWidth=".65" strokeLinecap="round" />
          </g>
        )
      })}
      <path d="M22.6 13.3q.4 1.1-.1 1.5q-.3.1-.6-.05" stroke="#c98d62" strokeWidth=".32" fill="none" strokeLinecap="round" />
      {/* firm, straight mouth */}
      <path d="M21.4 16.1h2.2" stroke={INK} strokeWidth=".42" strokeLinecap="round" />
      <path d="M20 16.6c.7 1 1.5 1.5 2.5 1.5s1.8-.5 2.5-1.5" stroke="#c98d62" strokeWidth=".25" fill="none" opacity=".6" />
      {/* short dark hair */}
      <path d="M18.3 12.2c-.4-2.8.8-5 3-5.8 1.8-.6 3.8-.4 5 .8 1 1 1.4 2.6 1.2 4.6-.6-1.4-1.6-2.2-2.8-2.6-1.4.8-3.2 1-5.2.6-.6.8-1 1.6-1.2 2.4z" fill="#2e1a10" stroke={INK} strokeWidth=".45" strokeLinejoin="round" />
      {/* tall crown with a cross and gems */}
      <path d="M17.6 9l-.8-5.2 2.6 2 1.4-3.4 1.7 2.6 1.7-2.6 1.4 3.4 2.6-2-.8 5.2c-3.2-.9-6.6-.9-9.8 0z" fill={t.f.trim} stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M17.8 8.8c3.1-.8 6.3-.8 9.4 0v1.1c-3.1-.8-6.3-.8-9.4 0z" fill={t.f.trimDark} stroke={INK} strokeWidth=".35" />
      <path d="M22.5 5.2l.8 1-.8 1-.8-1z" fill="#e0314b" stroke={INK} strokeWidth=".3" />
      <circle cx="19.6" cy="8.2" r=".35" fill="#2fb36d" />
      <circle cx="25.4" cy="8.2" r=".35" fill={t.f.gem} />
      <circle cx="16.8" cy="3.8" r=".5" fill="#fff" stroke={INK} strokeWidth=".3" />
      <circle cx="28.2" cy="3.8" r=".5" fill="#fff" stroke={INK} strokeWidth=".3" />
      <path d="M22.5 3.2V.6M21.3 1.6h2.4" stroke={t.trim} strokeWidth=".9" strokeLinecap="round" />
      <path d="M18.6 6.6l.3 1.4" stroke="#fff6c8" strokeWidth=".4" strokeLinecap="round" />
    </>
  ),
}

/* Shading: every surface is a lit gradient (light from the top left) instead of a flat fill. */
const lin = (id, stops) => (
  <linearGradient key={id} id={id} x1="0" y1="0" x2=".85" y2="1">
    {stops.map(([o, c]) => (
      <stop key={o} offset={o} stopColor={c} />
    ))}
  </linearGradient>
)
const RAMPS = {
  w: { main: ['#9cc4ff', '#2f6fd6', '#133a80'], mainDark: ['#4a7cc8', '#1d4a99', '#0d2552'], trim: ['#fffbe0', '#f7cf55', '#a8760c'], trimDark: ['#ecc04a', '#c9951c', '#7a5208'], metal: ['#ffffff', '#eef3fb', '#8f9ab2'], gem: ['#fffdf0', '#ffe27a', '#d99a10'] },
  b: { main: ['#7a5a9a', '#3a2650', '#120a1c'], mainDark: ['#4c3566', '#22152f', '#0a0510'], trim: ['#ffb0a0', '#d0342c', '#5a0808'], trimDark: ['#b02a24', '#8a1616', '#3e0606'], metal: ['#b4b8c6', '#6a6f80', '#22252e'], gem: ['#ffd6d6', '#ff3030', '#7a0000'] },
}
const EVIL_SKIN = { skin: ['#e4dce6', '#a99bb0', '#4e3f58'], stone: ['#8a8496', '#4e4a5a', '#211e2a'], stoneLight: ['#a8a2b4', '#68637a', '#33303e'] }
const SHARED = { skin: ['#ffe4cc', '#f3c9a1', '#c98d62'], stone: ['#d6dae3', '#9aa0ad', '#5f6575'], stoneLight: ['#eef0f5', '#b3b9c6', '#7d8394'] }

export function HeroPiece({ type, color, className, style }) {
  const uid = 'hp' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return <HeroSvg type={type} color={color} uid={uid} className={className} style={style} />
}

/* The SVG lighting filters are costly; drawn live 32 times they make phones stutter. Each of the
 * 12 pieces is drawn once into an image, which the browser then rasterises and caches. */
const imgCache = new Map()
function heroUrl(type, color) {
  const key = type + color
  let url = imgCache.get(key)
  if (!url) {
    const svg = renderToStaticMarkup(<HeroSvg type={type} color={color} uid={'hq' + key} />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    imgCache.set(key, url)
  }
  return url
}

/** The board's version: the same piece, as a cached image. */
export function HeroPieceImg({ type, color, className, style }) {
  return <img src={heroUrl(type, color)} alt="" draggable={false} className={className} style={{ ...style, userSelect: 'none', WebkitUserDrag: 'none' }} />
}

function HeroSvg({ type, color, uid, className, style }) {
  const c = color === 'b' ? 'b' : 'w'
  const ramps = { ...RAMPS[c], ...SHARED, ...(c === 'b' ? EVIL_SKIN : {}) }
  const f = Object.fromEntries(Object.keys(ramps).map((k) => [k, `url(#${uid}${k})`]))
  f.glow = `url(#${uid}glow)`
  const t = { ...TEAMS[c], f }
  return (
    <svg viewBox="0 0 45 45" className={className} style={style} aria-hidden="true">
      <defs>
        {Object.entries(ramps).map(([k, [a, m, z]]) =>
          lin(uid + k, [
            [0, a],
            [0.5, m],
            [1, z],
          ]),
        )}
        <filter id={uid + 'lit'} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="bump" />
          <feDiffuseLighting in="bump" surfaceScale="2.6" diffuseConstant="1.05" lightingColor="#fff" result="diff">
            <feDistantLight azimuth="225" elevation="52" />
          </feDiffuseLighting>
          <feSpecularLighting in="bump" surfaceScale="2.6" specularConstant=".75" specularExponent="22" lightingColor="#fff6e0" result="spec">
            <feDistantLight azimuth="225" elevation="40" />
          </feSpecularLighting>
          <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1=".75" k2=".32" k3="0" k4="0" result="shaded" />
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
          <feComposite in="shaded" in2="specIn" operator="arithmetic" k1="0" k2="1" k3=".45" k4="0" result="lit" />
          <feComposite in="lit" in2="SourceAlpha" operator="in" />
        </filter>
        <radialGradient id={uid + 'glow'} cx=".35" cy=".35" r=".7">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".45" stopColor={TEAMS[c].glow} />
          <stop offset="1" stopColor={RAMPS[c].gem[2]} />
        </radialGradient>
      </defs>
      <g style={{ filter: c === 'b' ? 'drop-shadow(0 1.6px 1.4px rgb(0 0 0 / .6)) drop-shadow(0 0 1.6px rgb(255 30 40 / .55))' : 'drop-shadow(0 1.6px 1.4px rgb(0 0 0 / .5))' }}>
        <g filter={`url(#${uid}lit)`}>{shapes[type](t)}</g>
        {t.evil && <EvilMark type={type} t={t} />}
      </g>
    </svg>
  )
}
