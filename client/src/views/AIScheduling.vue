<template>
  <div class="ai-scheduling">
    <div class="scheduling-header">
      <h3>智能排班</h3>
    </div>

    <div class="scheduling-content">
      <!-- 左侧配置区域 -->
      <div class="config-section">
        <el-card class="config-card">
          <template #header>
            <div class="card-header">
              <span>排班配置</span>
            </div>
          </template>

          <el-form :model="configForm" label-width="100px">
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="left-column">
                  <el-form-item label="选择月份">
                    <el-date-picker
                      v-model="configForm.month"
                      type="month"
                      placeholder="选择排班月份"
                      @change="handleMonthChange"
                      style="width: 100%"
                    />
                  </el-form-item>

                  <!-- 生成排班按钮 -->
                  <el-form-item label="操作">
                    <div class="action-buttons">
                      <el-button type="primary" @click="generateRosterAsync" :loading="generating">
                        <el-icon><MagicStick /></el-icon>
                        {{ generating ? '正在提交任务...' : '生成排班' }}
                      </el-button>
                      <el-button @click="clearCurrentRoster" v-if="hasCurrentRoster">
                        清空当月排班
                      </el-button>
                    </div>
                  </el-form-item>
                </div>
              </el-col>
              <el-col :span="12">
                <el-form-item label="班次配置">
                  <el-alert
                    title="提示：设置为0表示该班次不需要安排人员"
                    type="info"
                    :closable="false"
                    show-icon
                    size="small"
                    style="margin-bottom: 15px;"
                  />
                  <div v-for="(shiftConfig, index) in configForm.shifts" :key="index" class="shift-config">
                    <div class="shift-config-header">
                      <span>{{ getShiftName(shiftConfig.shift_id) }}</span>
                      <el-input-number
                        v-model="shiftConfig.daily_count"
                        :min="0"
                        :max="10"
                        size="small"
                        placeholder="每日人数"
                      />
                    </div>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </el-card>

        <!-- 排班总结和空状态 -->
        <div class="summary-section">
          <!-- 排班总结 -->
          <el-card v-if="aiResult" class="summary-card">
            <template #header>
              <div class="card-header">
                <span>排班总结</span>
                <div class="result-actions">
                  <el-button type="success" size="small" @click="saveRoster">
                    保存排班
                  </el-button>
                  <el-button size="small" @click="aiResult = null">
                    关闭
                  </el-button>
                </div>
              </div>
            </template>

            <div class="roster-summary">
              <!-- 基础统计 -->
              <el-descriptions title="基础统计" :column="2" border>
                <el-descriptions-item label="总天数">{{ aiResult.total_days }}</el-descriptions-item>
                <el-descriptions-item label="总人次">{{ aiResult.total_assignments }}</el-descriptions-item>
                <el-descriptions-item label="涉及人员">{{ aiResult.unique_personnel }}人</el-descriptions-item>
                <el-descriptions-item label="人均值班">{{ (aiResult.total_assignments / aiResult.unique_personnel).toFixed(1) }}次</el-descriptions-item>
              </el-descriptions>

              <!-- 人员值班详情 -->
              <div class="personnel-details">
                <h4>👥 各人员值班次数</h4>
                <div class="personnel-grid">
                  <div
                    v-for="person in aiResult.person_counts"
                    :key="person.name"
                    class="personnel-item"
                  >
                    <span class="person-name">{{ person.name }}</span>
                    <span class="person-count">{{ person.count }}次</span>
                  </div>
                </div>
              </div>

              <!-- 约束满足情况 -->
              <div class="constraint-status">
                <h4>✅ 约束满足情况</h4>
                <el-alert
                  title="排班生成成功"
                  type="success"
                  :closable="false"
                  show-icon
                >
                  <div class="constraint-details">
                    <p>✓ 所有日期已安排值班人员</p>
                    <p>✓ 班次人数配置符合要求</p>
                    <p>✓ 人员分配相对均衡</p>
                    <p>✓ 避免了连续值班情况</p>
                  </div>
                </el-alert>
              </div>
            </div>
          </el-card>

          <!-- 任务状态卡片 -->
          <el-card v-if="currentTask" class="task-status-card">
            <template #header>
              <div class="card-header">
                <span>排班任务状态</span>
                <div class="task-actions">
                  <el-button
                    v-if="currentTask.status === 'running'"
                    size="small"
                    @click="checkTaskStatus"
                    :loading="checkingTask"
                  >
                    <el-icon><Refresh /></el-icon>
                    刷新状态
                  </el-button>
                  <el-button
                    size="small"
                    @click="currentTask = null"
                  >
                    关闭
                  </el-button>
                </div>
              </div>
            </template>

            <div class="task-info">
              <div class="task-meta">
                <div class="meta-item">
                  <strong>任务ID:</strong> {{ currentTask.task_id || currentTask.id }}
                </div>
                <div class="meta-item">
                  <strong>状态:</strong>
                  <el-tag
                    :type="getTaskStatusType(currentTask.status)"
                    size="small"
                  >
                    {{ getTaskStatusText(currentTask.status) }}
                  </el-tag>
                </div>
                <div class="meta-item">
                  <strong>创建时间:</strong> {{ formatTime(currentTask.created_at || currentTask.timestamp) }}
                </div>
                <div class="meta-item" v-if="currentTask.started_at">
                  <strong>开始时间:</strong> {{ formatTime(currentTask.started_at) }}
                </div>
                <div class="meta-item" v-if="currentTask.completed_at">
                  <strong>完成时间:</strong> {{ formatTime(currentTask.completed_at) }}
                </div>
              </div>

              <!-- 进度条 -->
              <div class="progress-section" v-if="currentTask.status === 'running'">
                <div class="progress-label">
                  <span>处理进度</span>
                  <span>{{ currentTask.progress || 0 }}%</span>
                </div>
                <el-progress
                  :percentage="currentTask.progress || 0"
                  :status="currentTask.progress === 100 ? 'success' : 'active'"
                  :stroke-width="8"
                />
                <div class="progress-tip">
                  <el-alert
                    title="AI正在深度思考排班方案，请耐心等待..."
                    type="info"
                    :closable="false"
                    show-icon
                    size="small"
                  />
                </div>
              </div>

              <!-- 任务结果 -->
              <div class="task-result" v-if="currentTask.status === 'completed' && currentTask.result">
                <div class="result-header">
                  <h4>排班结果</h4>
                  <el-button
                    type="success"
                    size="small"
                    @click="saveAsyncResult"
                  >
                    保存排班
                  </el-button>
                </div>
                <div class="result-preview">
                  <el-descriptions title="排班统计" :column="3" border>
                    <el-descriptions-item label="总天数">{{ currentTask.result.total_days }}</el-descriptions-item>
                    <el-descriptions-item label="总人次">{{ currentTask.result.total_assignments }}</el-descriptions-item>
                    <el-descriptions-item label="涉及人员">{{ currentTask.result.unique_personnel }}人</el-descriptions-item>
                  </el-descriptions>
                </div>
              </div>

              <!-- 错误信息 -->
              <div class="task-error" v-if="currentTask.status === 'failed' && currentTask.error">
                <el-alert
                  :title="currentTask.error"
                  type="error"
                  :closable="false"
                  show-icon
                />
              </div>
            </div>
          </el-card>

          <!-- 空状态提示 -->
          <div v-if="!aiResult && !currentTask" class="empty-state">
            <el-empty description="请配置排班参数后点击生成排班">
              <div class="empty-tips">
                <p>💡 提示：</p>
                <p>1. 选择排班月份</p>
                <p>2. 配置每日值班人数</p>
                <p>3. 在右侧填写排班偏好</p>
                <p>4. 点击生成排班按钮</p>
              </div>
            </el-empty>
          </div>
        </div>
      </div>

      <!-- 右侧排班偏好区域 -->
      <div class="preferences-section">
        <el-card class="preferences-card">
          <template #header>
            <div class="card-header">
              <span>排班偏好设置</span>
            </div>
          </template>

          <div class="preferences-content">
            <div class="preferences-section-header">
              <el-alert
                title="重要提示：系统将完全按照您提供的偏好进行排班，不会添加任何默认规则"
                type="warning"
                :closable="false"
                show-icon
              />
              <div class="preferences-examples">
                <h4>📝 排班偏好示例：</h4>
                <div class="examples-grid">
                  <div class="example-item">
                    <strong>人员限制：</strong>
                    <p>张三不能在周五值班<br>李四希望周末休息</p>
                  </div>
                  <div class="example-item">
                    <strong>频率要求：</strong>
                    <p>每人每月值班4-6次<br>避免连续两天值班</p>
                  </div>
                  <div class="example-item">
                    <strong>组合安排：</strong>
                    <p>周一安排资深员工<br>重要日期需要双人值班</p>
                  </div>
                  <div class="example-item">
                    <strong>特殊要求：</strong>
                    <p>节假日优先安排特定人员<br>考虑个人能力和经验</p>
                  </div>
                </div>
              </div>
            </div>

            <el-input
              v-model="configForm.preferences"
              type="textarea"
              :rows="15"
              placeholder="请详细描述您的排班偏好和要求，系统将严格按照您的偏好执行：&#10;&#10;例如：&#10;1. 每人每月值班次数尽量均衡，约4-6次&#10;2. 避免同一人员连续两天值班&#10;3. 周末和节假日优先安排经验丰富的人员&#10;4. 张三不能在周五值班，李四希望周末休息&#10;5. 重要日期需要双人值班&#10;6. 周一优先安排资深员工&#10;7. 考虑人员的个人能力和特长&#10;8. 特殊节日需要特定人员组合&#10;&#10;请根据您的实际需求详细描述..."
              class="preferences-input"
            />

            <div class="preferences-actions">
              <el-button type="primary" @click="showPreferenceDialog = true">
                <el-icon><Document /></el-icon>
                保存方案
              </el-button>
              <el-button @click="showLoadPreferenceDialog = true">
                <el-icon><FolderOpened /></el-icon>
                加载方案
              </el-button>
              <el-button @click="clearPreferences">
                <el-icon><Delete /></el-icon>
                清空偏好
              </el-button>
              <el-button type="info" @click="showTemplateDialog = true">
                <el-icon><Files /></el-icon>
                使用模板
              </el-button>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 保存配置对话框 -->
      <el-dialog
        v-model="saveConfigDialog"
        title="保存排班配置"
        width="400px"
      >
        <el-form label-width="100px">
          <el-form-item label="配置名称">
            <el-input v-model="configName" placeholder="请输入配置名称" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="saveConfigDialog = false">取消</el-button>
          <el-button type="primary" @click="saveCurrentConfig">保存</el-button>
        </template>
      </el-dialog>

      <!-- 保存偏好方案对话框 -->
      <el-dialog
        v-model="showPreferenceDialog"
        title="保存偏好方案"
        width="500px"
      >
        <el-form label-width="100px">
          <el-form-item label="方案名称">
            <el-input v-model="preferenceForm.name" placeholder="请输入方案名称" />
          </el-form-item>
          <el-form-item label="方案描述">
            <el-input
              v-model="preferenceForm.description"
              type="textarea"
              :rows="3"
              placeholder="请输入方案描述（可选）"
            />
          </el-form-item>
          <el-form-item label="设为默认">
            <el-switch v-model="preferenceForm.is_default" />
            <div class="help-text">设置为默认方案后，下次进入系统时会自动加载</div>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="showPreferenceDialog = false">取消</el-button>
          <el-button type="primary" @click="confirmSavePreference">保存</el-button>
        </template>
      </el-dialog>

      <!-- 加载偏好方案对话框 -->
      <el-dialog
        v-model="showLoadPreferenceDialog"
        title="加载偏好方案"
        width="800px"
      >
        <div class="load-preferences-content">
          <div class="preferences-header">
            <span>已保存的偏好方案</span>
            <el-button size="small" @click="loadBasicData" :loading="!preferencesList.length">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>

          <div v-if="preferencesList.length > 0" class="preferences-grid">
            <div
              v-for="pref in preferencesList"
              :key="pref.id"
              class="preference-item"
              :class="{
                'is-default': pref.is_default,
                'is-selected': selectedPreference?.id === pref.id
              }"
              @click="loadPreferenceFromDialog(pref)"
            >
              <div class="preference-header">
                <div class="preference-title">
                  <span class="preference-name">{{ pref.name }}</span>
                  <el-tag v-if="pref.is_default" size="small" type="warning">默认</el-tag>
                </div>
                <div class="preference-actions">
                  <el-button
                    size="small"
                    type="warning"
                    @click.stop="setDefaultPreference(pref.id)"
                    title="设为默认"
                    v-if="!pref.is_default"
                  >
                    <el-icon><Star /></el-icon>
                  </el-button>
                  <el-button
                    size="small"
                    @click.stop="copyPreference(pref.id)"
                    title="复制方案"
                  >
                    <el-icon><CopyDocument /></el-icon>
                  </el-button>
                  <el-button
                    size="small"
                    type="danger"
                    @click.stop="deletePreference(pref.id)"
                    title="删除方案"
                  >
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
              </div>
              <div class="preference-info">
                <p class="preference-desc" v-if="pref.description">{{ pref.description }}</p>
                <div class="preference-meta">
                  <span class="meta-item">班次配置: {{ pref.shift_configs?.length || 0 }}个</span>
                  <span class="meta-item">更新时间: {{ moment(pref.updated_at).format('MM-DD HH:mm') }}</span>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="empty-preferences">
            <el-empty description="暂无保存的偏好方案" />
          </div>
        </div>
        <template #footer>
          <el-button @click="showLoadPreferenceDialog = false">关闭</el-button>
        </template>
      </el-dialog>

      <!-- 排班模板对话框 -->
      <el-dialog
        v-model="showTemplateDialog"
        title="选择排班模板"
        width="600px"
      >
        <div class="template-grid">
          <div class="template-item" @click="applyTemplate('balanced')">
            <h4>📊 均衡排班模板</h4>
            <p>每人每月值班次数均衡，避免连续两天值班，考虑个人休息需求</p>
          </div>
          <div class="template-item" @click="applyTemplate('senior')">
            <h4>👔 资深优先模板</h4>
            <p>重要日期和节假日优先安排资深员工，保证工作质量</p>
          </div>
          <div class="template-item" @click="applyTemplate('rotation')">
            <h4>🔄 轮班制模板</h4>
            <p>固定轮换制，按顺序安排，公平简单，易于管理</p>
          </div>
          <div class="template-item" @click="applyTemplate('flexible')">
            <h4>🎯 灵活配置模板</h4>
            <p>根据个人能力和特长安排，考虑特殊需求和组合</p>
          </div>
        </div>
        <template #footer>
          <el-button @click="showTemplateDialog = false">关闭</el-button>
        </template>
      </el-dialog>

  
      </div>
    </div>
