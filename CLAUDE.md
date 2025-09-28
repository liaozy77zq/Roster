# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a smart roster management system (智能排班系统) v1.6.0 built with Vue 3, Node.js, and integrated with ZhipuAI's GLM-4.5 model for automatic scheduling. It's designed for managing duty rosters for up to 50 people with calendar views, holiday support, Excel export capabilities, advanced preference scheme management, and comprehensive desktop application support via Electron.

The system uses a monorepo structure with separate frontend and backend directories, and can be run as a web application or packaged as a desktop app using Electron.

## Development Commands

### Development Environment
- `npm install` - Install all dependencies (runs postinstall to install client dependencies)
- `npm run dev` - Start both frontend and backend development servers concurrently
- `npm run dev:server` - Start backend server only (port 3003 by default)
- `npm run dev:client` - Start frontend only (port 5173)
- `启动开发模式.bat` - Quick start development servers (Windows batch script)
- `quick-start.bat` - Complete system startup with browser auto-open (Windows batch script)
- `启动系统.bat` - Start the complete system (Windows batch script)
- `install-local.bat` - Install dependencies locally (Windows batch script)

### Common Development Workflow
1. **Environment Setup**: Copy `.env.example` to `.env` and configure API key
2. **Install Dependencies**: `npm install` (installs both client and server deps)
3. **Development Mode**: `npm run dev` (starts both servers)
4. **Database Management**: Database auto-creates on first run in `server/data/roster.db`
5. **Testing**: Use provided batch scripts for AI connection and functionality tests
6. **Production Build**: `npm run build` then `npm run dist` for Electron distribution

### Build and Production
- `npm run build` - Build frontend for production
- `npm run start` - Run the Electron desktop application
- `npm run dist` - Build and package Electron application for distribution
- `build-electron.bat` - Build Electron application (Windows batch script)

### Database Management
- `运行数据库更新.bat` - Run database migration scripts
- `重置数据库.bat` - Reset database to initial state
- `check-db.js` - Database connection verification script

### Testing and Debugging
- `测试AI连接.bat` - Test AI API connection
- `简单测试.bat` - Run simple functionality tests
- `快速测试AI.bat` - Quick AI scheduling test
- `测试深度思考模式.bat` - Test AI deep thinking mode
- `对比测试排班质量.bat` - Compare roster quality tests
- `clean-debug-logs.js` - Clean old AI debug logs (Node.js script)
- `check-local-storage.js` - Verify local storage functionality
- `启动系统.bat` - Quick system startup script
- `open-app.bat` - Open the application
- `install.bat` - Install dependencies
- `清理端口.bat` - Clear port conflicts

**Note**: Many test files have been removed in recent cleanup. The system currently relies on manual testing and the remaining batch scripts for basic functionality verification.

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
- `/api/preferences` - Roster preferences and configuration schemes
- `/api/ai/debug/task-manager` - Task management debugging endpoints

### Backend Architecture
- **Server**: Express.js with custom middleware for UTF-8 encoding
- **Database**: SQLite with auto-creation and schema evolution
- **File Upload**: Multer for handling file uploads
- **Task Management**: Async task processing with background queue support
- **Key Controllers**:
  - `ai.js` - AI integration with ZhipuAI GLM-4.5
  - `personnel.js` - Staff management
  - `roster.js` - Roster operations
  - `preferences.js` - Preference scheme management
  - `shift.js` - Shift type management

### Database Schema
- **personnel** - Staff information (id, name, department, phone, position, employee_id, contact_phone, status)
- **shifts** - Shift types (id, name, start_time, end_time, is_active, color)
- **roster** - Duty assignments (date, personnel_id, shift_id) with UNIQUE constraint
- **ai_debug_logs** - AI interaction logs for debugging (year, month, prompt, response, token_count, response_time)
- **roster_config** - Monthly configuration for scheduling (year, month, shift_id, daily_count, preferences)
- **holidays** - Holiday and calendar data (date, name, type)
- **roster_preferences** - Preference schemes for scheduling (name, preferences, shift_configs, is_default, description)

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
- **Task Management**: Background task processing with status tracking via `taskManager.js`

## Environment Configuration

Create `.env` file in project root (use `.env.example` as template):
```env
# Required: ZhipuAI API key for automatic scheduling
ZHIPUAI_API_KEY=your_zhipuai_api_key

# Server configuration
PORT=3003
NODE_ENV=development

# AI configuration (optional)
AI_MODEL=glm-4.5
AI_TIMEOUT=300000
FRONTEND_PORT=5173
```

**Important**: The system requires a valid ZhipuAI API key for the automatic scheduling feature to work.

## File Structure

