const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 检查AI调试日志中的空响应问题 ===');

db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC', (err, rows) => {
  if (err) {
    console.error('查询失败:', err);
    db.close();
    return;
  }

  console.log(`找到 ${rows.length} 条记录\n`);

  rows.forEach((row, index) => {
    console.log(`=== 记录 ${index + 1} ===`);
    console.log(`ID: ${row.id}`);
    console.log(`时间: ${row.created_at}`);
    console.log(`年月: ${row.year}-${row.month}`);
    console.log(`Token数量: ${row.token_count}`);
    console.log(`响应时间: ${row.response_time}ms`);
    console.log(`Response长度: ${row.response ? row.response.length : 0}`);

    if (row.response && row.response.length > 0) {
      try {
        const parsed = JSON.parse(row.response);

        if (parsed.choices && parsed.choices[0]) {
          const content = parsed.choices[0].message?.content;
          console.log(`AI内容: ${content ? '存在 (' + content.length + '字符)' : '无内容'}`);

          if (!content || content.length === 0) {
            console.log('⚠️  问题：AI返回的content为空');
            console.log('完整choices结构:', JSON.stringify(parsed.choices, null, 2));
          }
        } else {
          console.log('⚠️  问题：choices结构异常');
          console.log('Response结构:', JSON.stringify(parsed, null, 2));
        }
      } catch (e) {
        console.log('⚠️  问题：JSON解析失败');
        console.log('错误信息:', e.message);
        console.log('Response前200字符:', row.response.substring(0, 200));
      }
    } else {
      console.log('⚠️  问题：Response完全为空');
    }

    console.log('---\n');
  });

  db.close();
});