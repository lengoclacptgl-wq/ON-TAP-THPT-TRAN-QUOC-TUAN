@echo off
chcp 65001 >nul
echo ============================================================
echo   CAP NHAT KHO NOI DUNG ON TAP THPT (CT 2018 - BO KNTT)
echo ============================================================
echo.
node "%~dp0scripts\build-content-index.mjs"
echo.
echo Hoan tat! Hay nhan F5 tren trinh duyet (index.html) de xem bai moi.
pause
