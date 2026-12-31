import { format } from 'date-fns'
import { Request, Response, Router } from 'express'
import i18next from 'i18next'
import { DateFormats } from '../../constants/date'
import { Features } from '../../constants/featureFlags'
import type { Services } from '../../services'
import { isFeatureEnabled } from '../../utils/featureFlag/featureFlagUtils'
import { formatBalances } from '../../utils/transactions/formatBalances'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'
import { SubAccountReferences } from '../../data/api/prisonerFinanceApi/client'
import { visitDateTime } from '../../utils/date/visitDateTime'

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

    const [socialVisits, officialVisit] = await Promise.all([
      services.visitSchedulerService.getNextVisit(idToken.sub),
      services.officialVisitsService.getNextVisit(establishment.agency_id, idToken.sub),
    ])
    const [spends, cash, savings] = await Promise.all([
      services.prisonerFinanceService.getSubAccountBalance(idToken.sub, SubAccountReferences.SPENDS),
      services.prisonerFinanceService.getSubAccountBalance(idToken.sub, SubAccountReferences.CASH),
      services.prisonerFinanceService.getSubAccountBalance(idToken.sub, SubAccountReferences.SAVINGS),
    ])
    const transactionsBalances = {
      spends: spends.amount / 100,
      cash: cash.amount / 100,
      savings: savings.amount / 100,
    }

    const visitBalances = await services.hmppsVisitAllocationService.getVisitBalances(idToken.sub)

    const visitsRemaining = visitBalances.pvoBalance + visitBalances.voBalance

    const isAdjudicationsEnabled = isFeatureEnabled(Features.Adjudications, establishment.agency_id)
    const isSocialVisitorsEnabled = isFeatureEnabled(Features.SocialVisitors, establishment.agency_id)
    const isTransactionsEnabled = isFeatureEnabled(Features.Transactions, establishment.agency_id)
    const isVisitsEnabled = isFeatureEnabled(Features.Visits, establishment.agency_id)

    let nextVisitData: {
      date: string
      startTime: string
      endTime: string
      visitType: string
      visitors: { firstName: string; lastName: string }[]
    } | null = null

    if (
      officialVisit &&
      (!socialVisits ||
        visitDateTime(`${officialVisit.visitDate}T${officialVisit.startTime}`) <
          visitDateTime(socialVisits.startTimestamp))
    ) {
      const details = await services.officialVisitsService.getVisit(
        establishment.agency_id,
        officialVisit.officialVisitId,
      )
      if (
        details.officialVisitId !== officialVisit.officialVisitId ||
        details.prisonCode !== establishment.agency_id ||
        details.prisonerVisited?.prisonerNumber !== idToken.sub ||
        details.visitStatus !== 'SCHEDULED' ||
        details.visitDate !== officialVisit.visitDate ||
        visitDateTime(`${details.visitDate}T${details.startTime}`) !==
          visitDateTime(`${officialVisit.visitDate}T${officialVisit.startTime}`)
      ) {
        throw new Error('Official visit details no longer match the selected visit')
      }
      nextVisitData = {
        date: format(`${details.visitDate}T${details.startTime}`, DateFormats.LONG_PRETTY_DATE),
        startTime: format(`${details.visitDate}T${details.startTime}`, DateFormats.PRETTY_TIME),
        endTime: format(`${details.visitDate}T${details.endTime}`, DateFormats.PRETTY_TIME),
        visitType: `Official visit - ${details.visitTypeDescription}`,
        visitors:
          details.officialVisitors?.map(visitor => ({
            firstName: visitor.firstName || (visitor.lastName ? '' : 'Visitor name unavailable'),
            lastName: visitor.lastName || '',
          })) ?? [],
      }
    } else if (socialVisits) {
      const { visitors } = socialVisits
      const contactNames = visitors?.length
        ? await services.personalRelationshipsService.getContactNames(visitors.map(visitor => visitor.nomisPersonId))
        : new Map<number, { firstName: string; lastName: string }>()
      nextVisitData = {
        date: format(socialVisits.startTimestamp, DateFormats.LONG_PRETTY_DATE),
        startTime: format(socialVisits.startTimestamp, DateFormats.PRETTY_TIME),
        endTime: format(socialVisits.endTimestamp, DateFormats.PRETTY_TIME),
        visitType: visitTypeDescriptions[socialVisits.visitType] || socialVisits.visitType,
        visitors:
          visitors?.map((visitor: { nomisPersonId: number }) => {
            return contactNames.get(visitor.nomisPersonId) || { firstName: 'Visitor name unavailable', lastName: '' }
          }) ?? [],
      }
    }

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
