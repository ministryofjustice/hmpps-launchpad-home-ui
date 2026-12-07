import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export interface AgencyDetails {
  agencyId: string
  description?: string | null
}

export default class PrisonRegisterApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.prisonRegister,
      url: config.apis.prisonRegister.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('prisonRegisterApiClient', apiConfig, token)
  }

  async getAgency(agencyId: string): Promise<AgencyDetails> {
    return this.restClient.get({ path: `/api/agencies/${encodeURIComponent(agencyId)}` })
  }
}
