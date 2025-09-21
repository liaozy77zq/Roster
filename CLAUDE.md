# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a smart roster management system (智能排班系统) built with Vue 3, Node.js, and integrated with ZhipuAI's GLM-4.5 model for automatic scheduling. It's designed for managing duty rosters for up to 50 people with calendar views, holiday support, and Excel export capabilities.

## Development Commands

### Development Environment
- `npm install` - Install all dependencies (runs postinstall to install client dependencies)
- `npm run dev` - Start both frontend and backend development servers concurrently
- `npm run dev:server` - Start backend server only (port 3000 by default)
- `npm run dev:client` - Start frontend only (port 5173)

### Build and Production
- `npm run build` - Build frontend for production
- `npm run start` - Run the Electron desktop application
- `npm run dist` - Build and package Electron application for distribution

### Database Management
- `运行数据库更新.bat` - Run database migration scripts
- `重置数据库.bat` - Reset database to initial state

### Testing and Debugging
- `测试AI连接.bat` - Test AI API connection
- `简单测试.bat` - Run simple functionality tests
- `快速测试AI.bat` - Quick AI scheduling test
- `测试深度思考模式.bat` - Test AI deep thinking mode
- `对比测试排班质量.bat` - Compare roster quality tests
- `clean-debug-logs.js` - Clean old AI debug logs (Node.js script)
- `check-local-storage.js` - Verify local storage functionality
- `check-db.js` - Database connection verification script
- `启动系统.bat` - Quick system startup script

## Architecture

### Frontend (Vue 3 + Vite)
- **Framework**: Vue 3 with Composition API
- **Build Tool**: Vite
- **UI Library**: Element Plus
- **State Management**: Pinia
- **Routing**: Vue Router 4
- **Calendar**: FullCalendar with daygrid and interaction plugins
- **Chinese Calendar**: lunar-javascript for lunar calendar support
- **Location**: `client/src/`

### Backend (Node.js + Express)
- **Framework**: Express.js
- **Database**: SQLite with custom database wrapper
- **File Upload**: Multer
- **AI Integration**: ZhipuAI API for automatic scheduling
- **Location**: `server/`

### Desktop Application
- **Framework**: Electron
- **Main Process**: `main.js` (starts backend server automatically)
- **Build Tool**: electron-builder

## Key Components

### Core API Routes
- `/api/roster` - Roster management (CRUD operations)
- `/api/personnel` - Personnel management
- `/api/shift` - Shift type management
- `/api/ai` - AI-powered scheduling and debug logs
- `/api/holiday` - Holiday and calendar data

### Database Schema
- **personnel** - Staff information (id, name, department, phone, position)
- **shifts** - Shift types (id, name, start_time, end_time, is_active, color)
- **roster** - Duty assignments (date, personnel_id, shift_id) with UNIQUE constraint
- **ai_debug_logs** - AI interaction logs for debugging (year, month, prompt, response, token_count, response_time)
- **roster_config** - Monthly configuration for scheduling (year, month, shift_id, daily_count, preferences)
- **holidays** - Holiday and calendar data (date, name, type)

### AI Integration
- **Model**: ZhipuAI GLM-4.5 with deep thinking mode (configured in `server/controllers/ai.js`)
- **API**: https://open.bigmodel.cn/api/paas/v4/chat/completions
- **Controller**: `server/controllers/ai.js`
- **Features**: Automatic roster generation with customizable preferences and constraint validation
- **Retry Logic**: 3 attempts with 2-second delays (see `callAI` method)
- **Deep Thinking Mode**: Enabled for complex constraint satisfaction problems (`thinking: { type: 'enabled' }`)
- **Debugging**: Comprehensive logging with `ai_debug_logs` table including reasoning_content
- **Prompt Engineering**: Detailed scheduling prompts with multi-step reasoning requirements
- **JSON Parsing**: Robust parsing with 4 fallback strategies for AI responses
- **Validation**: Built-in roster quality validation using `RosterValidator` utility
- **Timeout**: 300 seconds for AI API calls (5 minutes, configured in both server axios and client proxy)

## Environment Configuration

Create `.env` file in project root:
```env
ZHIPUAI_API_KEY=your_zhipuai_api_key
PORT=3000
NODE_ENV=development
```

## File Structure

```
Roster/
├── server/                 # Backend code
│   ├── controllers/        # Business logic (ai.js, personnel.js, etc.)
│   ├── routes/            # API routes
│   ├── utils/             # Utility functions (rosterValidator.js, holidayUtils.js, excelExport.js)
│   ├── database/          # SQLite database wrapper
│   └── uploads/           # File upload directory
├── client/                # Frontend code
│   ├── src/
│   │   ├── components/    # Vue components
│   │   ├── views/         # Page views (Dashboard, Personnel, Shifts, AIScheduling, AIDebug)
│   │   ├── router/        # Vue Router configuration
│   │   └── utils/         # Client utilities
│   ├── dist/              # Built frontend files
│   ├── package.json        # Client dependencies
│   └── vite.config.js     # Vite configuration with proxy settings
├── main.js               # Electron main process
├── package.json          # Root project configuration
└── CLAUDE.md             # This file
```

## Development Notes

### AI Scheduling Flow
1. Fetch personnel and shift data from database
2. Build prompt with scheduling rules and preferences
3. Call ZhipuAI API with retry logic
4. Parse JSON response and validate data
5. Save to database with deduplication
6. Log debug information for troubleshooting

### Database Operations
- Uses SQLite with custom database wrapper
- Implements connection pooling and proper error handling
- All database operations are asynchronous
- Uses parameterized queries to prevent SQL injection

### Frontend State Management
- Pinia stores for managing application state
- Component composition with reusability in mind
- Responsive design with Element Plus components
- Vue 3 Composition API throughout the application

### Key Frontend Views
- **Dashboard** (`views/Dashboard.vue`) - Main calendar view with FullCalendar integration
- **Personnel** (`views/Personnel.vue`) - Staff management interface
- **Shifts** (`views/Shifts.vue`) - Shift type configuration
- **AIScheduling** (`views/AIScheduling.vue`) - AI-powered scheduling interface
- **AIDebug** (`views/AIDebug.vue`) - Debug logs and AI interaction monitoring with reasoning_content display

### Development Environment Setup
- **Node.js**: Required for both frontend and backend
- **SQLite**: Database file auto-created in `server/data/roster.db`
- **Environment**: Create `.env` file from `.env.example` template
- **Dependencies**: Root `package.json` includes both client and server dependencies
- **Proxy Configuration**: Frontend (port 5173) proxies API calls to backend (port 3000)

### Testing
- No formal test framework currently set up
- Manual testing through the provided batch files and Node.js scripts
- AI connection testing scripts available in project root
- Debug log management utilities for AI interaction troubleshooting
- Local storage verification for frontend data persistence
- Deep thinking mode testing and quality comparison tools

### Key Development Notes
- **Database Schema Evolution**: The database automatically adds new columns (e.g., `position` field in personnel table) with graceful error handling
- **AI Error Handling**: Comprehensive error handling for API failures, timeouts, and malformed responses
- **Data Validation**: Built-in validation for roster constraints and quality metrics
- **Chinese Localization**: Full Chinese language support with lunar calendar integration
- **Electron Packaging**: Configured for desktop app distribution with electron-builder
- **AI Deep Thinking**: Enhanced AI capabilities with reasoning content visibility for debugging
- **Timeout Handling**: 300-second timeout for AI API calls with proper error handling