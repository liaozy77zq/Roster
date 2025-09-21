const axios = require('axios');

async function compareSchedulingQuality() {
  const testCases = [
    {
      name: '基础均衡排班',
      preferences: '请按照均衡分配原则进行排班，避免连续值班'
    },
    {
      name: '个性化需求1',
      preferences: `张三希望周末值班，李四希望只在工作日值班，王五要求每周不超过3次班`
    },
    {
      name: '复杂约束条件',
      preferences: `请满足以下复杂需求：
1. 张三和李四优先安排在周末
2. 王五和赵六每周最多值3次班
3. 避免任何人连续两天值班
4. 工作日安排经验丰富的人员
5. 月底前几天安排轮休`
    }
  ];

  const baseData = {
    year: 2025,
    month: 9,
    shift_configs: [{ shift_id: 1, daily_count: 2 }]
  };

  console.log('=== 排班质量对比测试 ===\n');

  for (const testCase of testCases) {
    console.log(`\n🧪 测试案例: ${testCase.name}`);
    console.log('需求:', testCase.preferences);
    console.log('-'.repeat(60));

    try {
      const testData = { ...baseData, preferences: testCase.preferences };

      // 调用深度思考模式
      const response = await axios.post('http://localhost:3000/api/ai/generate-roster', testData, {
        timeout: 180000
      });

      const result = response.data;
      console.log('✅ 排班生成成功');
      console.log('📊 统计信息:');
      console.log(`   - 总排班记录: ${result.data.length}条`);
      console.log(`   - 思考模式: ${result.thinking_mode ? '启用' : '禁用'}`);

      if (result.ai_response.statistics) {
        const stats = result.ai_response.statistics;
        console.log(`   - 人均值班: ${stats.avg_per_person || '计算中...'}次`);
        console.log(`   - 最大连续: ${stats.max_consecutive || '计算中...'}天`);

        if (stats.constraint_satisfaction) {
          console.log(`   - 硬约束满足度: ${(stats.constraint_satisfaction.hard_constraints * 100).toFixed(1)}%`);
          console.log(`   - 用户需求满足度: ${(stats.constraint_satisfaction.user_preferences * 100).toFixed(1)}%`);
          console.log(`   - 工作负载均衡: ${(stats.constraint_satisfaction.workload_balance * 100).toFixed(1)}%`);
        }
      }

      if (result.ai_response.reasoning) {
        console.log('🧠 AI推理过程:');
        console.log(`   ${result.ai_response.reasoning.substring(0, 100)}...`);
      }

      // 分析排班质量
      const qualityAnalysis = analyzeRosterQuality(result.data);
      console.log('🔍 质量分析:');
      console.log(`   - 人员分布方差: ${qualityAnalysis.variance.toFixed(2)}`);
      console.log(`   - 连续值班次数: ${qualityAnalysis.consecutiveCount}次`);
      console.log(`   - 周末分布均衡度: ${qualityAnalysis.weekendBalance.toFixed(2)}`);

    } catch (error) {
      console.error('❌ 测试失败:', error.message);
      if (error.response) {
        console.error('   错误详情:', error.response.data);
      }
    }

    console.log('\n' + '='.repeat(60));
  }
}

function analyzeRosterQuality(rosterData) {
  // 分析人员值班分布
  const personCounts = {};
  let consecutiveCount = 0;
  const weekendAssignments = {};
  const weekdayAssignments = {};

  // 按日期排序
  const sortedData = rosterData.sort((a, b) => new Date(a.date) - new Date(b.date));

  sortedData.forEach((assignment, index) => {
    // 统计每人值班次数
    personCounts[assignment.personnel_id] = (personCounts[assignment.personnel_id] || 0) + 1;

    // 检查连续值班
    if (index > 0) {
      const prevAssignment = sortedData[index - 1];
      const currentDate = new Date(assignment.date);
      const prevDate = new Date(prevAssignment.date);
      const dayDiff = (currentDate - prevDate) / (1000 * 60 * 60 * 24);

      if (dayDiff === 1 && assignment.personnel_id === prevAssignment.personnel_id) {
        consecutiveCount++;
      }
    }

    // 统计周末和工作日分布
    const date = new Date(assignment.date);
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (isWeekend) {
      weekendAssignments[assignment.personnel_id] = (weekendAssignments[assignment.personnel_id] || 0) + 1;
    } else {
      weekdayAssignments[assignment.personnel_id] = (weekdayAssignments[assignment.personnel_id] || 0) + 1;
    }
  });

  // 计算方差
  const counts = Object.values(personCounts);
  const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
  const variance = counts.reduce((sum, count) => sum + Math.pow(count - mean, 2), 0) / counts.length;

  // 计算周末分布均衡度
  const weekendCounts = Object.values(weekendAssignments);
  const weekendMean = weekendCounts.reduce((a, b) => a + b, 0) / weekendCounts.length;
  const weekendVariance = weekendCounts.reduce((sum, count) => sum + Math.pow(count - weekendMean, 2), 0) / weekendCounts.length;
  const weekendBalance = 1 / (1 + weekendVariance); // 转换为均衡度指标

  return {
    variance,
    consecutiveCount,
    weekendBalance
  };
}

// 运行对比测试
compareSchedulingQuality().catch(console.error);