import logger from '../../../logger'
import { HmppsAuthClient, RestClientBuilder, VisitSchedulerApiClient } from '../../data'
import { formatLogMessage } from '../../utils/utils'

export default class VisitSchedulerService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly clientFactory: RestClientBuilder<VisitSchedulerApiClient>,
  ) {}

  async getNextVisit(prisonerId: string) {
    logger.info(formatLogMessage('Fetching future visits', prisonerId))
    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.clientFactory(token)
    const visits = await client.getFutureVisits(prisonerId)
    let nextVisit: (typeof visits)[number] | null = null
    let earliest = Infinity

    for (const visit of visits) {
      if (visit.visitStatus === 'BOOKED') {
        const start = Date.parse(visit.startTimestamp)
        if (Number.isNaN(start)) throw new Error('Invalid visit start timestamp from Visit Scheduler')
        if (start < earliest) {
          earliest = start
          nextVisit = visit
        }
      }
    }

    return nextVisit
  }
}
