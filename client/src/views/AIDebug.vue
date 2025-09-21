<template>
  <div class="ai-debug">
    <div class="debug-header">
      <h3>AI调试信息</h3>
      <div class="filter-controls">
        <el-date-picker
          v-model="selectedMonth"
          type="month"
          placeholder="选择月份"
          format="YYYY年MM月"
          value-format="YYYY-MM"
          @change="loadDebugLogs"
        />
        <el-button type="primary" @click="loadDebugLogs">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
        <el-button type="danger" @click="deleteAllDebugLogs" :loading="deletingAll">
          <el-icon><Delete /></el-icon>
          清空所有日志
        </el-button>
      </div>
    </div>

    <div class="debug-content">
      <el-table :data="debugLogs" border style="width: 100%">
        <el-table-column prop="created_at" label="生成时间" width="180">
          <template #default="scope">
            {{ formatDateTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="year" label="年份" width="80" />
        <el-table-column prop="month" label="月份" width="80" />
        <el-table-column prop="token_count" label="Token数量" width="120" />
        <el-table-column prop="response_time" label="响应时间(ms)" width="140" />
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button type="primary" size="small" @click="viewDetails(scope.row)">
              查看详情
            </el-button>
            <el-button type="danger" size="small" @click="deleteDebugLog(scope.row)" :loading="deletingId === scope.row.id">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailDialog"
      title="AI调试详情"
      width="90%"
      max-width="1200px"
    >
      <div v-if="selectedLog" class="debug-details">
        <el-descriptions title="基本信息" :column="3" border>
          <el-descriptions-item label="生成时间">{{ formatDateTime(selectedLog.created_at) }}</el-descriptions-item>
          <el-descriptions-item label="年份">{{ selectedLog.year }}</el-descriptions-item>
          <el-descriptions-item label="月份">{{ selectedLog.month }}</el-descriptions-item>
          <el-descriptions-item label="Token数量">{{ selectedLog.token_count }}</el-descriptions-item>
          <el-descriptions-item label="响应时间">{{ selectedLog.response_time }}ms</el-descriptions-item>
          <el-descriptions-item label="记录ID">{{ selectedLog.id }}</el-descriptions-item>
        </el-descriptions>

        <div class="detail-section">
          <h4><el-icon><View /></el-icon> 发送给AI的提示词</h4>
          <el-card class="prompt-card">
            <div class="prompt-header">
              <el-tag type="info">提示词长度: {{ selectedLog.prompt?.length || 0 }} 字符</el-tag>
              <el-tag type="warning">生成时间: {{ formatDateTime(selectedLog.created_at) }}</el-tag>
            </div>
            <div class="prompt-content">
              <pre>{{ selectedLog.prompt }}</pre>
            </div>
          </el-card>
        </div>

        <div class="detail-section">
          <h4><el-icon><View /></el-icon> AI的完整响应</h4>
          <el-card class="response-card">
            <div class="response-header">
              <el-tag type="success">响应时间: {{ selectedLog.response_time }}ms</el-tag>
              <el-tag type="info">Token数量: {{ selectedLog.token_count || 0 }}</el-tag>
              <el-tag v-if="isDeepThinking(parsedResponse)" type="primary">深度思考模式</el-tag>
            </div>

            <div class="response-content">
              <div v-if="parsedResponse" class="structured-response">

                <!-- 深度思考内容 -->
                <div v-if="hasReasoningContent(parsedResponse)" class="reasoning-content">
                  <h5><el-icon class="thinking-icon"><View /></el-icon>AI深度思考过程:</h5>
                  <el-alert
                    :title="`思考过程长度: ${getReasoningContent(parsedResponse).length} 字符`"
                    type="info"
                    :closable="false"
                    show-icon
                  />
                  <div class="thinking-process">
                    <pre>{{ getReasoningContent(parsedResponse) }}</pre>
                  </div>
                </div>

                <!-- 普通回复内容 -->
                <div class="response-message">
                  <h5>AI回复内容:</h5>
                  <div class="message-content">{{ parsedResponse.choices?.[0]?.message?.content || '无内容' }}</div>
                </div>

                <!-- 响应元信息 -->
                <div class="response-meta">
                  <h5>响应元信息:</h5>
                  <div class="meta-info">
                    <el-descriptions :column="2" border>
                      <el-descriptions-item label="模型">{{ parsedResponse.model }}</el-descriptions-item>
                      <el-descriptions-item label="请求ID">{{ parsedResponse.request_id }}</el-descriptions-item>
                      <el-descriptions-item label="总Token">{{ parsedResponse.usage?.total_tokens || 0 }}</el-descriptions-item>
                      <el-descriptions-item label="提示词Token">{{ parsedResponse.usage?.prompt_tokens || 0 }}</el-descriptions-item>
                      <el-descriptions-item label="完成Token">{{ parsedResponse.usage?.completion_tokens || 0 }}</el-descriptions-item>
                      <el-descriptions-item label="结束原因">{{ parsedResponse.choices?.[0]?.finish_reason }}</el-descriptions-item>
                    </el-descriptions>
                  </div>
                </div>

                <!-- 提取的排班数据 -->
                <div v-if="extractedRoster.length > 0" class="extracted-roster">
                  <h5>提取的排班数据 ({{ extractedRoster.length }}条):</h5>
                  <div class="roster-grid">
                    <div v-for="(item, index) in extractedRoster.slice(0, 10)" :key="index" class="roster-item">
                      {{ item.date }}: {{ item.personnel }}
                    </div>
                    <div v-if="extractedRoster.length > 10" class="roster-more">
                      ... 还有 {{ extractedRoster.length - 10 }} 条
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="raw-response">
                <h5>原始响应数据:</h5>
                <pre class="code-content">{{ selectedLog.response }}</pre>
              </div>
            </div>
          </el-card>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailDialog = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, View, Delete } from '@element-plus/icons-vue'
import { aiApi } from '@/utils/api'
import moment from 'moment'

const debugLogs = ref([])
const selectedMonth = ref('')
const detailDialog = ref(false)
const selectedLog = ref(null)

// 删除相关变量
const deletingId = ref(null)
const deletingAll = ref(false)

const parsedResponse = computed(() => {
  if (!selectedLog.value?.response) return null
  try {
    return JSON.parse(selectedLog.value.response)
  } catch {
    return null
  }
})

const extractedRoster = computed(() => {
  if (!parsedResponse.value) return []
  try {
    const content = parsedResponse.value.choices?.[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return parsed.roster || []
    }
  } catch {
    // 忽略解析错误
  }
  return []
})

// 检查是否为深度思考模式
const isDeepThinking = (response) => {
  return response.choices?.[0]?.message?.reasoning_content || false
}

// 检查是否有思考内容
const hasReasoningContent = (response) => {
  const reasoning = response.choices?.[0]?.message?.reasoning_content
  return reasoning && reasoning.trim().length > 0
}

// 获取思考内容
const getReasoningContent = (response) => {
  return response.choices?.[0]?.message?.reasoning_content || ''
}

const formatDateTime = (dateTime) => {
  return moment(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

const loadDebugLogs = async () => {
  try {
    let year = null
    let month = null

    if (selectedMonth.value) {
      const [y, m] = selectedMonth.value.split('-')
      year = parseInt(y)
      month = parseInt(m)
    }

    console.log('正在加载调试日志...', { year, month })
    const response = await aiApi.getDebugLogs(year, month)
    console.log('获取到的调试日志:', response)

    // 确保response是数组
    if (Array.isArray(response)) {
      debugLogs.value = response
    } else if (response && response.data) {
      debugLogs.value = response.data
    } else {
      debugLogs.value = []
      console.warn('调试日志格式异常:', response)
    }

    console.log('处理后的调试日志:', debugLogs.value)
  } catch (error) {
    console.error('加载调试日志失败:', error)
    ElMessage.error('加载调试日志失败')
  }
}

const viewDetails = (log) => {
  selectedLog.value = log
  detailDialog.value = true
}

// 删除相关方法
const deleteDebugLog = async (log) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条调试日志吗？',
      '确认',
      { type: 'warning' }
    )

    deletingId.value = log.id
    await aiApi.deleteDebugLogs(log.year, log.month)

    ElMessage.success('删除成功')
    loadDebugLogs()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  } finally {
    deletingId.value = null
  }
}

