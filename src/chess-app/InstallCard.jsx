import { useInstall } from './install'

/** Offer to install the chess app on the home screen. */
export function InstallCard() {
  const { state, install } = useInstall()
  if (state === 'installed' || state === 'none') return null
  return (
    <div className="mt-4 flex items-center gap-3 rounded-[18px] border border-[#f5b82e]/25 bg-[#f5b82e]/[0.08] p-4">
      <div className="text-[26px]" aria-hidden="true">
        📲
      </div>
      <div className="min-w-0 flex-1 text-[13px] text-[#c9cee0]">
        <b className="block text-[14px] text-white">Ilova sifatida o‘rnating</b>
        {state === 'ios' ? 'Safari’da “Ulashish” ⬆️ → “Bosh ekranga qo‘shish” ni bosing.' : 'Telefon ekraningizdan bir bosishda oching.'}
      </div>
      {state === 'prompt' && (
        <button type="button" onClick={install} className="h-10 shrink-0 rounded-[12px] bg-[#f5b82e] px-4 text-[14px] font-bold text-[#17130a]">
          O‘rnatish
        </button>
      )}
    </div>
  )
}
