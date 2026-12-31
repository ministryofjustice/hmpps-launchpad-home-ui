import { dataAccess } from '../data'

import AdjudicationsService from './adjudications'
import HmppsVisitAllocationService from './hmppsVisitAllocation'
import IncentivesService from './incentives'
import LaunchpadAuthService from './launchpadAuth'
import LinksService from './links'
import LocationService from './location'
import NomisMappingService from './nomisMapping'
import OfficialVisitsService from './officialVisits'
import PersonalRelationshipsService from './personalRelationships'
import PrisonService from './prison'
import PrisonRegisterService from './prisonRegister'
import PrisonerContactRegistryService from './prisonerContactRegistry'
import PrisonerFinanceService from './prisonerFinance'
import VisitSchedulerService from './visitScheduler'

export type Services = ReturnType<typeof services>

export const services = () => {
  const {
    applicationInfo,
    hmppsAuthClient,
    hmppsVisitAllocationApiClientBuilder,
    adjudicationsApiClientBuilder,
    incentivesApiClientBuilder,
    launchpadAuthClientBuilder,
    locationApiClientBuilder,
    nomisMappingApiClientBuilder,
    officialVisitsApiClientBuilder,
    personalRelationshipsApiClientBuilder,
    prisonApiClientBuilder,
    prisonRegisterApiClientBuilder,
    prisonerContactRegistryApiClientBuilder,
    prisonerFinanceApiClientBuilder,
    visitSchedulerApiClientBuilder,
  } = dataAccess()

  const adjudicationsService = new AdjudicationsService(hmppsAuthClient, adjudicationsApiClientBuilder)
  const hmppsVisitAllocationService = new HmppsVisitAllocationService(
    hmppsAuthClient,
    hmppsVisitAllocationApiClientBuilder,
  )
  const incentivesService = new IncentivesService(hmppsAuthClient, incentivesApiClientBuilder)
  const launchpadAuthService = new LaunchpadAuthService(hmppsAuthClient, launchpadAuthClientBuilder)
  const linksService = new LinksService()
  const locationService = new LocationService(hmppsAuthClient, locationApiClientBuilder)
  const nomisMappingService = new NomisMappingService(hmppsAuthClient, nomisMappingApiClientBuilder)
  const officialVisitsService = new OfficialVisitsService(hmppsAuthClient, officialVisitsApiClientBuilder)
  const prisonService = new PrisonService(hmppsAuthClient, prisonApiClientBuilder)
  const prisonRegisterService = new PrisonRegisterService(hmppsAuthClient, prisonRegisterApiClientBuilder)
  const visitSchedulerService = new VisitSchedulerService(hmppsAuthClient, visitSchedulerApiClientBuilder)
  const personalRelationshipsService = new PersonalRelationshipsService(
    hmppsAuthClient,
    personalRelationshipsApiClientBuilder,
  )
  const prisonerContactRegistryService = new PrisonerContactRegistryService(
    hmppsAuthClient,
    prisonerContactRegistryApiClientBuilder,
  )
  const prisonerFinanceService = new PrisonerFinanceService(hmppsAuthClient, prisonerFinanceApiClientBuilder)

  return {
    applicationInfo,
    adjudicationsService,
    hmppsVisitAllocationService,
    incentivesService,
    launchpadAuthService,
    linksService,
    locationService,
    nomisMappingService,
    officialVisitsService,
    personalRelationshipsService,
    prisonerContactRegistryService,
    prisonerFinanceService,
    prisonService,
    prisonRegisterService,
    visitSchedulerService,
  }
}

export {
  AdjudicationsService,
  HmppsVisitAllocationService,
  IncentivesService,
  LaunchpadAuthService,
  LinksService,
  LocationService,
  NomisMappingService,
  OfficialVisitsService,
  PersonalRelationshipsService,
  PrisonerContactRegistryService,
  PrisonerFinanceService,
  PrisonService,
  PrisonRegisterService,
  VisitSchedulerService,
}
