import VisitSchedulerService from '.'
import { HmppsAuthClient, RestClientBuilder, VisitSchedulerApiClient } from '../../data'
import { ScheduledVisit } from '../../data/api/visitSchedulerApi/client'

jest.mock('../../data')

describe('VisitSchedulerService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<VisitSchedulerApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<VisitSchedulerApiClient>>
  let service: VisitSchedulerService

  const visit: ScheduledVisit = {
    startTimestamp: '2030-01-10T10:00:00',
    endTimestamp: '2030-01-10T11:00:00',
    visitStatus: 'BOOKED',
    visitType: 'SOCIAL',
    visitors: [{ nomisPersonId: 1234 }],
  }

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new VisitSchedulerApiClient(null) as jest.Mocked<VisitSchedulerApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('system-token')
    service = new VisitSchedulerService(auth, factory)
  })

  it('selects the earliest booked visit regardless of response order', async () => {
    client.getFutureVisits.mockResolvedValue([
      { ...visit, startTimestamp: '2030-02-01T10:00:00' },
      { ...visit, startTimestamp: '2030-01-01T10:00:00', visitStatus: 'CANCELLED' },
      visit,
    ])

    await expect(service.getNextVisit('A1234BC')).resolves.toEqual(visit)
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.getFutureVisits).toHaveBeenCalledWith('A1234BC')
  })

  it.each([[[]], [[{ ...visit, visitStatus: 'CANCELLED' }]]])(
    'returns null when no booked visits exist',
    async visits => {
      client.getFutureVisits.mockResolvedValue(visits)
      await expect(service.getNextVisit('A1234BC')).resolves.toBeNull()
    },
  )

  it('rejects invalid booked visit timestamps', async () => {
    client.getFutureVisits.mockResolvedValue([{ ...visit, startTimestamp: 'invalid' }])
    await expect(service.getNextVisit('A1234BC')).rejects.toThrow('Invalid visit start timestamp')
  })

  it('propagates scheduler errors', async () => {
    client.getFutureVisits.mockRejectedValue(new Error('Scheduler unavailable'))
    await expect(service.getNextVisit('A1234BC')).rejects.toThrow('Scheduler unavailable')
  })
})
