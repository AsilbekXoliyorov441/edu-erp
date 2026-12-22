/** The homework sheet sent to the homework Telegram chat: group, lesson, from–to time and the
 * task itself. It goes to students, so the answer key (`criteria`) and the exercises'
 * `solution`s must never be passed in here. */

const TASHKENT_MS = 5 * 3600000
const DAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba']
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

/** "24-dekabr, payshanba, 14:00" in Tashkent time. */
export function whenLabel(ms) {
  const d = new Date(ms + TASHKENT_MS)
  return `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}, ${DAYS[d.getUTCDay()]}, ${d.toISOString().slice(11, 16)}`
}

export const SITE = 'https://edu-erp-blush.vercel.app'
/** Where homework is handed in: the student's homework page on the site. */
export const SITE_LINK = `${SITE}/uy-vazifalari`

const PAGE = { w: 595.28, h: 841.89, margin: 48 }
const WIDTH = PAGE.w - PAGE.margin * 2
const BOTTOM = 60

/** Wraps one line to `width`, keeping its indentation and cutting words longer than a line. */
function wrapLine(line, font, size, width) {
  const fits = (s) => font.widthOfTextAtSize(s, size) <= width
  const out = []
  let current = ''
  for (const piece of line.match(/\s+|\S+/g) ?? []) {
    if (fits(current + piece)) {
      current += piece
      continue
    }
    if (current.trim()) out.push(current.trimEnd())
    current = ''
    if (!piece.trim()) continue
    for (const ch of piece) {
      if (current && !fits(current + ch)) {
        out.push(current)
        current = ''
      }
      current += ch
    }
  }
  if (current.trim() || !out.length) out.push(current.trimEnd())
  return out
}

/** Splits text into plain and ``` fenced code parts. */
function textParts(text) {
  return text
    .split(/```[^\n`]*\n?/)
    .map((body, i) => ({ code: i % 2 === 1, body: i % 2 === 1 ? body.trimEnd() : body.trim() }))
    .filter((p) => p.body)
}

