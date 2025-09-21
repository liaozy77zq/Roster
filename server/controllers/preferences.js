const getDatabase = require('../database');

class PreferencesController {
  constructor() {
    this.db = getDatabase();
  }

  // 获取所有偏好方案
  getAllPreferences = async (req, res) => {
    try {
      const preferences = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        ORDER BY is_default DESC, name ASC
      `);

      // 解析JSON字段
      const parsedPreferences = preferences.map(pref => ({
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      }));

      res.json(parsedPreferences);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  // 获取单个偏好方案
  getPreferenceById = async (req, res) => {
    try {
      const { id } = req.params;
      const preferences = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        WHERE id = ?
      `, [id]);

      if (preferences.length === 0) {
        return res.status(404).json({ error: '偏好方案不存在' });
      }

      const pref = preferences[0];
      const parsedPreference = {
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      };

      res.json(parsedPreference);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  // 创建偏好方案
  createPreference = async (req, res) => {
    try {
      const { name, preferences, shift_configs, description, is_default } = req.body;

      if (!name || !preferences || !shift_configs) {
        return res.status(400).json({ error: '方案名称、偏好设置和班次配置不能为空' });
      }

      // 如果设置为默认方案，先取消其他默认方案
      if (is_default) {
        await this.db.run(`
          UPDATE roster_preferences SET is_default = 0
        `);
      }

      const result = await this.db.run(`
        INSERT INTO roster_preferences (name, preferences, shift_configs, is_default, description)
        VALUES (?, ?, ?, ?, ?)
      `, [
        name,
        JSON.stringify(preferences),
        JSON.stringify(shift_configs),
        is_default ? 1 : 0,
        description || null
      ]);

      const newPreference = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        WHERE id = ?
      `, [result.id]);

      const pref = newPreference[0];
      const parsedPreference = {
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      };

      res.status(201).json(parsedPreference);
    } catch (error) {
      // 处理唯一约束冲突
      if (error.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: '方案名称已存在' });
      }
      res.status(500).json({ error: error.message });
    }
  };

  // 更新偏好方案
  updatePreference = async (req, res) => {
    try {
      const { id } = req.params;
      const { name, preferences, shift_configs, description, is_default } = req.body;

      if (!name || !preferences || !shift_configs) {
        return res.status(400).json({ error: '方案名称、偏好设置和班次配置不能为空' });
      }

      // 如果设置为默认方案，先取消其他默认方案
      if (is_default) {
        await this.db.run(`
          UPDATE roster_preferences SET is_default = 0 WHERE id != ?
        `, [id]);
      }

      const result = await this.db.run(`
        UPDATE roster_preferences
        SET name = ?, preferences = ?, shift_configs = ?, is_default = ?, description = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        name,
        JSON.stringify(preferences),
        JSON.stringify(shift_configs),
        is_default ? 1 : 0,
        description || null,
        id
      ]);

      if (result.changes === 0) {
        return res.status(404).json({ error: '偏好方案不存在' });
      }

      const updatedPreference = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        WHERE id = ?
      `, [id]);

      const pref = updatedPreference[0];
      const parsedPreference = {
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      };

      res.json(parsedPreference);
    } catch (error) {
      // 处理唯一约束冲突
      if (error.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: '方案名称已存在' });
      }
      res.status(500).json({ error: error.message });
    }
  };

  // 删除偏好方案
  deletePreference = async (req, res) => {
    try {
      const { id } = req.params;

      const result = await this.db.run(`
        DELETE FROM roster_preferences WHERE id = ?
      `, [id]);

      if (result.changes === 0) {
        return res.status(404).json({ error: '偏好方案不存在' });
      }

      res.json({ message: '偏好方案删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  // 设置默认偏好方案
  setDefaultPreference = async (req, res) => {
    try {
      const { id } = req.params;

      // 检查方案是否存在
      const preference = await this.db.query(`
        SELECT id FROM roster_preferences WHERE id = ?
      `, [id]);

      if (preference.length === 0) {
        return res.status(404).json({ error: '偏好方案不存在' });
      }

      // 取消所有默认方案，然后设置新的默认方案
      await this.db.run(`UPDATE roster_preferences SET is_default = 0`);
      await this.db.run(`UPDATE roster_preferences SET is_default = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);

      res.json({ message: '默认偏好方案设置成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  // 获取默认偏好方案
  getDefaultPreference = async (req, res) => {
    try {
      const preferences = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        WHERE is_default = 1
        LIMIT 1
      `);

      if (preferences.length === 0) {
        return res.status(404).json({ error: '未设置默认偏好方案' });
      }

      const pref = preferences[0];
      const parsedPreference = {
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      };

      res.json(parsedPreference);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  // 复制偏好方案
  copyPreference = async (req, res) => {
    try {
      const { id } = req.params;
      const { newName } = req.body;

      if (!newName) {
        return res.status(400).json({ error: '新方案名称不能为空' });
      }

      // 获取原方案
      const originalPreference = await this.db.query(`
        SELECT
          name,
          preferences,
          shift_configs,
          description
        FROM roster_preferences
        WHERE id = ?
      `, [id]);

      if (originalPreference.length === 0) {
        return res.status(404).json({ error: '原偏好方案不存在' });
      }

      const original = originalPreference[0];

      // 创建新方案
      const result = await this.db.run(`
        INSERT INTO roster_preferences (name, preferences, shift_configs, description, is_default)
        VALUES (?, ?, ?, ?, 0)
      `, [
        newName,
        original.preferences,
        original.shift_configs,
        original.description ? `${original.description} (副本)` : null
      ]);

      const newPreference = await this.db.query(`
        SELECT
          id,
          name,
          preferences,
          shift_configs,
          is_default,
          description,
          created_at,
          updated_at
        FROM roster_preferences
        WHERE id = ?
      `, [result.id]);

      const pref = newPreference[0];
      const parsedPreference = {
        ...pref,
        preferences: JSON.parse(pref.preferences || '{}'),
        shift_configs: JSON.parse(pref.shift_configs || '[]')
      };

      res.status(201).json(parsedPreference);
    } catch (error) {
      // 处理唯一约束冲突
      if (error.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: '方案名称已存在' });
      }
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = PreferencesController;