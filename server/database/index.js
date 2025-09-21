const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = new sqlite3.Database(path.join(__dirname, '../data/roster.db'), sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
      if (err) {
        console.error('数据库连接失败:', err);
      } else {
        // 设置UTF-8编码
        this.db.run('PRAGMA encoding = "UTF-8"');
        this.init();
      }
    });
  }

  init() {
    // 创建数据库目录
    const fs = require('fs');
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // 创建人员表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS personnel (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        department TEXT,
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 检查并添加 position 字段
    this.db.run(`
      ALTER TABLE personnel ADD COLUMN position TEXT
    `, (err) => {
      // 如果字段已存在，忽略错误
      if (err && !err.message.includes('duplicate column name')) {
        console.log('添加 position 字段失败:', err.message);
      }
    });

    // 检查并添加 employee_id 字段（员工号）
    this.db.run(`
      ALTER TABLE personnel ADD COLUMN employee_id TEXT
    `, (err) => {
      // 如果字段已存在，忽略错误
      if (err && !err.message.includes('duplicate column name')) {
        console.log('添加 employee_id 字段失败:', err.message);
      }
    });

    // 检查并添加 contact_phone 字段（联系方式）
    this.db.run(`
      ALTER TABLE personnel ADD COLUMN contact_phone TEXT
    `, (err) => {
      // 如果字段已存在，忽略错误
      if (err && !err.message.includes('duplicate column name')) {
        console.log('添加 contact_phone 字段失败:', err.message);
      }
    });

    // 检查并添加 status 字段（状态：在岗/不在岗）
    this.db.run(`
      ALTER TABLE personnel ADD COLUMN status TEXT DEFAULT '在岗'
    `, (err) => {
      // 如果字段已存在，忽略错误
      if (err && !err.message.includes('duplicate column name')) {
        console.log('添加 status 字段失败:', err.message);
      }
    });

    // 创建班次表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS shifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        color TEXT DEFAULT '#1890ff',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建排班表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS roster (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        personnel_id INTEGER NOT NULL,
        shift_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (personnel_id) REFERENCES personnel (id),
        FOREIGN KEY (shift_id) REFERENCES shifts (id),
        UNIQUE(date, personnel_id, shift_id)
      )
    `);

    // 创建排班配置表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS roster_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        year INTEGER NOT NULL,
        month INTEGER NOT NULL,
        shift_id INTEGER NOT NULL,
        daily_count INTEGER NOT NULL,
        preferences TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shift_id) REFERENCES shifts (id),
        UNIQUE(year, month, shift_id)
      )
    `);

    // 创建节假日表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS holidays (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT DEFAULT 'holiday',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建AI调试信息表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS ai_debug_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        year INTEGER NOT NULL,
        month INTEGER NOT NULL,
        prompt TEXT NOT NULL,
        response TEXT NOT NULL,
        token_count INTEGER,
        response_time INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建排班偏好方案表
    this.db.run(`
      CREATE TABLE IF NOT EXISTS roster_preferences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        preferences TEXT NOT NULL,
        shift_configs TEXT NOT NULL,
        is_default BOOLEAN DEFAULT 0,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(name)
      )
    `);

    // 插入默认班次数据（延迟执行以确保表已创建）
    setTimeout(() => {
      this.ensureDefaultShifts();
    }, 100);
  }

  insertDefaultShifts() {
    const defaultShifts = [
      { name: '白班', start_time: '08:30', end_time: '17:00', color: '#1890ff' }
    ];

    defaultShifts.forEach(shift => {
      this.db.run(`
        INSERT OR IGNORE INTO shifts (name, start_time, end_time, color)
        VALUES (?, ?, ?, ?)
      `, [shift.name, shift.start_time, shift.end_time, shift.color]);
    });
  }

  // 安全的插入默认班次方法，避免重复
  async ensureDefaultShifts() {
    try {
      // 检查是否已有班次数据
      const existingShifts = await this.query('SELECT COUNT(*) as count FROM shifts');

      if (existingShifts[0].count === 0) {
        console.log('正在插入默认班次数据...');
        this.insertDefaultShifts();
      } else {
        console.log(`已存在 ${existingShifts[0].count} 个班次，跳过默认数据插入`);
      }
    } catch (error) {
      console.error('检查默认班次失败:', error);
    }
  }

  // 通用查询方法
  query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // 通用执行方法
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  // 获取数据库实例
  getDB() {
    return this.db;
  }
}

// 创建单例实例
let dbInstance = null;

function getDatabaseInstance() {
  if (!dbInstance) {
    dbInstance = new Database();
  }
  return dbInstance;
}

module.exports = getDatabaseInstance;