const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('./database');
const AIController = require('./controllers/ai');

const app = express();
const PORT = 3002;

// 中间件
app.use(cors());
app.use(express.json());

// 初始化数据库
const db = new Database();

// AI路由
const aiController = new AIController();

// 测试AI调试日志API
app.get('/api/ai/debug-logs', (req, res) => {
  console.log('收到AI调试日志请求');

  let year = null;
  let month = null;

  if (req.query.year) {
    year = parseInt(req.query.year);
  }
  if (req.query.month) {
    month = parseInt(req.query.month);
  }

  console.log('查询参数:', { year, month });

  let whereClause = '';
  let params = [];

  if (year && month) {
    whereClause = 'WHERE year = ? AND month = ?';
    params = [year, month];
  }

  db.all(`
    SELECT
      id,
      year,
      month,
      prompt,
      response,
      token_count,
      response_time,
      created_at
    FROM ai_debug_logs
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT 50
  `, params, (err, rows) => {
    if (err) {
      console.error('查询失败:', err);
      res.status(500).json({ error: err.message });
    } else {
      console.log('查询成功，返回', rows.length, '条记录');
      console.log('第一条记录示例:', rows[0]);
      res.json(rows);
    }
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`测试服务器运行在端口 ${PORT}`);
  console.log(`访问 http://localhost:${PORT}/api/ai/debug-logs 测试API`);
});

// 测试函数
async function testAPI() {
  try {
    console.log('=== 测试AI调试日志API ===');

    const response = await fetch(`http://localhost:${PORT}/api/ai/debug-logs`);
    const data = await response.json();

    console.log('API响应状态:', response.status);
    console.log('返回数据数量:', data.length);

    if (data.length > 0) {
      const firstLog = data[0];
      console.log('第一条日志:');
      console.log('- ID:', firstLog.id);
      console.log('- 时间:', firstLog.created_at);
      console.log('- 年月:', firstLog.year, firstLog.month);
      console.log('- Token数量:', firstLog.token_count);
      console.log('- Response长度:', firstLog.response ? firstLog.response.length : 0);

      // 尝试解析response
      if (firstLog.response) {
        try {
          const parsed = JSON.parse(firstLog.response);
          console.log('- Response解析成功，字段:', Object.keys(parsed));
          if (parsed.choices && parsed.choices[0]) {
            console.log('- AI内容长度:', parsed.choices[0].message?.content?.length || 0);
          }
          if (parsed.usage) {
            console.log('- Token使用:', parsed.usage);
          }
        } catch (e) {
          console.log('- Response解析失败:', e.message);
        }
      }
    }

  } catch (error) {
    console.error('API测试失败:', error);
  }
}

// 等待服务器启动后测试
setTimeout(testAPI, 1000);