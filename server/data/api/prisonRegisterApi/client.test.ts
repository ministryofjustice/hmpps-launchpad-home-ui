import nock from 'nock'
import PrisonRegisterApiClient from './client'

jest.mock('../../../config', () => {
  const config = jest.requireActual('../../../config').default
  return {
    ...config,
    apis: {
      ...config.apis,
      prisonRegister: {
        ...config.apis.prisonRegister,
        url: 'http://prison-register.test/',
      },
    },
  }
})

describe('PrisonRegisterApiClient', () => {
  const url = 'http://prison-register.test'
  let client: PrisonRegisterApiClient

  beforeEach(() => {
    client = new PrisonRegisterApiClient('system-token')
  })

  afterEach(() => {
    nock.cleanAll()
  })

  it('requests an agency using the system token and handles a trailing slash in the URL', async () => {
    const agency = { agencyId: 'SHEFCC', description: 'Sheffield Crown Court' }
    const scope = nock(url)
      .get('/api/agencies/SHEFCC')
      .matchHeader('Authorization', 'Bearer system-token')
      .reply(200, agency)

    await expect(client.getAgency('SHEFCC')).resolves.toEqual(agency)
    expect(scope.isDone()).toBe(true)
  })

  it('propagates a 404 for an unknown agency', async () => {
    nock(url).get('/api/agencies/UNKNOWN').reply(404)
    await expect(client.getAgency('UNKNOWN')).rejects.toMatchObject({ status: 404 })
  })

  it('propagates other API errors', async () => {
    nock(url).get('/api/agencies/MDI').reply(403)
    await expect(client.getAgency('MDI')).rejects.toMatchObject({ status: 403 })
  })
})
