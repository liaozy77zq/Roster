const express = require('express');
const router = express.Router();
const AIController = require('../controllers/ai');
const TaskManager = require('../utils/taskManager');

const controller = new AIController();
const taskManager = new TaskManager();

// 生成排班（异步版本）
router.post('/generate-roster-async', async (req, res) => {
  try {
    const { year, month, preferences, shift_configs } = req.body;

    // 创建任务
    const task = await taskManager.createTask({
      type: 'ai_scheduling',
      title: `${year}年${month}月智能排班`,
      payload: { year, month, preferences, shift_configs }
    });

    // 立即返回任务ID，让前端可以追踪进度
    res.json({
      task_id: task.id,
      status: 'pending',
      message: '排班任务已创建，正在处理中...'
    });

    // 在后台异步执行任务
    taskManager.executeTask(task.id, async () => {
      try {
        // 调用原有的AI排班逻辑
        const result = await new Promise((resolve, reject) => {
          // 模拟req, res对象
          const mockReq = { body: { year, month, preferences, shift_configs } };
          const mockRes = {
            json: (data) => resolve(data),
            status: (code) => ({
              json: (data) => reject({ status: code, data })
            })
          };

          controller.generateRoster(mockReq, mockRes);
        });

        await taskManager.updateTask(task.id, {
          status: 'completed',
          result: result,
          progress: 100
        });
      } catch (error) {
        await taskManager.updateTask(task.id, {
          status: 'failed',
          error: error.message || '排班生成失败',
          progress: 0
        });
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取任务状态
router.get('/task/:taskId', async (req, res) => {
  try {
    const task = await taskManager.getTask(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: '任务不存在' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取所有任务列表
router.get('/tasks', async (req, res) => {
  try {
    const tasks = await taskManager.getAllTasks();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 删除任务
router.delete('/task/:taskId', async (req, res) => {
  try {
    await taskManager.deleteTask(req.params.taskId);
    res.json({ message: '任务已删除' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 生成排班（同步版本，保持兼容）
router.post('/generate-roster', controller.generateRoster);

// 流式生成排班
router.post('/generate-roster-streaming', controller.generateRosterStreaming);

// 获取排班配置
router.get('/config/:year/:month', controller.getConfig);

// 保存排班配置
router.post('/config', controller.saveConfig);

// 获取AI调试日志
router.get('/debug-logs/:year?/:month?', controller.getDebugLogs);

// 删除指定年月的AI调试日志
router.delete('/debug-logs/:year?/:month?', controller.deleteDebugLogs);

// 删除所有AI调试日志
router.delete('/debug-logs', controller.deleteAllDebugLogs);

// 验证排班质量
router.get('/validate-roster/:year/:month', controller.validateRoster);

module.exports = router;