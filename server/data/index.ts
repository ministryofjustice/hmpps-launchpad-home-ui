import AdjudicationsApiClient from './api/adjudicationsApi/client'
import HmppsAuthClient from './api/hmppsAuth/client'
import HmppsVisitAllocationApiClient from './api/hmppsVisitAllocationApi/client'
import IncentivesApiClient from './api/incentivesApi/client'
import LaunchpadAuthClient from './api/launchpadAuth/client'
import LocationApiClient from './api/locationApi/client'
import NomisMappingApiClient from './api/nomisMappingApi/client'
import OfficialVisitsApiClient from './api/officialVisitsApi/client'
import PersonalRelationshipsApiClient from './api/personalRelationshipsApi/client'
import PrisonApiClient from './api/prisonApi/client'
import PrisonRegisterApiClient from './api/prisonRegisterApi/client'
import PrisonerContactRegistryApiClient from './api/prisonerContactRegistryApi/client'
import PrisonerFinanceApiClient from './api/prisonerFinanceApi/client'
import VisitSchedulerApiClient from './api/visitSchedulerApi/client'
import applicationInfoSupplier from '../applicationInfo'

import { createRedisClient } from './redisClient'
import TokenStore from './tokenStore'

export type RestClientBuilder<T> = (token: string) => T

export const dataAccess = () => ({
  applicationInfo: applicationInfoSupplier(),
  hmppsAuthClient: new HmppsAuthClient(new TokenStore(createRedisClient())),
  prisonApiClientBuilder: ((token: string) => new PrisonApiClient(token)) as RestClientBuilder<PrisonApiClient>,
  prisonRegisterApiClientBuilder: ((token: string) =>
    new PrisonRegisterApiClient(token)) as RestClientBuilder<PrisonRegisterApiClient>,
  hmppsVisitAllocationApiClientBuilder: ((token: string) =>
    new HmppsVisitAllocationApiClient(token)) as RestClientBuilder<HmppsVisitAllocationApiClient>,
  incentivesApiClientBuilder: ((token: string) =>
    new IncentivesApiClient(token)) as RestClientBuilder<IncentivesApiClient>,
  adjudicationsApiClientBuilder: ((token: string) =>
    new AdjudicationsApiClient(token)) as RestClientBuilder<AdjudicationsApiClient>,
  prisonerContactRegistryApiClientBuilder: ((token: string) =>
    new PrisonerContactRegistryApiClient(token)) as RestClientBuilder<PrisonerContactRegistryApiClient>,
  prisonerFinanceApiClientBuilder: ((token: string) =>
    new PrisonerFinanceApiClient(token)) as RestClientBuilder<PrisonerFinanceApiClient>,
  visitSchedulerApiClientBuilder: ((token: string) =>
    new VisitSchedulerApiClient(token)) as RestClientBuilder<VisitSchedulerApiClient>,
  launchpadAuthClientBuilder: ((token: string) =>
    new LaunchpadAuthClient(token)) as RestClientBuilder<LaunchpadAuthClient>,
  locationApiClientBuilder: ((token: string) => new LocationApiClient(token)) as RestClientBuilder<LocationApiClient>,
  nomisMappingApiClientBuilder: ((token: string) =>
    new NomisMappingApiClient(token)) as RestClientBuilder<NomisMappingApiClient>,
  officialVisitsApiClientBuilder: ((token: string) =>
    new OfficialVisitsApiClient(token)) as RestClientBuilder<OfficialVisitsApiClient>,
  personalRelationshipsApiClientBuilder: ((token: string) =>
    new PersonalRelationshipsApiClient(token)) as RestClientBuilder<PersonalRelationshipsApiClient>,
})

export type DataAccess = ReturnType<typeof dataAccess>

export {
  AdjudicationsApiClient,
  HmppsAuthClient,
  HmppsVisitAllocationApiClient,
  IncentivesApiClient,
  LaunchpadAuthClient,
  LocationApiClient,
  NomisMappingApiClient,
  OfficialVisitsApiClient,
  PersonalRelationshipsApiClient,
  PrisonApiClient,
  PrisonRegisterApiClient,
  PrisonerContactRegistryApiClient,
  PrisonerFinanceApiClient,
  VisitSchedulerApiClient,
}
