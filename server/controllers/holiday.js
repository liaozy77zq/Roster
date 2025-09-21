const getDatabase = require('../database');
const HolidayUtils = require('../utils/holidayUtils');

class HolidayController {
  constructor() {
    this.db = getDatabase();
    this.holidayUtils = new HolidayUtils();
  }

  getMonthInfo = async (req, res) => {
    try {
      const { year, month } = req.params;

      // 创建新的HolidayUtils实例，避免状态累积
      const holidayUtils = new HolidayUtils();

      // 获取该年份的所有自定义节假日
      const allCustomHolidays = await this.db.query(
        'SELECT * FROM holidays WHERE date LIKE ?',
        [`${year}-%`]
      );

      // 合并系统节假日和自定义节假日
      allCustomHolidays.forEach(holiday => {
        if (holiday.type === 'holiday') {
          holidayUtils.addHoliday(holiday.date, holiday.name, holiday.type);
        } else if (holiday.type === 'workday') {
          holidayUtils.addWorkday(holiday.date, holiday.name);
        }
      });

      const monthInfo = holidayUtils.getMonthInfo(parseInt(year), parseInt(month));

      res.json(monthInfo);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  getDateInfo = async (req, res) => {
    try {
      const { date } = req.params;
      const year = date.split('-')[0];

      // 创建新的HolidayUtils实例，避免状态累积
      const holidayUtils = new HolidayUtils();

      // 获取该年份的所有自定义节假日
      const allCustomHolidays = await this.db.query(
        'SELECT * FROM holidays WHERE date LIKE ?',
        [`${year}-%`]
      );

      // 合并系统节假日和自定义节假日
      allCustomHolidays.forEach(holiday => {
        if (holiday.type === 'holiday') {
          holidayUtils.addHoliday(holiday.date, holiday.name, holiday.type);
        } else if (holiday.type === 'workday') {
          holidayUtils.addWorkday(holiday.date, holiday.name);
        }
      });

      const dateInfo = holidayUtils.getFullDateInfo(date);

      res.json(dateInfo);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  addHoliday = async (req, res) => {
    try {
      const { date, name, type = 'holiday' } = req.body;

      if (!date || !name) {
        return res.status(400).json({ error: '日期和名称不能为空' });
      }

      const result = await this.db.run(
        'INSERT OR REPLACE INTO holidays (date, name, type) VALUES (?, ?, ?)',
        [date, name, type]
      );

      const newHoliday = await this.db.query(
        'SELECT * FROM holidays WHERE id = ?',
        [result.id]
      );

      res.status(201).json(newHoliday[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  addWorkday = async (req, res) => {
    try {
      const { date, name } = req.body;

      if (!date || !name) {
        return res.status(400).json({ error: '日期和名称不能为空' });
      }

      const result = await this.db.run(
        'INSERT OR REPLACE INTO holidays (date, name, type) VALUES (?, ?, ?)',
        [date, name, 'workday']
      );

      const newWorkday = await this.db.query(
        'SELECT * FROM holidays WHERE id = ?',
        [result.id]
      );

      res.status(201).json(newWorkday[0]);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deleteHoliday = async (req, res) => {
    try {
      const { date } = req.params;

      const result = await this.db.run(
        'DELETE FROM holidays WHERE date = ? AND type = ?',
        [date, 'holiday']
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '节假日不存在' });
      }

      res.json({ message: '节假日删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  deleteWorkday = async (req, res) => {
    try {
      const { date } = req.params;

      const result = await this.db.run(
        'DELETE FROM holidays WHERE date = ? AND type = ?',
        [date, 'workday']
      );

      if (result.changes === 0) {
        return res.status(404).json({ error: '调休日不存在' });
      }

      res.json({ message: '调休日删除成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  getAllHolidays = async (req, res) => {
    try {
      const { year } = req.query;
      let query = 'SELECT * FROM holidays ORDER BY date';
      let params = [];

      if (year) {
        query = 'SELECT * FROM holidays WHERE date LIKE ? ORDER BY date';
        params = [`${year}-%`];
      }

      const holidays = await this.db.query(query, params);

      res.json(holidays);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = HolidayController;