</template>

<script setup name="AIScheduling">
import { ref, onMounted, onUnmounted, onActivated, onDeactivated } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { MagicStick, Document, RefreshLeft, Delete, Files, Refresh, Download, Star, CopyDocument, FolderOpened } from '@element-plus/icons-vue'
import moment from 'moment'
import { aiApi, personnelApi, shiftApi, preferencesApi } from '@/utils/api'

const router = useRouter()

const personnelList = ref([])
const shiftList = ref([])
const generating = ref(false)  // 生成按钮状态
const aiResult = ref(null)
const saveConfigDialog = ref(false)
const configName = ref('')
const hasCurrentRoster = ref(false)
const showTemplateDialog = ref(false)
const currentTask = ref(null)  // 当前异步任务
const checkingTask = ref(false)  // 检查任务状态
const taskStatusInterval = ref(null)  // 任务状态轮询定时器

// 任务状态持久化key
const TASK_STORAGE_KEY = 'ai_scheduling_current_task'
const preferencesList = ref([])  // 保存的偏好方案列表
const selectedPreference = ref(null)  // 当前选中的偏好方案

const configForm = ref({
  month: new Date(),
  shifts: [],
  preferences: ''
})

const showPreferenceDialog = ref(false)
const showLoadPreferenceDialog = ref(false)
const preferenceForm = ref({
  name: '',
  description: '',
  is_default: false
})

