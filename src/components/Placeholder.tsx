/** Stand-in for a page section that hasn't been built yet. */
export function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-8 rounded-2xl border border-dashed border-zinc-800 px-6 py-12 text-center text-zinc-400">
      {children}
    </div>
  )
}
