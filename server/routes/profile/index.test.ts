import * as cheerio from 'cheerio'
import request from 'supertest'
import {
  createMockAdjucationsService,
  createMockHmppsVisitAllocationService,
  createMockIncentivesService,
  createMockPrisonerFinanceService,
  createMockPrisonService,
} from '../../services/testutils/mocks'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'
import { appWithAllRoutes } from '../testutils/appSetup'

jest.mock('../../utils/featureFlag/featureFlagUtils', () => ({
  isFeatureEnabled: jest.fn(flag => flag === 'visits' || flag === 'transactions'),
}))

describe('GET /profile visit balance', () => {
  const prisonService = createMockPrisonService()
  const hmppsVisitAllocationService = createMockHmppsVisitAllocationService()
  const adjudicationsService = createMockAdjucationsService()
  const incentivesService = createMockIncentivesService()
  const prisonerFinanceService = createMockPrisonerFinanceService()
  const audit = jest.spyOn(auditService, 'audit')
  const app = appWithAllRoutes({
    services: {
      prisonService,
      hmppsVisitAllocationService,
      adjudicationsService,
      incentivesService,
      prisonerFinanceService,
    },
  })

  beforeEach(() => {
    jest.clearAllMocks()
    audit.mockResolvedValue()
    prisonService.getNextVisit.mockResolvedValue(null)
    adjudicationsService.hasAdjudications.mockResolvedValue({ hasAdjudications: false })
    incentivesService.getIncentivesSummaryFor.mockResolvedValue(null)
    prisonerFinanceService.getSubAccountBalance.mockResolvedValue({
      subAccountId: 'account-id',
      balanceDateTime: '2026-01-01T00:00:00Z',
      amount: 1250,
    })
  })

  it('renders the total visit balance', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue({ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 })

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    const $ = cheerio.load(response.text)
    expect($('[data-test="visits-container"] .card__description[data-hj-suppress]').text().trim()).toBe('7')
    expect(hmppsVisitAllocationService.getVisitBalances).toHaveBeenCalledWith('sub')
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })

  it('returns an error when the visit allocation lookup fails', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockRejectedValue(new Error('Visit allocation unavailable'))

    const response = await request(app).get('/profile')

    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })

  it('renders finance balances in pounds', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue({ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 })
    const spends = { subAccountId: 'spends', balanceDateTime: '2026-01-01T00:00:00Z', amount: 100 }
    const cash = { ...spends, subAccountId: 'cash', amount: 0 }
    const savings = { ...spends, subAccountId: 'savings', amount: 300 }
    prisonerFinanceService.getSubAccountBalance
      .mockResolvedValueOnce(spends)
      .mockResolvedValueOnce(cash)
      .mockResolvedValueOnce(savings)

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    expect(prisonerFinanceService.getSubAccountBalance.mock.calls).toEqual([
      ['sub', 'SPENDS'],
      ['sub', 'CASH'],
      ['sub', 'SAVINGS'],
    ])
    expect(prisonService.getBalances).not.toHaveBeenCalled()
    const $ = cheerio.load(response.text)
    const moneyCards = $('[data-test="transactions-container"] .card__content')
    expect(moneyCards.eq(0).text()).toContain('£1.00')
    expect(moneyCards.eq(1).text()).toContain('£0.00')
    expect(moneyCards.eq(2).text()).toContain('£3.00')
  })

  it('returns an error when a finance balance lookup fails', async () => {
    prisonerFinanceService.getSubAccountBalance.mockRejectedValue(new Error('Finance unavailable'))
    const response = await request(app).get('/profile')
    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })
})
