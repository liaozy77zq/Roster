const getDatabase = require('../database');

class ShiftController {
  constructor() {
    this.db = getDatabase();
  }

  getAllShifts = async (req, res) => {
    try {
      const shifts = await this.db.query(`
        SELECT s.*,
               COUNT(r.id) as total_assignments
        FROM shifts s
        LEFT JOIN roster r ON s.id = r.shift_id
        WHERE s.is_active = 1
        GROUP BY s.id
        ORDER BY s.start_time
      `);
      res.json(shifts);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  getShift = async (req, res) => {
    try {
      const { id } = req.params;
      const shift = await this.db.query(
        'SELECT * FROM shifts WHERE id = ?',
        [id]
      );

      if (shift.length === 0) {
        return res.status(404).json({ error: '班次不存在' });
      }

      res.json(shift[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  createShift = async (req, res) => {
    try {
      const { name, start_time, end_time, color } = req.body;

      if (!name || !start_time || !end_time) {
        return res.status(400).json({ error: '班次名称、开始时间、结束时间不能为空' });
      }

      const result = await this.db.run(
        'INSERT INTO shifts (name, start_time, end_time, color) VALUES (?, ?, ?, ?)',
        [name, start_time, end_time, color || '#1890ff']
      );

      const newShift = await this.db.query(
        'SELECT * FROM shifts WHERE id = ?',
        [result.id]
      );

      res.status(201).json(newShift[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  updateShift = async (req, res) => {
    try {
      const { id } = req.params;
      const { name, start_time, end_time, color, is_active } = req.body;

      if (!name || !start_time || !end_time) {
        return res.status(400).json({ error: '班次名称、开始时间、结束时间不能为空' });
      }

      const result = await this.db.run(
        'UPDATE shifts SET name = ?, start_time = ?, end_time = ?, color = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, start_time, end_time, color, is_active, id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '班次不存在' });
      }

      const updatedShift = await this.db.query(
        'SELECT * FROM shifts WHERE id = ?',
        [id]
      );

      res.json(updatedShift[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deleteShift = async (req, res) => {
    try {
      const { id } = req.params;

      // 检查是否有相关的排班记录
      const rosterCount = await this.db.query(
        'SELECT COUNT(*) as count FROM roster WHERE shift_id = ?',
        [id]
      );

      if (rosterCount[0].count > 0) {
        return res.status(400).json({
          error: '该班次有排班记录，无法删除',
          hasRoster: true
        });
      }

      const result = await this.db.run(
        'UPDATE shifts SET is_active = 0 WHERE id = ?',
        [id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '班次不存在' });
      }

      res.json({ message: '班次删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = ShiftController;