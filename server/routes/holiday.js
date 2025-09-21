const express = require('express');
const router = express.Router();
const HolidayController = require('../controllers/holiday');

const controller = new HolidayController();

// 获取月份日期信息
router.get('/month/:year/:month', controller.getMonthInfo);

// 获取特定日期信息
router.get('/date/:date', controller.getDateInfo);

// 添加节假日
router.post('/holiday', controller.addHoliday);

// 添加调休日
router.post('/workday', controller.addWorkday);

// 删除节假日
router.delete('/holiday/:date', controller.deleteHoliday);

// 删除调休日
router.delete('/workday/:date', controller.deleteWorkday);

// 获取所有节假日
router.get('/all', controller.getAllHolidays);

module.exports = router;