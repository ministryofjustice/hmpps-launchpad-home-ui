import PrisonerFinanceService from '.'
import { HmppsAuthClient, PrisonerFinanceApiClient, RestClientBuilder } from '../../data'
import { SubAccountReferences } from '../../data/api/prisonerFinanceApi/client'

jest.mock('../../data')

describe('PrisonerFinanceService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<PrisonerFinanceApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<PrisonerFinanceApiClient>>
  let service: PrisonerFinanceService

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new PrisonerFinanceApiClient(null) as jest.Mocked<PrisonerFinanceApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('system-token')
    service = new PrisonerFinanceService(auth, factory)
  })

  it('returns a selected sub-account balance', async () => {
    const balance = { subAccountId: 'spends-id', balanceDateTime: '2026-01-10T12:00:00Z', amount: 1250 }
    client.getSubAccountBalance.mockResolvedValue(balance)
    await expect(service.getSubAccountBalance('A1234BC', SubAccountReferences.SPENDS)).resolves.toEqual(balance)
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.getSubAccountBalance).toHaveBeenCalledWith('A1234BC', 'SPENDS')
  })

  it('propagates an individual API error', async () => {
    client.getSubAccountBalance.mockRejectedValue(new Error('Finance unavailable'))
    await expect(service.getSubAccountBalance('A1234BC', SubAccountReferences.CASH)).rejects.toThrow(
      'Finance unavailable',
    )
  })

  it('propagates authentication failures without calling the API', async () => {
    auth.getSystemClientToken.mockRejectedValue(new Error('Authentication unavailable'))
    await expect(service.getSubAccountBalance('A1234BC', SubAccountReferences.SAVINGS)).rejects.toThrow(
      'Authentication unavailable',
    )
    expect(factory).not.toHaveBeenCalled()
  })
})
