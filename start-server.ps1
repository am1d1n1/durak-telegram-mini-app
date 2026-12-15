$ErrorActionPreference = 'Continue'
$appDir = 'C:\Users\Artem\Desktop\files'
Set-Location $appDir
$env:BOT_TOKEN = [Environment]::GetEnvironmentVariable('BOT_TOKEN', 'User')
$env:BOT_USERNAME = [Environment]::GetEnvironmentVariable('BOT_USERNAME', 'User')
$env:APP_SHORT = [Environment]::GetEnvironmentVariable('APP_SHORT', 'User')
$env:WEBAPP_URL = [Environment]::GetEnvironmentVariable('WEBAPP_URL', 'User')
$env:ALLOW_GUEST = [Environment]::GetEnvironmentVariable('ALLOW_GUEST', 'User')
& 'C:\Program Files\nodejs\node.exe' "$appDir\server.js" *>> "$appDir\server-task.log"
