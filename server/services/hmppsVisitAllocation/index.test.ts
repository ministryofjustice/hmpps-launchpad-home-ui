import HmppsVisitAllocationService from '.'
import { HmppsAuthClient, HmppsVisitAllocationApiClient, RestClientBuilder } from '../../data'

jest.mock('../../data')

describe('HmppsVisitAllocationService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<HmppsVisitAllocationApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<HmppsVisitAllocationApiClient>>
  let service: HmppsVisitAllocationService

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new HmppsVisitAllocationApiClient(null) as jest.Mocked<HmppsVisitAllocationApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('system-token')
    service = new HmppsVisitAllocationService(auth, factory)
  })

  it('fetches the prisoner balance with a system token', async () => {
    const balance = { prisonerId: 'AA123456', voBalance: 5, pvoBalance: 2 }
    client.getPrisonerBalance.mockResolvedValue(balance)

    await expect(service.getVisitBalances('AA123456')).resolves.toEqual(balance)
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.getPrisonerBalance).toHaveBeenCalledWith('AA123456')
  })

  it('propagates API errors', async () => {
    const error = new Error('Visit allocation unavailable')
    client.getPrisonerBalance.mockRejectedValue(error)

    await expect(service.getVisitBalances('AA123456')).rejects.toThrow('Visit allocation unavailable')
  })

  it('propagates token errors', async () => {
    auth.getSystemClientToken.mockRejectedValue(new Error('Authentication unavailable'))

    await expect(service.getVisitBalances('AA123456')).rejects.toThrow('Authentication unavailable')
    expect(factory).not.toHaveBeenCalled()
  })
})
