const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 清理错误的AI调试记录 ===');

// 删除token_count为0且response不是完整API格式的记录
db.run(`
  DELETE FROM ai_debug_logs
  WHERE token_count = 0
  AND response NOT LIKE '{"choices"%'
  AND response NOT LIKE '%choices%'
`, (err) => {
  if (err) {
    console.error('删除失败:', err);
  } else {
    console.log('成功清理错误的调试记录');
  }

  // 检查剩余记录
  db.all('SELECT id, created_at, token_count FROM ai_debug_logs ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      console.error('查询失败:', err);
    } else {
      console.log('\n剩余记录:');
      rows.forEach(row => {
        console.log(`ID: ${row.id}, 时间: ${row.created_at}, Token: ${row.token_count}`);
      });
    }

    db.close();
  });
});