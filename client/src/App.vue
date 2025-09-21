<template>
  <div id="app">
    <el-container>
      <el-aside width="200px">
        <div class="logo">
          <h3>智能排班系统</h3>
        </div>
        <el-menu
          :default-active="$route.path"
          router
          class="el-menu-vertical"
        >
          <el-menu-item index="/dashboard">
            <el-icon><Calendar /></el-icon>
            <span>排班日历</span>
          </el-menu-item>
          <el-menu-item index="/personnel">
            <el-icon><User /></el-icon>
            <span>人员管理</span>
          </el-menu-item>
          <el-menu-item index="/shifts">
            <el-icon><Clock /></el-icon>
            <span>班次管理</span>
          </el-menu-item>
          <el-menu-item index="/ai-scheduling">
            <el-icon><MagicStick /></el-icon>
            <span>智能排班</span>
          </el-menu-item>
          <el-menu-item index="/ai-debug">
            <el-icon><View /></el-icon>
            <span>AI调试</span>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-container>
        <el-header>
          <div class="header-content">
            <h2>{{ getPageTitle() }}</h2>
          </div>
        </el-header>

        <el-main>
          <router-view v-slot="{ Component, route }">
            <keep-alive v-if="route.path === '/ai-scheduling'">
              <component :is="Component" />
            </keep-alive>
            <component v-else :is="Component" />
          </router-view>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import { Calendar, User, Clock, MagicStick, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()

const getPageTitle = () => {
  const titles = {
    '/dashboard': '排班日历',
    '/personnel': '人员管理',
    '/shifts': '班次管理',
    '/ai-scheduling': '智能排班',
    '/ai-debug': 'AI调试'
  }
  return titles[route.path] || '智能排班系统'
}

</script>

<style scoped>
#app {
  height: 100vh;
  font-family: 'Microsoft YaHei', sans-serif;
}

.el-container {
  height: 100%;
}

.el-aside {
  background-color: #545c64;
  color: #fff;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #434a50;
}

.logo h3 {
  margin: 0;
  color: #fff;
  font-size: 16px;
}

.el-menu-vertical {
  border-right: none;
  background-color: #545c64;
}

.el-menu-vertical .el-menu-item {
  color: #fff;
  background-color: #545c64;
  border-left: 3px solid transparent;
}

.el-menu-vertical .el-menu-item:hover {
  background-color: #434a50;
  border-left-color: #1890ff;
}

.el-menu-vertical .el-menu-item.is-active {
  background-color: #1890ff;
  color: #fff;
  border-left-color: #fff;
}

.el-menu-vertical .el-menu-item i {
  color: #fff;
}

.el-menu-vertical .el-menu-item:hover i,
.el-menu-vertical .el-menu-item.is-active i {
  color: #fff;
}

.el-header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  padding: 0 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}

.header-content h2 {
  margin: 0;
  color: #303133;
  font-size: 18px;
}

.el-main {
  background-color: #f5f7fa;
  padding: 20px;
}
</style>