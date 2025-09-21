console.log('=== 环境变量测试 ===');
console.log('ZHIPUAI_API_KEY:', process.env.ZHIPUAI_API_KEY ? '已设置' : '未设置');
console.log('API Key值:', process.env.ZHIPUAI_API_KEY);
console.log('');

// 尝试从当前目录加载.env文件
require('dotenv').config();
console.log('加载本地.env文件后:');
console.log('ZHIPUAI_API_KEY:', process.env.ZHIPUAI_API_KEY ? '已设置' : '未设置');
console.log('API Key值:', process.env.ZHIPUAI_API_KEY);