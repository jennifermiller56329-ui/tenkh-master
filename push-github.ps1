$ErrorActionPreference = "Continue"
$ProjectDir = "C:\Users\LENOVO\AppData\Roaming\TRAE SOLO CN\ModularData\ai-agent\work-mode-projects\69fe114c6a2d1f1264d1a42c"
$RepoUrl = "https://github.com/jennifermiller56329-ui/tenkh-master.git"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Set-Location $ProjectDir

# Create .gitignore
$gitignore = @"
node_modules/
.DS_Store
Thumbs.db
*.log
.env
app/
10000-hours-master.html
"@
Set-Content -Path ".gitignore" -Value $gitignore -Encoding UTF8

# Init git
if (-not (Test-Path ".git")) {
    git init
}

# Configure git user (required for commit)
git config user.email "deploy@users.noreply.github.com"
git config user.name "Deploy Bot"

# Add remote
$hasRemote = git remote get-url origin 2>$null
if (-not $hasRemote) {
    git remote add origin $RepoUrl
} else {
    git remote set-url origin $RepoUrl
}

# Commit and push
git add -A
git commit -m "deploy: v1.0" --allow-empty 2>$null
git branch -M main
git push -u origin main --force 2>&1

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Code pushed!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next step: Enable GitHub Pages" -ForegroundColor Yellow
Write-Host "1. Open: https://github.com/jennifermiller56329-ui/tenkh-master/settings/pages" -ForegroundColor White
Write-Host "2. Source: Deploy from a branch" -ForegroundColor White
Write-Host "3. Branch: main" -ForegroundColor White
Write-Host "4. Folder: / (root)" -ForegroundColor White
Write-Host "5. Click Save" -ForegroundColor White
Write-Host ""
Write-Host "Your app URL:" -ForegroundColor White
Write-Host "  https://jennifermiller56329-ui.github.io/tenkh-master/" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter to exit"