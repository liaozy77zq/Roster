const axios = require('axios');

async function debugAIResponse() {
  console.log('🔍 调试AI返回内容...\n');

  try {
    const testData = {
      year: 2025,
      month: 9,
      preferences: '简单测试：请生成9月份的排班表',
      shift_configs: [{ shift_id: 1, daily_count: 1 }]
    };

    console.log('请求数据:', JSON.stringify(testData, null, 2));

    const response = await axios.post('http://localhost:3002/api/ai/generate-roster', testData, {
      timeout: 180000
    });

    console.log('\n✅ AI API调用成功');
    console.log('响应状态:', response.status);
    console.log('响应消息:', response.data.message);

    if (response.data.ai_response && response.data.ai_response.fullResponse) {
      console.log('\n📄 完整API响应:');
      console.log(JSON.stringify(response.data.ai_response.fullResponse, null, 2));
    }

    if (response.data.ai_response && response.data.ai_response.content) {
      console.log('\n📝 AI返回的原始内容:');
      console.log('='.repeat(50));
      console.log(response.data.ai_response.content);
      console.log('='.repeat(50));
    }

  } catch (error) {
    console.error('❌ 调试失败:', error.message);
    if (error.response) {
      console.error('错误响应:', error.response.data);
    }
  }
}

debugAIResponse();