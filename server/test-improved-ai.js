require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const getDatabase = require('./database');
const AIController = require('./controllers/ai');

async function testImprovedAI() {
  console.log('=== 测试改进后的AI排班生成 ===');

  try {
    const db = getDatabase();
    const aiController = new AIController();

    // 测试不同的排班策略
    const testCases = [
      {
        name: '均衡排班',
        preferences: `均衡排班模板：

## 📊 基本原则
1. 每人每月值班次数严格均衡，计算公式：总天数 × 班次数 ÷ 人数
2. 绝对避免同一人员连续两天值班
3. 周末值班安排完全公平，每人周末值班次数相等
4. 工作强度均衡，考虑每个人的休息需求

## 🎯 具体要求
- 值班次数差异不能超过1次
- 周末每人值班次数尽量相等
- 避免任何形式的连续值班
- 重要日期（1日、15日、月末）轮流安排
- 节假日值班优先考虑自愿原则

## 👥 特殊考虑
- 如有人员有特殊限制，请明确说明
- 新老员工混合搭配，避免集中安排
- 考虑个人能力和经验水平的平衡

## 📋 质量标准
- 排班结果必须体现绝对公平性
- 每人的值班次数差异最小化
- 工作负荷分布均匀合理
- 满足所有人的基本休息需求

请严格按照以上原则生成排班表。`
      },
      {
        name: '资深优先',
        preferences: `资深优先模板：

## 👔 资深程度定义
- 办公室主任、经理、书记为资深员工
- 副经理、副书记为中级员工
- 分部副经理等为普通员工

## 🎯 排班优先级
1. **重要日期**（1日、15日、月末）：必须安排资深员工
2. **周末和节假日**：资深员工占比不低于60%
3. **周一**：优先安排业务熟练的资深员工
4. **工作日**：新老员工合理搭配

## 📋 具体安排
- 月初、月中、月末必须由办公室主任或经理值班
- 周末值班中资深员工占多数
- 重要节假日（如国庆、春节前后）安排双资深值班
- 新员工主要安排在工作日，并有资深员工指导

## 🎓 培养机制
- 新员工每月至少有2-3次与资深员工同班学习
- 重要项目期间，项目负责人必须参与值班
- 建立传帮带机制，确保业务连续性

## 📊 质量保证
- 重要时段100%有资深员工在场
- 周末值班资深员工比例达标
- 新员工有足够的锻炼机会
- 业务能力得到有效传承

请确保重要时段的值班质量。`
      }
    ];

    for (const testCase of testCases) {
      console.log(`\n\n=== 测试${testCase.name}策略 ===`);

      // 模拟请求对象
      const mockRequest = {
        body: {
          year: 2025,
          month: 9,
          preferences: testCase.preferences,
          shift_configs: [
            { shift_id: 1, daily_count: 1 }
          ]
        }
      };

      // 模拟响应对象
      const mockResponse = {
        json: (data) => {
          console.log(`\n${testCase.name}排班结果统计:`);
          console.log('- 总排班记录:', data.data.length);

          // 统计每人值班次数
          const personCounts = {};
          data.data.forEach(item => {
            personCounts[item.personnel_id] = (personCounts[item.personnel_id] || 0) + 1;
          });

          console.log('- 人员值班次数统计:');
          Object.entries(personCounts).forEach(([personId, count]) => {
            console.log(`  人员${personId}: ${count}次`);
          });

          // 检查连续值班情况
          const consecutiveDays = {};
          for (let i = 0; i < data.data.length - 1; i++) {
            const current = data.data[i];
            const next = data.data[i + 1];

            if (current.personnel_id === next.personnel_id) {
              const currentDate = new Date(current.date);
              const nextDate = new Date(next.date);
              const dayDiff = (nextDate - currentDate) / (1000 * 60 * 60 * 24);

              if (dayDiff === 1) {
                consecutiveDays[current.personnel_id] = (consecutiveDays[current.personnel_id] || 0) + 1;
              }
            }
          }

          console.log('- 连续值班情况:');
          if (Object.keys(consecutiveDays).length > 0) {
            Object.entries(consecutiveDays).forEach(([personId, count]) => {
              console.log(`  人员${personId}: ${count}次连续值班`);
            });
          } else {
            console.log('  无连续值班情况');
          }

          return data;
        }
      };

      console.log(`开始生成${testCase.name}排班...`);
      await aiController.generateRoster(mockRequest, mockResponse);
      console.log(`${testCase.name}排班生成完成！`);

      // 避免API调用过于频繁
      await new Promise(resolve => setTimeout(resolve, 3000));
    }

  } catch (error) {
    console.error('测试失败:', error);
  }
}

testImprovedAI();