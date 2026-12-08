import logger from '../../../logger'
import { HmppsAuthClient, PrisonRegisterApiClient, RestClientBuilder } from '../../data'

export default class PrisonRegisterService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly prisonRegisterApiClientFactory: RestClientBuilder<PrisonRegisterApiClient>,
  ) {}

  async getAgencyDescription(agencyId: string) {
    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.prisonRegisterApiClientFactory(token)

    logger.info(`Fetching agency description for ${agencyId}`)
    const agency = await client.getAgency(agencyId)
    return agency.description || ''
  }
}
