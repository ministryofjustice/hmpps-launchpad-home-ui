const londonFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export function londonVisitDateTime(date: Date): string {
  const parts = Object.fromEntries(londonFormatter.formatToParts(date).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`
}

export function visitDateTime(timestamp: string): string {
  if (/(?:Z|[+-]\d\d:\d\d)$/i.test(timestamp)) {
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime())) throw new Error('Invalid visit timestamp')
    return londonVisitDateTime(date)
  }
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(timestamp) || Number.isNaN(Date.parse(timestamp))) {
    throw new Error('Invalid visit timestamp')
  }
  return timestamp.slice(0, 19).padEnd(19, ':00')
}
