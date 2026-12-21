// Shared Tailwind classes, so every form looks the same.
// text-base (16px) matters: iOS Safari zooms the page when focusing smaller inputs.
export const inputClass =
  'h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-base outline-none placeholder:text-zinc-500 focus:border-brand focus:ring-1 focus:ring-brand disabled:opacity-60'

export const primaryButtonClass =
  'h-12 rounded-xl bg-brand px-5 font-semibold text-white transition active:scale-[0.98] disabled:opacity-40'

export const secondaryButtonClass =
  'h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40'

export const errorBoxClass = 'rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300'
