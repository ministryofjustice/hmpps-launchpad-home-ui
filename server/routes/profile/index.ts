import { format } from 'date-fns'
import { Request, Response, Router } from 'express'
import i18next from 'i18next'
import { DateFormats } from '../../constants/date'
import { Features } from '../../constants/featureFlags'
import type { Services } from '../../services'
import { isFeatureEnabled } from '../../utils/featureFlag/featureFlagUtils'
import { formatBalances } from '../../utils/transactions/formatBalances'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'

const visitTypeDescriptions: Record<string, string> = {
  SOCIAL: 'Social Contact',
  SOCIAL_VIDEO: 'Social video',
}

export default function routes(services: Services): Router {
  const router = Router()

  router.get('/', async (req: Request, res: Response) => {
    const language = req.language || i18next.language
    const { idToken } = res.locals.user
    const { establishment, booking } = idToken

    const timetableEvents = await Promise.all([
      services.prisonService.getEventsForToday(
        idToken.booking.id,
        language,
        idToken.sub,
        idToken.establishment.agency_id,
        new Date(),
      ),
    ])

    const { hasAdjudications } = await services.adjudicationsService.hasAdjudications(
      booking.id,
      establishment.agency_id,
      idToken.sub,
    )

    const incentivesData = await services.incentivesService.getIncentivesSummaryFor(
      booking.id,
      idToken.sub,
      establishment.agency_id,
    )

    const nextVisit = await services.visitSchedulerService.getNextVisit(idToken.sub)
    const transactionsBalances = await services.prisonService.getBalances(
      booking.id,
      idToken.sub,
      establishment.agency_id,
    )

    const visitBalances = await services.hmppsVisitAllocationService.getVisitBalances(idToken.sub)
    const visitsRemaining = visitBalances.pvoBalance + visitBalances.voBalance

    const isAdjudicationsEnabled = isFeatureEnabled(Features.Adjudications, establishment.agency_id)
    const isSocialVisitorsEnabled = isFeatureEnabled(Features.SocialVisitors, establishment.agency_id)
    const isTransactionsEnabled = isFeatureEnabled(Features.Transactions, establishment.agency_id)
    const isVisitsEnabled = isFeatureEnabled(Features.Visits, establishment.agency_id)

    const visitors = nextVisit?.visitors
    const contactNames = visitors?.length
      ? await services.personalRelationshipsService.getContactNames(visitors.map(visitor => visitor.nomisPersonId))
      : new Map<number, { firstName: string; lastName: string }>()
    const nextVisitData = nextVisit
      ? {
          date: format(nextVisit.startTimestamp, DateFormats.LONG_PRETTY_DATE),
          startTime: format(nextVisit.startTimestamp, DateFormats.PRETTY_TIME),
          endTime: format(nextVisit.endTimestamp, DateFormats.PRETTY_TIME),
          visitType: visitTypeDescriptions[nextVisit.visitType] || nextVisit.visitType,
          visitors:
            visitors?.map((visitor: { nomisPersonId: number }) => {
              return contactNames.get(visitor.nomisPersonId) || { firstName: 'Visitor name unavailable', lastName: '' }
            }) ?? [],
        }
      : null

    await auditService.audit({ what: AUDIT_EVENTS.VIEW_PROFILE, idToken })

    return res.render('pages/profile', {
      title: 'Profile',
      givenName: idToken.given_name,
      data: {
        adjudications: {
          hasAdjudications,
          readMoreUrl: '/external/adjudications',
          isEnabled: isAdjudicationsEnabled,
        },
        incentives: {
          incentivesData,
          readMoreUrl: '/external/incentives',
        },
        socialVisitors: {
          isEnabled: isSocialVisitorsEnabled,
        },
        timetable: {
          timetableEvents: timetableEvents[0],
          readMoreUrl: '/external/learning-and-skills',
        },
        transactions: {
          balances: formatBalances(transactionsBalances),
          readMoreUrl: '/external/money-and-debt',
          isEnabled: isTransactionsEnabled,
        },
        visits: {
          nextVisit: nextVisitData,
          readMoreUrl: '/external/visits',
          visitsRemaining,
          isEnabled: isVisitsEnabled,
        },
      },
      errors: req.flash('errors'),
      message: req.flash('message'),
    })
  })

  return router
}
