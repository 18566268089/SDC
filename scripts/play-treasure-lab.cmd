@echo off
setlocal
cd /d "%~dp0.."
set "RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node"
if exist "%RUNTIME%\node_modules\playwright-core" set "NODE_PATH=%RUNTIME%\node_modules;%NODE_PATH%"
if exist "%RUNTIME%\bin\node.exe" set "PATH=%RUNTIME%\bin;%PATH%"
chcp 65001 >nul
if defined SDC_M3_SMOKE (
  node scripts/play-treasure-lab.mjs --smoke
  if errorlevel 1 exit /b 1
  node scripts/play-economy-lab.mjs --smoke
  if errorlevel 1 exit /b 1
  exit /b 0
)
echo.
echo   C3 M3   本地隔离试玩   关闭游戏窗口后不保留进度
echo.
echo   1    普通远征，无珍宝
echo   2    医疗柜，搜索后可拿到大件
echo   3    搜完面前的容器，按地图标点去宝库
echo   4    已拿凭据，开宝库取 4x3 鎏金方舟
echo   5    已拿凭据，开宝库并切换展位，查看 1314 万收藏品
echo   6    寄送后阵亡，查看损失及保住的物品
echo   7    传说长剑直接出售
echo   8    同一把长剑拆解
echo   9    营地自由出征，不放置定向宝库
echo.
echo   前五组从暂停界面开始。第 2 至 5 组已站在目标旁，继续游戏后按交互键。
echo.
choice /C 123456789 /N /M "1-9 > "
set "N=%ERRORLEVEL%"
if "%N%"=="1" node scripts/play-treasure-lab.mjs normal
if "%N%"=="2" node scripts/play-treasure-lab.mjs natural
if "%N%"=="3" node scripts/play-treasure-lab.mjs proof
if "%N%"=="4" node scripts/play-treasure-lab.mjs cargo
if "%N%"=="5" node scripts/play-treasure-lab.mjs ultimate
if "%N%"=="6" node scripts/play-treasure-lab.mjs death
if "%N%"=="7" node scripts/play-economy-lab.mjs sale
if "%N%"=="8" node scripts/play-economy-lab.mjs salvage
if "%N%"=="9" node scripts/play-treasure-lab.mjs free
if errorlevel 1 pause
endlocal
