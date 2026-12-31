import nock from 'nock'
import PersonalRelationshipsApiClient from './client'
import type { ContactSearchResponse } from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      personalRelationships: {
        ...config.apis.personalRelationships,
        url: 'http://personal-relationships.test/',
      },
    },
  }
})

describe('PersonalRelationshipsApiClient', () => {
  const url = 'http://personal-relationships.test'
  const token = 'system-token'
  const client = new PersonalRelationshipsApiClient(token)

  afterEach(() => nock.cleanAll())

  it('searches for a contact by ID using the system token', async () => {
    const contact = { firstName: 'John', lastName: 'Smith' }
    const response: ContactSearchResponse = {
      content: [{ id: 1234, ...contact, dateOfBirth: '1980-01-01' }],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    }
    const scope = nock(url)
      .get('/contact/search')
      .query({ contactId: '1234', searchType: 'EXACT' })
      .matchHeader('Authorization', value => value === `Bearer ${token}`)
      .reply(200, response)

    await expect(client.getContact(1234)).resolves.toEqual(response)
    expect(scope.isDone()).toBe(true)
  })

  it('returns an empty search result when no contacts match', async () => {
    const response: ContactSearchResponse = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    }
    nock(url).get('/contact/search').query({ contactId: '1234', searchType: 'EXACT' }).reply(200, response)

    await expect(client.getContact(1234)).resolves.toEqual(response)
  })

  it('propagates API errors', async () => {
    nock(url).get('/contact/search').query({ contactId: '1234', searchType: 'EXACT' }).reply(403)

    await expect(client.getContact(1234)).rejects.toMatchObject({ status: 403 })
  })
})
