import { HmppsAuthClient, PrisonerFinanceApiClient, RestClientBuilder } from '../../data'
import type { SubAccountReference } from '../../data/api/prisonerFinanceApi/client'

export default class PrisonerFinanceService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly clientFactory: RestClientBuilder<PrisonerFinanceApiClient>,
  ) {}

  async getSubAccountBalance(prisonerId: string, subAccountReference: SubAccountReference) {
    const token = await this.hmppsAuthClient.getSystemClientToken()
    return this.clientFactory(token).getSubAccountBalance(prisonerId, subAccountReference)
  }
}
