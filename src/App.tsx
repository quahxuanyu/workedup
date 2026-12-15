function App() {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div>
        <p className="text-sm font-medium tracking-wide text-brand uppercase">WorkedUp</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">Plan it. Tick it.</h1>
        <p className="mt-3 text-zinc-400">
          Build custom routines, tick off sets live at the gym, and keep every workout in your
          history.
        </p>
      </div>

      <button
        type="button"
        className="h-12 rounded-xl bg-brand font-semibold text-white transition active:scale-[0.98]"
      >
        Coming soon
      </button>
    </main>
  )
}

export default App
