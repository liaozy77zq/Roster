class RosterValidator {
  constructor(personnel, shifts, year, month) {
    this.personnel = personnel;
    this.shifts = shifts;
    this.year = year;
    this.month = month;
    this.daysInMonth = new Date(year, month, 0).getDate();
  }

  // 验证排班结果的质量
  validate(rosterData) {
    const results = {
      overall: { passed: true, score: 0, maxScore: 100 },
      details: {}
    };

    // 1. 检查完整性
    results.details.completeness = this.checkCompleteness(rosterData);

    // 2. 检查人员均衡性
    results.details.balance = this.checkPersonnelBalance(rosterData);

    // 3. 检查连续值班
    results.details.consecutive = this.checkConsecutiveDays(rosterData);

    // 4. 检查周末分布
    results.details.weekend = this.checkWeekendDistribution(rosterData);

    // 5. 检查特殊日期安排
    results.details.specialDates = this.checkSpecialDates(rosterData);

    // 计算总分
    results.overall.score = this.calculateOverallScore(results.details);
    results.overall.passed = results.overall.score >= 80;

    return results;
  }

  // 检查排班完整性
  checkCompleteness(rosterData) {
    const coveredDates = new Set(rosterData.map(item => item.date));
    const expectedDates = [];

    for (let day = 1; day <= this.daysInMonth; day++) {
      expectedDates.push(`${this.year}-${this.month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`);
    }

    const missingDates = expectedDates.filter(date => !coveredDates.has(date));
    const coverageRate = (coveredDates.size / expectedDates.length) * 100;

    return {
      passed: coverageRate === 100,
      score: coverageRate,
      missingDates,
      coveredDates: coveredDates.size,
      expectedDates: expectedDates.length
    };
  }

  // 检查人员值班次数均衡性
  checkPersonnelBalance(rosterData) {
    const personCounts = {};
    this.personnel.forEach(person => {
      personCounts[person.id] = 0;
    });

    rosterData.forEach(item => {
      personCounts[item.personnel_id]++;
    });

    const counts = Object.values(personCounts);
    const maxCount = Math.max(...counts);
    const minCount = Math.min(...counts);
    const avgCount = counts.reduce((sum, count) => sum + count, 0) / counts.length;
    const variance = counts.reduce((sum, count) => sum + Math.pow(count - avgCount, 2), 0) / counts.length;
    const standardDeviation = Math.sqrt(variance);

    // 计算均衡性得分 (标准差越小越好)
    const maxStdDev = avgCount * 0.5; // 允许的最大标准差
    const balanceScore = Math.max(0, 100 - (standardDeviation / maxStdDev) * 100);

    return {
      passed: balanceScore >= 80,
      score: balanceScore,
      personCounts,
      maxCount,
      minCount,
      avgCount: avgCount.toFixed(1),
      standardDeviation: standardDeviation.toFixed(2)
    };
  }

  // 检查连续值班情况
  checkConsecutiveDays(rosterData) {
    const consecutiveCounts = {};
    const personDates = {};

    // 按人员分组日期
    rosterData.forEach(item => {
      if (!personDates[item.personnel_id]) {
        personDates[item.personnel_id] = [];
      }
      personDates[item.personnel_id].push(item.date);
    });

    // 检查每个人员的连续值班
    Object.keys(personDates).forEach(personId => {
      const dates = personDates[personId].sort();
      consecutiveCounts[personId] = 0;

      for (let i = 0; i < dates.length - 1; i++) {
        const currentDate = new Date(dates[i]);
        const nextDate = new Date(dates[i + 1]);
        const dayDiff = (nextDate - currentDate) / (1000 * 60 * 60 * 24);

        if (dayDiff === 1) {
          consecutiveCounts[personId]++;
        }
      }
    });

    const totalConsecutive = Object.values(consecutiveCounts).reduce((sum, count) => sum + count, 0);
    const maxConsecutive = Math.max(...Object.values(consecutiveCounts));

    // 计算得分 (连续值班越少越好)
    const consecutiveScore = Math.max(0, 100 - (totalConsecutive / this.personnel.length) * 20);

    return {
      passed: maxConsecutive <= 2,
      score: consecutiveScore,
      consecutiveCounts,
      totalConsecutive,
      maxConsecutive
    };
  }

  // 检查周末值班分布
  checkWeekendDistribution(rosterData) {
    const weekendAssignments = {};
    const totalWeekendDays = this.getWeekendCount();

    this.personnel.forEach(person => {
      weekendAssignments[person.id] = 0;
    });

    rosterData.forEach(item => {
      const date = new Date(item.date);
      const dayOfWeek = date.getDay();

      if (dayOfWeek === 0 || dayOfWeek === 6) { // 周日或周六
        weekendAssignments[item.personnel_id]++;
      }
    });

    const weekendCounts = Object.values(weekendAssignments);
    const maxWeekend = Math.max(...weekendCounts);
    const minWeekend = Math.min(...weekendCounts);
    const avgWeekend = weekendCounts.reduce((sum, count) => sum + count, 0) / weekendCounts.length;

    // 计算周末分布均衡性
    const weekendVariance = weekendCounts.reduce((sum, count) => sum + Math.pow(count - avgWeekend, 2), 0) / weekendCounts.length;
    const weekendStdDev = Math.sqrt(weekendVariance);
    const maxWeekendStdDev = avgWeekend * 0.8;
    const weekendScore = Math.max(0, 100 - (weekendStdDev / maxWeekendStdDev) * 100);

    return {
      passed: weekendScore >= 70,
      score: weekendScore,
      weekendAssignments,
      maxWeekend,
      minWeekend,
      avgWeekend: avgWeekend.toFixed(1),
      totalWeekendDays,
      weekendStdDev: weekendStdDev.toFixed(2)
    };
  }

  // 检查特殊日期安排
  checkSpecialDates(rosterData) {
    const specialDates = ['01', '15', String(this.daysInMonth).padStart(2, '0')];
    const specialDateAssignments = {};

    specialDates.forEach(date => {
      const fullDate = `${this.year}-${this.month.toString().padStart(2, '0')}-${date}`;
      const assignments = rosterData.filter(item => item.date === fullDate);

      specialDateAssignments[date] = {
        date: fullDate,
        assignments: assignments,
        personnelNames: assignments.map(a => {
          const person = this.personnel.find(p => p.id === a.personnel_id);
          return person ? person.name : '未知';
        })
      };
    });

    // 检查是否有资深人员（假设前几个是资深）
    const seniorPersonnel = this.personnel.slice(0, 3); // 假设前3个是资深人员
    const seniorCoverage = specialDates.filter(date => {
      const assignments = specialDateAssignments[date].assignments;
      return assignments.some(a => seniorPersonnel.some(s => s.id === a.personnel_id));
    }).length;

    const seniorScore = (seniorCoverage / specialDates.length) * 100;

    return {
      passed: seniorScore >= 60,
      score: seniorScore,
      specialDateAssignments,
      seniorCoverage,
      totalSpecialDates: specialDates.length
    };
  }

  // 计算总体得分
  calculateOverallScore(details) {
    const weights = {
      completeness: 0.3,
      balance: 0.3,
      consecutive: 0.2,
      weekend: 0.1,
      specialDates: 0.1
    };

    let totalScore = 0;
    Object.keys(weights).forEach(key => {
      if (details[key]) {
        totalScore += details[key].score * weights[key];
      }
    });

    return Math.round(totalScore);
  }

  // 获取周末天数
  getWeekendCount() {
    let weekendCount = 0;
    for (let day = 1; day <= this.daysInMonth; day++) {
      const date = new Date(this.year, this.month - 1, day);
      const dayOfWeek = date.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendCount++;
      }
    }
    return weekendCount;
  }

  // 生成优化建议
  generateSuggestions(results) {
    const suggestions = [];

    if (!results.details.completeness.passed) {
      suggestions.push(`有${results.details.completeness.missingDates.length}天未安排排班，请确保每天都有值班人员。`);
    }

    if (!results.details.balance.passed) {
      const { maxCount, minCount } = results.details.balance;
      suggestions.push(`值班次数不均衡，最多${maxCount}次，最少${minCount}次，建议调整使每人值班次数更接近。`);
    }

    if (!results.details.consecutive.passed) {
      const { maxConsecutive } = results.details.consecutive;
      suggestions.push(`存在连续值班情况，最多连续${maxConsecutive}天，建议避免人员连续值班。`);
    }

    if (!results.details.weekend.passed) {
      suggestions.push(`周末值班分布不均，建议更公平地分配周末值班任务。`);
    }

    if (!results.details.specialDates.passed) {
      suggestions.push(`重要日期安排不够合理，建议在月初、月中、月末安排经验丰富的人员。`);
    }

    return suggestions;
  }
}

module.exports = RosterValidator;