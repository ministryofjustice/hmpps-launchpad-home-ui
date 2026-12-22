import nock from 'nock'
import PrisonerFinanceApiClient, { SubAccountReferences } from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      prisonerFinance: { ...config.apis.prisonerFinance, url: 'http://prisoner-finance.test/' },
    },
  }
})

describe('PrisonerFinanceApiClient', () => {
  const client = new PrisonerFinanceApiClient('system-token')
  const url = 'http://prisoner-finance.test'
  const balance = {
    subAccountId: '4c4a116d-ec59-45d7-87e3-f6052519894e',
    balanceDateTime: '2026-01-10T12:00:00Z',
    amount: 1250,
  }

  afterEach(() => nock.cleanAll())

  it.each(Object.values(SubAccountReferences))('fetches the %s balance using the system token', async reference => {
    const scope = nock(url)
      .get(`/accounts/A1234BC/money/balance/${reference}`)
      .matchHeader('Authorization', 'Bearer system-token')
      .reply(200, balance)
    await expect(client.getSubAccountBalance('A1234BC', reference)).resolves.toEqual(balance)
    expect(scope.isDone()).toBe(true)
  })

  it('encodes the prisoner ID', async () => {
    const scope = nock(url).get('/accounts/A1234BC%2Ftest/money/balance/SPENDS').reply(200, balance)
    await expect(client.getSubAccountBalance('A1234BC/test', SubAccountReferences.SPENDS)).resolves.toEqual(balance)
    expect(scope.isDone()).toBe(true)
  })

  it.each([401, 403, 404])('propagates API errors with status %i', async status => {
    nock(url).get('/accounts/A1234BC/money/balance/SPENDS').reply(status)
    await expect(client.getSubAccountBalance('A1234BC', SubAccountReferences.SPENDS)).rejects.toMatchObject({ status })
  })
})