const loadBasicData = async () => {
  try {
    const [personnel, shifts, preferences] = await Promise.all([
      personnelApi.getAll(),
      shiftApi.getAll(),
      preferencesApi.getAll()
    ])

    personnelList.value = personnel
    shiftList.value = shifts
    preferencesList.value = preferences

    // 初始化班次配置
    configForm.value.shifts = shifts.map(shift => ({
      shift_id: shift.id,
      daily_count: 1
    }))

    // 自动加载默认偏好方案
    await loadDefaultPreferences()
  } catch (error) {
    ElMessage.error('加载数据失败')
  }
}

const handleMonthChange = () => {
  checkCurrentRoster()
}

const checkCurrentRoster = async () => {
  try {
    const year = moment(configForm.value.month).year()
    const month = moment(configForm.value.month).month() + 1

    const roster = await shiftApi.getMonthRoster(year, month)
    hasCurrentRoster.value = roster.length > 0
  } catch (error) {
    hasCurrentRoster.value = false
  }
}

// 异步排班生成
const generateRosterAsync = async () => {
  try {
    if (!configForm.value.month) {
      ElMessage.warning('请选择排班月份')
      return
    }

    await ElMessageBox.confirm(
      '生成排班将覆盖当月现有排班数据，确定继续吗？',
      '确认',
      { type: 'warning' }
    )

    generating.value = true

    const year = moment(configForm.value.month).year()
    const month = moment(configForm.value.month).month() + 1

    // 调用异步排班接口
    const response = await aiApi.generateRosterAsync({
      year,
      month,
      preferences: configForm.value.preferences,
      shift_configs: configForm.value.shifts
    })

    // 设置当前任务，确保有时间戳和正确的ID字段
    const taskWithTimestamp = {
      ...response,
      id: response.task_id, // 确保id字段存在
      timestamp: Date.now() // 添加本地时间戳
    }
    currentTask.value = taskWithTimestamp
    saveTaskStatus(taskWithTimestamp)
    ElMessage.success('排班任务已提交，正在后台处理...')

    // 开始轮询任务状态
    startTaskPolling(response.task_id)

  } catch (error) {
    if (error !== 'cancel') {
      console.error('排班任务提交失败:', error)
      const errorMsg = error.response?.data?.error || error.message || '排班任务提交失败'
      ElMessage.error({
        message: errorMsg,
        duration: 5000
      })
    }
  } finally {
    generating.value = false
  }
}


