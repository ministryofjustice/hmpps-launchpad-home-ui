import PersonalRelationshipsService from '.'
import { HmppsAuthClient, PersonalRelationshipsApiClient, RestClientBuilder } from '../../data'

jest.mock('../../data')

describe('PersonalRelationshipsService', () => {
  let auth: jest.Mocked<HmppsAuthClient>
  let client: jest.Mocked<PersonalRelationshipsApiClient>
  let factory: jest.MockedFunction<RestClientBuilder<PersonalRelationshipsApiClient>>
  let service: PersonalRelationshipsService

  beforeEach(() => {
    auth = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>
    client = new PersonalRelationshipsApiClient(null) as jest.Mocked<PersonalRelationshipsApiClient>
    factory = jest.fn().mockReturnValue(client)
    auth.getSystemClientToken.mockResolvedValue('system-token')
    service = new PersonalRelationshipsService(auth, factory)
  })

  it('fetches names for each unique contact and maps them by ID', async () => {
    client.getContact.mockImplementation(async contactId => ({
      content: [{ id: contactId, firstName: contactId === 1234 ? 'John' : 'Jane', lastName: 'Smith' }],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    }))

    await expect(service.getContactNames([1234, 5678, 1234])).resolves.toEqual(
      new Map([
        [1234, { firstName: 'John', lastName: 'Smith' }],
        [5678, { firstName: 'Jane', lastName: 'Smith' }],
      ]),
    )
    expect(auth.getSystemClientToken).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith('system-token')
    expect(client.getContact).toHaveBeenCalledTimes(2)
    expect(client.getContact).toHaveBeenCalledWith(1234)
    expect(client.getContact).toHaveBeenCalledWith(5678)
  })

  it('does not request a token for an empty contact list', async () => {
    await expect(service.getContactNames([])).resolves.toEqual(new Map())
    expect(auth.getSystemClientToken).not.toHaveBeenCalled()
    expect(factory).not.toHaveBeenCalled()
  })

  it('omits contacts when a search has no results', async () => {
    client.getContact.mockResolvedValue({
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    })

    await expect(service.getContactNames([1234])).resolves.toEqual(new Map())
  })

  it('propagates lookup errors', async () => {
    client.getContact.mockRejectedValue(new Error('Personal Relationships unavailable'))
    await expect(service.getContactNames([1234])).rejects.toThrow('Personal Relationships unavailable')
  })
})
