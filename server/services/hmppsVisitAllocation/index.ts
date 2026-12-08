import logger from '../../../logger'
import { HmppsAuthClient, HmppsVisitAllocationApiClient, RestClientBuilder } from '../../data'
import { formatLogMessage } from '../../utils/utils'

export default class HmppsVisitAllocationService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly clientFactory: RestClientBuilder<HmppsVisitAllocationApiClient>,
  ) {}

  async getVisitBalances(prisonerId: string) {
    logger.info(formatLogMessage(`Fetching visit balances for prisonerId: ${prisonerId}`, prisonerId))
    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.clientFactory(token)

    return client.getPrisonerBalance(prisonerId)
  }
}
