require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const getDatabase = require('./database');
const AIController = require('./controllers/ai');

async function testFixedAI() {
  console.log('=== 测试修复后的AI排班生成 ===');

  try {
    const db = getDatabase();
    const aiController = new AIController();

    // 模拟请求对象
    const mockRequest = {
      body: {
        year: 2025,
        month: 9,
        preferences: '测试修复后的AI排班功能，确保返回完整的API响应',
        shift_configs: [
          { shift_id: 1, daily_count: 1 }
        ]
      }
    };

    // 模拟响应对象
    const mockResponse = {
      json: (data) => {
        console.log('修复后排班结果:');
        console.log('- 总排班记录:', data.data.length);
        console.log('- AI响应结构:', data.ai_response.fullResponse ? '完整' : '缺失');

        if (data.ai_response.fullResponse) {
          console.log('- 模型:', data.ai_response.fullResponse.model);
          console.log('- Token使用:', data.ai_response.fullResponse.usage?.total_tokens);
          console.log('- 请求ID:', data.ai_response.fullResponse.request_id);

          if (data.ai_response.fullResponse.choices?.[0]?.message?.content) {
            const content = data.ai_response.fullResponse.choices[0].message.content;
            console.log('- AI内容长度:', content.length);
            console.log('- AI内容预览:', content.substring(0, 100) + '...');
          } else {
            console.log('- AI内容: 缺失');
          }
        }

        return data;
      }
    };

    console.log('开始生成修复后排班...');
    await aiController.generateRoster(mockRequest, mockResponse);
    console.log('修复后排班生成完成！');

  } catch (error) {
    console.error('测试失败:', error);
  }
}

testFixedAI();