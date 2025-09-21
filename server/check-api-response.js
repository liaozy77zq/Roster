const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

console.log('=== 检查API响应格式 ===');

db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 1', (err, rows) => {
  if (err) {
    console.error('查询失败:', err);
  } else {
    if (rows.length > 0) {
      const log = rows[0];
      console.log('数据库记录:');
      console.log('- ID:', log.id);
      console.log('- Response类型:', typeof log.response);
      console.log('- Response长度:', log.response ? log.response.length : 0);

      // 模拟API返回的数据格式
      const apiResponse = {
        id: log.id,
        year: log.year,
        month: log.month,
        prompt: log.prompt,
        response: log.response,
        token_count: log.token_count,
        response_time: log.response_time,
        created_at: log.created_at
      };

      console.log('\nAPI返回数据格式:');
      console.log('- Response字段类型:', typeof apiResponse.response);
      console.log('- Response字段长度:', apiResponse.response ? apiResponse.response.length : 0);

      // 模拟前端解析
      console.log('\n前端解析测试:');
      try {
        const parsedResponse = JSON.parse(apiResponse.response);
        console.log('- JSON解析: 成功');
        console.log('- 模型:', parsedResponse.model);
        console.log('- Token数量:', parsedResponse.usage?.total_tokens || 0);
        console.log('- 请求ID:', parsedResponse.request_id);

        const aiContent = parsedResponse.choices?.[0]?.message?.content;
        console.log('- AI内容存在:', aiContent ? '是' : '否');
        console.log('- AI内容长度:', aiContent ? aiContent.length : 0);

        if (aiContent) {
          console.log('- AI内容前100字符:', aiContent.substring(0, 100));
        } else {
          console.log('- AI内容: 无内容');
          console.log('- choices结构:', JSON.stringify(parsedResponse.choices, null, 2));
        }

      } catch (e) {
        console.log('- JSON解析失败:', e.message);
      }
    } else {
      console.log('没有找到日志');
    }
  }

  db.close();
});