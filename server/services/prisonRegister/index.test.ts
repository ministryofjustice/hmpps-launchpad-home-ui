import PrisonRegisterService from '.'
import { HmppsAuthClient, PrisonRegisterApiClient, RestClientBuilder } from '../../data'

jest.mock('../../data')

describe('PrisonRegisterService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<PrisonRegisterApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<PrisonRegisterApiClient>>
  let service: PrisonRegisterService

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new PrisonRegisterApiClient(null) as jest.Mocked<PrisonRegisterApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('token')
    service = new PrisonRegisterService(auth, factory)
  })

  it('fetches the description for an agency', async () => {
    client.getAgency.mockResolvedValue({ agencyId: 'MDI', description: 'Moorland' })

    const result = await service.getAgencyDescription('MDI')

    expect(result).toBe('Moorland')
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('token')
    expect(client.getAgency).toHaveBeenCalledTimes(1)
    expect(client.getAgency).toHaveBeenCalledWith('MDI')
  })

  it.each([undefined, null, ''])('keeps a missing description (%s) blank', async description => {
    client.getAgency.mockResolvedValue({ agencyId: 'MDI', description })

    await expect(service.getAgencyDescription('MDI')).resolves.toBe('')
  })

  it('propagates lookup errors', async () => {
    client.getAgency.mockRejectedValue(new Error('Register unavailable'))
    await expect(service.getAgencyDescription('MDI')).rejects.toThrow('Register unavailable')
  })
})
