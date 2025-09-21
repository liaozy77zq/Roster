require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const axios = require('axios');

console.log('=== 智谱AI API连接测试 ===');
console.log('API Key:', process.env.ZHIPUAI_API_KEY ? '已设置' : '未设置');
console.log('');

if (!process.env.ZHIPUAI_API_KEY) {
    console.log('错误：请在.env文件中设置ZHIPUAI_API_KEY');
    process.exit(1);
}

async function testAI() {
    try {
        console.log('正在测试AI连接...');

        const response = await axios.post(
            'https://open.bigmodel.cn/api/paas/v4/chat/completions',
            {
                model: 'glm-4',
                messages: [
                    {
                        role: 'user',
                        content: '你好，请简单介绍一下自己。'
                    }
                ],
                temperature: 0.7,
                max_tokens: 1000
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.ZHIPUAI_API_KEY}`
                },
                timeout: 30000
            }
        );

        console.log('✅ API连接成功！');
        console.log('响应状态:', response.status);
        console.log('AI回复:', response.data.choices[0].message.content);
        console.log('');
        console.log('API连接正常，可以正常使用排班功能。');

    } catch (error) {
        console.error('❌ API连接失败:');

        if (error.response) {
            console.error('状态码:', error.response.status);
            console.error('错误信息:', error.response.statusText);
            if (error.response.data) {
                console.error('错误详情:', JSON.stringify(error.response.data, null, 2));
            }
        } else if (error.request) {
            console.error('网络错误，无法连接到API服务器');
        } else {
            console.error('其他错误:', error.message);
        }

        console.log('');
        console.log('请检查以下问题：');
        console.log('1. API密钥是否正确');
        console.log('2. 网络连接是否正常');
        console.log('3. API账户余额是否充足');
        console.log('4. 模型是否可用');
    }
}

testAI();