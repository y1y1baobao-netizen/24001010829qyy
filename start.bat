@echo off
REM 姓名：齐英伊 | 学号：24001010829
REM 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
REM 说明：一键启动后端服务并跳转前端首页（文件编码 GBK，与控制台代码页 936 一致）

chcp 936 >nul
title 食刻 · 城市美食探索平台 - 一键启动
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 后重试。
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo [提示] 首次运行，正在安装后端依赖，请稍候...
  pushd "backend"
  call cnpm i
  if errorlevel 1 (
    echo [提示] cnpm 安装失败，改用 npm 安装...
    call npm i
  )
  popd
)

netstat -ano | findstr ":9829" | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo [提示] 检测到 9829 端口服务已运行，直接打开前端首页。
  start "" "http://localhost:9829/"
  exit /b 0
)

echo [提示] 正在启动后端服务（端口 9829）...
start "食刻 - 后端服务" /d "%~dp0backend" cmd /k node app.js

echo [提示] 等待服务启动...
timeout /t 3 /nobreak >nul

echo [提示] 正在打开前端首页：http://localhost:9829/
start "" "http://localhost:9829/"

echo [完成] 后端服务正在独立窗口运行，关闭该窗口即可停止服务。
timeout /t 3 /nobreak >nul
exit /b 0