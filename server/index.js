require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('./database');
const rosterRoutes = require('./routes/roster');
const personnelRoutes = require('./routes/personnel');
const shiftRoutes = require('./routes/shift');
const aiRoutes = require('./routes/ai-async');
const holidayRoutes = require('./routes/holiday');
const preferencesRoutes = require('./routes/preferences');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ type: 'application/json' }));
app.use(express.urlencoded({ extended: true }));

// 设置响应字符编码
app.use((req, res, next) => {
  res.charset = 'utf-8';
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 初始化数据库
const db = new Database();

// 路由
app.use('/api/roster', rosterRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/shift', shiftRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/holiday', holidayRoutes);
app.use('/api/preferences', preferencesRoutes);

// 根路由
app.get('/', (req, res) => {
  res.json({ message: '智能排班系统 API' });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});

module.exports = app;