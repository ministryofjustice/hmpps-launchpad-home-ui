import logger from '../../../logger'
import { HmppsAuthClient, PrisonRegisterApiClient, RestClientBuilder } from '../../data'
import { formatLogMessage } from '../../utils/utils'

export default class PrisonRegisterService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly prisonRegisterApiClientFactory: RestClientBuilder<PrisonRegisterApiClient>,
  ) {}

  async getAgencyDescriptions(agencyIds: (string | null | undefined)[], prisonerId: string, currentAgencyId: string) {
    const uniqueIds = [...new Set(agencyIds.filter((id): id is string => Boolean(id)))]
    if (uniqueIds.length === 0) return new Map<string, string>()

    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.prisonRegisterApiClientFactory(token)

    logger.info(formatLogMessage('Fetching agency descriptions', prisonerId, currentAgencyId))
    const agencies = await Promise.all(uniqueIds.map(id => client.getAgency(id, prisonerId, currentAgencyId)))
    return new Map(uniqueIds.map((id, index) => [id, agencies[index]?.description || '']))
  }
}
