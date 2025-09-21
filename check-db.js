const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 检查数据库
const db = new sqlite3.Database(path.join(__dirname, 'server', 'data', 'roster.db'));

console.log('=== 检查数据库状态 ===');

// 检查人员表
db.all('SELECT * FROM personnel', (err, rows) => {
  if (err) {
    console.error('查询人员表失败:', err);
  } else {
    console.log('人员数据:', rows);
  }
});

// 检查班次表
db.all('SELECT * FROM shifts', (err, rows) => {
  if (err) {
    console.error('查询班次表失败:', err);
  } else {
    console.log('班次数据:', rows);
  }
});

// 检查AI调试日志
db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 3', (err, rows) => {
  if (err) {
    console.error('查询AI调试日志失败:', err);
  } else {
    console.log('AI调试日志:', rows);
  }

  // 关闭数据库连接
  db.close();
});