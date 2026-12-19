@echo off
echo Starting ACE College Platform...

echo =========================================
echo Installing Backend Dependencies...
echo =========================================
cd backend
call npm install
start cmd /k "echo Starting Backend Server... && npm start"

echo =========================================
echo Installing Mobile Dependencies...
echo =========================================
cd ../mobile
call npm install
start cmd /k "echo Starting Mobile Server... && npm start"

echo =========================================
echo Both servers are starting in new windows!
echo - Backend API: http://localhost:5000
echo - React Web Admin Panel: http://localhost:5000/admin
echo   (Login: admin@ace.com / adminpassword)
echo - Mobile Expo App: Running in terminal window
echo =========================================
pause
