const AIController = require('./server/controllers/ai');

// 创建AI控制器实例
const controller = new AIController();

// 模拟数据
const year = 2025;
const month = 9;
const personnel = [
  { id: 1, name: '于培' },
  { id: 2, name: '刘茜' },
  { id: 3, name: '叶才建' }
];
const shifts = [
  { id: 1, name: '白班', start_time: '08:30', end_time: '17:00' }
];

// 用户提供的排班偏好
const preferences = `1. 刘倩不安排周五值班
2. 洪眉不安排周五值班
3. 周一优先安排石磊或者刘茜值班，以石磊为主
4. 每人至少安排一次值班，排班要均衡，如果无法均衡，从刘茜和叶才建开始减少值班次数。
5. 每人每月值班次数尽量均衡
6. 避免连续三天值班
7. 周末（周六、日）安排合理
8. 每天至少1人值班`;

// 测试新提示词格式
const newPrompt = controller.buildPrompt(year, month, personnel, shifts, preferences);

console.log('=== 新的提示词格式 ===');
console.log(newPrompt);
console.log('\n=== 检查是否包含旧规则 ===');

// 检查是否还包含旧的固定规则（检查系统添加的部分，不是用户偏好中的）
const systemAddedRules = [
  '排班规则：',
  '工作日每天1人值班'  // 这个通常是系统添加的
];

// 检查系统是否添加了额外的规则
const hasSystemAddedRules = systemAddedRules.some(rule => {
  // 检查规则是否在用户偏好之外出现
  const preferenceSection = newPrompt.indexOf('排班偏好和要求：');
  const beforePreferences = newPrompt.substring(0, preferenceSection);
  return beforePreferences.includes(rule);
});

if (hasSystemAddedRules) {
  console.log('❌ 系统仍然添加了固定规则！');
} else {
  console.log('✅ 系统未添加额外规则！');
}

// 检查是否包含用户偏好
const hasUserPreferences = newPrompt.includes(preferences);
if (hasUserPreferences) {
  console.log('✅ 包含用户偏好！');
} else {
  console.log('❌ 缺少用户偏好！');
}

console.log('\n=== 分析提示词结构 ===');

// 分析提示词结构
const lines = newPrompt.split('\n');
console.log('总行数:', lines.length);
console.log('包含"排班偏好和要求":', newPrompt.includes('排班偏好和要求'));
console.log('包含"严格按照用户提供的排班偏好执行":', newPrompt.includes('严格按照用户提供的排班偏好执行'));