@echo off
setlocal
title RenderLite - Windows prerequisites
pushd "%~dp0"
echo.
echo RenderLite needs Node.js 22 or newer, FFmpeg with ffprobe, and a browser.
echo This optional setup uses Windows Package Manager to install missing tools.
echo It does not change your GitHub account.
echo.
set "NEED_NODE="
set "NEED_MEDIA="
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>&1
if errorlevel 1 set "NEED_NODE=1"
where ffmpeg >nul 2>&1
if errorlevel 1 set "NEED_MEDIA=1"
where ffprobe >nul 2>&1
if errorlevel 1 set "NEED_MEDIA=1"
if exist "tools\ffmpeg.exe" if exist "tools\ffprobe.exe" set "NEED_MEDIA="
if not defined NEED_NODE if not defined NEED_MEDIA goto ready
where winget >nul 2>&1
if errorlevel 1 goto manual
if defined NEED_NODE echo   - Node.js LTS
if defined NEED_MEDIA echo   - FFmpeg and ffprobe
echo.
choice /C YN /M "Install the tools listed above"
if errorlevel 2 goto cancelled
if defined NEED_NODE (
  winget install --exact --id OpenJS.NodeJS.LTS --source winget
  if errorlevel 1 goto manual
)
if defined NEED_MEDIA (
  winget install --exact --id Gyan.FFmpeg --source winget
  if errorlevel 1 goto manual
)
:ready
echo.
echo Close this window and double-click Start-RenderLite.cmd.
echo The first launch downloads the project dependencies.
popd
pause
exit /b 0
:manual
echo.
echo Install Node.js LTS from https://nodejs.org/ and FFmpeg from https://ffmpeg.org/download.html
echo Put ffmpeg.exe and ffprobe.exe in tools if they are not on your PATH.
echo See docs\WINDOWS.md for more help.
:cancelled
popd
pause
exit /b 1
