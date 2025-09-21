const fs = require('fs');
const path = require('path');

// 模拟浏览器localStorage的路径
// 在Windows上，Chrome的localStorage通常在用户数据目录中
// 这里我们创建一个简单的HTML文件来检查localStorage

const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>检查localStorage</title>
</head>
<body>
    <h1>排班偏好检查</h1>
    <div id="result"></div>

    <script>
        // 检查localStorage中的偏好数据
        const savedPreferences = localStorage.getItem('rosterPreferences');

        let resultHTML = '<h2>检查结果：</h2>';

        if (savedPreferences) {
            resultHTML += '<h3>找到保存的排班偏好：</h3>';
            resultHTML += '<pre style="background: #f0f0f0; padding: 10px; border-radius: 5px;">' +
                          savedPreferences + '</pre>';

            // 检查是否包含旧格式
            const hasOldFormat = savedPreferences.includes('排班规则：');
            const hasSpecialRequirements = savedPreferences.includes('特殊要求：');

            resultHTML += '<h3>格式检查：</h3>';
            resultHTML += '<ul>';
            resultHTML += '<li>包含"排班规则："：' + (hasOldFormat ? '❌ 是' : '✅ 否') + '</li>';
            resultHTML += '<li>包含"特殊要求："：' + (hasSpecialRequirements ? '❌ 是' : '✅ 否') + '</li>';
            resultHTML += '</ul>';

            if (hasOldFormat || hasSpecialRequirements) {
                resultHTML += '<p style="color: red; font-weight: bold;">⚠️ 检测到旧格式数据！这可能是问题的根源。</p>';
                resultHTML += '<button onclick="clearOldPreferences()" style="background: red; color: white; padding: 10px; border: none; border-radius: 5px; cursor: pointer;">清除旧偏好数据</button>';
            } else {
                resultHTML += '<p style="color: green; font-weight: bold;">✅ 格式正确</p>';
            }
        } else {
            resultHTML += '<p>未找到保存的排班偏好数据</p>';
        }

        resultHTML += '<br><br>';
        resultHTML += '<button onclick="window.close()" style="padding: 10px; border: 1px solid #ccc; border-radius: 5px; cursor: pointer;">关闭窗口</button>';

        document.getElementById('result').innerHTML = resultHTML;

        function clearOldPreferences() {
            if (confirm('确定要清除保存的排班偏好数据吗？')) {
                localStorage.removeItem('rosterPreferences');
                alert('已清除旧偏好数据，请刷新页面后重新测试。');
                location.reload();
            }
        }
    </script>
</body>
</html>
`;

// 写入HTML文件
fs.writeFileSync('check-storage.html', htmlContent);
console.log('已生成 check-storage.html 文件');
console.log('请在浏览器中打开此文件来检查localStorage中的排班偏好数据');