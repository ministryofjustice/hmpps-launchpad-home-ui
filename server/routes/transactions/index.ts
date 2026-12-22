import { endOfMonth, isFuture, startOfMonth } from 'date-fns'
import { Request, Response, Router } from 'express'
import i18next from 'i18next'
import * as z from 'zod'
import { Features } from '../../constants/featureFlags'
import { AccountCodes, AccountTypes, TransactionTypes } from '../../constants/transactions'
import { SubAccountReferences } from '../../data/api/prisonerFinanceApi/client'
import type { SubAccountReference } from '../../data/api/prisonerFinanceApi/client'
import featureFlagMiddleware from '../../middleware/featureFlag/featureFlag'
import type { Services } from '../../services'
import { createDateSelectionRange } from '../../utils/date/date'
import { createDamageObligationsTable } from '../../utils/transactions/createDamageObligationsTable'
import { createTransactionTable } from '../../utils/transactions/createTransactionTable'
import { getConfig } from '../config'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'
import config from '../../config'

export default function routes(services: Services): Router {
  const router = Router()

  const getPrisonDescriptions = async (agencyIds: string[]) => {
    const uniqueIds = [...new Set(agencyIds.filter(Boolean))]
    const entries = await Promise.all(
      uniqueIds.map(async agencyId => {
        const description = await services.prisonRegisterService.getAgencyDescription(agencyId)
        return [agencyId, description] as const
      }),
    )
    return new Map(entries)
  }

  const renderTransactions = async (
    req: Request,
    res: Response,
    accountCode: string,
    subAccountReference: SubAccountReference,
    selectedTab: (typeof TransactionTypes)[keyof typeof TransactionTypes],
  ) => {
    const language = req.language || i18next.language
    const { idToken } = req.user

    const schema = z.object({
      selectedDate: z.iso.date().optional(),
    })

    const query = schema.safeParse(req.query)

    if (!query.success) {
      return res.redirect(`${new URL(req.originalUrl, config.domain).pathname}`)
    }

    const selectedDate = query.data.selectedDate ? query.data.selectedDate.toString() : undefined
    const dateSelectionRange = createDateSelectionRange({ language, selectedDate })
    const dateRangeFrom = startOfMonth(selectedDate ? new Date(selectedDate) : new Date(Date.now()))
    const dateRangeTo = !isFuture(endOfMonth(dateRangeFrom)) ? endOfMonth(dateRangeFrom) : new Date(Date.now())

    const balances = await services.prisonService.getBalances(
      idToken.booking.id,
      idToken.sub,
      idToken.establishment.agency_id,
    )
    const subAccountBalance = await services.prisonerFinanceService.getSubAccountBalance(
      idToken.sub,
      subAccountReference,
    )
    const transactions = await services.prisonService.getTransactions(
      idToken.sub,
      accountCode,
      dateRangeFrom,
      dateRangeTo,
      req.user.idToken.establishment.agency_id,
    )
    const prisons = await getPrisonDescriptions(transactions.map(transaction => transaction.agencyId))

    const transactionsWithPrison = transactions.map(transaction => {
      const prisonDescription = prisons.get(transaction.agencyId) || ''
      return { ...transaction, prison: prisonDescription }
    })

    await auditService.audit({
      what: AUDIT_EVENTS.VIEW_TRANSACTIONS,
      idToken,
      details: {
        transactionType: selectedTab,
        ...(selectedDate && { selectedDate }),
        dateRangeFrom,
        dateRangeTo,
      },
    })

    return res.render('pages/transactions', {
      title: 'Transactions',
      config: getConfig(),
      data: {
        accountTypes: AccountTypes,
        balance: (subAccountBalance.amount / 100).toFixed(2),
        dateSelectionRange,
        hasDamageObligations: balances.damageObligations > 0,
        selectedDate,
        selectedTab,
        transactions: createTransactionTable(transactionsWithPrison, language),
      },
      errors: req.flash('errors'),
      message: req.flash('message'),
    })
  }

  const renderDamageObligationsTransactions = async (req: Request, res: Response) => {
    const language = req.language || i18next.language
    const { idToken } = req.user

    const balances = await services.prisonService.getBalances(
      idToken.booking.id,
      idToken.sub,
      idToken.establishment.agency_id,
    )
    const { damageObligations } = await services.prisonService.getDamageObligations(
      idToken.sub,
      idToken.establishment.agency_id,
    )
    const prisons = await getPrisonDescriptions(
      damageObligations.filter(obligation => obligation.status === 'ACTIVE').map(obligation => obligation.prisonId),
    )

    const damageObligationsWithPrison = damageObligations.map(damageObligation => {
      const prisonDescription = prisons.get(damageObligation.prisonId) || ''
      return { ...damageObligation, prison: prisonDescription }
    })

    await auditService.audit({ what: AUDIT_EVENTS.VIEW_DAMAGE_OBLIGATIONS, idToken })

    res.render('pages/transactions/damage-obligations', {
      title: 'Transactions',
      config: getConfig(),
      data: {
        accountTypes: AccountTypes,
        balance: balances.damageObligations,
        damageObligations: createDamageObligationsTable(damageObligationsWithPrison, language),
        selectedTab: TransactionTypes.DAMAGE_OBLIGATIONS,
      },
      errors: req.flash('errors'),
      message: req.flash('message'),
    })
  }

  const transactionRoutes = [
    {
      path: ['/', '/spends'],
      accountCode: AccountCodes.SPENDS,
      subAccountReference: SubAccountReferences.SPENDS,
      transactionType: TransactionTypes.SPENDS,
    },
    {
      path: '/private',
      accountCode: AccountCodes.PRIVATE,
      subAccountReference: SubAccountReferences.CASH,
      transactionType: TransactionTypes.PRIVATE,
    },
    {
      path: '/savings',
      accountCode: AccountCodes.SAVINGS,
      subAccountReference: SubAccountReferences.SAVINGS,
      transactionType: TransactionTypes.SAVINGS,
    },
  ]

  transactionRoutes.forEach(({ path, accountCode, subAccountReference, transactionType }) => {
    router.get(path, featureFlagMiddleware(Features.Transactions), (req: Request, res: Response) => {
      return renderTransactions(req, res, accountCode, subAccountReference, transactionType)
    })
  })

  router.get('/damage-obligations', featureFlagMiddleware(Features.Transactions), renderDamageObligationsTransactions)

  return router
}
