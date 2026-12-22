import config, { ApiConfig } from '../../../config'
import RestClient from '../../restClient'

export const SubAccountReferences = {
  SPENDS: 'SPENDS',
  CASH: 'CASH',
  SAVINGS: 'SAVINGS',
} as const

export type SubAccountReference = (typeof SubAccountReferences)[keyof typeof SubAccountReferences]

export interface SubAccountBalance {
  subAccountId: string
  balanceDateTime: string
  amount: number
}

export default class PrisonerFinanceApiClient {
  public restClient: RestClient

  constructor(token: string) {
    const apiConfig: ApiConfig = {
      ...config.apis.prisonerFinance,
      url: config.apis.prisonerFinance.url.replace(/\/+$/, ''),
    }
    this.restClient = new RestClient('prisonerFinanceApiClient', apiConfig, token)
  }

  async getSubAccountBalance(prisonerId: string, subAccountReference: SubAccountReference): Promise<SubAccountBalance> {
    return this.restClient.get({
      path: `/accounts/${encodeURIComponent(prisonerId)}/money/balance/${subAccountReference}`,
    })
  }
}
