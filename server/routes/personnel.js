const express = require('express');
const router = express.Router();
const PersonnelController = require('../controllers/personnel');

const controller = new PersonnelController();

// 获取所有人员
router.get('/', controller.getAllPersonnel);

// 获取单个人员
router.get('/:id', controller.getPersonnel);

// 创建人员
router.post('/', controller.createPersonnel);

// 更新人员
router.put('/:id', controller.updatePersonnel);

// 删除人员
router.delete('/:id', controller.deletePersonnel);

module.exports = router;