# Chạy một subagent Copilot CLI không giao diện. Dùng: pwsh tools/copilot_agent.ps1 -Prompt file.txt [-Log out.log] [-Model tên]
# Cần: npm i -g @github/copilot, và gh đã đăng nhập (token gh được dùng làm GH_TOKEN, không ghi ra đâu cả).
param([Parameter(Mandatory)][string]$Prompt,[string]$Log='',[string]$Model='')
$env:GH_TOKEN=(gh auth token)
$root=Split-Path -Parent $PSScriptRoot
Set-Location $root
if(-not $Log){$Log=[IO.Path]::ChangeExtension($Prompt,'log')}
$a=@('-p',(Get-Content -Raw $Prompt),'--allow-all','--no-ask-user','--silent')
if($Model){$a+=@('--model',$Model)}
copilot @a *> $Log
"EXIT $LASTEXITCODE" | Add-Content $Log
