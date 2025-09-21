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

// 偏好方案API
export const preferencesApi = {
  // 获取所有偏好方案
  getAll: () => api.get('/preferences'),

  // 获取默认偏好方案
  getDefault: () => api.get('/preferences/default'),

  // 获取单个偏好方案
  getById: (id) => api.get(`/preferences/${id}`),

  // 创建偏好方案
  create: (data) => api.post('/preferences', data),

  // 更新偏好方案
  update: (id, data) => api.put(`/preferences/${id}`, data),

  // 删除偏好方案
  delete: (id) => api.delete(`/preferences/${id}`),

  // 设置默认偏好方案
  setDefault: (id) => api.patch(`/preferences/${id}/default`),

  // 复制偏好方案
  copy: (id, newName) => api.post(`/preferences/${id}/copy`, { newName })
}


export default api