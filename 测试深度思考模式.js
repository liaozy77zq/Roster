const axios = require('axios');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('=== 深度思考模式AI排班测试 ===\n');

async function testDeepThinkingScheduling() {
  try {
    const testData = {
      year: 2025,
      month: 9,
      preferences: `请根据以下个性化需求进行排班：
1. 张三和李四希望尽量安排在周末值班
2. 王五每周最多值3次班
3. 避免同一人员连续两天值班
4. 工作日优先安排经验丰富的人员`,
      shift_configs: [
        { shift_id: 1, daily_count: 2 }
      ]
    };

    console.log('测试数据:', JSON.stringify(testData, null, 2));

    console.log('\n1. 测试深度思考模式（非流式）...');
    console.log('='.repeat(50));

    const response1 = await axios.post('http://localhost:3000/api/ai/generate-roster', testData, {
      timeout: 180000
    });

    console.log('✅ 深度思考模式测试结果:');
    console.log('- 状态:', response1.data.message);
    console.log('- 排班记录数:', response1.data.data.length);
    console.log('- 思考模式:', response1.data.thinking_mode);

    if (response1.data.ai_response.statistics) {
      console.log('- 统计信息:', JSON.stringify(response1.data.ai_response.statistics, null, 2));
    }

    console.log('\n2. 测试流式调用...');
    console.log('='.repeat(50));

    console.log('注意：流式调用将实时显示AI的思考过程...');

    // 流式调用测试需要不同的处理方式，这里只是测试接口是否可用
    const response2 = await axios.post('http://localhost:3000/api/ai/generate-roster-streaming', testData, {
      timeout: 180000,
      responseType: 'stream'
    });

    console.log('✅ 流式调用接口可用');

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  } finally {
    rl.close();
  }
}

rl.question('请确保服务器已启动，然后按Enter键开始测试...\n', () => {
  testDeepThinkingScheduling();
});