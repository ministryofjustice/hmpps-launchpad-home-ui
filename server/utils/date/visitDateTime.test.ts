import { londonVisitDateTime, visitDateTime } from './visitDateTime'

describe('visit date and time', () => {
  it('uses London local time for the current time in summer and winter', () => {
    expect(londonVisitDateTime(new Date('2026-07-01T10:00:00Z'))).toBe('2026-07-01T11:00:00')
    expect(londonVisitDateTime(new Date('2026-01-01T10:00:00Z'))).toBe('2026-01-01T10:00:00')
  })

  it('normalises offset and local timestamps for comparison', () => {
    expect(visitDateTime('2026-07-01T10:30:00Z')).toBe('2026-07-01T11:30:00')
    expect(visitDateTime('2026-07-01T11:30')).toBe('2026-07-01T11:30:00')
    expect(visitDateTime('2026-07-01T11:30:00.123')).toBe('2026-07-01T11:30:00')
  })

  it('rejects invalid timestamps', () => {
    expect(() => visitDateTime('invalid')).toThrow('Invalid visit timestamp')
  })
})
