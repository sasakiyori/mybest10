@echo off
setlocal
chcp 65001 >nul
title MyBest10
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || goto :neednode
where npm.cmd >nul 2>&1 || goto :neednode
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>22 || major===22 && minor>=12 ? 0 : 1)" || goto :neednode

set "URL=http://localhost:5188/mybest10/"
node -e "fetch(process.env.URL,{signal:AbortSignal.timeout(2000),redirect:'error'}).then(r=>r.text()).then(html=>process.exit(html.includes('<title>MyBest10') ? 0 : 1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  echo MyBest10 已在运行，正在打开 %URL%
  if /i not "%BROWSER%"=="none" start "" "%URL%"
  exit /b 0
)

if not exist "node_modules\vite\bin\vite.js" goto :install
if not exist "node_modules\lucide-react\package.json" goto :install
goto :serve

:install
echo 首次启动正在安装依赖，请保持网络连接...
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto :failed

:serve
echo 正在启动 MyBest10，关闭本窗口即可停止服务。
echo 如果浏览器未自动打开，请访问 %URL%
call npm.cmd run dev -- --port 5188 --strictPort --open /mybest10/
if errorlevel 1 goto :failed
exit /b 0

:neednode
echo 请先安装 Node.js 22.12 或更高版本，建议使用 Node.js 24。
echo https://nodejs.org/
pause
exit /b 1

:failed
echo 启动失败，请检查上方错误信息、网络连接和 5188 端口占用情况。
pause
exit /b 1
