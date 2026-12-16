import { dataAccess } from '../data'

import AdjudicationsService from './adjudications'
import HmppsVisitAllocationService from './hmppsVisitAllocation'
import IncentivesService from './incentives'
import LaunchpadAuthService from './launchpadAuth'
import LinksService from './links'
import LocationService from './location'
import NomisMappingService from './nomisMapping'
import PersonalRelationshipsService from './personalRelationships'
import PrisonService from './prison'
import PrisonRegisterService from './prisonRegister'
import PrisonerContactRegistryService from './prisonerContactRegistry'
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
    personalRelationshipsApiClientBuilder,
    prisonApiClientBuilder,
    prisonRegisterApiClientBuilder,
    prisonerContactRegistryApiClientBuilder,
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

  return {
    applicationInfo,
    adjudicationsService,
    hmppsVisitAllocationService,
    incentivesService,
    launchpadAuthService,
    linksService,
    locationService,
    nomisMappingService,
    personalRelationshipsService,
    prisonerContactRegistryService,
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
  PersonalRelationshipsService,
  PrisonerContactRegistryService,
  PrisonService,
  PrisonRegisterService,
  VisitSchedulerService,
}