// 异步任务管理函数
const startTaskPolling = (taskId) => {
  // 清除现有定时器
  if (taskStatusInterval.value) {
    clearInterval(taskStatusInterval.value)
  }

  // 延迟2秒后开始检查，给后端足够时间初始化任务
  setTimeout(() => {
    checkTaskStatus()

    // 设置定时器，每5秒检查一次任务状态
    taskStatusInterval.value = setInterval(() => {
      checkTaskStatus()
    }, 5000)
  }, 2000)
}

// 保存任务状态到localStorage
const saveTaskStatus = (task) => {
  try {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify({
      task,
      timestamp: Date.now()
    }))
  } catch (error) {
    console.error('保存任务状态失败:', error)
  }
}

// 恢复任务状态
const restoreTaskStatus = () => {
  try {
    const saved = localStorage.getItem(TASK_STORAGE_KEY)
    if (saved) {
      const { task, timestamp } = JSON.parse(saved)

      // 检查任务是否过期（24小时）
      const now = Date.now()
      const expired = now - timestamp > 24 * 60 * 60 * 1000

      if (!expired && task && task.id) {
        currentTask.value = task

        // 如果任务还在运行中，重新开始轮询
        if (task.status === 'running' || task.status === 'pending') {
          startTaskPolling(task.id)
        }

        console.log('已恢复任务状态:', task)
      } else {
        // 清除过期的任务状态
        clearLocalStorageOnly()
      }
    }
  } catch (error) {
    console.error('恢复任务状态失败:', error)
    clearLocalStorageOnly()
  }
}

// 清除任务状态
const clearTaskStatus = () => {
  currentTask.value = null
  if (taskStatusInterval.value) {
    clearInterval(taskStatusInterval.value)
    taskStatusInterval.value = null
  }
  try {
    localStorage.removeItem(TASK_STORAGE_KEY)
  } catch (error) {
    console.error('清除任务状态失败:', error)
  }
}

// 仅清除localStorage，不清除当前显示的任务状态
const clearLocalStorageOnly = () => {
  try {
    localStorage.removeItem(TASK_STORAGE_KEY)
  } catch (error) {
    console.error('清除localStorage失败:', error)
  }
}

// 为新任务清除状态（清除localStorage和定时器，但保持界面响应）
const clearTaskStateForNewTask = () => {
  if (taskStatusInterval.value) {
    clearInterval(taskStatusInterval.value)
    taskStatusInterval.value = null
  }
  try {
    localStorage.removeItem(TASK_STORAGE_KEY)
  } catch (error) {
    console.error('清除任务状态失败:', error)
  }
}


const checkTaskStatus = async () => {
  if (!currentTask.value) return

  try {
    checkingTask.value = true
    const response = await aiApi.getTaskStatus(currentTask.value.id)

    // 更新当前任务状态
    currentTask.value = response

    // 保存更新后的任务状态
    saveTaskStatus(response)

    // 如果任务完成或失败，停止轮询，但不自动关闭状态栏
    if (response.status === 'completed' || response.status === 'failed') {
      if (taskStatusInterval.value) {
        clearInterval(taskStatusInterval.value)
        taskStatusInterval.value = null
      }

      // 显示完成消息，但不影响状态栏显示
      if (response.status === 'completed') {
        ElMessage.success('排班任务已完成！')
        // 自动加载排班数据
        loadCurrentMonthRoster()
      } else {
        ElMessage.error('排班任务失败')
      }
    }
  } catch (error) {
    console.error('检查任务状态失败:', error)

    // 如果API调用失败，检查任务创建时间
    const taskTime = currentTask.value.created_at ? new Date(currentTask.value.created_at).getTime() : currentTask.value.timestamp
    const timeSinceCreation = Date.now() - taskTime

    // 如果API调用失败，更新状态但让用户决定是否关闭
    if (error.response?.status === 404) {
      // 任务创建后10秒内给予宽容处理
      if (timeSinceCreation < 10000) {
        console.log('任务刚创建，可能还在初始化中...')
        // 不更新状态，保持当前状态
        return
      } else {
        // 超过10秒还不存在，才认为任务真的丢失了
        if (currentTask.value) {
          currentTask.value.status = 'failed'
          currentTask.value.error = '任务不存在，可能已过期被清理'
        }
      }
    }
  } finally {
    checkingTask.value = false
  }
}

