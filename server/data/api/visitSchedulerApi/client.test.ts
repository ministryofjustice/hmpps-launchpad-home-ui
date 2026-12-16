import nock from 'nock'
import VisitSchedulerApiClient from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      visitScheduler: {
        ...config.apis.visitScheduler,
        url: 'http://visit-scheduler.test/',
      },
    },
  }
})

describe('VisitSchedulerApiClient', () => {
  const url = 'http://visit-scheduler.test'
  const token = 'system-token'
  const client = new VisitSchedulerApiClient(token)

  afterEach(() => nock.cleanAll())

  it('requests future visits for the prisoner using the system token', async () => {
    const visits = [
      {
        startTimestamp: '2030-01-10T10:00:00',
        endTimestamp: '2030-01-10T11:00:00',
        visitStatus: 'BOOKED',
        visitType: 'SOCIAL',
        visitors: [{ nomisPersonId: 1234 }],
      },
    ]
    const scope = nock(url)
      .get('/visits/search/future/A1234BC')
      .matchHeader('Authorization', value => value === `Bearer ${token}`)
      .reply(200, visits)

    await expect(client.getFutureVisits('A1234BC')).resolves.toEqual(visits)
    expect(scope.isDone()).toBe(true)
  })

  it('encodes the prisoner ID in the request path', async () => {
    const scope = nock(url)
      .get(path => path === '/visits/search/future/A1234BC')
      .reply(200, [])

    await expect(client.getFutureVisits('A1234BC')).resolves.toEqual([])
    expect(scope.isDone()).toBe(true)
  })

  it('propagates API errors', async () => {
    nock(url).get('/visits/search/future/A1234BC').reply(403)

    await expect(client.getFutureVisits('A1234BC')).rejects.toMatchObject({ status: 403 })
  })
})
