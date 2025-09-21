const AIController = require('./server/controllers/ai');
const Database = require('./server/database');

// 测试新的排班功能
async function testNewScheduling() {
  try {
    console.log('开始测试新的排班系统...\n');

    // 初始化数据库
    const db = new Database();
    const controller = new AIController();
    controller.db = db;

    // 模拟请求数据
    const requestData = {
      year: 2025,
      month: 10, // 使用10月来区别于之前的9月记录
      preferences: `简单测试偏好：
1. 每人每月值班2-3次
2. 避免连续值班
3. 周末优先安排经验丰富的人员`
    };

    // 模拟req和res对象
    const req = { body: requestData };
    const res = {
      json: (data) => {
        console.log('=== AI返回结果 ===');
        console.log('消息:', data.message);
        console.log('排班数据条数:', data.data ? data.data.length : 0);
        if (data.data && data.data.length > 0) {
          console.log('前5条排班记录:');
          data.data.slice(0, 5).forEach((item, index) => {
            console.log(`${index + 1}. ${item.date}: 人员ID ${item.personnel_id}, 班次ID ${item.shift_id}`);
          });
        }
      },
      status: (code) => {
        console.log(`响应状态码: ${code}`);
        return {
          json: (error) => {
            console.log('错误:', error);
          }
        };
      }
    };

    // 调用生成排班方法
    console.log('=== 发送的偏好 ===');
    console.log(requestData.preferences);
    console.log('\n=== 开始生成排班 ===');

    await controller.generateRoster(req, res);

    console.log('\n=== 检查数据库中的最新记录 ===');

    // 查询最新的调试日志
    const logs = await db.query(`
      SELECT prompt, created_at
      FROM ai_debug_logs
      WHERE year = ? AND month = ?
      ORDER BY created_at DESC
      LIMIT 1
    `, [2025, 10]);

    if (logs.length > 0) {
      const latestLog = logs[0];
      console.log('最新提示词 (前200字符):');
      console.log(latestLog.prompt.substring(0, 200) + '...');

      // 检查提示词格式
      const hasOldRules = latestLog.prompt.includes('排班规则：');
      const hasUserPrefs = latestLog.prompt.includes('排班偏好和要求：');

      console.log('\n=== 格式检查 ===');
      console.log('包含旧格式"排班规则：":', hasOldRules ? '❌ 是' : '✅ 否');
      console.log('包含新格式"排班偏好和要求：":', hasUserPrefs ? '✅ 是' : '❌ 否');

      if (hasUserPrefs && !hasOldRules) {
        console.log('✅ 新的提示词格式已生效！');
      } else {
        console.log('❌ 仍然使用旧的提示词格式！');
      }
    } else {
      console.log('未找到新的调试记录');
    }

  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

testNewScheduling();