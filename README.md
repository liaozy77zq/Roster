# 智能排班系统

一个基于Vue 3 + Node.js + 智谱AI的自动排班系统，支持50人规模的值班管理。

## 主要功能

- ✅ **人员管理**：添加、编辑、删除值班人员信息
- ✅ **班次管理**：灵活配置不同班次类型和时间
- ✅ **智能排班**：集成大模型API，自动生成排班表
- ✅ **日历视图**：直观的月度排班展示，支持农历和节假日
- ✅ **人工调整**：支持拖拽修改排班结果
- ✅ **Excel导出**：导出标准格式的排班表
- ✅ **节假日支持**：集成中国法定节假日和农历信息
- ✅ **跨平台部署**：基于Electron，支持Windows/macOS/Linux

## 技术栈

### 前端
- Vue 3 + Vite + TypeScript
- Element Plus UI组件库
- FullCalendar日历组件
- Pinia状态管理
- Vue Router路由管理

### 后端
- Node.js + Express
- SQLite数据库
- 智谱AI API集成
- Excel导出功能
- 农历和节假日支持

### 部署
- Electron桌面应用
- 单文件打包，便于分发

## 安装和使用

### 开发环境

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd Roster
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **配置API密钥**
   在 `server/controllers/ai.js` 中设置智谱AI的API密钥：
   ```javascript
   this.apiKey = process.env.ZHIPUAI_API_KEY || 'YOUR_API_KEY';
   ```

4. **启动开发服务器**
   ```bash
   npm run dev
   ```

5. **访问应用**
   - 前端：http://localhost:5173
   - 后端API：http://localhost:3000

### 生产环境打包

1. **构建前端**
   ```bash
   npm run build
   ```

2. **打包Electron应用**
   ```bash
   npm run dist
   ```

3. **获取可执行文件**
   - Windows：`dist/` 目录下的 `.exe` 文件
   - macOS：`dist/` 目录下的 `.dmg` 文件
   - Linux：`dist/` 目录下的 `.AppImage` 文件

## 使用说明

### 1. 人员管理
- 点击"人员管理"菜单
- 添加值班人员信息（姓名为必填，部门和电话可选）
- 支持编辑和删除人员

### 2. 班次管理
- 点击"班次管理"菜单
- 默认包含白班（8:30-17:00）
- 可添加更多班次类型，如中班、夜班等

### 3. 智能排班
- 点击"智能排班"菜单
- 选择排班月份
- 配置各班次每日人数
- 输入排班偏好和特殊要求
- 点击"生成排班"按钮调用AI自动排班

### 4. 排班查看和调整
- 在"排班日历"中查看月度排班
- 支持拖拽调整排班
- 支持Excel导出

### 5. 节假日和农历
- 日历中自动显示节假日
- 显示农历日期
- 支持自定义节假日设置

## 目录结构

```
Roster/
├── server/                 # 后端代码
│   ├── controllers/        # 控制器
│   ├── routes/            # 路由
│   ├── utils/             # 工具函数
│   ├── database/          # 数据库
│   └── uploads/           # 文件上传
├── client/                # 前端代码
│   ├── src/
│   │   ├── components/    # 组件
│   │   ├── views/         # 页面
│   │   ├── stores/        # 状态管理
│   │   ├── utils/         # 工具函数
│   │   └── router/        # 路由
│   └── dist/              # 构建输出
├── dist/                  # 打包输出
├── main.js               # Electron主进程
└── package.json          # 项目配置
```

## 环境变量

创建 `.env` 文件配置环境变量：

```env
ZHIPUAI_API_KEY=your_api_key_here
PORT=3000
NODE_ENV=production
```

## 常见问题

### 1. AI排班失败
- 检查智谱AI API密钥是否正确
- 确保网络连接正常
- 检查API余额是否充足

### 2. 数据库问题
- 系统使用SQLite，无需额外安装数据库
- 数据库文件位于 `server/data/roster.db`

### 3. 部署问题
- 确保系统已安装Node.js
- 检查防火墙设置
- 确保有足够的磁盘空间

## 开发者信息

本系统使用智谱AI的GLM-4.5模型进行智能排班。

## 许可证

MIT License