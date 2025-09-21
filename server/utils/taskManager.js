const { v4: uuidv4 } = require('uuid');

class TaskManager {
  constructor() {
    this.tasks = new Map();
    this.runningTasks = new Map();
  }

  // 创建任务
  async createTask(taskData) {
    const task = {
      id: uuidv4(),
      type: taskData.type,
      title: taskData.title,
      status: 'pending',
      progress: 0,
      payload: taskData.payload,
      result: null,
      error: null,
      created_at: new Date(),
      started_at: null,
      completed_at: null,
      estimated_duration: taskData.estimated_duration || 300000, // 5分钟
      logs: []
    };

    this.tasks.set(task.id, task);

    // 记录日志
    this.addTaskLog(task.id, 'Task created', 'info');

    return task;
  }

  // 执行任务
  async executeTask(taskId, taskFunction) {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    // 检查任务是否已经在运行
    if (this.runningTasks.has(taskId)) {
      throw new Error('Task is already running');
    }

    // 更新任务状态
    await this.updateTask(taskId, {
      status: 'running',
      started_at: new Date()
    });

    this.runningTasks.set(taskId, task);
    this.addTaskLog(taskId, 'Task execution started', 'info');

    try {
      // 执行任务函数
      const result = await taskFunction();

      // 任务完成
      await this.updateTask(taskId, {
        status: 'completed',
        result: result,
        progress: 100,
        completed_at: new Date()
      });

      this.addTaskLog(taskId, 'Task completed successfully', 'success');

    } catch (error) {
      // 任务失败
      await this.updateTask(taskId, {
        status: 'failed',
        error: error.message || 'Task execution failed',
        completed_at: new Date()
      });

      this.addTaskLog(taskId, `Task failed: ${error.message}`, 'error');
      throw error;
    } finally {
      // 从运行中任务列表移除
      this.runningTasks.delete(taskId);
    }
  }

  // 更新任务
  async updateTask(taskId, updates) {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    // 更新任务字段
    Object.assign(task, updates);

    // 如果有进度更新，记录日志
    if (updates.progress !== undefined) {
      this.addTaskLog(taskId, `Progress updated to ${updates.progress}%`, 'info');
    }

    return task;
  }

  // 获取任务
  async getTask(taskId) {
    return this.tasks.get(taskId);
  }

  // 获取所有任务
  async getAllTasks() {
    return Array.from(this.tasks.values()).sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );
  }

  // 删除任务
  async deleteTask(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    // 如果任务正在运行，等待它完成
    if (this.runningTasks.has(taskId)) {
      // 这里可以添加取消任务的逻辑
      console.log(`Task ${taskId} is still running, will be removed when completed`);
    }

    this.tasks.delete(taskId);
    this.addTaskLog(taskId, 'Task deleted', 'info');
  }

  // 添加任务日志
  addTaskLog(taskId, message, level = 'info') {
    const task = this.tasks.get(taskId);
    if (!task) return;

    task.logs.push({
      timestamp: new Date(),
      level: level,
      message: message
    });

    // 限制日志数量，避免内存溢出
    if (task.logs.length > 100) {
      task.logs = task.logs.slice(-50);
    }
  }

  // 清理过期任务
  async cleanupOldTasks(maxAge = 24 * 60 * 60 * 1000) { // 24小时
    const now = new Date();
    const tasksToDelete = [];

    for (const [taskId, task] of this.tasks) {
      const taskAge = now - new Date(task.created_at);
      if (taskAge > maxAge && task.status !== 'running') {
        tasksToDelete.push(taskId);
      }
    }

    for (const taskId of tasksToDelete) {
      await this.deleteTask(taskId);
    }

    return tasksToDelete.length;
  }

  // 获取任务统计
  async getTaskStats() {
    const tasks = Array.from(this.tasks.values());
    const stats = {
      total: tasks.length,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      avgDuration: 0
    };

    let totalDuration = 0;
    let completedCount = 0;

    for (const task of tasks) {
      stats[task.status]++;

      if (task.status === 'completed' && task.started_at && task.completed_at) {
        totalDuration += new Date(task.completed_at) - new Date(task.started_at);
        completedCount++;
      }
    }

    if (completedCount > 0) {
      stats.avgDuration = Math.round(totalDuration / completedCount);
    }

    return stats;
  }

  // 取消任务
  async cancelTask(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    if (task.status === 'completed' || task.status === 'failed') {
      throw new Error('Cannot cancel completed or failed task');
    }

    if (task.status === 'running') {
      // 标记任务为取消状态
      await this.updateTask(taskId, {
        status: 'cancelled',
        completed_at: new Date()
      });

      this.runningTasks.delete(taskId);
      this.addTaskLog(taskId, 'Task cancelled by user', 'warning');
    } else {
      // 待处理的任务直接删除
      await this.deleteTask(taskId);
    }
  }
}

module.exports = TaskManager;