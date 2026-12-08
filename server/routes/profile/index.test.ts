import * as cheerio from 'cheerio'
import request from 'supertest'
import {
  createMockAdjucationsService,
  createMockHmppsVisitAllocationService,
  createMockIncentivesService,
  createMockPrisonService,
} from '../../services/testutils/mocks'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'
import { balances } from '../../utils/mocks/balance'
import { appWithAllRoutes } from '../testutils/appSetup'

jest.mock('../../utils/featureFlag/featureFlagUtils', () => ({
  isFeatureEnabled: jest.fn(flag => flag === 'visits'),
}))

describe('GET /profile visit balance', () => {
  const prisonService = createMockPrisonService()
  const hmppsVisitAllocationService = createMockHmppsVisitAllocationService()
  const adjudicationsService = createMockAdjucationsService()
  const incentivesService = createMockIncentivesService()
  const audit = jest.spyOn(auditService, 'audit')
  const app = appWithAllRoutes({
    services: { prisonService, hmppsVisitAllocationService, adjudicationsService, incentivesService },
  })

  beforeEach(() => {
    jest.clearAllMocks()
    audit.mockResolvedValue()
    prisonService.getBalances.mockResolvedValue(balances)
    prisonService.getNextVisit.mockResolvedValue(null)
    adjudicationsService.hasAdjudications.mockResolvedValue({ hasAdjudications: false })
    incentivesService.getIncentivesSummaryFor.mockResolvedValue(null)
  })

  it.each([
    [{ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 }, '7'],
    [{ prisonerId: 'sub', voBalance: 0, pvoBalance: 0 }, '0'],
  ])('renders the balance %s as %s', async (balance, expected) => {
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue(balance)

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    const $ = cheerio.load(response.text)
    expect($('[data-test="visits-container"] .card__description[data-hj-suppress]').text().trim()).toBe(expected)
    expect(hmppsVisitAllocationService.getVisitBalances).toHaveBeenCalledWith('sub')
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })

  it('returns an error when the visit allocation lookup fails', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockRejectedValue(new Error('Visit allocation unavailable'))

    const response = await request(app).get('/profile')

    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })
})
