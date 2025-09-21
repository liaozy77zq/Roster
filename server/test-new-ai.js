require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const getDatabase = require('./database');
const AIController = require('./controllers/ai');

async function testNewAI() {
  console.log('=== 测试新的AI排班生成 ===');

  try {
    const db = getDatabase();
    const aiController = new AIController();

    // 模拟请求对象
    const mockRequest = {
      body: {
        year: 2025,
        month: 9,
        preferences: '简单测试：请为2025年9月生成排班表，确保每人至少安排一次，排班要均衡。'
      }
    };

    // 模拟响应对象
    const mockResponse = {
      json: (data) => {
        console.log('AI排班结果:', data);
        return data;
      }
    };

    console.log('开始生成AI排班...');
    await aiController.generateRoster(mockRequest, mockResponse);
    console.log('AI排班生成完成！');

  } catch (error) {
    console.error('测试失败:', error);
  }
}

testNewAI();