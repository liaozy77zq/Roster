const express = require('express');
const PreferencesController = require('../controllers/preferences');
const router = express.Router();
const preferencesController = new PreferencesController();

// 获取所有偏好方案
router.get('/', preferencesController.getAllPreferences);

// 获取默认偏好方案
router.get('/default', preferencesController.getDefaultPreference);

// 获取单个偏好方案
router.get('/:id', preferencesController.getPreferenceById);

// 创建偏好方案
router.post('/', preferencesController.createPreference);

// 更新偏好方案
router.put('/:id', preferencesController.updatePreference);

// 删除偏好方案
router.delete('/:id', preferencesController.deletePreference);

// 设置默认偏好方案
router.patch('/:id/default', preferencesController.setDefaultPreference);

// 复制偏好方案
router.post('/:id/copy', preferencesController.copyPreference);

module.exports = router;