import { dataAccess } from '../data'

import AdjudicationsService from './adjudications'
import HmppsVisitAllocationService from './hmppsVisitAllocation'
import IncentivesService from './incentives'
import LaunchpadAuthService from './launchpadAuth'
import LinksService from './links'
import LocationService from './location'
import NomisMappingService from './nomisMapping'
import PrisonService from './prison'
import PrisonRegisterService from './prisonRegister'
import PrisonerContactRegistryService from './prisonerContactRegistry'
import PrisonerFinanceService from './prisonerFinance'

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
    prisonApiClientBuilder,
    prisonRegisterApiClientBuilder,
    prisonerContactRegistryApiClientBuilder,
    prisonerFinanceApiClientBuilder,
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
    prisonerContactRegistryService,
    prisonerFinanceService,
    prisonService,
    prisonRegisterService,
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
  PrisonerContactRegistryService,
  PrisonerFinanceService,
  PrisonService,
  PrisonRegisterService,
}
