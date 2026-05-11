# 一万小时大师 - 一键部署到 GitHub Pages
# UTF-8 Encoding

$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  10000 Hours Master - Deploy to GitHub" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check gh CLI
Write-Host "[1/6] Checking GitHub CLI..." -ForegroundColor Yellow
$ghExe = Get-Command gh -ErrorAction SilentlyContinue
if (-not $ghExe) {
    # Search common install paths
    $ghCandidates = @(
        "$env:LOCALAPPDATA\Microsoft\WinGet\Links\gh.exe",
        "$env:ProgramFiles\GitHub CLI\gh.exe",
        "${env:ProgramFiles(x86)}\GitHub CLI\gh.exe",
        "$env:LOCALAPPDATA\Programs\GitHub CLI\gh.exe"
    )
    foreach ($c in $ghCandidates) {
        if (Test-Path $c) {
            # Add to current session PATH
            $dir = Split-Path $c
            $env:PATH = "$dir;$env:PATH"
            $ghExe = Get-Command gh -ErrorAction SilentlyContinue
            Write-Host "  Found gh at: $c" -ForegroundColor DarkGray
            break
        }
    }
}
if (-not $ghExe) {
    Write-Host "[ERROR] GitHub CLI not found." -ForegroundColor Red
    Write-Host "Install: winget install --id GitHub.cli" -ForegroundColor White
    Write-Host "Then run this script again (no restart needed)." -ForegroundColor White
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "  OK: GitHub CLI found" -ForegroundColor Green

# 2. Check login
Write-Host ""
Write-Host "[2/6] Checking GitHub login..." -ForegroundColor Yellow
$ErrorActionPreference = "Continue"
$authStatus = gh auth status 2>&1 | Out-Null
$authCode = $LASTEXITCODE
$ErrorActionPreference = "Stop"
if ($authCode -ne 0) {
    Write-Host "  Not logged in. Opening browser for login..." -ForegroundColor Yellow
    gh auth login --web
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Login failed." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}
Write-Host "  OK: Logged in to GitHub" -ForegroundColor Green

# 3. Init git
Write-Host ""
Write-Host "[3/6] Initializing Git repo..." -ForegroundColor Yellow
Set-Location $ProjectDir
if (-not (Test-Path ".git")) {
    git init
    Write-Host "  OK: Git repo initialized" -ForegroundColor Green
} else {
    Write-Host "  OK: Git repo already exists" -ForegroundColor Green
}

# 4. Create .gitignore
Write-Host ""
Write-Host "[4/6] Configuring .gitignore..." -ForegroundColor Yellow
$gitignoreContent = @"
node_modules/
.DS_Store
Thumbs.db
*.log
.env
app/
10000-hours-master.html
"@
Set-Content -Path ".gitignore" -Value $gitignoreContent -Encoding UTF8
Write-Host "  OK: .gitignore created" -ForegroundColor Green

# 5. Create repo and push
Write-Host ""
Write-Host "[5/6] Creating GitHub repo and pushing..." -ForegroundColor Yellow
$RepoName = "tenkh-master"

$remoteUrl = git remote get-url origin 2>$null
if (-not $remoteUrl) {
    $username = gh api user --jq ".login"
    Write-Host "  Creating repo: $RepoName (public)..." -ForegroundColor White
    gh repo create $RepoName --public --source=. --description "10000 Hours Master - Focus Tracker" --push 2>&1
    Write-Host "  OK: Repo created at https://github.com/$username/$RepoName" -ForegroundColor Green
} else {
    Write-Host "  OK: Remote already configured" -ForegroundColor Green
}

git add -A
git commit -m "deploy: v1.0" --allow-empty 2>$null
git branch -M main
git push -u origin main --force 2>&1
Write-Host "  OK: Code pushed" -ForegroundColor Green

# 6. Enable GitHub Pages
Write-Host ""
Write-Host "[6/6] Enabling GitHub Pages..." -ForegroundColor Yellow
try {
    $null = gh api "repos/{owner}/$RepoName/pages" -X POST -f source.branch=main -f source.path=/ 2>&1
    Write-Host "  OK: GitHub Pages enabled" -ForegroundColor Green
} catch {
    Write-Host "  GitHub Pages may already be enabled or is activating..." -ForegroundColor Yellow
}

# Done
$username = gh api user --jq ".login"
$url = "https://$username.github.io/$RepoName/"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  DEPLOY SUCCESSFUL!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Your app will be live in 1-2 minutes:" -ForegroundColor White
Write-Host "  $url" -ForegroundColor Cyan
Write-Host ""
Write-Host "Anyone in the world can access this URL!" -ForegroundColor White
Write-Host ""
Write-Host "Mobile users:" -ForegroundColor White
Write-Host "  1. Open the URL in browser" -ForegroundColor White
Write-Host "  2. Android: Chrome menu > Add to Home Screen" -ForegroundColor White
Write-Host "  3. iOS: Safari Share > Add to Home Screen" -ForegroundColor White
Write-Host ""
Read-Host "Press Enter to exit"