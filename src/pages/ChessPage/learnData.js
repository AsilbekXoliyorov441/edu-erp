/* Lessons for players who are just starting: how the pieces move (collect the stars), the
 * special moves, the main tactics as small puzzles, and a few rules of thumb. Positions were
 * checked with chess.js. Written for this app. */

export const PIECE_LESSONS = [
  { id: 'rook', type: 'r', title: 'Ruh', start: 'a1', stars: ['a5', 'e5', 'e8'], par: 3, text: 'Ruh to‘g‘ri chiziq bo‘ylab yuradi: yuqoriga, pastga, chapga, o‘ngga — istagancha katak.' },
  { id: 'bishop', type: 'b', title: 'Fil', start: 'c1', stars: ['e3', 'b6', 'd8'], par: 3, text: 'Fil faqat diagonal bo‘ylab yuradi va doim o‘z rangidagi kataklarda qoladi.' },
  { id: 'queen', type: 'q', title: 'Farzin', start: 'd1', stars: ['d6', 'h2', 'a2'], par: 3, text: 'Farzin eng kuchli dona: ruh va filning yurishini birlashtiradi.' },
  { id: 'knight', type: 'n', title: 'Ot', start: 'b1', stars: ['c3', 'd5', 'f6'], par: 3, text: 'Ot «G» harfi shaklida yuradi: 2 katak bir tomonga, 1 katak yonga. Boshqa donalar ustidan sakray oladi.' },
  { id: 'king', type: 'k', title: 'Shoh', start: 'e1', stars: ['e2', 'f3', 'g4'], par: 3, text: 'Shoh istalgan tomonga faqat 1 katak yuradi. Uni asrang — shoh tutilsa, o‘yin tugaydi!' },
  { id: 'pawn', type: 'p', title: 'Piyoda', start: 'e2', stars: ['e4', 'e5', 'e6'], par: 3, text: 'Piyoda oldinga 1 katak yuradi, birinchi yurishida esa 2 katak ham yura oladi. Qiyshiq (diagonal) urib oladi.' },
]

/** `goal: 'mate'` = any checkmating move wins; otherwise play `line` (your moves, then the
 * opponent's replies, alternating). */
export const SPECIAL_LESSONS = [
  { id: 'castle', icon: 'k', title: 'Rokirovka', fen: '4k3/8/8/8/8/8/8/4K2R w K - 0 1', line: ['O-O'], text: 'Shohni xavfsiz joyga olib qo‘ying: shohni ruh tomon 2 katak suring (e1 → g1). Ruh shohning ustidan sakrab o‘tadi.' },
  { id: 'promote', icon: 'q', title: 'Piyodaning aylanishi', fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', line: ['a8=Q+'], text: 'Oxirgi qatorga yetgan piyoda farzinga aylanadi! Piyodani a8 ga yuring.' },
  { id: 'enpassant', icon: 'p', title: 'O‘tib ketayotgan piyodani olish', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', line: ['exd6'], text: 'Qora piyoda hozirgina 2 katak yurib, yoningizdan o‘tib ketdi. Uni xuddi 1 katak yurgandek urib oling: e5 → d6.' },
]

export const TACTIC_LESSONS = [
  { id: 'mate1', icon: 'r', title: 'Oxirgi qatorda mat', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', goal: 'mate', line: ['Ra8#'], text: 'Qora shoh o‘z piyodalari orqasida qamalib qolgan. 1 yurishda mat qiling!' },
  { id: 'mate2', icon: 'q', title: 'Farzin bilan mat', fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', goal: 'mate', line: ['Qh8#'], text: 'Shohingiz yordam beryapti. Farzin bilan 1 yurishda mat qiling.' },
  { id: 'mate3', icon: 'n', title: 'Ot bilan «bo‘g‘ib» mat', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', line: ['Nf7#'], text: 'Qora shohning qochadigan joyi yo‘q — o‘z donalari to‘sib turibdi. Ot bilan mat qiling.' },
  { id: 'mate4', icon: 'q', title: 'Bolalar mati', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', goal: 'mate', line: ['Qxf7#'], text: 'f7 katagini faqat shoh himoya qilyapti. Farzin va fil birgalikda hujum qilsa…' },
  { id: 'fork', icon: 'n', title: 'Vilka (ikki tomonlama hujum)', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', line: ['Nc7+', 'Ke7', 'Nxa8'], text: 'Ot bir vaqtda ikki donaga hujum qilsin: shohga shax bering va ruhni ham urishga tayyorlaning.' },
  { id: 'skewer', icon: 'r', title: 'Sanchish', fen: '8/8/q3k3/8/8/8/8/4K2R w - - 0 1', line: ['Rh6+', 'Kd5', 'Rxa6'], text: 'Shoh va farzin bir qatorda. Shohga shax bering — u qochadi, orqasidagi farzin esa ochilib qoladi.' },
  { id: 'pin', icon: 'b', title: 'Bog‘lash', fen: '4k3/8/4n3/8/3P4/8/8/4R1K1 w - - 0 1', line: ['d5', 'Kf7', 'dxe6+'], text: 'Qora ot shohni to‘sib turibdi va qimirlay olmaydi (bog‘langan). Unga piyoda bilan hujum qiling!' },
]

export const TIPS = [
  { emoji: '🎯', title: 'Markazni egallang', text: 'Birinchi yurishlarda e4, d4 (yoki e5, d5) piyodalarini suring. Markazdagi donalar ko‘proq katakni nazorat qiladi.' },
  { emoji: '🐴', title: 'Donalarni tez chiqaring', text: 'Avval otlar va fillarni chiqaring. Bir donani ketma-ket ko‘p yurmang.' },
  { emoji: '🏰', title: 'Rokirovka qiling', text: 'Birinchi 10 yurish ichida rokirovka qiling — shoh xavfsiz bo‘ladi, ruh esa o‘yinga qo‘shiladi.' },
  { emoji: '👑', title: 'Farzinni erta chiqarmang', text: 'Erta chiqqan farzinni raqib donalari quvlab, vaqtingizni oladi.' },
  { emoji: '👀', title: 'Har yurishdan oldin 3 savol', text: 'Raqib nima qilmoqchi? Shax bormi? Urib olish bormi? Tahdid bormi? — avval shularni tekshiring.' },
  { emoji: '⚖️', title: 'Donalar qiymati', text: 'Piyoda — 1, Ot va Fil — 3, Ruh — 5, Farzin — 9. Arzon donani qimmatiga almashtirmang.' },
  { emoji: '🧲', title: 'Hiyla yo‘llarini qidiring', text: 'Vilka, bog‘lash, sanchish — har bir pozitsiyada shu imkoniyatlar bormi, qarab chiqing.' },
  { emoji: '🏁', title: 'Endshpil: shohni faollashtiring', text: 'Donalar kamayganda shoh kuchli donaga aylanadi — uni markazga olib chiqing.' },
]

export const SECTIONS = [
  { id: 'pieces', title: 'Donalar qanday yuradi', subtitle: 'Yulduzlarni yig‘ib, har bir donani o‘rganing', lessons: PIECE_LESSONS.map((l) => ({ ...l, kind: 'stars' })) },
  { id: 'special', title: 'Maxsus yurishlar', subtitle: 'Rokirovka, aylanish va boshqalar', lessons: SPECIAL_LESSONS.map((l) => ({ ...l, kind: 'puzzle' })) },
  { id: 'tactics', title: 'Hiyla yo‘llari', subtitle: 'Mat, vilka, sanchish, bog‘lash', lessons: TACTIC_LESSONS.map((l) => ({ ...l, kind: 'puzzle' })) },
]
