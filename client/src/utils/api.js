import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 180000
})

// AI排班专用API实例，使用更长的超时时间
const aiApiInstance = axios.create({
  baseURL: '/api',
  timeout: 300000  // 5分钟超时，为深度思考模式提供足够时间
})

// 请求拦截器
api.interceptors.request.use(
  config => {
    // 可以在这里添加token等认证信息
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    console.error('API请求错误:', error)
    return Promise.reject(error)
  }
)

// 人员管理API
export const personnelApi = {
  getAll: () => api.get('/personnel'),
  getById: (id) => api.get(`/personnel/${id}`),
  create: (data) => api.post('/personnel', data),
  update: (id, data) => api.put(`/personnel/${id}`, data),
  delete: (id) => api.delete(`/personnel/${id}`)
}

// 班次管理API
export const shiftApi = {
  getAll: () => api.get('/shift'),
  getById: (id) => api.get(`/shift/${id}`),
  create: (data) => api.post('/shift', data),
  update: (id, data) => api.put(`/shift/${id}`, data),
  delete: (id) => api.delete(`/shift/${id}`)
}

// 排班管理API
export const rosterApi = {
  getAll: (params) => api.get('/roster', { params }),
  getMonthRoster: (year, month) => api.get(`/roster/month/${year}/${month}`),
  create: (data) => api.post('/roster', data),
  createBatch: (data) => api.post('/roster/batch', data),
  update: (id, data) => api.put(`/roster/${id}`, data),
  delete: (id) => api.delete(`/roster/${id}`),
  deleteMonth: (year, month) => api.delete(`/roster/month/${year}/${month}`),
  exportExcel: (year, month) => api.get(`/roster/export/${year}/${month}`, {
    responseType: 'blob'
  })
}

// AI排班API
export const aiApi = {
  generateRoster: (data) => aiApiInstance.post('/ai/generate-roster', data),
  generateRosterAsync: (data) => api.post('/ai/generate-roster-async', data),
  generateRosterStreaming: (data) => aiApiInstance.post('/ai/generate-roster-streaming', data),
  getTaskStatus: (taskId) => api.get(`/ai/task/${taskId}`),
  getAllTasks: () => api.get('/ai/tasks'),
  deleteTask: (taskId) => api.delete(`/ai/task/${taskId}`),
  getConfig: (year, month) => api.get(`/ai/config/${year}/${month}`),
  saveConfig: (data) => api.post('/ai/config', data),
  getDebugLogs: (year, month) => {
    let path = '/ai/debug-logs'
    if (year && month) {
      path += `/${year}/${month}`
    } else if (year) {
      path += `/${year}`
    }
    return api.get(path)
  },
  deleteDebugLogs: (year, month) => {
    let path = '/ai/debug-logs'
    if (year && month) {
      path += `/${year}/${month}`
    } else if (year) {
      path += `/${year}`
    }
    return api.delete(path)
  },
  deleteAllDebugLogs: () => api.delete('/ai/debug-logs')
}

// 节假日API
export const holidayApi = {
  getMonthInfo: (year, month) => api.get(`/holiday/month/${year}/${month}`),
  getDateInfo: (date) => api.get(`/holiday/date/${date}`),
  addHoliday: (data) => api.post('/holiday/holiday', data),
  addWorkday: (data) => api.post('/holiday/workday', data),
  deleteHoliday: (date) => api.delete(`/holiday/holiday/${date}`),
  deleteWorkday: (date) => api.delete(`/holiday/workday/${date}`),
  getAllHolidays: (year) => api.get('/holiday/all', { params: { year } })
}


export default api