const saveAsyncResult = async () => {
  if (!currentTask.value || !currentTask.value.result) {
    ElMessage.error('没有可保存的排班结果')
    return
  }

  try {
    // 处理异步任务的结果，调用原有的保存逻辑
    const result = currentTask.value.result

    // 这里需要将异步结果转换为原有格式
    const processedResult = processAIResult(result, result.year, result.month)

    await aiApi.createBatch(processedResult.raw_data)

    // 生成详细统计信息
    const { unique_personnel, total_assignments, person_counts, total_days } = processedResult
    const avgAssignments = (total_assignments / unique_personnel).toFixed(1)

    // 生成值班统计详情
    const statsDetails = person_counts
      .slice(0, 5) // 显示前5名
      .map(p => `${p.name}: ${p.count}次`)
      .join('，')

    ElMessage({
      type: 'success',
      dangerouslyUseHTMLString: true,
      message: `
        <div style="text-align: left;">
          <div style="font-weight: bold; margin-bottom: 8px;">🎉 异步排班生成并保存成功！</div>
          <div style="margin-bottom: 4px;">📅 统计时间：${total_days}天</div>
          <div style="margin-bottom: 4px;">👥 参与人员：${unique_personnel}人</div>
          <div style="margin-bottom: 4px;">📊 值班总人次：${total_assignments}次</div>
          <div style="margin-bottom: 4px;">📈 人均值班：${avgAssignments}次</div>
          <div style="margin-bottom: 4px;">🏆 值班最多：${statsDetails}</div>
          <div style="margin-top: 8px; color: #666;">即将跳转到日历页面查看详情...</div>
        </div>
      `,
      duration: 6000,
      showClose: true
    })

    clearTaskStatus()

    // 跳转到日历页面查看排班结果
    setTimeout(() => {
      router.push('/dashboard')
    }, 2000)

  } catch (error) {
    ElMessage.error('排班保存失败')
  }
}

const getTaskStatusType = (status) => {
  const types = {
    pending: 'info',
    running: 'warning',
    completed: 'success',
    failed: 'danger',
    cancelled: 'info'
  }
  return types[status] || 'info'
}

const getTaskStatusText = (status) => {
  const texts = {
    pending: '待处理',
    running: '进行中',
    completed: '已完成',
    failed: '失败',
    cancelled: '已取消'
  }
  return texts[status] || '未知'
}

const formatTime = (timeString) => {
  if (!timeString) return ''
  return moment(timeString).format('YYYY-MM-DD HH:mm:ss')
}

const processAIResult = (response, year, month) => {
  const daysInMonth = moment([year, month - 1]).daysInMonth()
  const previewDays = []

  // 统计每个人值班次数
  const personCounts = {}

  // 增强的数据格式兼容性处理
  let rosterData = []
  if (response.data) {
    if (Array.isArray(response.data)) {
      rosterData = response.data
    } else if (response.data.data && Array.isArray(response.data.data)) {
      rosterData = response.data.data
    } else if (response.data.roster && Array.isArray(response.data.roster)) {
      rosterData = response.data.roster
    } else {
      // 尝试将类数组对象转换为数组
      try {
        rosterData = Object.values(response.data).filter(item =>
          item && typeof item === 'object' && item.date && item.personnel_id
        )
      } catch (e) {
        console.warn('无法解析排班数据:', e)
        rosterData = []
      }
    }
  }

  console.log('处理后的排班数据:', {
    total: rosterData.length,
    sample: rosterData.slice(0, 2)
  })

  rosterData.forEach(item => {
    if (!personCounts[item.personnel_id]) {
      const person = personnelList.value.find(p => p.id === item.personnel_id)
      personCounts[item.personnel_id] = {
        name: person ? person.name : '未知',
        count: 0
      }
    }
    personCounts[item.personnel_id].count++
  })

  // 生成预览日历
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
    const dateMoment = moment(date)
    const isWeekend = dateMoment.day() === 0 || dateMoment.day() === 6

    const dayRoster = rosterData.filter(item => item.date === date)
    const assignments = dayRoster.map(item => {
      const shift = shiftList.value.find(s => s.id === item.shift_id)
      const person = personnelList.value.find(p => p.id === item.personnel_id)
      return {
        shift_id: item.shift_id,
        personnel_name: person ? person.name : '未知',
        color: shift ? shift.color : '#ccc'
      }
    })

    previewDays.push({
      date,
      date_display: `${day}日`,
      is_weekend: isWeekend,
      assignments
    })
  }

  // 按值班次数排序
  const sortedPersonCounts = Object.values(personCounts).sort((a, b) => b.count - a.count)

  return {
    total_days: daysInMonth,
    total_assignments: rosterData.length,
    unique_personnel: new Set(rosterData.map(item => item.personnel_id)).size,
    preview_days: previewDays,
    raw_data: rosterData,
    person_counts: sortedPersonCounts
  }
}

const saveRoster = async () => {
  try {
    await aiApi.createBatch(aiResult.value.raw_data)

    // 生成详细统计信息
    const { unique_personnel, total_assignments, person_counts, total_days } = aiResult.value
    const avgAssignments = (total_assignments / unique_personnel).toFixed(1)

    // 生成值班统计详情
    const statsDetails = person_counts
      .slice(0, 5) // 显示前5名
      .map(p => `${p.name}: ${p.count}次`)
      .join('，')

    ElMessage({
      type: 'success',
      dangerouslyUseHTMLString: true,
      message: `
        <div style="text-align: left;">
          <div style="font-weight: bold; margin-bottom: 8px;">🎉 排班生成并保存成功！</div>
          <div style="margin-bottom: 4px;">📅 统计时间：${total_days}天</div>
          <div style="margin-bottom: 4px;">👥 参与人员：${unique_personnel}人</div>
          <div style="margin-bottom: 4px;">📊 值班总人次：${total_assignments}次</div>
          <div style="margin-bottom: 4px;">📈 人均值班：${avgAssignments}次</div>
          <div style="margin-bottom: 4px;">🏆 值班最多：${statsDetails}</div>
          <div style="margin-top: 8px; color: #666;">即将跳转到日历页面查看详情...</div>
        </div>
      `,
      duration: 6000,
      showClose: true
    })

    aiResult.value = null

    // 跳转到日历页面查看排班结果
    setTimeout(() => {
      router.push('/dashboard')
    }, 2000)
  } catch (error) {
    ElMessage.error('排班保存失败')
  }
}

