import { addYears, format, parseISO } from 'date-fns'
import { HmppsAuthClient, OfficialVisitsApiClient, RestClientBuilder } from '../../data'
import type { OfficialVisitSummary } from '../../data/api/officialVisitsApi/client'
import { londonVisitDateTime, visitDateTime } from '../../utils/date/visitDateTime'

export default class OfficialVisitsService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly clientFactory: RestClientBuilder<OfficialVisitsApiClient>,
  ) {}

  async getNextVisit(prisonCode: string, prisonerNumber: string, now: Date = new Date()) {
    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.clientFactory(token)
    const currentTime = londonVisitDateTime(now)
    const startDate = currentTime.slice(0, 10)
    const endDate = format(addYears(parseISO(startDate), 1), 'yyyy-MM-dd')
    let nextVisit: OfficialVisitSummary | null = null
    let page = 0
    let totalPages: number

    do {
      // The next page is determined by the response metadata.
      // eslint-disable-next-line no-await-in-loop
      const result = await client.findByCriteria(prisonCode, prisonerNumber, startDate, endDate, page)
      totalPages = result.page.totalPages
      for (const visit of result.content) {
        if (
          visit.prisoner.prisonerNumber === prisonerNumber &&
          visit.prisonCode === prisonCode &&
          visit.visitStatus === 'SCHEDULED'
        ) {
          const start = visitDateTime(`${visit.visitDate}T${visit.startTime}`)
          if (
            start >= currentTime &&
            (!nextVisit || start < visitDateTime(`${nextVisit.visitDate}T${nextVisit.startTime}`))
          ) {
            nextVisit = visit
          }
        }
      }
      page += 1
    } while (page < totalPages)

    return nextVisit
  }

  async getVisit(prisonCode: string, officialVisitId: number) {
    const token = await this.hmppsAuthClient.getSystemClientToken()
    return this.clientFactory(token).getVisit(prisonCode, officialVisitId)
  }
}
