require('dotenv').config();
const axios = require('axios');

console.log('=== 快速AI连接测试 ===');

if (!process.env.ZHIPUAI_API_KEY) {
    console.log('❌ 错误：API密钥未设置');
    process.exit(1);
}

async function quickTest() {
    try {
        console.log('🔄 正在测试快速连接...');

        const startTime = Date.now();

        const response = await axios.post(
            'https://open.bigmodel.cn/api/paas/v4/chat/completions',
            {
                model: 'glm-4',
                messages: [
                    {
                        role: 'user',
                        content: '请回答"连接成功"'
                    }
                ],
                max_tokens: 50,
                temperature: 0.1
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.ZHIPUAI_API_KEY}`
                },
                timeout: 15000
            }
        );

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        console.log('✅ 连接成功！');
        console.log(`⏱️  响应时间: ${responseTime}ms`);
        console.log(`📝 AI回复: ${response.data.choices[0].message.content}`);
        console.log('🎉 AI服务正常，可以开始排班！');

    } catch (error) {
        console.error('❌ 连接失败:');

        if (error.code === 'ECONNABORTED') {
            console.error('⏰ 超时错误: 网络响应太慢');
        } else if (error.response) {
            console.error(`📡 HTTP错误 ${error.response.status}: ${error.response.statusText}`);
            if (error.response.data && error.response.data.error) {
                console.error(`💬 错误详情: ${error.response.data.error.message}`);
            }
        } else {
            console.error(`🔌 网络错误: ${error.message}`);
        }

        console.log('\n💡 解决建议:');
        console.log('1. 检查网络连接');
        console.log('2. 验证API密钥是否有效');
        console.log('3. 确认API账户余额充足');
        console.log('4. 稍后重试');
    }
}

quickTest();