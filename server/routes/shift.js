const express = require('express');
const router = express.Router();
const ShiftController = require('../controllers/shift');

const controller = new ShiftController();

// 获取所有班次
router.get('/', controller.getAllShifts);

// 获取单个班次
router.get('/:id', controller.getShift);

// 创建班次
router.post('/', controller.createShift);

// 更新班次
router.put('/:id', controller.updateShift);

// 删除班次
router.delete('/:id', controller.deleteShift);

module.exports = router;