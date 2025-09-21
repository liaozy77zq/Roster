const Database = require('./server/database');

async function clearAllDebugLogs() {
  try {
    console.log('开始清理所有AI调试日志...\n');

    const db = new Database();

    // 查看清理前的记录数量
    const beforeCount = await db.query('SELECT COUNT(*) as count FROM ai_debug_logs');
    console.log(`清理前共有 ${beforeCount[0].count} 条调试记录`);

    // 删除所有记录
    const result = await db.run('DELETE FROM ai_debug_logs');
    console.log(`已删除所有调试记录`);

    // 验证清理结果
    const afterCount = await db.query('SELECT COUNT(*) as count FROM ai_debug_logs');
    console.log(`清理后剩余 ${afterCount[0].count} 条调试记录`);

    console.log('\n✅ 所有AI调试日志已清理完成');

  } catch (error) {
    console.error('清理失败:', error.message);
  }
}

clearAllDebugLogs();