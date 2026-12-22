import {
  AdjudicationsService,
  HmppsVisitAllocationService,
  IncentivesService,
  LaunchpadAuthService,
  LinksService,
  LocationService,
  NomisMappingService,
  PrisonService,
  PrisonRegisterService,
  PrisonerContactRegistryService,
  PrisonerFinanceService,
} from '..'

jest.mock('..')

export const createMockAdjucationsService = () =>
  new AdjudicationsService(null, null) as jest.Mocked<AdjudicationsService>

export const createMockHmppsVisitAllocationService = () =>
  new HmppsVisitAllocationService(null, null) as jest.Mocked<HmppsVisitAllocationService>

export const createMockLinksService = () => new LinksService() as jest.Mocked<LinksService>

export const createMockLocationService = () => new LocationService(null, null) as jest.Mocked<LocationService>

export const createMockIncentivesService = () => new IncentivesService(null, null) as jest.Mocked<IncentivesService>

export const createMockNomisMappingService = () =>
  new NomisMappingService(null, null) as jest.Mocked<NomisMappingService>

export const createMockPrisonService = () => new PrisonService(null, null) as jest.Mocked<PrisonService>

export const createMockPrisonRegisterService = () =>
  new PrisonRegisterService(null, null) as jest.Mocked<PrisonRegisterService>

export const createMockPrisonerContactRegistryService = () =>
  new PrisonerContactRegistryService(null, null) as jest.Mocked<PrisonerContactRegistryService>

export const createMockPrisonerFinanceService = () =>
  new PrisonerFinanceService(null, null) as jest.Mocked<PrisonerFinanceService>

export const createMockLaunchpadAuthService = () =>
  new LaunchpadAuthService(null, null) as jest.Mocked<LaunchpadAuthService>
