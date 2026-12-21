type Option<T extends string> = { value: T; label: string }

/**
 * A row of mutually exclusive choices. Built from real radio inputs (visually hidden),
 * so arrow keys, focus and screen readers behave like a normal radio group.
 */
export function SegmentedControl<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  hint,
}: {
  name: string
  legend: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  hint?: string
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-zinc-300">{legend}</legend>
      {/* flex-auto: each option is as wide as its label plus an equal share of the spare room,
          so a long label like "Bodyweight" isn't squeezed into the same width as "Timed". */}
      <div className="mt-2 flex gap-1 rounded-xl bg-zinc-900 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex h-11 flex-auto cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold text-zinc-400 transition has-checked:bg-zinc-700 has-checked:text-zinc-100 has-focus-visible:ring-2 has-focus-visible:ring-brand has-disabled:cursor-default`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={disabled}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {hint && <p className="mt-2 text-sm text-zinc-400">{hint}</p>}
    </fieldset>
  )
}
