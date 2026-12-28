@echo off
setlocal
cd /d "%~dp0.."
set "RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node"
if exist "%RUNTIME%\node_modules\playwright-core" set "NODE_PATH=%RUNTIME%\node_modules;%NODE_PATH%"
if exist "%RUNTIME%\bin\node.exe" set "PATH=%RUNTIME%\bin;%PATH%"
chcp 65001 >nul
if defined SDC_LAB_SMOKE (
  node scripts/play-economy-lab.mjs --smoke
  if errorlevel 1 exit /b 1
  exit /b 0
)
echo.
echo   C3  本地隔离试玩   关闭窗口后不保留进度
echo.
echo   1   营地购买两种卷轴
echo   2   传说长剑直接出售
echo   3   同一把长剑拆解
echo   4   携带旧壁画撤离
echo   5   3408 原版补给对照
echo.
choice /C 12345 /N /M "1-5 > "
if errorlevel 6 exit /b 1
if errorlevel 5 (set "SAMPLE=old") else if errorlevel 4 (set "SAMPLE=field") else if errorlevel 3 (set "SAMPLE=salvage") else if errorlevel 2 (set "SAMPLE=sale") else if errorlevel 1 (set "SAMPLE=starter") else exit /b 1
node scripts/play-economy-lab.mjs %SAMPLE%
if errorlevel 1 pause
endlocal
