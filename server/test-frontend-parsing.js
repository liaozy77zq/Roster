// Test frontend parsing logic
const testData = {
  "choices": [
    {
      "finish_reason": "stop",
      "index": 0,
      "message": {
        "content": "以下是为2025年9月生成的排班表，按照每人至少安排一次的要求，以及排班均衡的原则，进行安排。由于是简单测试，我们采用循环排班的方式。\n\n```json\n{\n  \"roster\": [\n    {\"date\": \"2025-09-01\", \"personnel\": \"于培\", \"shift\": \"白班\"},\n    {\"date\": \"2025-09-02\", \"personnel\": \"刘茜\", \"shift\": \"白班\"}\n  ]\n}\n```\n\n测试内容。",
        "role": "assistant"
      }
    }
  ],
  "created": 1758364031,
  "id": "20250920182642776439ddcac64078",
  "model": "glm-4",
  "request_id": "20250920182642776439ddcac64078",
  "usage": {
    "completion_tokens": 941,
    "prompt_tokens": 214,
    "total_tokens": 1155
  }
};

// Simulate frontend computed property logic
function testParsedResponse(selectedLog) {
  if (!selectedLog?.response) return null;
  try {
    return JSON.parse(selectedLog.response);
  } catch {
    return null;
  }
}

function testExtractedRoster(parsedResponse) {
  if (!parsedResponse) return [];
  try {
    const content = parsedResponse.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return parsed.roster || [];
    }
  } catch {
    // 忽略解析错误
  }
  return [];
}

// Test the logic
const selectedLog = {
  response: JSON.stringify(testData)
};

const parsedResponse = testParsedResponse(selectedLog);
const extractedRoster = testExtractedRoster(parsedResponse);

console.log('=== 测试前端解析逻辑 ===');
console.log('1. 解析响应:', parsedResponse ? '成功' : '失败');
console.log('2. 模型:', parsedResponse?.model || '无');
console.log('3. Token数量:', parsedResponse?.usage?.total_tokens || 0);
console.log('4. 请求ID:', parsedResponse?.request_id || '无');
console.log('5. AI内容长度:', parsedResponse?.choices?.[0]?.message?.content?.length || 0);
console.log('6. AI内容前100字符:', parsedResponse?.choices?.[0]?.message?.content?.substring(0, 100) || '无内容');
console.log('7. 提取的排班数据数量:', extractedRoster.length);
console.log('8. 第一条排班数据:', extractedRoster[0] || '无');