const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3002; // 使用不同端口避免冲突

app.use(cors());
app.use(bodyParser.json());

// 监听AI排班请求
app.post('/api/ai/generate-roster', (req, res) => {
  console.log('=== 收到AI排班请求 ===');
  console.log('时间:', new Date().toISOString());
  console.log('请求数据:', JSON.stringify(req.body, null, 2));

  // 特别检查preferences字段
  if (req.body.preferences) {
    console.log('\n=== Preferences内容 ===');
    console.log(req.body.preferences);

    // 检查是否包含旧的格式
    const hasOldFormat = req.body.preferences.includes('排班规则：');
    const hasSpecialRequirements = req.body.preferences.includes('特殊要求：');

    console.log('\n=== 格式检查 ===');
    console.log('包含"排班规则：":', hasOldFormat);
    console.log('包含"特殊要求：":', hasSpecialRequirements);

    if (hasOldFormat) {
      console.log('❌ 检测到旧的格式！前端仍在发送旧格式数据');
    } else {
      console.log('✅ 格式正确，没有检测到旧格式');
    }
  }

  // 返回成功响应
  res.json({
    message: '调试成功',
    data: [],
    ai_response: { choices: [{ message: { content: '{"roster":[]}' } }] }
  });
});

app.listen(PORT, () => {
  console.log(`调试服务器运行在端口 ${PORT}`);
  console.log('请将前端API请求发送到此端口进行调试');
});