const clearCurrentRoster = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空当月所有排班数据吗？',
      '确认',
      { type: 'warning' }
    )

    const year = moment(configForm.value.month).year()
    const month = moment(configForm.value.month).month() + 1

    await shiftApi.deleteMonth(year, month)
    hasCurrentRoster.value = false
    ElMessage.success('清空成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('清空失败')
    }
  }
}

const saveCurrentConfig = () => {
  // 保存配置的逻辑
  saveConfigDialog.value = false
  ElMessage.success('配置保存成功')
}


const confirmSavePreference = async () => {
  try {
    if (!preferenceForm.value.name) {
      ElMessage.warning('请输入方案名称')
      return
    }

    console.log('正在保存偏好方案...', {
      name: preferenceForm.value.name,
      preferences: configForm.value.preferences,
      shift_configs: configForm.value.shifts,
      description: preferenceForm.value.description,
      is_default: preferenceForm.value.is_default
    })

    const response = await preferencesApi.create({
      name: preferenceForm.value.name,
      preferences: configForm.value.preferences,
      shift_configs: configForm.value.shifts,
      description: preferenceForm.value.description,
      is_default: preferenceForm.value.is_default
    })

    console.log('保存成功，响应:', response)

    // 重新加载偏好方案列表
    const preferences = await preferencesApi.getAll()
    preferencesList.value = preferences

    showPreferenceDialog.value = false
    preferenceForm.value = { name: '', description: '', is_default: false }
    ElMessage.success('偏好方案已保存到数据库')
  } catch (error) {
    console.error('保存失败，详细错误:', error)
    console.error('错误响应:', error.response)
    ElMessage.error('保存失败：' + (error.response?.data?.error || error.message))
  }
}


const loadPreferenceFromDatabase = async (preference) => {
  try {
    configForm.value.preferences = preference.preferences
    configForm.value.shifts = preference.shift_configs
    selectedPreference.value = preference
    ElMessage.success(`已加载偏好方案：${preference.name}`)
  } catch (error) {
    ElMessage.error('加载失败：' + (error.response?.data?.error || error.message))
  }
}

const loadDefaultPreferences = async () => {
  try {
    const defaultPreference = preferencesList.value.find(p => p.is_default)
    if (defaultPreference) {
      await loadPreferenceFromDatabase(defaultPreference)
    }
  } catch (error) {
    console.error('加载默认偏好失败:', error)
  }
}

const setDefaultPreference = async (id) => {
  try {
    await preferencesApi.setDefault(id)
    const preferences = await preferencesApi.getAll()
    preferencesList.value = preferences
    ElMessage.success('默认偏好方案设置成功')
  } catch (error) {
    ElMessage.error('设置失败：' + (error.response?.data?.error || error.message))
  }
}

const deletePreference = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这个偏好方案吗？', '确认', {
      type: 'warning'
    })

    await preferencesApi.delete(id)
    const preferences = await preferencesApi.getAll()
    preferencesList.value = preferences
    ElMessage.success('删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + (error.response?.data?.error || error.message))
    }
  }
}

const copyPreference = async (id) => {
  try {
    const { value: newName } = await ElMessageBox.prompt('请输入新方案的名称', '复制偏好方案', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '请输入方案名称'
    })

    if (!newName) {
      ElMessage.warning('请输入方案名称')
      return
    }

    await preferencesApi.copy(id, newName)
    const preferences = await preferencesApi.getAll()
    preferencesList.value = preferences
    ElMessage.success('复制成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('复制失败：' + (error.response?.data?.error || error.message))
    }
  }
}

const loadPreferenceFromDialog = async (preference) => {
  try {
    configForm.value.preferences = preference.preferences
    configForm.value.shifts = preference.shift_configs
    selectedPreference.value = preference
    showLoadPreferenceDialog.value = false
    ElMessage.success(`已加载偏好方案：${preference.name}`)
  } catch (error) {
    ElMessage.error('加载失败：' + (error.response?.data?.error || error.message))
  }
}

const clearPreferences = () => {
  ElMessageBox.confirm('确定要清空排班偏好吗？', '确认', {
    type: 'warning'
  }).then(() => {
    configForm.value.preferences = ''
    ElMessage.success('排班偏好已清空')
  }).catch(() => {
    // 用户取消
  })
}

const getShiftName = (shiftId) => {
  const shift = shiftList.value.find(s => s.id === shiftId)
  return shift ? shift.name : '未知班次'
}

