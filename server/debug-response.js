const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 检查最新AI调试日志的详细格式
const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 调试AI响应格式 ===');

db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 1', (err, rows) => {
  if (err) {
    console.error('查询失败:', err);
  } else {
    if (rows.length > 0) {
      const log = rows[0];
      console.log('最新日志ID:', log.id);
      console.log('Response长度:', log.response.length);

      try {
        const parsed = JSON.parse(log.response);
        console.log('解析成功，包含字段:', Object.keys(parsed));

        if (parsed.choices && parsed.choices[0]) {
          const content = parsed.choices[0].message.content;
          console.log('AI内容长度:', content.length);
          console.log('AI内容前200字符:', content.substring(0, 200));
          console.log('AI内容是否存在:', content ? '是' : '否');
        } else {
          console.log('choices字段不存在或为空');
        }

        if (parsed.model) {
          console.log('模型:', parsed.model);
        }

        if (parsed.request_id) {
          console.log('请求ID:', parsed.request_id);
        }

        if (parsed.usage) {
          console.log('Token使用:', parsed.usage);
        }

      } catch (e) {
        console.log('JSON解析失败:', e.message);
        console.log('Response开头:', log.response.substring(0, 500));
      }
    } else {
      console.log('没有找到日志');
    }
  }

  // 关闭数据库连接
  db.close();
});