export async function homeworkPdf({ groupName, lessonNumber, title, task, exercises = [], maxCoins, createdAt, dueAt }) {
  // Loaded only when a sheet is made, so other requests don't pay for it.
  const [{ PDFDocument, PDFString, rgb }, fontkitModule, fonts] = await Promise.all([
    import('pdf-lib'),
    import('@pdf-lib/fontkit'),
    import('./pdfFonts.js'),
  ])
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkitModule.default ?? fontkitModule)
  const [sans, bold, mono] = await Promise.all([fonts.SANS, fonts.BOLD, fonts.MONO].map((f) => pdf.embedFont(f)))
  const known = new Set(sans.getCharacterSet())
  /** Characters the fonts don't have (emoji…) would print as empty boxes: leave them out. */
  const clean = (s) =>
    [...String(s ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, '    ')]
      .filter((ch) => ch === '\n' || known.has(ch.codePointAt(0)))
      .join('')

  const ink = rgb(0.09, 0.12, 0.2)
  const muted = rgb(0.42, 0.46, 0.55)
  const white = rgb(1, 1, 1)
  const blue = rgb(0.15, 0.39, 0.92)
  const sky = rgb(0.8, 0.88, 1)
  const green = rgb(0.05, 0.55, 0.35)
  const red = rgb(0.86, 0.2, 0.22)
  const amber = rgb(0.75, 0.45, 0.02)
  const line = rgb(0.89, 0.91, 0.95)
  const night = rgb(0.09, 0.12, 0.2)
  const code = rgb(0.87, 0.91, 0.98)

  pdf.setTitle(clean(`${groupName} — ${title}`))
  let page
  let y
  const newPage = () => {
    page = pdf.addPage([PAGE.w, PAGE.h])
    page.drawRectangle({ x: 0, y: PAGE.h - 6, width: PAGE.w, height: 6, color: blue })
    y = PAGE.h - PAGE.margin
  }
  /** Rounded rectangle with its top left corner at (x, top). */
  const box = (x, top, w, h, r, options) =>
    page.drawSvgPath(
      `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`,
      { x, y: top, ...options },
    )
  const wrap = (text, font, size, width) => clean(text).split('\n').flatMap((raw) => wrapLine(raw, font, size, width))

  const paragraph = (text, indent) => {
    for (const l of wrap(text, sans, 11, WIDTH - indent)) {
      if (y - 17 < BOTTOM) newPage()
      y -= 17
      if (l) page.drawText(l, { x: PAGE.margin + indent, y, size: 11, font: sans, color: ink })
    }
  }
  /** Dark code card; a long one continues in a new card on the next page. */
  const codeCard = (text, indent) => {
    const step = 14.5
    const pad = 11
    let rest = wrap(text, mono, 9.5, WIDTH - indent - 28)
    y -= 8
    while (rest.length) {
      let room = Math.floor((y - BOTTOM - pad * 2) / step)
      if (room < Math.min(2, rest.length)) {
        newPage()
        room = Math.floor((y - BOTTOM - pad * 2) / step)
      }
      const part = rest.slice(0, room)
      rest = rest.slice(room)
      const h = part.length * step + pad * 2
      box(PAGE.margin + indent, y, WIDTH - indent, h, 8, { color: night })
      part.forEach((l, i) => {
        if (l) page.drawText(l, { x: PAGE.margin + indent + 14, y: y - pad - 10.5 - i * step, size: 9.5, font: mono, color: code })
      })
      y -= h
    }
    y -= 6
  }
  const body = (text, indent = 0) => {
    for (const p of textParts(text)) (p.code ? codeCard : paragraph)(p.body, indent)
  }

  // Header: blue band with the group and the homework's name.
  newPage()
  const titleLines = wrap(title, bold, 15, WIDTH - 90)
  const nameLines = wrap(groupName, bold, 30, WIDTH - 90)
  const headH = 88 + nameLines.length * 36 + titleLines.length * 21
  page.drawRectangle({ x: 0, y: PAGE.h - headH, width: PAGE.w, height: headH, color: blue })
  page.drawCircle({ x: PAGE.w - 50, y: PAGE.h - 22, size: 62, color: white, opacity: 0.09 })
  page.drawCircle({ x: PAGE.w - 122, y: PAGE.h - 8, size: 36, color: white, opacity: 0.09 })
  const tag = `UY VAZIFASI  ·  ${lessonNumber}-DARS`
  box(PAGE.margin, PAGE.h - 34, bold.widthOfTextAtSize(tag, 9) + 24, 22, 11, { color: white, opacity: 0.18 })
  page.drawText(tag, { x: PAGE.margin + 12, y: PAGE.h - 48.5, size: 9, font: bold, color: white })
  y = PAGE.h - 62
  for (const l of nameLines) {
    y -= 36
    page.drawText(l, { x: PAGE.margin, y: y + 5, size: 30, font: bold, color: white })
  }
  for (const l of titleLines) {
    y -= 21
    page.drawText(l, { x: PAGE.margin, y, size: 15, font: bold, color: sky })
  }
  y = PAGE.h - headH - 20

  // From, until, reward.
  const card = (x, w, color, label, big, small) => {
    box(x, y, w, 80, 10, { color: white, borderColor: line, borderWidth: 1 })
    page.drawCircle({ x: x + 18, y: y - 19, size: 3.5, color })
    page.drawText(label, { x: x + 27, y: y - 22.5, size: 9, font: bold, color })
    page.drawText(big, { x: x + 14, y: y - 47, size: 19, font: bold, color: ink })
    page.drawText(small, { x: x + 14, y: y - 65, size: 9, font: sans, color: muted })
  }
  const split = (ms) => {
    const label = whenLabel(ms)
    return [label.slice(-5), label.slice(0, -7)]
  }
  const gap = 10
  const cardW = (WIDTH - gap * 2) / 3
  card(PAGE.margin, cardW, green, 'BOSHLANISHI', ...split(createdAt))
  card(PAGE.margin + cardW + gap, cardW, red, 'TUGASHI', ...split(dueAt))
  card(PAGE.margin + (cardW + gap) * 2, cardW, amber, 'MUKOFOT', `${maxCoins} coin`, 'eng ko‘pi bilan')
  y -= 80 + 14

  if (task?.trim()) {
    body(task)
    y -= 12
  }
  exercises.forEach((e, i) => {
    // Keep the number together with the first lines of its text.
    if (y - 80 < BOTTOM) newPage()
    if (i > 0 && y < PAGE.h - PAGE.margin) {
      page.drawLine({ start: { x: PAGE.margin, y }, end: { x: PAGE.w - PAGE.margin, y }, thickness: 1, color: line })
      y -= 16
    } else y -= 4
    const n = String(i + 1)
    box(PAGE.margin, y, 26, 26, 8, { color: blue })
    page.drawText(n, { x: PAGE.margin + 13 - bold.widthOfTextAtSize(n, 12) / 2, y: y - 17.4, size: 12, font: bold, color: white })
    body(e.text, 40)
    y -= 16
  })

  // Link to the site, at the foot of the last page; the whole card is clickable.
  const linkH = 74
  if (y - linkH < BOTTOM) newPage()
  else y = BOTTOM + linkH
  box(PAGE.margin, y, WIDTH, linkH, 12, { color: rgb(0.93, 0.955, 1) })
  page.drawText('Vazifani saytda topshiring', { x: PAGE.margin + 20, y: y - 32, size: 14, font: bold, color: ink })
  page.drawText(SITE_LINK.replace('https://', ''), { x: PAGE.margin + 20, y: y - 51, size: 10, font: sans, color: blue })
  const action = 'Saytni ochish →'
  const actionW = bold.widthOfTextAtSize(action, 11) + 36
  const actionX = PAGE.w - PAGE.margin - 20 - actionW
  box(actionX, y - 19, actionW, 36, 10, { color: blue })
  page.drawText(action, { x: actionX + 18, y: y - 41, size: 11, font: bold, color: white })
  page.node.addAnnot(
    pdf.context.register(
      pdf.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [PAGE.margin, y - linkH, PAGE.w - PAGE.margin, y],
        Border: [0, 0, 0],
        A: { Type: 'Action', S: 'URI', URI: PDFString.of(SITE_LINK) },
      }),
    ),
  )

  const pages = pdf.getPages()
  pages.forEach((p, i) => {
    const label = `${i + 1} / ${pages.length}`
    p.drawLine({ start: { x: PAGE.margin, y: 46 }, end: { x: PAGE.w - PAGE.margin, y: 46 }, thickness: 1, color: line })
    p.drawText(label, { x: PAGE.w - PAGE.margin - sans.widthOfTextAtSize(label, 9), y: 28, size: 9, font: sans, color: muted })
    p.drawText(clean(`${groupName} · ${lessonNumber}-dars uy vazifasi`), { x: PAGE.margin, y: 28, size: 9, font: sans, color: muted })
  })
  return await pdf.save()
}
