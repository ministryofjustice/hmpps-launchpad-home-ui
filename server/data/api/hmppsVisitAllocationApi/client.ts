import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export interface VisitAllocationBalance {
  prisonerId: string
  voBalance: number
  pvoBalance: number
}

export default class HmppsVisitAllocationApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.hmppsVisitAllocation,
      url: config.apis.hmppsVisitAllocation.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('hmppsVisitAllocationApiClient', apiConfig, token)
  }

  async getPrisonerBalance(prisonerId: string): Promise<VisitAllocationBalance> {
    return this.restClient.get({ path: `/visits/allocation/prisoner/${encodeURIComponent(prisonerId)}/balance` })
  }
}
