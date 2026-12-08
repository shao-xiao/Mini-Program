// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { createAuthGuard } from '../../src/router/authGuard.js'
import { resetCurrentUserAccessRefresh } from '../../src/utils/authAccess.js'
import { ADMIN_SESSION_STORAGE_KEYS } from '../../src/utils/authStorage.js'
import request from '../../src/utils/request.js'

vi.mock('element-plus', () => ({ ElMessage: { error: vi.fn() } }))

const originalAdapter = request.defaults.adapter
const session = new Map()
const location = { pathname: '/workorders', replace: vi.fn() }

function respondWith(status, code = status) {
  request.defaults.adapter = async config => {
    const response = { config, status, data: { code } }
    if (status >= 400) throw new AxiosError('Request failed', undefined, config, undefined, response)
    return response
  }
}

beforeEach(() => {
  resetCurrentUserAccessRefresh()
  session.clear()
  ADMIN_SESSION_STORAGE_KEYS.forEach(key => session.set(key, 'current-session'))
  vi.stubGlobal('localStorage', {
    getItem: key => session.get(key) ?? null,
    removeItem: key => session.delete(key)
  })
  vi.stubGlobal('window', { location })
})

afterEach(() => {
  request.defaults.adapter = originalAdapter
  vi.unstubAllGlobals()
})

it('returns directly to login when the silent permission refresh receives HTTP 401', async () => {
  respondWith(401)

  const guard = createAuthGuard()
  expect(await guard({ path: '/workorders' })).toBe('/login')
  expect(session.size).toBe(0)
  expect(location.replace).toHaveBeenCalledExactlyOnceWith('/login')
})

it('clears the session for an application-level 401', async () => {
  respondWith(200, 401)

  await expect(request.get('/workorders', { silent: true })).rejects.toMatchObject({ code: 401 })
  expect(session.size).toBe(0)
  expect(location.replace).toHaveBeenCalledExactlyOnceWith('/login')
})

it('keeps the session for a genuine 403 and for credential errors at login', async () => {
  respondWith(403)
  await expect(request.get('/workorders', { silent: true })).rejects.toMatchObject({ response: { status: 403 } })
  respondWith(401)
  await expect(request.post('/system/login', {}, { silent: true })).rejects.toMatchObject({ response: { status: 401 } })

  expect(session.get('token')).toBe('current-session')
  expect(location.replace).not.toHaveBeenCalled()
})

it('ignores a 401 from a request sent under a previous session', async () => {
  request.defaults.adapter = async config => {
    session.set('token', 'new-session')
    throw new AxiosError('Request failed', undefined, config, undefined, { status: 401 })
  }

  await expect(request.get('/workorders')).rejects.toMatchObject({ response: { status: 401 } })
  expect(session.get('token')).toBe('new-session')
  expect(location.replace).not.toHaveBeenCalled()
})
