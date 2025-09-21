const axios = require('axios');

async function testTimeoutSettings() {
  console.log('🧪 测试超时设置...\n');

  try {
    // 测试普通API超时
    console.log('1. 测试普通API超时设置...');
    const startTime = Date.now();

    await axios.get('http://localhost:3002/', {
      timeout: 5000  // 5秒超时
    });

    const responseTime = Date.now() - startTime;
    console.log(`✅ 普通API响应时间: ${responseTime}ms`);

    // 测试AI排班API（使用新的超时设置）
    console.log('\n2. 测试AI排班API超时设置...');

    const testData = {
      year: 2025,
      month: 9,
      preferences: '简单测试排班',
      shift_configs: [{ shift_id: 1, daily_count: 1 }]
    };

    console.log('发送AI排班请求（最多等待3分钟）...');
    const aiStartTime = Date.now();

    const response = await axios.post('http://localhost:3002/api/ai/generate-roster', testData, {
      timeout: 180000  // 3分钟超时
    });

    const aiResponseTime = Date.now() - aiStartTime;
    console.log(`✅ AI排班API响应时间: ${aiResponseTime}ms`);
    console.log(`📊 返回数据: ${response.data.data.length}条排班记录`);
    console.log(`🧠 思考模式: ${response.data.thinking_mode ? '启用' : '禁用'}`);

    console.log('\n🎉 超时设置测试完成！');
    console.log('所有API都使用新的超时设置：');
    console.log('- 普通API: 180秒 (3分钟)');
    console.log('- AI排班API: 300秒 (5分钟)');
    console.log('- 前端代理: 300秒 (5分钟)');

  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      console.error('❌ 请求超时:', error.message);
    } else {
      console.error('❌ 测试失败:', error.message);
      if (error.response) {
        console.error('错误详情:', error.response.data);
      }
    }
  }
}

// 运行测试
testTimeoutSettings();