const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 清理旧的AI调试日志
const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 清理旧的AI调试日志 ===');

db.run('DELETE FROM ai_debug_logs', (err) => {
  if (err) {
    console.error('清理失败:', err);
  } else {
    console.log('成功清理所有旧的AI调试日志');
  }

  // 关闭数据库连接
  db.close();
});