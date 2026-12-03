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

  async getAgency(agencyId: string, prisonerId: string, currentAgencyId: string): Promise<AgencyDetails | null> {
    try {
      return await this.restClient.get(
        { path: `/api/agencies/${encodeURIComponent(agencyId)}` },
        prisonerId,
        currentAgencyId,
      )
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'status' in error && error.status === 404) {
        return null
      }
      throw error
    }
  }
}
