const express = require('express');
const router = express.Router();
const RosterController = require('../controllers/roster');

const controller = new RosterController();

// 获取排班列表
router.get('/', controller.getRosterList);

// 获取某月的排班
router.get('/month/:year/:month', controller.getMonthRoster);

// 创建排班记录
router.post('/', controller.createRoster);

// 批量创建排班记录
router.post('/batch', controller.createBatchRoster);

// 更新排班记录
router.put('/:id', controller.updateRoster);

// 删除排班记录
router.delete('/:id', controller.deleteRoster);

// 删除某月所有排班
router.delete('/month/:year/:month', controller.deleteMonthRoster);

// 导出Excel
router.get('/export/:year/:month', controller.exportExcel);

module.exports = router;