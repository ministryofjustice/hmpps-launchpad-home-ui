import logger from '../../../logger'
import { HmppsAuthClient, PersonalRelationshipsApiClient, RestClientBuilder } from '../../data'

type VisitorName = { firstName: string; lastName: string }

export default class PersonalRelationshipsService {
  constructor(
    private readonly hmppsAuthClient: HmppsAuthClient,
    private readonly clientFactory: RestClientBuilder<PersonalRelationshipsApiClient>,
  ) {}

  async getContactNames(contactIds: number[]) {
    const uniqueIds = [...new Set(contactIds)]
    if (uniqueIds.length === 0) return new Map<number, VisitorName>()

    const token = await this.hmppsAuthClient.getSystemClientToken()
    const client = this.clientFactory(token)

    logger.info(`Fetching names for ${uniqueIds.length} visit contact(s)`)
    const searchResults = await Promise.all(uniqueIds.map(contactId => client.getContact(contactId)))
    return new Map(
      uniqueIds.flatMap((contactId, index) => {
        const contact = searchResults[index].content[0]
        if (!contact) return []
        const { firstName, lastName } = contact
        return [[contactId, { firstName, lastName }] as const]
      }),
    )
  }
}
