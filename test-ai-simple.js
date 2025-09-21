const axios = require('axios');

// 测试AI连接
async function testAIConnection() {
  const apiKey = '96e0d27b7f60aaca9261910fbd040255.GZ0hZ5wJXkw1rH4a';
  const apiUrl = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

  console.log('测试AI连接...');
  console.log('API Key:', apiKey ? '已设置' : '未设置');

  const requestData = {
    model: 'glm-4',
    messages: [
      {
        role: 'user',
        content: '你好，请回复"连接成功"来测试连接。'
      }
    ],
    temperature: 0.3,
    max_tokens: 100
  };

  try {
    console.log('发送请求...');
    const response = await axios.post(
      apiUrl,
      requestData,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 30000
      }
    );

    console.log('响应状态:', response.status);
    console.log('响应数据:', JSON.stringify(response.data, null, 2));

    if (response.data.choices && response.data.choices[0]) {
      console.log('AI回复:', response.data.choices[0].message.content);
    }

    return response.data;
  } catch (error) {
    console.error('连接失败:', error.message);
    if (error.response) {
      console.error('API响应错误:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });
    }
    throw error;
  }
}

// 检查数据库中的调试日志
async function checkDebugLogs() {
  const sqlite3 = require('sqlite3').verbose();
  const db = new sqlite3.Database('./server/data/roster.db');

  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 5', (err, rows) => {
      if (err) {
        reject(err);
      } else {
        console.log('数据库中的调试日志:', rows);
        resolve(rows);
      }
      db.close();
    });
  });
}

// 主函数
async function main() {
  try {
    // 检查现有调试日志
    console.log('=== 检查现有调试日志 ===');
    await checkDebugLogs();

    // 测试AI连接
    console.log('\n=== 测试AI连接 ===');
    await testAIConnection();

  } catch (error) {
    console.error('测试失败:', error);
  }
}

main();