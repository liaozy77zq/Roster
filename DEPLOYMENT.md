# 智能排班系统部署指南

## 🚀 快速部署

### 方法一：直接运行源码（推荐开发环境）

#### 1. 环境要求
- **Node.js**: 版本 16.0 或更高
- **操作系统**: Windows 10/11, macOS, Linux
- **内存**: 至少 4GB RAM
- **硬盘**: 至少 1GB 可用空间

#### 2. 安装步骤

```bash
# 1. 克隆或下载项目到本地
git clone <your-repo-url>
cd Roster

# 2. 安装依赖
npm install

# 3. 配置环境变量
# 复制 .env.example 为 .env
# 编辑 .env 文件，填入你的智谱AI API密钥

# 4. 启动系统
npm run dev
```

#### 3. 访问系统
- **前端界面**: http://localhost:5173
- **后端API**: http://localhost:3003
- **系统启动后，浏览器会自动打开**

### 方法二：Electron桌面应用（推荐最终用户）

#### 1. 构建桌面应用
```bash
# 构建安装包
npm run dist
```

#### 2. 安装步骤
- 在 `dist` 目录中找到安装文件
- Windows: `roster-system-setup-1.0.0.exe`
- 双击运行安装程序
- 按照提示完成安装

#### 3. 启动应用
- 桌面会创建快捷方式
- 开始菜单找到"智能排班系统"
- 双击图标启动应用

## 🔧 详细配置

### 环境变量配置

创建 `.env` 文件：
```env
# 智谱AI API密钥（必需）
ZHIPUAI_API_KEY=your_api_key_here

# 服务器端口（默认3003）
PORT=3003

# 运行环境
NODE_ENV=production

# Electron开发者工具
ELECTRON_DEV_TOOLS=false
```

### 获取智谱AI API密钥

1. 访问 [智谱AI官网](https://open.bigmodel.cn/)
2. 注册账号并登录
3. 进入控制台
4. 创建新的API密钥
5. 将密钥填入 `.env` 文件

## 📦 部署文件清单

### 必需文件
```
Roster/
├── package.json              # 项目配置
├── main.js                   # Electron主进程
├── .env.example              # 环境变量模板
├── client/                   # 前端代码
│   ├── package.json
│   ├── src/
│   └── dist/
├── server/                   # 后端代码
│   ├── package.json
│   ├── index.js
│   ├── controllers/
│   ├── routes/
│   ├── utils/
│   └── data/
└── README.md                # 说明文档
```

### 可选文件
- 各种测试脚本（.bat和.js文件）
- 调试工具
- 文档文件

## 🛠️ 常见问题解决

### 1. 端口被占用
```bash
# 查找占用端口的进程
netstat -ano | findstr :3003

# 结束进程
taskkill /PID <进程ID> /F
```

### 2. 数据库权限问题
- 确保 `server/data` 目录存在且有写入权限
- 如果数据库损坏，删除 `roster.db` 文件重启系统

### 3. AI API调用失败
- 检查网络连接
- 验证API密钥是否正确
- 确认API余额充足

### 4. 前端无法访问后端
- 检查后端是否启动
- 确认端口配置正确
- 检查防火墙设置

## 🎯 不同场景的部署建议

### 开发环境
- 使用 `npm run dev` 启动开发服务器
- 便于调试和修改代码

### 测试环境
- 使用 `npm run build` 构建前端
- 使用 `npm run start` 启动生产服务器

### 生产环境
- 构建 Electron 桌面应用
- 分发 .exe 安装文件给最终用户

### 多用户部署
- 部署到云服务器
- 配置域名和SSL证书
- 使用PM2管理进程

## 🔒 安全注意事项

1. **API密钥安全**
   - 不要将包含真实API密钥的 .env 文件提交到版本控制
   - 在生产环境中使用环境变量或配置管理服务

2. **数据库安全**
   - 定期备份数据库文件
   - 设置适当的文件权限

3. **网络安全**
   - 在生产环境中使用HTTPS
   - 配置防火墙规则
   - 定期更新依赖包

## 📞 技术支持

如遇问题，请按以下步骤排查：

1. 查看控制台错误信息
2. 检查日志文件
3. 参考本文档的常见问题部分
4. 联系技术支持

---

**📅 最后更新**: 2025-09-21
**📋 版本**: v1.0.0