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

  it('fetches each distinct agency once and keeps missing descriptions blank', async () => {
    client.getAgency.mockImplementation(async id => (id === 'MDI' ? { agencyId: id, description: 'Moorland' } : null))

    const result = await service.getAgencyDescriptions(['MDI', 'MDI', 'UNKNOWN', '', undefined], 'prisoner', 'current')

    expect(result).toEqual(
      new Map([
        ['MDI', 'Moorland'],
        ['UNKNOWN', ''],
      ]),
    )
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('token')
    expect(client.getAgency).toHaveBeenCalledTimes(2)
    expect(client.getAgency).toHaveBeenCalledWith('MDI', 'prisoner', 'current')
    expect(client.getAgency).toHaveBeenCalledWith('UNKNOWN', 'prisoner', 'current')
  })

  it('does not contact the register for an empty list', async () => {
    await expect(service.getAgencyDescriptions([], 'prisoner', 'current')).resolves.toEqual(new Map())
    expect(auth.getSystemClientToken).not.toHaveBeenCalled()
    expect(factory).not.toHaveBeenCalled()
  })

  it('propagates lookup errors', async () => {
    client.getAgency.mockRejectedValue(new Error('Register unavailable'))
    await expect(service.getAgencyDescriptions(['MDI'], 'prisoner', 'current')).rejects.toThrow('Register unavailable')
  })
})