```
Roster/
├── server/                 # Backend code
│   ├── controllers/        # Business logic (ai.js, personnel.js, etc.)
│   ├── routes/            # API routes
│   ├── utils/             # Utility functions (rosterValidator.js, holidayUtils.js, excelExport.js)
│   ├── database/          # SQLite database wrapper
│   ├── data/              # SQLite database files (roster.db)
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
├── docs/                 # Documentation files
├── scripts/              # Windows batch scripts for development
├── tools/                # Development tools and utilities
└── CLAUDE.md             # This file
```

## Technology Stack Details

### Frontend Stack
- **Vue 3**: Progressive JavaScript framework with Composition API
- **Vite**: Fast build tool and development server
- **Element Plus**: Vue 3 UI component library with Chinese design
- **FullCalendar**: Interactive calendar component with drag-and-drop
- **Pinia**: Intuitive, type safe store for Vue 3
- **Vue Router**: Official router for Vue.js
- **Axios**: HTTP client for API calls
- **lunar-javascript**: Chinese lunar calendar support
- **html2canvas**: Screenshot generation for Excel export

### Backend Stack
- **Node.js**: JavaScript runtime environment
- **Express.js**: Fast, unopinionated web framework
- **SQLite**: Lightweight, file-based database
- **Multer**: Middleware for handling file uploads
- **Cors**: Cross-Origin Resource Sharing middleware
- **Dotenv**: Environment variable management
- **Axios**: HTTP client for AI API calls
- **Moment.js**: Date manipulation library

### Desktop Application
- **Electron**: Cross-platform desktop application framework
- **electron-builder**: Complete solution to package and build Electron apps

## Database Architecture

### Database Location
- **File**: `server/data/roster.db`
- **Type**: SQLite with UTF-8 encoding
- **Auto-creation**: Database file and tables are created automatically on first run

### Schema Evolution
The database automatically handles schema evolution:
- New columns are added with graceful error handling
- Existing data is preserved during schema updates
- Default values are applied to new fields

### Key Database Features
- **UTF-8 Encoding**: Full support for Chinese characters
- **Foreign Key Constraints**: Data integrity between tables
- **Unique Constraints**: Prevent duplicate entries
- **Auto-increment IDs**: Primary key management
- **Timestamps**: Automatic created_at and updated_at fields

## Development Notes

### AI Scheduling Flow
1. Fetch personnel and shift data from database
2. Build prompt with scheduling rules and preferences
3. Call ZhipuAI API with retry logic
4. Parse JSON response and validate data
5. Save to database with deduplication
6. Log debug information for troubleshooting

### Database Operations
- Uses SQLite with custom database wrapper (`server/database/index.js`)
- Implements connection pooling and proper error handling
- All database operations are asynchronous
- Uses parameterized queries to prevent SQL injection
- Automatic database schema evolution with graceful error handling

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

### Frontend Structure
- **Components**: All components are within `views/` directory (no separate components folder)
- **Main App**: `App.vue` - Root application component
- **Router**: Vue Router configuration in `router/` directory
- **Utilities**: Helper functions in `utils/` directory

### Development Environment Setup
- **Node.js**: Required for both frontend and backend
- **SQLite**: Database file auto-created in `server/data/roster.db`
- **Environment**: Create `.env` file from `.env.example` template
- **Dependencies**: Root `package.json` includes both client and server dependencies
- **Proxy Configuration**: Frontend (port 5173) proxies API calls to backend (port 3003)

### Port Configuration
- **Frontend Dev Server**: Port 5173 (Vite default)
- **Backend API Server**: Port 3003 (custom, not 3000)
- **Proxy Timeout**: 300000ms (5 minutes) for AI API calls

### Testing
- No formal test framework currently set up
- Manual testing through the provided batch files and Node.js scripts
- AI connection testing scripts available in project root
- Debug log management utilities for AI interaction troubleshooting
- Local storage verification for frontend data persistence
- Deep thinking mode testing and quality comparison tools
- **Note**: Many test files were removed during project cleanup. Testing primarily relies on manual verification and the remaining batch scripts.

### Key Development Notes
- **Database Schema Evolution**: The database automatically adds new columns (e.g., `position`, `employee_id`, `contact_phone`, `status` fields in personnel table) with graceful error handling
- **AI Error Handling**: Comprehensive error handling for API failures, timeouts, and malformed responses with 3 retry attempts
- **Data Validation**: Built-in validation for roster constraints and quality metrics using RosterValidator class
- **Chinese Localization**: Full Chinese language support with lunar calendar integration
- **Electron Packaging**: Configured for desktop app distribution with electron-builder
- **AI Deep Thinking**: Enhanced AI capabilities with reasoning content visibility for debugging (`thinking: { type: 'enabled' }`)
- **Timeout Handling**: 300-second timeout for AI API calls with proper error handling
- **Streaming Support**: AI responses support both regular and streaming modes for real-time feedback
- **Roster Validation**: Comprehensive validation system checking completeness, balance, consecutive days, weekend distribution, and special dates
- **Preference Schemes**: Support for saving and loading different scheduling preference configurations

