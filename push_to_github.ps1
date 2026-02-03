$repoUrl = Read-Host "Please enter your GitHub Repository URL (e.g., https://github.com/username/teacher-audit-system.git)"

if (-not $repoUrl) {
    Write-Error "Repository URL is required!"
    exit 1
}

# Initialize Git if not already
if (-not (Test-Path ".git")) {
    git init
    git branch -M main
}

# Add all files
git add .

# Limit commit to first commit
git commit -m "Initial commit for Teacher Audit System"

# Add remote
git remote remove origin 2>$null
git remote add origin $repoUrl

# Push
Write-Host "Pushing to GitHub..."
git push -u origin main

Write-Host "Done! Now go to Lovable.dev, create New Project, select GitHub and choose this repository."
