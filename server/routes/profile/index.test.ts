import * as cheerio from 'cheerio'
import request from 'supertest'
import {
  createMockAdjucationsService,
  createMockHmppsVisitAllocationService,
  createMockIncentivesService,
  createMockPrisonerFinanceService,
  createMockOfficialVisitsService,
  createMockPersonalRelationshipsService,
  createMockPrisonService,
  createMockVisitSchedulerService,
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
  const officialVisitsService = createMockOfficialVisitsService()
  const visitSchedulerService = createMockVisitSchedulerService()
  const personalRelationshipsService = createMockPersonalRelationshipsService()
  const audit = jest.spyOn(auditService, 'audit')
  const app = appWithAllRoutes({
    services: {
      prisonService,
      hmppsVisitAllocationService,
      adjudicationsService,
      incentivesService,
      prisonerFinanceService,
      officialVisitsService,
      visitSchedulerService,
      personalRelationshipsService,
    },
  })

  beforeEach(() => {
    jest.clearAllMocks()
    audit.mockResolvedValue()
    visitSchedulerService.getNextVisit.mockResolvedValue(null)
    officialVisitsService.getNextVisit.mockResolvedValue(null)
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue({ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 })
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

  it('renders the scheduled visit and matches visitor IDs to social contacts', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [{ nomisPersonId: 1234 }, { nomisPersonId: 5678 }],
    })
    personalRelationshipsService.getContactNames.mockResolvedValue(
      new Map([[1234, { firstName: 'John', lastName: 'Smith' }]]),
    )

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    const $ = cheerio.load(response.text)
    const visits = $('[data-test="visits-container"]')
    expect(visits.text()).toContain('Thursday 10 January')
    expect(visits.text()).toContain('2.00pm to 3.30pm')
    expect(visits.text()).toContain('Social Contact')
    expect(visits.text()).toContain('John Smith')
    expect(visits.text()).toContain('Visitor name unavailable')
    expect(visitSchedulerService.getNextVisit).toHaveBeenCalledWith('sub')
    expect(personalRelationshipsService.getContactNames).toHaveBeenCalledWith([1234, 5678])
  })

  it('does not request contacts when there is no visit', async () => {
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('shows no visitors without requesting contacts for an empty visitor list', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [],
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('No visitors')
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('shows no visitors when visitor details are unavailable', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: null,
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('No visitors')
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  const officialVisit = {
    officialVisitId: 123,
    prisonCode: '67890',
    prisoner: { prisonerNumber: 'sub' },
    visitStatus: 'SCHEDULED',
    visitTypeDescription: 'In person',
    visitDate: '2030-01-09',
    startTime: '14:00',
    endTime: '15:00',
  }

  it('displays the earlier official visit and its visitor details', async () => {
    officialVisitsService.getNextVisit.mockResolvedValue(officialVisit)
    officialVisitsService.getVisit.mockResolvedValue({
      ...officialVisit,
      prisonerVisited: officialVisit.prisoner,
      officialVisitors: [{ firstName: 'Alex', lastName: 'Jones' }],
    })
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [{ nomisPersonId: 1234 }],
    })

    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('Wednesday 9 January')
    expect(response.text).toContain('Official visit - In person')
    expect(response.text).toContain('Alex Jones')
    expect(officialVisitsService.getNextVisit).toHaveBeenCalledWith('67890', 'sub')
    expect(officialVisitsService.getVisit).toHaveBeenCalledWith('67890', 123)
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('displays an official visit when there is no social visit', async () => {
    officialVisitsService.getNextVisit.mockResolvedValue(officialVisit)
    officialVisitsService.getVisit.mockResolvedValue({
      ...officialVisit,
      prisonerVisited: officialVisit.prisoner,
      officialVisitors: [{ firstName: null, lastName: null }],
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('Visitor name unavailable')
  })

  it('displays the social visit when it is earlier', async () => {
    officialVisitsService.getNextVisit.mockResolvedValue(officialVisit)
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-08T14:00:00',
      endTimestamp: '2030-01-08T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [],
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('Tuesday 8 January')
    expect(officialVisitsService.getVisit).not.toHaveBeenCalled()
  })

  it('compares UTC scheduler timestamps with official London summer time', async () => {
    officialVisitsService.getNextVisit.mockResolvedValue({
      ...officialVisit,
      visitDate: '2030-07-09',
      startTime: '11:00',
    })
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-07-09T10:30:00Z',
      endTimestamp: '2030-07-09T11:30:00Z',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [],
    })
    officialVisitsService.getVisit.mockResolvedValue({
      ...officialVisit,
      visitDate: '2030-07-09',
      startTime: '11:00:00',
      prisonerVisited: officialVisit.prisoner,
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('Official visit - In person')
    expect(officialVisitsService.getVisit).toHaveBeenCalled()
  })

  it('does not display details belonging to another prisoner', async () => {
    officialVisitsService.getNextVisit.mockResolvedValue(officialVisit)
    officialVisitsService.getVisit.mockResolvedValue({
      ...officialVisit,
      prisonerVisited: { prisonerNumber: 'other' },
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(500)
    expect(response.text).not.toContain('Official visit - In person')
  })

  it('returns an error when the official visit lookup fails', async () => {
    officialVisitsService.getNextVisit.mockRejectedValue(new Error('Official visits unavailable'))
    const response = await request(app).get('/profile')
    expect(response.status).toBe(500)
  })

  it('returns an error when the scheduler lookup fails', async () => {
    visitSchedulerService.getNextVisit.mockRejectedValue(new Error('Scheduler unavailable'))
    const response = await request(app).get('/profile')
    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })
})
