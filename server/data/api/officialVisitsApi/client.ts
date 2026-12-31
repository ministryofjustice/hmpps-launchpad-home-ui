import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export interface OfficialVisitSummary {
  officialVisitId: number
  prisonCode: string
  prisoner: { prisonerNumber: string }
  visitStatus: string
  visitTypeDescription: string
  visitDate: string
  startTime: string
  endTime: string
}

export interface OfficialVisitDetails {
  officialVisitId: number
  prisonCode: string
  prisonerVisited?: { prisonerNumber: string } | null
  visitStatus: string
  visitTypeDescription: string
  visitDate: string
  startTime: string
  endTime: string
  officialVisitors?: { firstName?: string | null; lastName?: string | null }[] | null
}

export interface OfficialVisitSearchResponse {
  content: OfficialVisitSummary[]
  page: { number: number; size: number; totalPages: number; totalElements: number }
}

export default class OfficialVisitsApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.officialVisits,
      url: config.apis.officialVisits.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('officialVisitsApiClient', apiConfig, token)
  }

  async findByCriteria(prisonCode: string, prisonerNumber: string, startDate: string, endDate: string, page: number) {
    return this.restClient.post<OfficialVisitSearchResponse>({
      path: `/official-visit/prison/${encodeURIComponent(prisonCode)}/find-by-criteria`,
      query: { page, size: 100 },
      data: {
        searchTerm: prisonerNumber,
        prisonerNumbers: [prisonerNumber],
        startDate,
        endDate,
        visitStatuses: ['SCHEDULED'],
      },
    })
  }

  async getVisit(prisonCode: string, officialVisitId: number) {
    return this.restClient.get<OfficialVisitDetails>({
      path: `/official-visit/prison/${encodeURIComponent(prisonCode)}/id/${officialVisitId}`,
    })
  }
}
