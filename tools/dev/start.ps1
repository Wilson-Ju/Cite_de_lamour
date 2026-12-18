param([int]$Port = 8000)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$phpCommand = Get-Command php -ErrorAction SilentlyContinue
if ($phpCommand) { $phpBinary = $phpCommand.Source }
elseif (Test-Path -LiteralPath 'C:\xampp\php\php.exe') { $phpBinary = 'C:\xampp\php\php.exe' }
else { throw 'PHP introuvable. Installer PHP ou XAMPP.' }
Write-Host "Site : http://localhost:$Port - Ctrl+C pour arreter"
$uploadDirectory = Join-Path $projectRoot 'storage/admin/uploads-temp'
New-Item -ItemType Directory -Force -Path $uploadDirectory | Out-Null
& $phpBinary -d "upload_tmp_dir=$uploadDirectory" -S "localhost:$Port" -t (Join-Path $projectRoot 'public') (Join-Path $PSScriptRoot 'router.php')
