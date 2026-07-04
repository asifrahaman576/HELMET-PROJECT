@echo off
echo Installing dependencies for Helmet Safety App...
echo.

cd /d "%~dp0"

echo Step 1: Cleaning npm cache...
call npm cache clean --force

echo.
echo Step 2: Installing dependencies with legacy peer deps...
call npm install --legacy-peer-deps

echo.
echo Step 3: Installation complete!
echo.
echo Next steps:
echo 1. Add Firebase config files (google-services.json and GoogleService-Info.plist)
echo 2. Run: npx react-native run-android (or run-ios)
echo.
pause