### Performance Notes
- **Memory Requirements**: Minimum 4GB RAM, recommended 8GB+ for optimal performance
- **AI Response Time**: Complex scheduling logic can take several minutes - this is normal behavior
- **Database Performance**: SQLite with UTF-8 encoding, auto-optimizes for small to medium datasets
- **Frontend Optimization**: Vite build system with hot module replacement for development
- **Network Requirements**: Stable internet connection required for AI API calls

### Troubleshooting Tips
- **Port Conflicts**: Use `清理端口.bat` script if ports 3003 or 5173 are already in use
- **API Key Issues**: Verify ZHIPUAI_API_KEY in `.env` file is valid and not expired
- **Database Corruption**: Check `server/data/roster.db` file integrity if experiencing data issues
- **Node.js Version**: Ensure Node.js >= 16.0.0 (LTS recommended) is installed
- **Installation Issues**: Try `npm cache clean --force` if npm install fails

### Task Status Management (v1.6.0)
- **Enhanced Error Handling**: 404 errors are handled gracefully with 10-second tolerance period
- **User-Controlled Status**: Task status bar is now manually controlled rather than automatic
- **Improved Polling**: Task status polling starts after 2-second delay to reduce unnecessary requests
- **Component Caching**: Using keep-alive for AI scheduling page to maintain state during navigation
- **Task ID Matching**: Fixed field name consistency issues between frontend and backend
- **Debug Endpoints**: Added `/api/ai/debug/task-manager` for detailed task debugging

### Preference Scheme Management (v1.6.0)
- **Complete CRUD Operations**: Full create, read, update, delete operations for preference schemes
- **Default Scheme Support**: Automatic handling of default preference scheme switching
- **Scheme Copying**: Ability to duplicate existing preference schemes
- **JSON Storage**: Complex preference configurations stored as JSON in database
- **RESTful API**: Standard REST endpoints for all preference operations
- **Unique Constraints**: Prevention of duplicate scheme names
- **Async Task Management**: Background task processing for long-running AI operations with improved debugging and status tracking

## Build and Deployment

### Development Build
```bash
npm install         # Install all dependencies
npm run dev         # Start development servers
```

### Production Build
```bash
npm run build       # Build frontend for production
npm run start       # Run Electron app
npm run dist        # Package for distribution
```

### Windows Batch Scripts
- `install.bat` - Install dependencies
- `启动开发模式.bat` - Start development environment
- `启动系统.bat` - Start the complete system
- `清理端口.bat` - Clear port conflicts
- `build-electron.bat` - Build Electron application
- `quick-start.bat` - Complete system startup with browser auto-open
- `install-local.bat` - Install dependencies locally
- `open-app.bat` - Open the application

**Note**: Many legacy test and debug batch scripts were removed during project cleanup. The remaining scripts focus on core development workflows.

## Configuration Files

### Environment Variables
- `.env` - Production environment configuration
- `.env.example` - Environment configuration template

### Package Configuration
- `package.json` (root) - Main project configuration and scripts
- `client/package.json` - Frontend dependencies and scripts
- `server/package.json` - Backend dependencies

### Build Configuration
- `vite.config.js` - Vite build configuration with proxy settings
- `main.js` - Electron main process configuration

## Special Features

### AI Integration
- **ZhipuAI GLM-4.5**: Advanced language model for intelligent scheduling
- **Deep Thinking Mode**: Enhanced reasoning for complex scheduling constraints (`thinking: { type: 'enabled' }`)
- **Async Processing**: Background task management for long AI operations
- **Debug Logging**: Comprehensive logging with reasoning content visibility
- **Quality Validation**: Built-in roster quality assessment and validation
- **API Endpoints**: `/api/ai/generate-roster` for scheduling, `/api/ai/debug/logs` for monitoring
- **Timeout Configuration**: 300 seconds (5 minutes) timeout with 3 retry attempts
- **Prompt Engineering**: Multi-step reasoning prompts with constraint validation
- **Response Parsing**: 4 fallback strategies for AI JSON response parsing

### Calendar Integration
- **FullCalendar**: Interactive calendar with drag-and-drop support
- **Lunar Calendar**: Chinese lunar calendar integration
- **Holiday Support**: Chinese public holidays and custom events
- **Excel Export**: Generate Excel files from calendar data

### User Experience
- **Chinese UI**: Complete Chinese language interface
- **Responsive Design**: Works on desktop and tablet devices
- **Real-time Updates**: Live updates without page refresh
- **Drag-and-Drop**: Intuitive roster management interface