const getDatabase = require('../database');
const ExcelExport = require('../utils/excelExport');

class RosterController {
  constructor() {
    this.db = getDatabase();
    this.excelExport = new ExcelExport();
  }

  getRosterList = async (req, res) => {
    try {
      const { page = 1, limit = 50, start_date, end_date } = req.query;
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      let params = [];

      if (start_date) {
        whereClause += ' AND r.date >= ?';
        params.push(start_date);
      }

      if (end_date) {
        whereClause += ' AND r.date <= ?';
        params.push(end_date);
      }

      const roster = await this.db.query(`
        SELECT r.id, r.date, r.created_at,
               p.id as personnel_id, p.name, p.department, p.phone,
               s.id as shift_id, s.name as shift_name, s.start_time, s.end_time, s.color
        FROM roster r
        JOIN personnel p ON r.personnel_id = p.id
        JOIN shifts s ON r.shift_id = s.id
        ${whereClause}
        ORDER BY r.date DESC, s.start_time
        LIMIT ? OFFSET ?
      `, [...params, parseInt(limit), offset]);

      const total = await this.db.query(`
        SELECT COUNT(*) as count
        FROM roster r
        ${whereClause}
      `, params);

      res.json({
        data: roster,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: total[0].count,
          totalPages: Math.ceil(total[0].count / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  getMonthRoster = async (req, res) => {
    try {
      const { year, month } = req.params;
      const startDate = `${year}-${month.padStart(2, '0')}-01`;
      // 修复时区问题：正确获取月份的最后一天
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${month.padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;

      const roster = await this.db.query(`
        SELECT r.id, r.date,
               p.id as personnel_id, p.name, p.department,
               s.id as shift_id, s.name as shift_name, s.start_time, s.end_time, s.color
        FROM roster r
        JOIN personnel p ON r.personnel_id = p.id
        JOIN shifts s ON r.shift_id = s.id
        WHERE r.date BETWEEN ? AND ?
        ORDER BY r.date, s.start_time
      `, [startDate, endDate]);

      res.json(roster);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  createRoster = async (req, res) => {
    try {
      const { date, personnel_id, shift_id } = req.body;

      if (!date || !personnel_id || !shift_id) {
        return res.status(400).json({ error: '日期、人员、班次不能为空' });
      }

      const result = await this.db.run(
        'INSERT OR REPLACE INTO roster (date, personnel_id, shift_id) VALUES (?, ?, ?)',
        [date, personnel_id, shift_id]
      );

      const newRoster = await this.db.query(`
        SELECT r.id, r.date,
               p.id as personnel_id, p.name, p.department,
               s.id as shift_id, s.name as shift_name, s.start_time, s.end_time, s.color
        FROM roster r
        JOIN personnel p ON r.personnel_id = p.id
        JOIN shifts s ON r.shift_id = s.id
        WHERE r.id = ?
      `, [result.id]);

      res.status(201).json(newRoster[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  createBatchRoster = async (req, res) => {
    try {
      const { roster_data } = req.body;

      if (!Array.isArray(roster_data) || roster_data.length === 0) {
        return res.status(400).json({ error: '排班数据不能为空' });
      }

      const results = [];
      for (const item of roster_data) {
        try {
          const result = await this.db.run(
            'INSERT OR REPLACE INTO roster (date, personnel_id, shift_id) VALUES (?, ?, ?)',
            [item.date, item.personnel_id, item.shift_id]
          );
          results.push({ success: true, id: result.id });
        } catch (error) {
          results.push({ success: false, error: error.message });
        }
      }

      res.json({
        message: '批量创建完成',
        results,
        success: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  updateRoster = async (req, res) => {
    try {
      const { id } = req.params;
      const { date, personnel_id, shift_id } = req.body;

      if (!date || !personnel_id || !shift_id) {
        return res.status(400).json({ error: '日期、人员、班次不能为空' });
      }

      const result = await this.db.run(
        'UPDATE roster SET date = ?, personnel_id = ?, shift_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [date, personnel_id, shift_id, id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '排班记录不存在' });
      }

      const updatedRoster = await this.db.query(`
        SELECT r.id, r.date,
               p.id as personnel_id, p.name, p.department,
               s.id as shift_id, s.name as shift_name, s.start_time, s.end_time, s.color
        FROM roster r
        JOIN personnel p ON r.personnel_id = p.id
        JOIN shifts s ON r.shift_id = s.id
        WHERE r.id = ?
      `, [id]);

      res.json(updatedRoster[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deleteRoster = async (req, res) => {
    try {
      const { id } = req.params;

      const result = await this.db.run(
        'DELETE FROM roster WHERE id = ?',
        [id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '排班记录不存在' });
      }

      res.json({ message: '排班记录删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deleteMonthRoster = async (req, res) => {
    try {
      const { year, month } = req.params;
      const startDate = `${year}-${month.padStart(2, '0')}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const result = await this.db.run(
        'DELETE FROM roster WHERE date BETWEEN ? AND ?',
        [startDate, endDate]
      );

      res.json({
        message: '当月排班记录删除成功',
        deleted_count: result.changes
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  exportExcel = async (req, res) => {
    try {
      const { year, month } = req.params;
      console.log(`开始导出${year}年${month}月排班表`);

      const buffer = await this.excelExport.exportMonthRoster(year, month);
      console.log(`Excel文件生成成功，大小: ${buffer.length} 字节`);

      // 使用Node.js的内置方法设置文件名
      const filename = `roster_${year}_${month}.xlsx`;

      // 设置响应头
      res.type('xlsx');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      console.log(`发送文件: ${filename}`);
      res.send(buffer);
    } catch (error) {
      console.error('导出Excel失败:', error);
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = RosterController;