@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0frontend"

if not exist "node_modules" (
  echo === Chua cai thu vien, dang cai ===
  call npm install || exit /b 1
)

rem Tu bat database o may, nap dan mau roi mo web.
echo === Web chay o http://localhost:3000 ===
call npm run dev
