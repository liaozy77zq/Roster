<template>
  <div class="personnel">
    <div class="personnel-header">
      <h3>人员管理</h3>
      <el-button type="primary" @click="showAddDialog">
        <el-icon><Plus /></el-icon>
        添加人员
      </el-button>
    </div>

    <div class="personnel-content">
      <el-table :data="personnelList" border style="width: 100%">
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="employee_id" label="员工号" width="120" />
        <el-table-column prop="department" label="部门" width="120" />
        <el-table-column prop="position" label="岗位" width="120" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === '在岗' ? 'success' : 'danger'">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="contact_phone" label="联系方式" width="130" />
        <el-table-column prop="total_shifts" label="值班次数" width="100" />
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" fixed="right" width="150">
          <template #default="scope">
            <el-button type="primary" size="small" @click="editPersonnel(scope.row)">
              编辑
            </el-button>
            <el-button type="danger" size="small" @click="deletePersonnel(scope.row)">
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
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="员工号" prop="employee_id">
          <el-input v-model="form.employee_id" placeholder="请输入员工号（可选）" />
        </el-form-item>
        <el-form-item label="部门" prop="department">
          <el-input v-model="form.department" placeholder="请输入部门（可选）" />
        </el-form-item>
        <el-form-item label="岗位" prop="position">
          <el-input v-model="form.position" placeholder="请输入岗位（可选）" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" placeholder="请选择状态">
            <el-option label="在岗" value="在岗" />
            <el-option label="不在岗" value="不在岗" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系方式" prop="contact_phone">
          <el-input v-model="form.contact_phone" placeholder="请输入手机号码（可选）" />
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
import { personnelApi } from '@/utils/api'

const personnelList = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref()
const isEdit = ref(false)
const currentId = ref(null)

const form = ref({
  name: '',
  employee_id: '',
  department: '',
  position: '',
  status: '在岗',
  contact_phone: ''
})

const rules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ]
}

const loadPersonnel = async () => {
  try {
    const response = await personnelApi.getAll()
    personnelList.value = response
  } catch (error) {
    ElMessage.error('加载人员列表失败')
  }
}

const showAddDialog = () => {
  dialogTitle.value = '添加人员'
  isEdit.value = false
  form.value = {
    name: '',
    employee_id: '',
    department: '',
    position: '',
    status: '在岗',
    contact_phone: ''
  }
  dialogVisible.value = true
}

const editPersonnel = (row) => {
  dialogTitle.value = '编辑人员'
  isEdit.value = true
  currentId.value = row.id
  form.value = {
    name: row.name,
    employee_id: row.employee_id || '',
    department: row.department,
    position: row.position,
    status: row.status || '在岗',
    contact_phone: row.contact_phone || ''
  }
  dialogVisible.value = true
}

const submitForm = async () => {
  try {
    await formRef.value.validate()

    if (isEdit.value) {
      await personnelApi.update(currentId.value, form.value)
      ElMessage.success('人员更新成功')
    } else {
      await personnelApi.create(form.value)
      ElMessage.success('人员添加成功')
    }

    dialogVisible.value = false
    loadPersonnel()
  } catch (error) {
    if (error.response) {
      ElMessage.error(error.response.data.error || '操作失败')
    } else {
      ElMessage.error('操作失败')
    }
  }
}

const deletePersonnel = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除人员"${row.name}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await personnelApi.delete(row.id)
    ElMessage.success('人员删除成功')
    loadPersonnel()
  } catch (error) {
    if (error !== 'cancel') {
      if (error.response && error.response.data.hasRoster) {
        ElMessage.error('该人员有排班记录，无法删除')
      } else {
        ElMessage.error('删除失败')
      }
    }
  }
}

onMounted(() => {
  loadPersonnel()
})
</script>

<style scoped>
.personnel {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.personnel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.personnel-header h3 {
  margin: 0;
  color: #303133;
}

.personnel-content {
  margin-top: 20px;
}
</style>