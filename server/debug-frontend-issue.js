const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = 3004;

app.use(cors());
app.use(express.json());

const db = new sqlite3.Database(path.join(__dirname, 'data', 'roster.db'));

// 模拟前端逻辑
app.get('/debug-frontend', async (req, res) => {
  try {
    // 1. 从数据库获取数据
    const logs = await db.all('SELECT * FROM ai_debug_logs ORDER BY created_at DESC LIMIT 1');
    const selectedLog = logs[0];

    console.log('=== 调试前端显示问题 ===');
    console.log('1. 数据库记录:');
    console.log('   - ID:', selectedLog.id);
    console.log('   - Response类型:', typeof selectedLog.response);
    console.log('   - Response长度:', selectedLog.response ? selectedLog.response.length : 0);

    // 2. 模拟前端computed属性
    let parsedResponse = null;
    if (selectedLog?.response) {
      try {
        parsedResponse = JSON.parse(selectedLog.response);
        console.log('2. JSON解析: 成功');
        console.log('   - 模型:', parsedResponse.model);
        console.log('   - Token数量:', parsedResponse.usage?.total_tokens || 0);
        console.log('   - 请求ID:', parsedResponse.request_id);

        const aiContent = parsedResponse.choices?.[0]?.message?.content;
        console.log('   - AI内容长度:', aiContent ? aiContent.length : 0);
        console.log('   - AI内容存在:', aiContent ? '是' : '否');

        if (aiContent) {
          console.log('   - AI内容前100字符:', aiContent.substring(0, 100));
        } else {
          console.log('   - AI内容: 无内容');
        }

      } catch (e) {
        console.log('2. JSON解析失败:', e.message);
      }
    } else {
      console.log('2. Response字段不存在');
    }

    // 3. 返回调试信息
    res.json({
      databaseLog: {
        id: selectedLog.id,
        hasResponse: !!selectedLog.response,
        responseLength: selectedLog.response ? selectedLog.response.length : 0
      },
      parsedResponse: {
        success: !!parsedResponse,
        model: parsedResponse?.model,
        tokenCount: parsedResponse?.usage?.total_tokens || 0,
        requestId: parsedResponse?.request_id,
        hasContent: !!(parsedResponse?.choices?.[0]?.message?.content),
        contentLength: parsedResponse?.choices?.[0]?.message?.content?.length || 0
      }
    });

  } catch (error) {
    console.error('调试失败:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`调试服务器运行在端口 ${PORT}`);
  console.log(`访问 http://localhost:${PORT}/debug-frontend 查看调试信息`);
});