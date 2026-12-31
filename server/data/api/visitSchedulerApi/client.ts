import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export interface ScheduledVisit {
  startTimestamp: string
  endTimestamp: string
  visitStatus: string
  visitType: string
  visitors?: { nomisPersonId: number }[] | null
}

export default class VisitSchedulerApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.visitScheduler,
      url: config.apis.visitScheduler.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('visitSchedulerApiClient', apiConfig, token)
  }

  async getFutureVisits(prisonerId: string): Promise<ScheduledVisit[]> {
    return this.restClient.get({ path: `/visits/search/future/${encodeURIComponent(prisonerId)}` })
  }
}
