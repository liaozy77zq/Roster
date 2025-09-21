const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 连接到现有数据库
const dbPath = path.join(__dirname, 'server', 'data', 'roster.db');
const db = new sqlite3.Database(dbPath);

console.log('正在更新数据库结构...');

// 添加 position 字段
db.run(`ALTER TABLE personnel ADD COLUMN position TEXT`, (err) => {
  if (err) {
    if (err.message.includes('duplicate column name')) {
      console.log('position 字段已存在，无需添加');
    } else {
      console.error('添加 position 字段失败:', err.message);
    }
  } else {
    console.log('position 字段添加成功');
  }

  // 添加 employee_id 字段（员工号）
  db.run(`ALTER TABLE personnel ADD COLUMN employee_id TEXT`, (err) => {
    if (err) {
      if (err.message.includes('duplicate column name')) {
        console.log('employee_id 字段已存在，无需添加');
      } else {
        console.error('添加 employee_id 字段失败:', err.message);
      }
    } else {
      console.log('employee_id 字段添加成功');
    }

    // 添加 contact_phone 字段（联系方式）
    db.run(`ALTER TABLE personnel ADD COLUMN contact_phone TEXT`, (err) => {
      if (err) {
        if (err.message.includes('duplicate column name')) {
          console.log('contact_phone 字段已存在，无需添加');
        } else {
          console.error('添加 contact_phone 字段失败:', err.message);
        }
      } else {
        console.log('contact_phone 字段添加成功');
      }

      // 关闭数据库连接
      db.close((err) => {
        if (err) {
          console.error('关闭数据库失败:', err.message);
        } else {
          console.log('数据库更新完成');
        }
      });
    });
  });
});