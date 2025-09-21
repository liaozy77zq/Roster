require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const getDatabase = require('../database');
const axios = require('axios');
const moment = require('moment');
const RosterValidator = require('../utils/rosterValidator');

class AIController {
  constructor() {
    this.db = getDatabase();
    this.apiKey = process.env.ZHIPUAI_API_KEY || 'YOUR_API_KEY';
    this.apiUrl = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
  }

  generateRoster = async (req, res) => {
    try {
      const { year, month, preferences } = req.body;

      console.log('排班请求参数:', { year, month, preferences });

      // 获取人员信息
      const personnel = await this.db.query('SELECT * FROM personnel ORDER BY name');
      console.log('查询到的人员数量:', personnel.length);
      console.log('人员数据:', personnel);

      // 获取班次信息
      const shifts = await this.db.query('SELECT * FROM shifts WHERE is_active = 1 ORDER BY start_time');
      console.log('查询到的班次数量:', shifts.length);
      console.log('班次数据:', shifts);

      if (!Array.isArray(personnel) || personnel.length === 0) {
        throw new Error('未找到人员数据，请先添加人员');
      }

      if (!Array.isArray(shifts) || shifts.length === 0) {
        throw new Error('未找到班次数据，请先配置班次');
      }

      // 获取该月的天数
      const daysInMonth = new Date(year, month, 0).getDate();
      console.log(`${year}年${month}月共有${daysInMonth}天`);

      // 构建提示词
      const shiftConfigs = req.body.shift_configs || [];
      const prompt = this.buildPrompt(year, month, personnel, shifts, preferences, shiftConfigs);
      console.log('生成的提示词:', prompt);

      // 调用大模型API（使用深度思考模式）
      const startTime = Date.now();
      const aiResponse = await this.callAI(prompt);
      const responseTime = Date.now() - startTime;

      // 解析AI返回的排班结果
      const rosterData = this.parseAIRoster(aiResponse, year, month, personnel, shifts);

      // 保存调试信息到数据库，保存完整的API响应
      await this.saveDebugInfo(year, month, prompt, aiResponse.fullResponse || aiResponse, aiResponse.fullResponse?.usage?.total_tokens || 0, responseTime);

      // 保存排班到数据库
      await this.saveRosterToDB(rosterData);

      res.json({
        message: '排班生成成功（深度思考模式）',
        data: rosterData,
        ai_response: aiResponse,
        thinking_mode: true
      });
    } catch (error) {
      console.error('生成排班失败:', error);
      res.status(500).json({ error: error.message });
    }
  };

  // 流式生成排班（实时反馈）
  generateRosterStreaming = async (req, res) => {
    try {
      const { year, month, preferences } = req.body;

      console.log('流式排班请求参数:', { year, month, preferences });

      // 获取人员信息
      const personnel = await this.db.query('SELECT * FROM personnel ORDER BY name');
      const shifts = await this.db.query('SELECT * FROM shifts WHERE is_active = 1 ORDER BY start_time');

      if (!Array.isArray(personnel) || personnel.length === 0) {
        throw new Error('未找到人员数据，请先添加人员');
      }

      if (!Array.isArray(shifts) || shifts.length === 0) {
        throw new Error('未找到班次数据，请先配置班次');
      }

      // 构建提示词
      const shiftConfigs = req.body.shift_configs || [];
      const prompt = this.buildPrompt(year, month, personnel, shifts, preferences, shiftConfigs);

      // 设置流式响应头
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });

      // 发送开始标记
      res.write('开始深度思考排班...\n\n');

