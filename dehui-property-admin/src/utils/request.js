import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearAdminSession } from './authStorage.js'
import { requestErrorMessage } from './requestError.js'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
})

function handleUnauthorized(config, error) {
  if (config?.url === '/system/login') return false

  const token = localStorage.getItem('token')
  if ((token || '') !== (config?.headers?.Authorization || '')) return true
  if (!token && window.location.pathname === '/login') return true

  clearAdminSession()
  if (window.location.pathname !== '/login') {
    if (config?.silent !== true) {
      ElMessage.error('未登录或登录已过期')
      error.requestMessageShown = true
    }
    window.location.replace('/login')
  }
  return true
}

request.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')

    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = token
      config.headers.token = token
    }

    return config
  },
  error => Promise.reject(error)
)

request.interceptors.response.use(
  response => {
    if (response.config?.binaryResponse && response.config.responseType === 'arraybuffer') return response
    const res = response.data
    const silent = response.config?.silent === true

    if (res && res.code !== undefined) {
      if (res.code !== 200) {
        if (res.code === 401 && handleUnauthorized(response.config, res)) return Promise.reject(res)
        if (!silent) {
          ElMessage.error(res.message || '请求失败')
          res.requestMessageShown = true
        }
        return Promise.reject(res)
      }

      return res.data
    }

    return res
  },
  error => {
    const status = error.response?.status
    const silent = error.config?.silent === true

    if (status === 401 && handleUnauthorized(error.config, error)) {
      return Promise.reject(error)
    }

    if (silent) {
      return Promise.reject(error)
    }

    if (status === 403) {
      ElMessage.error('无权限访问')
      error.requestMessageShown = true
    } else {
      ElMessage.error(requestErrorMessage(error, '网络请求失败'))
      error.requestMessageShown = true
    }

    return Promise.reject(error)
  }
)

export default request