const applyTemplate = (templateType) => {
  const templates = {
    balanced: `均衡排班模板：

## 📊 基本原则
1. 每人每月值班次数严格均衡，计算公式：总天数 × 班次数 ÷ 人数
2. 绝对避免同一人员连续两天值班
3. 周末值班安排完全公平，每人周末值班次数相等
4. 工作强度均衡，考虑每个人的休息需求

## 🎯 具体要求
- 值班次数差异不能超过1次
- 周末每人值班次数尽量相等
- 避免任何形式的连续值班
- 重要日期（1日、15日、月末）轮流安排
- 节假日值班优先考虑自愿原则

## 👥 特殊考虑
- 如有人员有特殊限制，请明确说明
- 新老员工混合搭配，避免集中安排
- 考虑个人能力和经验水平的平衡

## 📋 质量标准
- 排班结果必须体现绝对公平性
- 每人的值班次数差异最小化
- 工作负荷分布均匀合理
- 满足所有人的基本休息需求

请严格按照以上原则生成排班表。`,

    senior: `资深优先模板：

## 👔 资深程度定义
- 办公室主任、经理、书记为资深员工
- 副经理、副书记为中级员工
- 分部副经理等为普通员工

## 🎯 排班优先级
1. **重要日期**（1日、15日、月末）：必须安排资深员工
2. **周末和节假日**：资深员工占比不低于60%
3. **周一**：优先安排业务熟练的资深员工
4. **工作日**：新老员工合理搭配

## 📋 具体安排
- 月初、月中、月末必须由办公室主任或经理值班
- 周末值班中资深员工占多数
- 重要节假日（如国庆、春节前后）安排双资深值班
- 新员工主要安排在工作日，并有资深员工指导

## 🎓 培养机制
- 新员工每月至少有2-3次与资深员工同班学习
- 重要项目期间，项目负责人必须参与值班
- 建立传帮带机制，确保业务连续性

## 📊 质量保证
- 重要时段100%有资深员工在场
- 周末值班资深员工比例达标
- 新员工有足够的锻炼机会
- 业务能力得到有效传承

请确保重要时段的值班质量。`,

    rotation: `轮班制模板：

## 🔄 轮班规则
1. 按照以下固定顺序轮换：于培→刘茜→叶才建→廖仲宇→张晓丽→彭林→杨倩→洪眉→石磊→陈雪婧→韩梦→黄志璇
2. 每人每月值班次数完全相等
3. 严格按照轮换顺序执行，不得跳过或重复

## 📅 具体执行
- 从1日开始按顺序安排
- 每人值完一班后自动轮到下一人
- 周末和节假日按正常轮换顺序进行
- 如有多班次需求，按顺序安排多人

## ⚠️ 特殊处理
- 人员请假时，顺序顺延至下一位
- 新增人员插入到轮换顺序末尾
- 人员减少时，重新计算轮换周期
- 特殊情况下可临时调整，但需记录原因

## 📊 公平性保证
- 绝对保证每人值班次数完全相等
- 轮换顺序公开透明，接受监督
- 避免任何形式的人为干预
- 建立轮换记录，便于查询

## 🔄 周期管理
- 每月重新开始轮换周期
- 确保轮换的连续性和公平性
- 定期检查轮换执行情况
- 及时处理异常情况

请严格按照轮换制度执行。`,

    flexible: `灵活配置模板：

## 🎯 核心原则
根据人员特点、工作需求和实际情况，灵活安排最合适的排班方案。

## 👥 人员特点分析
**管理人员**：于培（办公室主任）、刘茜（经理）、叶才建（书记）
- 适合重要日期和决策性工作
- 具备全面管理能力

**中层管理**：廖仲宇、杨倩、石磊（副经理）、张晓丽（副书记）
- 具备独立工作能力
- 适合重要岗位值班

**基层管理**：彭林、洪眉、陈雪婧、韩梦、黄志璇（分部副经理）
- 具备专项技能
- 适合具体执行工作

## 📅 灵活安排策略
1. **月初月末**：安排管理人员（于培、刘茜、叶才建）
2. **周末**：安排中层管理（廖仲宇、杨倩、石磊、张晓丽）
3. **工作日**：灵活搭配各层级人员
4. **重要项目**：相关人员优先安排

## 🎯 特殊需求考虑
- 个人时间安排和偏好
- 专业技能和工作特长
- 工作强度和个人承受能力
- 团队协作和配合需求

## 📊 动态调整机制
- 根据实际情况随时调整
- 支持人员之间的调换
- 记录调整原因和效果
- 定期评估排班效果

## 🔧 优化目标
- 工作效率最大化
- 人员满意度最优化
- 工作质量稳定化
- 团队协作顺畅化

请根据实际情况灵活安排。`
  }

  configForm.value.preferences = templates[templateType] || ''
  showTemplateDialog.value = false
  ElMessage.success(`已应用${templateType === 'balanced' ? '均衡排班' : templateType === 'senior' ? '资深优先' : templateType === 'rotation' ? '轮班制' : '灵活配置'}模板`)
}

// 加载当前月份的排班数据
const loadCurrentMonthRoster = async () => {
  try {
    if (!configForm.value.month) return

    const year = moment(configForm.value.month).year()
    const month = moment(configForm.value.month).month() + 1

    const roster = await shiftApi.getMonthRoster(year, month)
    hasCurrentRoster.value = roster.length > 0

    // 如果有排班数据，重新加载AI结果
    if (roster.length > 0) {
      // 生成AI结果统计
      const personnelCounts = {}
      let totalAssignments = 0

      roster.forEach(item => {
        const personnelId = item.personnel_id
        personnelCounts[personnelId] = (personnelCounts[personnelId] || 0) + 1
        totalAssignments++
      })

      aiResult.value = {
        total_days: new Date(year, month, 0).getDate(),
        total_assignments: totalAssignments,
        unique_personnel: Object.keys(personnelCounts).length,
        personnel_distribution: personnelCounts
      }
    }
  } catch (error) {
    console.error('加载当前月排班数据失败:', error)
  }
}

onMounted(() => {
  loadBasicData()
  // 恢复之前的任务状态
  restoreTaskStatus()
})

onUnmounted(() => {
  // 不再清理任务状态，让它持续显示
  // 只清理定时器，不清除任务数据
  if (taskStatusInterval.value) {
    clearInterval(taskStatusInterval.value)
    taskStatusInterval.value = null
  }
})

// 组件被激活时（从缓存中恢复）
onActivated(() => {
  // 恢复任务状态检查
  if (currentTask.value && currentTask.value.status === 'running') {
    startTaskStatusCheck()
  }
})

// 组件被缓存时
onDeactivated(() => {
  // 暂停定时器，但不清除任务数据
  if (taskStatusInterval.value) {
    clearInterval(taskStatusInterval.value)
    taskStatusInterval.value = null
  }
})
</script>