const deleteAllDebugLogs = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要删除所有调试日志吗？此操作不可恢复！',
      '确认',
      { type: 'warning' }
    )

    deletingAll.value = true
    const result = await aiApi.deleteAllDebugLogs()

    ElMessage.success(result.message)
    debugLogs.value = []
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  } finally {
    deletingAll.value = false
  }
}

onMounted(() => {
  loadDebugLogs()
})
</script>

<style scoped>
.ai-debug {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.debug-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.debug-header h3 {
  margin: 0;
  color: #303133;
}

.filter-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}

.debug-content {
  margin-top: 20px;
}

.detail-section {
  margin-top: 20px;
}

.detail-section h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.prompt-card,
.response-card {
  margin-bottom: 20px;
}

.code-content {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 400px;
  overflow-y: auto;
}

.response-content {
  max-height: 600px;
  overflow-y: auto;
}

.structured-response {
  padding: 15px;
}

.response-info {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  flex-wrap: wrap;
}

.response-message h5 {
  margin: 0 0 10px 0;
  color: #409EFF;
  font-size: 14px;
}

.message-content {
  background: #f0f9ff;
  padding: 15px;
  border-radius: 4px;
  border-left: 4px solid #409EFF;
  white-space: pre-wrap;
  line-height: 1.6;
}

.extracted-roster h5 {
  margin: 15px 0 10px 0;
  color: #67C23A;
  font-size: 14px;
}

.roster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 8px;
  background: #f0f9ff;
  padding: 15px;
  border-radius: 4px;
}

.roster-item {
  padding: 5px 10px;
  background: white;
  border-radius: 3px;
  font-size: 12px;
  border: 1px solid #d1ecf1;
}

.roster-more {
  grid-column: 1 / -1;
  text-align: center;
  color: #666;
  font-style: italic;
  font-size: 12px;
}

/* 深度思考过程样式 */
.reasoning-content {
  margin: 20px 0;
}

.reasoning-content h5 {
  margin: 0 0 10px 0;
  color: #409EFF;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.thinking-icon {
  color: #409EFF;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.6; }
  100% { opacity: 1; }
}

.thinking-process {
  background: #f0f9ff;
  border: 1px solid #409EFF;
  border-radius: 8px;
  padding: 15px;
  max-height: 400px;
  overflow-y: auto;
}

.thinking-process pre {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #2c3e50;
}

.prompt-header,
.response-header {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  flex-wrap: wrap;
}

.prompt-content pre,
.response-content pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #2c3e50;
}
</style>