import nock from 'nock'
import OfficialVisitsApiClient from './client'
import type { OfficialVisitSearchResponse } from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      officialVisits: { ...config.apis.officialVisits, url: 'http://official-visits.test/' },
    },
  }
})

describe('OfficialVisitsApiClient', () => {
  const client = new OfficialVisitsApiClient('system-token')
  afterEach(() => nock.cleanAll())

  it('searches with dates, prisoner, status and pagination', async () => {
    const response: OfficialVisitSearchResponse = {
      content: [],
      page: { number: 1, size: 100, totalPages: 2, totalElements: 101 },
    }
    const scope = nock('http://official-visits.test')
      .post('/official-visit/prison/MDI/find-by-criteria', {
        searchTerm: 'A1234BC',
        prisonerNumbers: ['A1234BC'],
        startDate: '2026-01-01',
        endDate: '2027-01-01',
        visitStatuses: ['SCHEDULED'],
      })
      .query({ page: 1, size: 100 })
      .matchHeader('Authorization', 'Bearer system-token')
      .reply(200, response)
    await expect(client.findByCriteria('MDI', 'A1234BC', '2026-01-01', '2027-01-01', 1)).resolves.toEqual(response)
    expect(scope.isDone()).toBe(true)
  })

  it('retrieves visit details with an encoded prison code', async () => {
    const response = { officialVisitId: 123, officialVisitors: [{ firstName: 'Jo', lastName: 'Smith' }] }
    const scope = nock('http://official-visits.test')
      .get('/official-visit/prison/MDI%2Ftest/id/123')
      .matchHeader('Authorization', 'Bearer system-token')
      .reply(200, response)
    await expect(client.getVisit('MDI/test', 123)).resolves.toEqual(response)
    expect(scope.isDone()).toBe(true)
  })

  it('propagates search failures', async () => {
    nock('http://official-visits.test').post('/official-visit/prison/MDI/find-by-criteria').query(true).reply(403)
    await expect(client.findByCriteria('MDI', 'A1234BC', '2026-01-01', '2027-01-01', 0)).rejects.toMatchObject({
      status: 403,
    })
  })
})
