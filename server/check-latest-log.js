const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 检查数据库
const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 检查最新AI调试日志 ===');

// 检查最新的AI调试日志
db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 1', (err, rows) => {
  if (err) {
    console.error('查询AI调试日志失败:', err);
  } else {
    console.log('最新AI调试日志:');
    if (rows.length > 0) {
      const log = rows[0];
      console.log('ID:', log.id);
      console.log('时间:', log.created_at);
      console.log('年月:', log.year, log.month);
      console.log('Token数量:', log.token_count);
      console.log('响应时间:', log.response_time);
      console.log('Response字段类型:', typeof log.response);
      console.log('Response字段长度:', log.response ? log.response.length : 0);

      if (log.response) {
        try {
          const parsed = JSON.parse(log.response);
          console.log('解析成功，包含字段:', Object.keys(parsed));
          if (parsed.choices && parsed.choices[0]) {
            console.log('AI回复内容:', parsed.choices[0].message?.content || '无内容');
          }
          if (parsed.usage) {
            console.log('Token使用:', parsed.usage);
          }
        } catch (e) {
          console.log('解析失败:', e.message);
          console.log('原始response开头:', log.response.substring(0, 200));
        }
      }
    } else {
      console.log('没有找到调试日志');
    }
  }

  // 关闭数据库连接
  db.close();
});