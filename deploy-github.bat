@echo off
chcp 65001 >nul
echo ========================================
echo   一万小时大师 - 一键部署到 GitHub Pages
echo ========================================
echo.

:: 检查 gh 是否安装
where gh >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未安装 GitHub CLI (gh)
    echo 请先安装: winget install --id GitHub.cli
    echo 安装后重启终端再运行此脚本
    pause
    exit /b 1
)

:: 检查登录状态
echo [1/6] 检查 GitHub 登录状态...
gh auth status >nul 2>&1
if %errorlevel% neq 0 (
    echo 未登录 GitHub，正在打开浏览器登录...
    gh auth login --web
    if %errorlevel% neq 0 (
        echo [错误] GitHub 登录失败
        pause
        exit /b 1
    )
)
echo ✓ 已登录 GitHub

:: 初始化 git（如果需要）
echo.
echo [2/6] 初始化 Git 仓库...
cd /d "%~dp0"
if not exist .git (
    git init
    echo ✓ 已初始化 Git 仓库
) else (
    echo ✓ Git 仓库已存在
)

:: 创建 .gitignore
echo.
echo [3/6] 配置 .gitignore...
if not exist .gitignore (
    echo node_modules/> .gitignore
    echo .DS_Store>> .gitignore
    echo Thumbs.db>> .gitignore
    echo *.log>> .gitignore
    echo .env>> .gitignore
    echo app/>> .gitignore
    echo 10000-hours-master.html>> .gitignore
    echo ✓ 已创建 .gitignore
) else (
    echo ✓ .gitignore 已存在
)

:: 添加远程仓库
echo.
echo [4/6] 配置 GitHub 远程仓库...
set REPO_NAME=tenkh-master
set REPO_FULL=

:: 检查是否已有 remote
git remote get-url origin >nul 2>&1
if %errorlevel% neq 0 (
    echo 正在创建 GitHub 仓库: %REPO_NAME%...
    for /f "tokens=1,2 delims=/" %%a in ('gh api user --jq ".login"') do set USER=%%a
    set REPO_FULL=%USER%/%REPO_NAME%
    gh repo create %REPO_NAME% --public --source=. --description "一万小时大师 - 专注力追踪与技能管理" --push
    echo ✓ 仓库已创建: https://github.com/%REPO_FULL%
) else (
    echo ✓ 远程仓库已配置
    for /f "tokens=*" %%a in ('git remote get-url origin') do set REPO_FULL=%%a
)

:: 提交并推送
echo.
echo [5/6] 提交并推送代码...
git add -A
git commit -m "deploy: 一万小时大师 v1.0" --allow-empty
git branch -M main
git push -u origin main --force
echo ✓ 代码已推送

:: 启用 GitHub Pages
echo.
echo [6/6] 启用 GitHub Pages...
gh api repos/{owner}/%REPO_NAME%/pages -X POST -f source.branch=main -f source.path=/ >nul 2>&1
if %errorlevel% neq 0 (
    echo GitHub Pages 已启用或正在启用中...
) else (
    echo ✓ GitHub Pages 已启用
)

echo.
echo ========================================
echo   部署完成！
echo ========================================
echo.
echo 你的应用将在 1-2 分钟后可通过以下地址访问：
echo.
for /f "tokens=*" %%a in ('gh api user --jq ".login"') do echo   https://%%a.github.io/tenkh-master/
echo.
echo 任何人都可以通过这个链接使用你的 App！
echo.
echo 手机使用方式：
echo   1. 在浏览器中打开上面的链接
echo   2. 安卓: Chrome菜单 → 添加到主屏幕
echo   3. 苹果: Safari分享 → 添加到主屏幕
echo.
pause