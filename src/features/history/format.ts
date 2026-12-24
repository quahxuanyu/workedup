/** "Tue, 22 Dec", with the year added when it isn't this year. Uses the phone's language. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  const thisYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: thisYear ? undefined : 'numeric',
  })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** "52 min" or "1 h 4 min". */
export function formatDuration(startIso: string, endIso: string): string {
  const minutes = Math.floor((Date.parse(endIso) - Date.parse(startIso)) / 60_000)
  if (minutes < 1) return 'Under 1 min'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${minutes} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}
