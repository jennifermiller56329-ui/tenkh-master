@echo off
chcp 65001 >nul
echo ========================================
echo   一万小时大师 - App 构建脚本
echo ========================================
echo.

echo [1/4] 安装 Capacitor 依赖...
call npm install
if %errorlevel% neq 0 (
    echo 错误: npm install 失败，请确保已安装 Node.js
    pause
    exit /b 1
)

echo.
echo [2/4] 添加 Android 平台...
call npx cap add android
if %errorlevel% neq 0 (
    echo 警告: Android 平台添加失败，可能需要安装 Android Studio
)

echo.
echo [3/4] 添加 iOS 平台...
call npx cap add ios
if %errorlevel% neq 0 (
    echo 警告: iOS 平台添加失败，可能需要安装 Xcode（仅 macOS）
)

echo.
echo [4/4] 同步 Web 资源到原生项目...
call npx cap sync

echo.
echo ========================================
echo   构建完成！
echo ========================================
echo.
echo 下一步操作：
echo   Android: 用 Android Studio 打开 android/ 文件夹，构建 APK
echo     运行: npx cap open android
echo.
echo   iOS: 用 Xcode 打开 ios/ 文件夹，构建 IPA
echo     运行: npx cap open ios
echo     注意: iOS 构建需要 macOS 系统
echo.
pause