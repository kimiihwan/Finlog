@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo Finlog 가계부 서버를 시작합니다...
echo 브라우저가 열리지 않으면 http://localhost:3000 으로 접속하세요.
start http://localhost:3000
npm start
pause