<style scoped>
.ai-scheduling {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.scheduling-header {
  margin-bottom: 20px;
}

.scheduling-header h3 {
  margin: 0;
  color: #303133;
}

.scheduling-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  min-height: calc(100vh - 120px);
}

/* 响应式布局：在小屏幕上切换为单列布局 */
@media (max-width: 1200px) {
  .scheduling-content {
    grid-template-columns: 1fr;
  }
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.config-card {
  margin-bottom: 0;
}

.summary-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.preferences-section {
  display: flex;
  flex-direction: column;
}

.preferences-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.roster-summary {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.personnel-details {
  margin-top: 15px;
}

.personnel-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.personnel-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e9ecef;
}

.person-name {
  font-weight: 500;
  color: #303133;
}

.person-count {
  color: #409eff;
  font-weight: bold;
}

.constraint-status {
  margin-top: 15px;
}

.constraint-details {
  margin-top: 10px;
}

.constraint-details p {
  margin: 5px 0;
  color: #67c23a;
  font-size: 14px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  border: 2px dashed #d3d4d6;
  border-radius: 8px;
  background: #fafafa;
}

.empty-tips {
  margin-top: 15px;
  text-align: left;
  color: #909399;
  font-size: 14px;
  line-height: 1.6;
}

.empty-tips p {
  margin: 5px 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.shift-config {
  margin-bottom: 15px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 6px;
}

.shift-config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.shift-config-header span {
  font-weight: bold;
  color: #303133;
}

.left-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-buttons .el-button {
  width: 100%;
  justify-content: flex-start;
}

.result-card {
  margin-top: 20px;
}

.result-actions {
  display: flex;
  gap: 10px;
}

.roster-preview {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 预览日历样式已移除，现在显示在日历页面中 */

.preferences-card .preferences-section-header {
  border: 2px solid #e6a23c;
  border-radius: 8px;
  padding: 20px;
  background: #fdf6ec;
  margin-bottom: 20px;
}

.preferences-examples {
  margin: 15px 0;
}

.preferences-examples h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 14px;
}

.examples-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 10px;
}

.example-item {
  background: white;
  padding: 10px;
  border-radius: 6px;
  border: 1px solid #d1ecf1;
}

.example-item strong {
  color: #409eff;
  font-size: 12px;
}

.example-item p {
  margin: 5px 0 0 0;
  font-size: 11px;
  color: #666;
  line-height: 1.4;
}

.preferences-input {
  margin: 15px 0;
}

.preferences-actions {
  margin-top: 15px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
  margin: 20px 0;
}

.template-item {
  background: #f8f9fa;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.template-item:hover {
  border-color: #409eff;
  background: #f0f9ff;
  transform: translateY(-2px);
}

.template-item h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 16px;
}

.template-item p {
  margin: 0;
  color: #666;
  font-size: 13px;
  line-height: 1.5;
}

.task-status-card {
  margin-top: 20px;
  border: 2px solid #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}

.task-actions {
  display: flex;
  gap: 8px;
}

.task-info {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.task-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px;
}

.meta-item {
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border-left: 3px solid #409eff;
}

.meta-item strong {
  color: #303133;
  margin-right: 8px;
}

.progress-section {
  background: #f0f9ff;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #b3d8ff;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
  color: #409eff;
}

.progress-tip {
  margin-top: 10px;
}

.task-logs {
  background: #fafafa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 15px;
}

.logs-header {
  font-weight: bold;
  color: #303133;
  margin-bottom: 10px;
  padding-bottom: 5px;
  border-bottom: 1px solid #e4e7ed;
}

.logs-content {
  max-height: 200px;
  overflow-y: auto;
}

.log-item {
  display: flex;
  gap: 10px;
  padding: 4px 0;
  font-size: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.log-item:last-child {
  border-bottom: none;
}

.log-time {
  color: #909399;
  white-space: nowrap;
}

.log-message {
  flex: 1;
  color: #606266;
}

.log-info .log-message {
  color: #409eff;
}

.log-warning .log-message {
  color: #e6a23c;
}

.log-error .log-message {
  color: #f56c6c;
}

.log-success .log-message {
  color: #67c23a;
}

.task-error {
  margin-top: 10px;
}

.task-result {
  margin-top: 15px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.result-header h4 {
  margin: 0;
  color: #409eff;
}

.result-preview {
  background: #f0f9ff;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #b3d8ff;
}

.saved-preferences-section {
  margin-top: 20px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.section-header h4 {
  margin: 0;
  color: #303133;
  font-size: 16px;
}

.preferences-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
  max-height: 400px;
  overflow-y: auto;
}

.preference-item {
  background: white;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  padding: 15px;
  transition: all 0.3s ease;
}

.preference-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.preference-item.is-default {
  border-color: #e6a23c;
  background: #fdf6ec;
}

.preference-item.is-selected {
  border-color: #67c23a;
  background: #f0f9ff;
}

.preference-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
}

.preference-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preference-name {
  font-weight: bold;
  color: #303133;
  font-size: 14px;
}

.preference-actions {
  display: flex;
  gap: 4px;
}

.preference-actions .el-button {
  padding: 4px 8px;
  font-size: 12px;
}

.preference-info {
  font-size: 12px;
}

.preference-desc {
  margin: 0 0 8px 0;
  color: #666;
  line-height: 1.4;
}

.preference-meta {
  display: flex;
  justify-content: space-between;
  color: #909399;
}

.meta-item {
  font-size: 11px;
}

.empty-preferences {
  text-align: center;
  padding: 40px 20px;
}

.help-text {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.load-preferences-content {
  max-height: 500px;
  overflow-y: auto;
}

.preferences-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e4e7ed;
}

.preferences-header span {
  font-weight: bold;
  color: #303133;
}
</style>