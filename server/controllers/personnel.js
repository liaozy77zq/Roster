const getDatabase = require('../database');

class PersonnelController {
  constructor() {
    this.db = getDatabase();
  }

  getAllPersonnel = async (req, res) => {
    try {
      const personnel = await this.db.query(`
        SELECT p.*,
               COUNT(r.id) as total_shifts
        FROM personnel p
        LEFT JOIN roster r ON p.id = r.personnel_id
        GROUP BY p.id
        ORDER BY p.name
      `);
      res.json(personnel);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  getPersonnel = async (req, res) => {
    try {
      const { id } = req.params;
      const personnel = await this.db.query(
        'SELECT * FROM personnel WHERE id = ?',
        [id]
      );

      if (personnel.length === 0) {
        return res.status(404).json({ error: '人员不存在' });
      }

      res.json(personnel[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  createPersonnel = async (req, res) => {
    try {
      const { name, department, position, employee_id, contact_phone, status } = req.body;

      if (!name) {
        return res.status(400).json({ error: '姓名不能为空' });
      }

      const result = await this.db.run(
        'INSERT INTO personnel (name, department, position, employee_id, contact_phone, status) VALUES (?, ?, ?, ?, ?, ?)',
        [name, department, position, employee_id, contact_phone, status || '在岗']
      );

      const newPersonnel = await this.db.query(
        'SELECT * FROM personnel WHERE id = ?',
        [result.id]
      );

      res.status(201).json(newPersonnel[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  updatePersonnel = async (req, res) => {
    try {
      const { id } = req.params;
      const { name, department, position, employee_id, contact_phone, status } = req.body;

      if (!name) {
        return res.status(400).json({ error: '姓名不能为空' });
      }

      const result = await this.db.run(
        'UPDATE personnel SET name = ?, department = ?, position = ?, employee_id = ?, contact_phone = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, department, position, employee_id, contact_phone, status, id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '人员不存在' });
      }

      const updatedPersonnel = await this.db.query(
        'SELECT * FROM personnel WHERE id = ?',
        [id]
      );

      res.json(updatedPersonnel[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deletePersonnel = async (req, res) => {
    try {
      const { id } = req.params;

      // 检查是否有相关的排班记录
      const rosterCount = await this.db.query(
        'SELECT COUNT(*) as count FROM roster WHERE personnel_id = ?',
        [id]
      );

      if (rosterCount[0].count > 0) {
        return res.status(400).json({
          error: '该人员有排班记录，无法删除',
          hasRoster: true
        });
      }

      const result = await this.db.run(
        'DELETE FROM personnel WHERE id = ?',
        [id]
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '人员不存在' });
      }

      res.json({ message: '人员删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = PersonnelController;