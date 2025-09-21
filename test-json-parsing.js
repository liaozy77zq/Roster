const http = require('http');

// 测试JSON解析的简单脚本
function testAIParsing() {
  console.log('🧪 测试AI JSON解析功能...\n');

  const testData = JSON.stringify({
    year: 2025,
    month: 9,
    preferences: '简单测试：请生成9月份的排班表，要求均衡分配',
    shift_configs: [{ shift_id: 1, daily_count: 1 }]
  });

  const options = {
    hostname: 'localhost',
    port: 3002,
    path: '/api/ai/generate-roster',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(testData)
    },
    timeout: 180000
  };

  const req = http.request(options, (res) => {
    console.log(`状态码: ${res.statusCode}`);
    console.log(`响应头: ${JSON.stringify(res.headers)}`);

    let responseData = '';

    res.on('data', (chunk) => {
      responseData += chunk;
    });

    res.on('end', () => {
      try {
        const response = JSON.parse(responseData);
        console.log('\n✅ 响应解析成功');
        console.log('消息:', response.message);

        if (response.data) {
          console.log(`📊 排班记录数: ${response.data.length}`);
        }

        if (response.ai_response) {
          console.log('🧠 AI响应信息:');
          if (response.ai_response.statistics) {
            console.log('   - 统计信息:', JSON.stringify(response.ai_response.statistics, null, 2));
          }
          if (response.ai_response.reasoning) {
            console.log('   - 推理过程长度:', response.ai_response.reasoning.length, '字符');
          }
        }

        console.log('\n🎉 JSON解析测试完成！');

      } catch (parseError) {
        console.error('\n❌ 响应解析失败:', parseError.message);
        console.log('原始响应:', responseData.substring(0, 500) + '...');
      }
    });
  });

  req.on('error', (e) => {
    console.error(`请求遇到问题: ${e.message}`);
  });

  req.on('timeout', () => {
    req.destroy();
    console.error('请求超时');
  });

  req.write(testData);
  req.end();
}

testAIParsing();