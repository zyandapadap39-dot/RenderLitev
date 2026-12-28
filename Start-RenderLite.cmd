@echo off
setlocal
title RenderLite Studio
pushd "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto prerequisites
where npm.cmd >nul 2>&1
if errorlevel 1 goto prerequisites
if not exist "node_modules\playwright\package.json" goto dependencies
if not exist "node_modules\three\package.json" goto dependencies
if not exist "node_modules\@fontsource-variable\manrope\package.json" goto dependencies
goto launch
:dependencies
echo Installing RenderLite dependencies from the lockfile...
call npm.cmd ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 goto failed
:launch
echo Opening RenderLite. Leave this window open until you finish rendering.
node src\cli.js studio
if errorlevel 1 goto failed
popd
exit /b 0
:prerequisites
echo Run Setup-Windows.cmd first or install Node.js 22 or later with npm.
goto end
:failed
echo.
echo See docs\WINDOWS.md or run npm run doctor in this folder.
echo For a missing browser, run npx playwright install chromium after npm ci.
:end
popd
pause
exit /b 1
