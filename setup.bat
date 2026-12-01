@echo off
REM One-time setup: creates the Git repository, makes the first save point, checks the project and opens VS Code.
cd /d "%~dp0"
echo.
echo === EAFUS project setup ===
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
where git  >nul 2>nul || (echo Git is not installed. Install it from https://git-scm.com and run this again. & pause & exit /b 1)

for /f "delims=" %%n in ('git config --global user.name') do set GITNAME=%%n
if "%GITNAME%"=="" (
  set /p GITNAME=Your name for Git save points: 
  call git config --global user.name "%%GITNAME%%"
  set /p GITMAIL=Your email for Git save points: 
  call git config --global user.email "%%GITMAIL%%"
)

if not exist ".git" (
  git init -b main
  git add -A
  git commit -m "EAFUS v2.5.0: production project structure" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
) else (
  echo Git repository already exists - skipping first save point.
)

call npm run check || (pause & exit /b 1)
call npm run build

where code >nul 2>nul && (code . & echo Opened in VS Code.) || echo VS Code command not found - open this folder in VS Code manually.
echo.
echo Done. In VS Code press F5 to run the app, or open dist\EAFUS.html.
pause
