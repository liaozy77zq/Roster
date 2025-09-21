<template>
  <div class="shifts">
    <div class="shifts-header">
      <h3>班次管理</h3>
      <el-button type="primary" @click="showAddDialog">
        <el-icon><Plus /></el-icon>
        添加班次
      </el-button>
    </div>

    <div class="shifts-content">
      <el-table :data="shiftList" border style="width: 100%">
        <el-table-column prop="name" label="班次名称" width="150" />
        <el-table-column label="时间" width="200">
          <template #default="scope">
            {{ scope.row.start_time }} - {{ scope.row.end_time }}
          </template>
        </el-table-column>
        <el-table-column prop="total_assignments" label="排班次数" width="120" />
        <el-table-column label="颜色" width="120">
          <template #default="scope">
            <div class="color-indicator" :style="{ backgroundColor: scope.row.color }"></div>
          </template>
        </el-table-column>
        <el-table-column prop="is_active" label="状态" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.is_active ? 'success' : 'danger'">
              {{ scope.row.is_active ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" fixed="right">
          <template #default="scope">
            <el-button type="primary" size="small" @click="editShift(scope.row)">
              编辑
            </el-button>
            <el-button type="danger" size="small" @click="deleteShift(scope.row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="班次名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入班次名称" />
        </el-form-item>
        <el-form-item label="开始时间" prop="start_time">
          <el-time-picker
            v-model="form.start_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="选择开始时间"
          />
        </el-form-item>
        <el-form-item label="结束时间" prop="end_time">
          <el-time-picker
            v-model="form.end_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="选择结束时间"
          />
        </el-form-item>
        <el-form-item label="颜色" prop="color">
          <el-color-picker v-model="form.color" show-alpha />
        </el-form-item>
        <el-form-item label="状态" prop="is_active">
          <el-switch v-model="form.is_active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { shiftApi } from '@/utils/api'

const shiftList = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref()
const isEdit = ref(false)
const currentId = ref(null)

const form = ref({
  name: '',
  start_time: '',
  end_time: '',
  color: '#1890ff',
  is_active: true
})

const rules = {
  name: [
    { required: true, message: '请输入班次名称', trigger: 'blur' }
  ],
  start_time: [
    { required: true, message: '请选择开始时间', trigger: 'change' }
  ],
  end_time: [
    { required: true, message: '请选择结束时间', trigger: 'change' }
  ]
}

const loadShifts = async () => {
  try {
    const response = await shiftApi.getAll()
    shiftList.value = response
  } catch (error) {
    ElMessage.error('加载班次列表失败')
  }
}

const showAddDialog = () => {
  dialogTitle.value = '添加班次'
  isEdit.value = false
  form.value = {
    name: '',
    start_time: '',
    end_time: '',
    color: '#1890ff',
    is_active: true
  }
  dialogVisible.value = true
}

const editShift = (row) => {
  dialogTitle.value = '编辑班次'
  isEdit.value = true
  currentId.value = row.id
  form.value = {
    name: row.name,
    start_time: row.start_time,
    end_time: row.end_time,
    color: row.color,
    is_active: row.is_active
  }
  dialogVisible.value = true
}

const submitForm = async () => {
  try {
    await formRef.value.validate()

    if (isEdit.value) {
      await shiftApi.update(currentId.value, form.value)
      ElMessage.success('班次更新成功')
    } else {
      await shiftApi.create(form.value)
      ElMessage.success('班次添加成功')
    }

    dialogVisible.value = false
    loadShifts()
  } catch (error) {
    if (error.response) {
      ElMessage.error(error.response.data.error || '操作失败')
    } else {
      ElMessage.error('操作失败')
    }
  }
}

const deleteShift = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除班次"${row.name}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await shiftApi.delete(row.id)
    ElMessage.success('班次删除成功')
    loadShifts()
  } catch (error) {
    if (error !== 'cancel') {
      if (error.response && error.response.data.hasRoster) {
        ElMessage.error('该班次有排班记录，无法删除')
      } else {
        ElMessage.error('删除失败')
      }
    }
  }
}

onMounted(() => {
  loadShifts()
})
</script>

<style scoped>
.shifts {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.shifts-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.shifts-header h3 {
  margin: 0;
  color: #303133;
}

.shifts-content {
  margin-top: 20px;
}

.color-indicator {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid #ddd;
  display: inline-block;
}
</style>