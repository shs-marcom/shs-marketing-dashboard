<#
  Cài nhận định tự động trên máy này (chạy một lần):
    powershell -ExecutionPolicy Bypass -File CaiDat.ps1
  - Lưu địa chỉ API và key Admin (mã hóa theo tài khoản Windows, chỉ tài khoản này đọc được).
  - Đặt lịch Task Scheduler: 9h và 14h mỗi ngày; máy tắt lúc đó thì chạy ngay khi bật máy.
  - Mỗi lần chạy chỉ làm việc khi có Tuần / Tháng / Quý vừa kết thúc mà chưa có nhận định.
#>
$ErrorActionPreference = 'Stop'
$Dir = Join-Path $env:LOCALAPPDATA 'SHS-Marcom'
New-Item -ItemType Directory -Force -Path $Dir | Out-Null
$Main = Join-Path $PSScriptRoot 'ChayNhanDinh.ps1'
Get-ChildItem $PSScriptRoot -Filter *.ps1 | Unblock-File -ErrorAction SilentlyContinue

$def = 'https://script.google.com/macros/s/AKfycbyvsxCLkYWE1CukF3UzB2yKCDTANlAFCRJqW1kVC2o-3Qa7zGYTmiyaPSZgCR7rs8YRBA/exec'
$url = Read-Host "Địa chỉ API dashboard (Enter để dùng địa chỉ hiện tại của trang)"
if (-not $url) { $url = $def }
@{ ApiUrl = $url.Trim() } | ConvertTo-Json | Set-Content (Join-Path $Dir 'config.json') -Encoding UTF8

$sec = Read-Host "Dán key Admin dùng cho việc chạy tự động (không hiện ra màn hình)" -AsSecureString
[IO.File]::WriteAllText((Join-Path $Dir 'admin.key'), ($sec | ConvertFrom-SecureString))
Write-Host "Đã lưu key (mã hóa) vào $Dir"

if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path "$env:USERPROFILE\.local\bin\claude.exe")) {
  Write-Warning 'Chưa thấy lệnh claude trong PowerShell. Kiểm tra Claude Code trước khi chạy.'
}

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ("-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"" + $Main + "`"")
$triggers = @((New-ScheduledTaskTrigger -Daily -At '09:00'), (New-ScheduledTaskTrigger -Daily -At '14:00'))
$set = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew `
        -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'SHS Marcom - Nhan dinh tu dong' -Action $action -Trigger $triggers -Settings $set `
  -Description 'Viết Nhận định & đề xuất cho MARCOM OVERVIEW bằng Claude Code khi có Tuần/Tháng/Quý mới kết thúc.' -Force | Out-Null
Write-Host "Đã đặt lịch 'SHS Marcom - Nhan dinh tu dong' (9h và 14h, chạy bù khi bật máy)."

$go = Read-Host "Chạy thử ngay, chỉ in kết quả, không lưu? (c/k)"
if ($go -eq 'c') { & $Main -ThuKhongLuu }