      try {
        // 调用流式AI
        const startTime = Date.now();
        const fullContent = await this.callAI(prompt);
        const responseTime = Date.now() - startTime;

        // 解析结果
        const aiResponse = this.parseStreamingResponse(fullContent);
        const rosterData = this.parseAIRoster(aiResponse, year, month, personnel, shifts);

        // 保存到数据库
        await this.saveDebugInfo(year, month, prompt, { streaming: true, content: fullContent }, 0, responseTime);
        await this.saveRosterToDB(rosterData);

        // 发送完成消息
        res.write(`\n排班生成完成！\n`);
        res.write(`响应时间: ${responseTime}ms\n`);
        res.write(`生成了 ${rosterData.length} 条排班记录\n`);

      } catch (error) {
        res.write(`\n错误: ${error.message}\n`);
      }

      res.end();

    } catch (error) {
      console.error('流式生成排班失败:', error);
      res.status(500).json({ error: error.message });
    }
  };

  // 解析流式响应
  parseStreamingResponse = (content) => {
    console.log('流式响应内容长度:', content.length);
    console.log('流式响应预览 (前200字符):', content.substring(0, 200) + '...');

    // 多种JSON提取策略
    let jsonMatch = null;

    // 策略1: 标准JSON对象格式
    jsonMatch = content.match(/\{[\s\S]*\}/);

    // 策略2: JSON数组格式
    if (!jsonMatch) {
      jsonMatch = content.match(/\[[\s\S]*\]/);
    }

    // 策略3: 查找代码块中的JSON
    if (!jsonMatch) {
      const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch) {
        const blockContent = codeBlockMatch[1].trim();
        if (blockContent.startsWith('{')) {
          jsonMatch = [blockContent.match(/\{[\s\S]*\}/)];
        } else if (blockContent.startsWith('[')) {
          jsonMatch = [blockContent.match(/\[[\s\S]*\]/)];
        }
      }
    }

    if (jsonMatch) {
      try {
        const jsonStr = jsonMatch[0];
        console.log('流式响应提取的JSON字符串长度:', jsonStr.length);

        const parsed = JSON.parse(jsonStr);

        // 如果解析出来是数组，包装成对象
        if (Array.isArray(parsed)) {
          console.log('流式响应解析为数组格式，包含', parsed.length, '条记录');
          return {
            roster: parsed,
            streaming: true
          };
        }

        // 如果解析出来是对象，确保包含roster字段
        if (parsed.roster && Array.isArray(parsed.roster)) {
          console.log('流式响应解析为对象格式，roster包含', parsed.roster.length, '条记录');
          return {
            ...parsed,
            streaming: true
          };
        }

        // 尝试从其他字段提取排班数据
        if (Object.keys(parsed).length > 0) {
          console.log('流式响应JSON对象字段:', Object.keys(parsed));

          if (parsed.data && Array.isArray(parsed.data)) {
            return {
              roster: parsed.data,
              streaming: true
            };
          }

          if (parsed.assignments && Array.isArray(parsed.assignments)) {
            return {
              roster: parsed.assignments,
              streaming: true
            };
          }
        }

        throw new Error('流式响应的JSON格式不正确，缺少roster字段');
      } catch (parseError) {
        console.error('流式响应JSON解析失败:', parseError.message);
        console.log('流式响应尝试解析的JSON内容:', jsonMatch[0]);
        throw new Error(`流式响应的JSON格式不正确: ${parseError.message}`);
      }
    } else {
      console.log('完整的流式响应内容:');
      console.log('='.repeat(100));
      console.log(content);
      console.log('='.repeat(100));
      throw new Error('流式响应内容中未找到JSON格式');
    }
  };

  buildPrompt = (year, month, personnel, shifts, preferences, shiftConfigs) => {
    const personnelNames = personnel.map(p => p.name).join('、');
    const shiftList = shifts.map(s => `${s.name} (${s.start_time}-${s.end_time})`).join('、');
    const daysInMonth = new Date(year, month, 0).getDate();

    // 获取月度信息
    const monthInfo = this.getMonthInfo(year, month);

    // 构建班次配置信息
    const shiftConfigInfo = shiftConfigs ? shiftConfigs.map(config => {
      const shift = shifts.find(s => s.id === config.shift_id);
      return `${shift.name}: 每日${config.daily_count}人`;
    }).join('，') : '每个班次每日1人';

    const prompt = `作为智能排班专家，请为${year}年${month}月生成优化的排班表。这是一个复杂的约束满足问题，需要深度思考和分步推理。

## 📅 基本信息
- 排班月份：${year}年${month}月（共${daysInMonth}天）
- 可用人员：${personnel.length}人（${personnelNames}）
- 可用班次：${shiftList}
- 班次配置：${shiftConfigInfo}

## 📊 月度特征分析
- 周末天数：${monthInfo.weekends}天
- 工作日天数：${monthInfo.weekdays}天
- 特殊日期：${monthInfo.specialDates.length > 0 ? monthInfo.specialDates.join('、') : '无'}

## 🎯 核心排班原则（硬约束）
1. **完整性约束**：必须覆盖所有${daysInMonth}天的排班，无遗漏
2. **人数约束**：严格按照班次配置安排每日人数，不得多也不得少
3. **均衡分配**：每人每月值班次数尽量均衡（约${Math.ceil(daysInMonth * shifts.length / personnel.length)}次）
4. **避免连续**：同一人员避免连续两天值班（除非用户明确要求）
5. **优先级原则**：用户明确要求 > 硬约束 > 软约束

## 👤 用户个性化需求（最高优先级）
${preferences || '请按照默认的均衡排班原则进行安排'}

**重要提醒**：用户的个性化需求是最高优先级，必须优先满足。即使与默认原则冲突，也要以用户要求为准。

## 🧠 深度思考步骤
请按以下步骤进行深度思考：

### 步骤1：需求分析
- 仔细分析用户的个性化需求
- 识别所有硬约束和软约束
- 确定优先级顺序

### 步骤2：资源评估
- 计算总值班需求：${daysInMonth}天 × 每日人数需求
- 评估人力资源：${personnel.length}人
- 检查资源是否充足

### 步骤3：策略制定
- 基于用户需求制定排班策略
- 考虑特殊日期和人员偏好
- 设计分配算法

### 步骤4：执行与验证
- 逐日分配排班
- 实时验证约束满足情况
- 如发现冲突，及时调整策略

### 步骤5：质量评估
- 检查所有硬约束是否满足
- 评估软约束的满足程度
- 计算排班质量指标

## 🔍 排班质量评估标准
- **硬约束满足度**：100%（必须满足）
- **个性化需求满足度**：尽可能100%
- **均衡性指标**：每人值班次数方差最小化
- **连续性指标**：避免不必要的连续值班
- **周末分布**：周末值班安排合理公平

## 📝 输出格式
请严格按照以下格式返回结果：

**第一步：深度思考过程**
请在此详细记录你的推理过程，包括：
- 需求分析和约束识别
- 资源评估和策略制定
- 排班执行和质量评估
- 遇到的问题和解决方案

**第二步：JSON排班结果**
\`\`\`json
{
  "roster": [
    {"date": "2025-09-01", "personnel": "姓名", "shift": "班次名称"},
    {"date": "2025-09-02", "personnel": "姓名", "shift": "班次名称"}
  ],
  "statistics": {
    "total_assignments": 总排班人次,
    "avg_per_person": 人均值班次数,
    "max_consecutive": 最大连续值班天数,
    "weekend_distribution": 周末值班分布情况,
    "constraint_satisfaction": {
      "hard_constraints": 1.0,
      "user_preferences": 0.9,
      "workload_balance": 0.8
    }
  },
  "reasoning": "推理过程总结",
  "explanation": "排班策略说明"
}
\`\`\`

**重要提醒**：
1. 深度思考过程和JSON结果之间请用明确的分隔符（如"---"）分开
2. JSON代码块使用标准的三引号格式
3. 确保JSON格式完全正确，没有语法错误
4. **优先保证JSON输出完整性**，即使需要缩短思考过程
5. 确保JSON数据完整，包含所有30天的排班信息

请开始深度思考并生成排班表，确保：
1. 优先满足用户个性化需求
2. 100%满足硬约束条件
3. 在满足约束的基础上追求最优质量
4. 提供详细的推理过程说明
5. **务必完成JSON输出，不要因为思考过程过长而截断**`;

    return prompt;
  };

  getMonthInfo = (year, month) => {
    const daysInMonth = new Date(year, month, 0).getDate();
    let weekends = 0;
    let weekdays = 0;
    const specialDates = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dayOfWeek = date.getDay();

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekends++;
      } else {
        weekdays++;
      }

      // 标记一些特殊日期
      if (day === 1) specialDates.push('月初');
      if (day === 15) specialDates.push('月中');
      if (day === daysInMonth) specialDates.push('月末');
      if (dayOfWeek === 1) specialDates.push('周一');
    }

    return {
      weekends,
      weekdays,
      specialDates,
      daysInMonth
    };
  };

  callAI = async (prompt) => {
    const maxRetries = 3;  // 增加重试次数
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        console.log(`开始调用AI API... (尝试 ${attempt + 1}/${maxRetries}) - 深度思考模式`);
        console.log('API Key:', this.apiKey ? '已设置' : '未设置');

        if (!this.apiKey || this.apiKey === 'YOUR_API_KEY') {
          throw new Error('智谱AI API密钥未配置，请在.env文件中设置ZHIPUAI_API_KEY');
        }

      const requestData = {
        model: 'glm-4.5',  // 使用 GLM-4.5 模型
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        thinking: {
          type: 'enabled'  // 启用深度思考模式
        },
        stream: false,  // 使用深度思考基础调用，确保排班任务的稳定性和完整性
        temperature: 0.6,  // 适当提高温度以增强创造性
        max_tokens: 12288,  // 进一步增加token数量以支持深度思考和完整JSON输出
        top_p: 0.8
      };

      console.log('请求数据:', JSON.stringify(requestData, null, 2));

      const response = await axios.post(
        this.apiUrl,
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 300000,  // 5分钟超时，支持深度思考模式
        }
      );

      console.log('AI API响应状态:', response.status);
      console.log('AI API响应数据:', JSON.stringify(response.data, null, 2));

      if (!response.data.choices || !response.data.choices[0] || !response.data.choices[0].message) {
        throw new Error('AI API返回数据格式错误');
      }

      const choice = response.data.choices[0];
      const message = choice.message;

      // 深度思考模式可能返回不同格式的响应
      let content = '';
      let reasoningContent = '';

      if (message.content) {
        content = message.content;
      }

      if (message.reasoning_content) {
        reasoningContent = message.reasoning_content;
        console.log('AI推理内容长度:', reasoningContent.length);
        console.log('AI推理内容预览 (前200字符):', reasoningContent.substring(0, 200) + '...');
      }

      console.log('AI返回内容长度:', content.length);
      console.log('AI返回内容预览 (前200字符):', content.substring(0, 200) + '...');

      // 深度思考模式可能将JSON放在reasoning_content中
      const fullContent = reasoningContent || content;

      // 分离思考过程和JSON内容
      let thinkingProcess = '';
      let jsonContent = fullContent;

      // 尝试按分隔符分离思考过程和JSON
      const separatorMatch = fullContent.match(/^(.*?)---\s*(.*)$/s);
      if (separatorMatch) {
        thinkingProcess = separatorMatch[1].trim();
        jsonContent = separatorMatch[2].trim();
      } else {
        // 如果没有分隔符，尝试从代码块中提取JSON
        const jsonBlockMatch = fullContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (jsonBlockMatch) {
          thinkingProcess = fullContent.replace(/```(?:json)?\s*[\s\S]*?\s*```/, '').trim();
          jsonContent = jsonBlockMatch[1].trim();
        } else {
          // 如果都没有，将整个内容作为思考过程，然后尝试从中提取JSON
          thinkingProcess = fullContent;
        }
      }

      console.log('思考过程长度:', thinkingProcess.length);
      console.log('JSON内容长度:', jsonContent.length);

      // 多种JSON提取策略
      let jsonMatch = null;
      let parsedContent = null;

      // 策略1: 查找标准JSON对象格式（使用更精确的匹配）
      let jsonStart = jsonContent.indexOf('{');
      if (jsonStart !== -1) {
        let braceCount = 0;
        let inString = false;
        let escapeNext = false;

        for (let i = jsonStart; i < jsonContent.length; i++) {
          const char = jsonContent[i];

          if (escapeNext) {
            escapeNext = false;
            continue;
          }

          if (char === '\\') {
            escapeNext = true;
            continue;
          }

          if (char === '"' && !escapeNext) {
            inString = !inString;
            continue;
          }

          if (!inString) {
            if (char === '{') {
              braceCount++;
            } else if (char === '}') {
              braceCount--;
              if (braceCount === 0) {
                jsonMatch = [jsonContent.substring(jsonStart, i + 1)];
                break;
              }
            }
          }
        }
      }

      // 策略2: 查找JSON数组格式
      if (!jsonMatch) {
        let arrayStart = jsonContent.indexOf('[');
        if (arrayStart !== -1) {
          let bracketCount = 0;
          let inString = false;
          let escapeNext = false;

          for (let i = arrayStart; i < jsonContent.length; i++) {
            const char = jsonContent[i];

            if (escapeNext) {
              escapeNext = false;
              continue;
            }

            if (char === '\\') {
              escapeNext = true;
              continue;
            }

            if (char === '"' && !escapeNext) {
              inString = !inString;
              continue;
            }

            if (!inString) {
              if (char === '[') {
                bracketCount++;
              } else if (char === ']') {
                bracketCount--;
                if (bracketCount === 0) {
                  jsonMatch = [jsonContent.substring(arrayStart, i + 1)];
                  break;
                }
              }
            }
          }
        }
      }

      // 策略3: 查找代码块中的JSON
      if (!jsonMatch) {
        const codeBlockMatch = jsonContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
          const blockContent = codeBlockMatch[1].trim();
          if (blockContent.startsWith('{')) {
            jsonMatch = [blockContent.match(/\{[\s\S]*\}/)];
          } else if (blockContent.startsWith('[')) {
            jsonMatch = [blockContent.match(/\[[\s\S]*\]/)];
          }
        }
      }

      // 策略4: 尝试修复常见的JSON格式问题
      if (!jsonMatch) {
        try {
          // 尝试直接解析整个JSON内容
          parsedContent = JSON.parse(jsonContent);
          jsonMatch = [jsonContent];
        } catch (e) {
          // 尝试修复常见的格式问题
          let fixedContent = jsonContent
            .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // 移除控制字符
            .replace(/\\\\/g, '\\') // 修复反斜杠
            .replace(/\\"/g, '"') // 修复引号
            .replace(/,\s*([}\]])/g, '$1') // 移除多余的逗号
            .trim();

          // 尝试查找修复后的JSON
          if (fixedContent.startsWith('{')) {
            jsonMatch = [fixedContent.match(/\{[\s\S]*\}/)];
          } else if (fixedContent.startsWith('[')) {
            jsonMatch = [fixedContent.match(/\[[\s\S]*\]/)];
          }
        }
      }

      if (jsonMatch) {
        try {
          const jsonStr = jsonMatch[0];
          console.log('提取的JSON字符串长度:', jsonStr.length);
          console.log('JSON字符串预览:', jsonStr.substring(0, 200) + '...');

          let parsed = JSON.parse(jsonStr);

          // 如果解析出来是数组，包装成对象
          if (Array.isArray(parsed)) {
            console.log('解析为数组格式，包含', parsed.length, '条记录');
            return {
              roster: parsed,
              fullResponse: response.data,
              reasoning: thinkingProcess,
              content: content,
              reasoning_content: reasoningContent
            };
          }

          // 如果解析出来是对象，确保包含roster字段
          if (parsed.roster && Array.isArray(parsed.roster)) {
            console.log('解析为对象格式，roster包含', parsed.roster.length, '条记录');
            return {
              ...parsed,
              fullResponse: response.data,
              reasoning: thinkingProcess || parsed.reasoning,
              content: content,
              reasoning_content: reasoningContent
            };
          }

          // 如果对象没有roster字段但有其他字段，尝试构建roster
          if (Object.keys(parsed).length > 0) {
            console.log('JSON对象字段:', Object.keys(parsed));

            // 尝试从其他字段提取排班数据
            if (parsed.data && Array.isArray(parsed.data)) {
              console.log('从data字段提取排班数据');
              return {
                roster: parsed.data,
                fullResponse: response.data
              };
            }

            if (parsed.assignments && Array.isArray(parsed.assignments)) {
              console.log('从assignments字段提取排班数据');
              return {
                roster: parsed.assignments,
                fullResponse: response.data
              };
            }
          }

          throw new Error('AI返回的JSON格式不正确，缺少roster字段');
        } catch (parseError) {
          console.error('JSON解析失败:', parseError.message);
          console.log('尝试解析的JSON内容:', jsonMatch[0]);
          throw new Error(`AI返回的JSON格式不正确: ${parseError.message}`);
        }
      } else {
        console.log('完整的AI返回内容:');
        console.log('='.repeat(100));
        console.log('Reasoning Content:');
        console.log(reasoningContent ? reasoningContent.substring(0, 1000) + '...' : 'None');
        console.log('\nRegular Content:');
        console.log(content ? content.substring(0, 1000) + '...' : 'None');
        console.log('='.repeat(100));
        throw new Error('AI返回内容中未找到JSON格式。深度思考模式可能返回了不同格式的内容。');
      }
    } catch (error) {
        attempt++;
        console.error(`AI API调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);

        if (attempt >= maxRetries) {
          if (error.response) {
            console.error('API响应错误:', {
              status: error.response.status,
              statusText: error.response.statusText,
              data: error.response.data
            });
            throw new Error(`AI服务错误: ${error.response.status} - ${error.response.statusText}`);
          } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            throw new Error('AI服务响应超时，请稍后重试或检查网络连接');
          } else if (error.request) {
            throw new Error('无法连接到AI服务，请检查网络连接');
          } else {
            throw new Error(error.message || 'AI排班服务暂时不可用');
          }
        }

        // 等待一段时间后重试
        console.log(`等待2秒后重试...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  };

  parseAIRoster = (aiResponse, year, month, personnel, shifts) => {
    const rosterData = [];

    if (!aiResponse.roster || !Array.isArray(aiResponse.roster)) {
      throw new Error('AI返回的排班数据格式不正确');
    }

    // 默认使用第一个班次（目前只有一个白班）
    const defaultShift = shifts[0];
    if (!defaultShift) {
      throw new Error('没有可用的班次配置');
    }

    for (const item of aiResponse.roster) {
      // 验证日期格式
      if (!moment(item.date, 'YYYY-MM-DD', true).isValid()) {
        continue;
      }

      // 查找人员
      const person = personnel.find(p => p.name === item.personnel);
      if (!person) {
        console.warn(`未找到人员: ${item.personnel}`);
        continue;
      }

      // 使用默认班次或指定的班次
      const shiftName = item.shift || defaultShift.name;
      const shift = shifts.find(s => s.name === shiftName) || defaultShift;

      rosterData.push({
        date: item.date,
        personnel_id: person.id,
        shift_id: shift.id
      });
    }

    console.log(`成功解析 ${rosterData.length} 条排班记录`);
    return rosterData;
  };

  saveRosterToDB = async (rosterData) => {
    try {
      if (!rosterData || rosterData.length === 0) {
        throw new Error('没有排班数据需要保存');
      }

      // 先删除该月现有数据，修复时区问题
      const [year, month] = rosterData[0].date.split('-');
      const startDate = `${year}-${month}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;

      console.log(`清理 ${startDate} 到 ${endDate} 的排班数据...`);

      await this.db.run(
        'DELETE FROM roster WHERE date BETWEEN ? AND ?',
        [startDate, endDate]
      );

      // 去重处理：确保没有重复的 (date, personnel_id, shift_id) 组合
      const uniqueRoster = [];
      const seen = new Set();

      for (const item of rosterData) {
        const key = `${item.date}-${item.personnel_id}-${item.shift_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueRoster.push(item);
        } else {
          console.warn(`发现重复排班记录，已跳过: ${item.date}, 人员ID: ${item.personnel_id}`);
        }
      }

      console.log(`去重后剩余 ${uniqueRoster.length} 条记录`);

      // 批量插入新数据，使用 REPLACE INTO 避免唯一约束错误
      for (const item of uniqueRoster) {
        await this.db.run(
          'INSERT OR REPLACE INTO roster (date, personnel_id, shift_id) VALUES (?, ?, ?)',
          [item.date, item.personnel_id, item.shift_id]
        );
      }

      console.log(`成功保存 ${uniqueRoster.length} 条排班记录`);
    } catch (error) {
      console.error('保存排班数据失败:', error);
      throw error;
    }
  };

  getConfig = async (req, res) => {
    try {
      const { year, month } = req.params;

      const config = await this.db.query(`
        SELECT * FROM roster_config
        WHERE year = ? AND month = ?
        ORDER BY shift_id
      `, [parseInt(year), parseInt(month)]);

      res.json(config);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };

  saveDebugInfo = async (year, month, prompt, response, tokenCount, responseTime) => {
    try {
      await this.db.run(`
        INSERT INTO ai_debug_logs (year, month, prompt, response, token_count, response_time)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [year, month, prompt, JSON.stringify(response), tokenCount, responseTime]);
    } catch (error) {
      console.error('保存调试信息失败:', error);
      // 不抛出错误，避免影响主要功能
    }
  }

  getDebugLogs = async (req, res) => {
    try {
      const { year, month } = req.params;

      let whereClause = '';
      let params = [];

      if (year && month) {
        whereClause = 'WHERE year = ? AND month = ?';
        params = [parseInt(year), parseInt(month)];
      }

      const logs = await this.db.query(`
        SELECT
          id,
          year,
          month,
          prompt,
          response,
          token_count,
          response_time,
          created_at
        FROM ai_debug_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT 50
      `, params);

      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  deleteDebugLogs = async (req, res) => {
    try {
      const { year, month } = req.params;

      let whereClause = '';
      let params = [];

      if (year && month) {
        whereClause = 'WHERE year = ? AND month = ?';
        params = [parseInt(year), parseInt(month)];
      }

      // 先查询要删除的记录数量
      const countResult = await this.db.query(`
        SELECT COUNT(*) as count FROM ai_debug_logs ${whereClause}
      `, params);

      const deleteCount = countResult[0].count;

      if (deleteCount === 0) {
        return res.json({ message: '没有找到要删除的调试记录', deletedCount: 0 });
      }

      // 执行删除
      await this.db.run(`
        DELETE FROM ai_debug_logs ${whereClause}
      `, params);

      res.json({
        message: `成功删除 ${deleteCount} 条调试记录`,
        deletedCount: deleteCount
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  deleteAllDebugLogs = async (req, res) => {
    try {
      // 先查询总记录数
      const countResult = await this.db.query('SELECT COUNT(*) as count FROM ai_debug_logs');
      const totalCount = countResult[0].count;

      if (totalCount === 0) {
        return res.json({ message: '没有找到要删除的调试记录', deletedCount: 0 });
      }

      // 执行删除所有记录
      await this.db.run('DELETE FROM ai_debug_logs');

      res.json({
        message: `成功删除全部 ${totalCount} 条调试记录`,
        deletedCount: totalCount
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // 流式调用AI（用于实时反馈）
  callAIStreaming = async (prompt) => {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        console.log(`开始调用AI API流式调用... (尝试 ${attempt + 1}/${maxRetries}) - 深度思考模式`);

        if (!this.apiKey || this.apiKey === 'YOUR_API_KEY') {
          throw new Error('智谱AI API密钥未配置，请在.env文件中设置ZHIPUAI_API_KEY');
        }

        const requestData = {
          model: 'glm-4.5',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          thinking: {
            type: 'enabled'
          },
          stream: true,  // 启用流式调用
          temperature: 0.6,
          max_tokens: 12288,  // 进一步增加token数量以支持深度思考和完整JSON输出
          top_p: 0.8
        };

        console.log('流式请求数据:', JSON.stringify(requestData, null, 2));

        const response = await axios.post(
          this.apiUrl,
          requestData,
          {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.apiKey}`
            },
            timeout: 300000,  // 5分钟超时，支持深度思考模式
            responseType: 'stream'  // 设置响应类型为流
          }
        );

        return new Promise((resolve, reject) => {
          let fullContent = '';
          let buffer = '';

          response.data.on('data', (chunk) => {
            const lines = chunk.toString().split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content) {
                    fullContent += parsed.choices[0].delta.content;
                  }
                } catch (e) {
                  // 忽略解析错误
                }
              }
            }
          });

          response.data.on('end', () => {
            console.log('流式调用完成，完整内容:', fullContent);
            resolve(fullContent);
          });

          response.data.on('error', (error) => {
            console.error('流式调用错误:', error);
            reject(error);
          });
        });

      } catch (error) {
        attempt++;
        console.error(`AI API流式调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);

        if (attempt >= maxRetries) {
          if (error.response) {
            throw new Error(`AI服务错误: ${error.response.status} - ${error.response.statusText}`);
          } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            throw new Error('AI服务响应超时，请稍后重试或检查网络连接');
          } else if (error.request) {
            throw new Error('无法连接到AI服务，请检查网络连接');
          } else {
            throw new Error(error.message || 'AI排班服务暂时不可用');
          }
        }

        // 等待一段时间后重试
        console.log(`等待2秒后重试...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  };

  // 验证排班质量
  validateRoster = async (req, res) => {
    try {
      const { year, month } = req.params;

      // 获取基础数据
      const [personnel, shifts, roster] = await Promise.all([
        this.db.query('SELECT * FROM personnel ORDER BY id'),
        this.db.query('SELECT * FROM shifts WHERE is_active = 1 ORDER BY id'),
        this.db.query('SELECT * FROM roster WHERE date LIKE ? ORDER BY date', [`${year}-${month.toString().padStart(2, '0')}-%`])
      ]);

      // 创建验证器
      const validator = new RosterValidator(personnel, shifts, parseInt(year), parseInt(month));

      // 执行验证
      const results = validator.validate(roster);

      // 生成优化建议
      const suggestions = validator.generateSuggestions(results);

      res.json({
        validation_results: results,
        suggestions,
        summary: {
          overall_score: results.overall.score,
          passed: results.overall.passed,
          total_assignments: roster.length,
          validation_date: new Date().toISOString()
        }
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  saveConfig = async (req, res) => {
    try {
      const { year, month, configs } = req.body;

      for (const config of configs) {
        await this.db.run(`
          INSERT OR REPLACE INTO roster_config
          (year, month, shift_id, daily_count, preferences)
          VALUES (?, ?, ?, ?, ?)
        `, [year, month, config.shift_id, config.daily_count, config.preferences]);
      }

      res.json({ message: '配置保存成功' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = AIController;