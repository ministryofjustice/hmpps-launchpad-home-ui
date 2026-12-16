import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export interface ContactName {
  id: number
  firstName: string
  lastName: string
  dateOfBirth?: string
}

export interface ContactSearchResponse {
  content: ContactName[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export default class PersonalRelationshipsApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.personalRelationships,
      url: config.apis.personalRelationships.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('personalRelationshipsApiClient', apiConfig, token)
  }

  async getContact(contactId: number): Promise<ContactSearchResponse> {
    const searchType = 'EXACT'
    return this.restClient.get<ContactSearchResponse>({
      path: '/contact/search',
      query: { contactId, searchType },
    })
  }
}
