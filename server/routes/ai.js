const express = require('express');
const router = express.Router();
const AIController = require('../controllers/ai');

const controller = new AIController();

// 生成排班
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