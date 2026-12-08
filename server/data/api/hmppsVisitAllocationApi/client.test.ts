import nock from 'nock'
import HmppsVisitAllocationApiClient from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      hmppsVisitAllocation: {
        ...config.apis.hmppsVisitAllocation,
        url: 'http://visit-allocation.test/',
      },
    },
  }
})

describe('HmppsVisitAllocationApiClient', () => {
  const url = 'http://visit-allocation.test'
  const token = 'system-token'
  const client = new HmppsVisitAllocationApiClient(token)

  afterEach(() => nock.cleanAll())

  it('requests a prisoner balance with the system token', async () => {
    const balance = { prisonerId: 'A1234BC', voBalance: 5, pvoBalance: 2 }
    const scope = nock(url)
      .get('/visits/allocation/prisoner/A1234BC/balance')
      .matchHeader('Authorization', value => value === `Bearer ${token}`)
      .reply(200, balance)

    await expect(client.getPrisonerBalance('A1234BC')).resolves.toEqual(balance)
    expect(scope.isDone()).toBe(true)
  })

  it('encodes special characters in the prisoner ID', async () => {
    const balance = { prisonerId: 'A1234BC/test', voBalance: 5, pvoBalance: 2 }
    const scope = nock(url)
      .get(path => path === '/visits/allocation/prisoner/A1234BC%2Ftest/balance')
      .reply(200, balance)

    await expect(client.getPrisonerBalance(balance.prisonerId)).resolves.toEqual(balance)
    expect(scope.isDone()).toBe(true)
  })

  it('propagates API errors', async () => {
    nock(url).get('/visits/allocation/prisoner/AA123456/balance').reply(403)

    await expect(client.getPrisonerBalance('AA123456')).rejects.toMatchObject({ status: 403 })
  })
})
