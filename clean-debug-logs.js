const Database = require('./server/database');

async function cleanDebugLogs() {
  try {
    console.log('开始清理AI调试日志...\n');

    const db = new Database();

    // 查看所有记录
    console.log('=== 当前所有调试记录 ===');
    const allLogs = await db.query('SELECT id, year, month, created_at FROM ai_debug_logs ORDER BY created_at DESC');

    allLogs.forEach((log, index) => {
      console.log(`${index + 1}. ID: ${log.id}, 年月: ${log.year}-${log.month}, 创建时间: ${log.created_at}`);
    });

    // 检查哪些记录使用旧格式
    console.log('\n=== 检查记录格式 ===');
    const oldFormatLogs = [];
    const newFormatLogs = [];

    for (const log of allLogs) {
      const fullLog = await db.query('SELECT prompt FROM ai_debug_logs WHERE id = ?', [log.id]);
      const prompt = fullLog[0].prompt;

      if (prompt.includes('排班规则：')) {
        oldFormatLogs.push(log);
        console.log(`❌ ID ${log.id} (${log.year}-${log.month}): 使用旧格式`);
      } else if (prompt.includes('排班偏好和要求：')) {
        newFormatLogs.push(log);
        console.log(`✅ ID ${log.id} (${log.year}-${log.month}): 使用新格式`);
      } else {
        console.log(`⚠️  ID ${log.id} (${log.year}-${log.month}): 格式未知`);
      }
    }

    console.log(`\n统计结果：`);
    console.log(`旧格式记录: ${oldFormatLogs.length} 条`);
    console.log(`新格式记录: ${newFormatLogs.length} 条`);

    if (oldFormatLogs.length > 0) {
      console.log(`\n准备删除 ${oldFormatLogs.length} 条旧格式记录...`);

      // 删除旧格式记录
      for (const log of oldFormatLogs) {
        await db.run('DELETE FROM ai_debug_logs WHERE id = ?', [log.id]);
        console.log(`已删除 ID ${log.id}`);
      }

      console.log('\n✅ 旧格式记录已清理完成');

      // 保留一条新格式记录作为示例
      if (newFormatLogs.length > 0) {
        console.log(`\n保留 ${newFormatLogs.length} 条新格式记录作为示例`);
      }
    } else {
      console.log('\n✅ 没有发现旧格式记录，无需清理');
    }

    // 显示清理后的结果
    console.log('\n=== 清理后的记录 ===');
    const remainingLogs = await db.query('SELECT id, year, month, created_at FROM ai_debug_logs ORDER BY created_at DESC');
    remainingLogs.forEach((log, index) => {
      console.log(`${index + 1}. ID: ${log.id}, 年月: ${log.year}-${log.month}, 创建时间: ${log.created_at}`);
    });

    console.log('\n清理完成！');

  } catch (error) {
    console.error('清理失败:', error.message);
  }
}

cleanDebugLogs();