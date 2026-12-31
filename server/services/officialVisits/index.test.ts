import OfficialVisitsService from '.'
import { HmppsAuthClient, OfficialVisitsApiClient, RestClientBuilder } from '../../data'
import type { OfficialVisitSummary } from '../../data/api/officialVisitsApi/client'

jest.mock('../../data')

describe('OfficialVisitsService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<OfficialVisitsApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<OfficialVisitsApiClient>>
  let service: OfficialVisitsService
  const now = new Date('2026-07-01T10:00:00Z')
  const visit: OfficialVisitSummary = {
    officialVisitId: 1,
    prisonCode: 'MDI',
    prisoner: { prisonerNumber: 'A1234BC' },
    visitStatus: 'SCHEDULED',
    visitTypeDescription: 'In person',
    visitDate: '2026-07-01',
    startTime: '12:00',
    endTime: '13:00',
  }

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new OfficialVisitsApiClient(null) as jest.Mocked<OfficialVisitsApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('system-token')
    service = new OfficialVisitsService(auth, factory)
  })

  it('selects the earliest future scheduled visit for the prisoner across all pages', async () => {
    client.findByCriteria
      .mockResolvedValueOnce({
        content: [
          { ...visit, startTime: '10:30' },
          { ...visit, officialVisitId: 2, startTime: '13:00' },
          { ...visit, officialVisitId: 3, prisoner: { prisonerNumber: 'OTHER' } },
        ],
        page: { number: 0, size: 100, totalPages: 2, totalElements: 4 },
      })
      .mockResolvedValueOnce({
        content: [visit, { ...visit, officialVisitId: 4, startTime: '11:30', visitStatus: 'CANCELLED' }],
        page: { number: 1, size: 100, totalPages: 2, totalElements: 4 },
      })
    await expect(service.getNextVisit('MDI', 'A1234BC', now)).resolves.toEqual(visit)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.findByCriteria).toHaveBeenNthCalledWith(1, 'MDI', 'A1234BC', '2026-07-01', '2027-07-01', 0)
    expect(client.findByCriteria).toHaveBeenNthCalledWith(2, 'MDI', 'A1234BC', '2026-07-01', '2027-07-01', 1)
  })

  it('returns null when no visits match', async () => {
    client.findByCriteria.mockResolvedValue({
      content: [],
      page: { number: 0, size: 100, totalPages: 0, totalElements: 0 },
    })
    await expect(service.getNextVisit('MDI', 'A1234BC', now)).resolves.toBeNull()
  })

  it('retrieves details with a system token', async () => {
    const details = { ...visit, prisonerVisited: visit.prisoner }
    client.getVisit.mockResolvedValue(details)
    await expect(service.getVisit('MDI', 1)).resolves.toEqual(details)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.getVisit).toHaveBeenCalledWith('MDI', 1)
  })

  it('propagates upstream errors', async () => {
    client.findByCriteria.mockRejectedValue(new Error('Official visits unavailable'))
    await expect(service.getNextVisit('MDI', 'A1234BC', now)).rejects.toThrow('Official visits unavailable')
  })
})
