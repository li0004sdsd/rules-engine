import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err.response?.data || err)
  }
)

export default api

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
}

export const rulesAPI = {
  list: (params) => api.get('/rules', { params }),
  create: (data) => api.post('/rules', data),
  get: (id) => api.get(`/rules/${id}`),
  update: (id, data) => api.put(`/rules/${id}`, data),
  delete: (id) => api.delete(`/rules/${id}`),
}

export const evaluateAPI = {
  evaluate: (data) => api.post('/evaluate', data),
}

export const logsAPI = {
  list: (params) => api.get('/logs', { params }),
  byEvaluation: (evalId) => api.get(`/logs/by-evaluation/${evalId}`),
}

export const analyticsAPI = {
  get: () => api.get('/analytics'),
}
