import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue')
  },
  {
    path: '/personnel',
    name: 'Personnel',
    component: () => import('../views/Personnel.vue')
  },
  {
    path: '/shifts',
    name: 'Shifts',
    component: () => import('../views/Shifts.vue')
  },
  {
    path: '/ai-scheduling',
    name: 'AIScheduling',
    component: () => import('../views/AIScheduling.vue')
  },
  {
    path: '/ai-debug',
    name: 'AIDebug',
    component: () => import('../views/AIDebug.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router