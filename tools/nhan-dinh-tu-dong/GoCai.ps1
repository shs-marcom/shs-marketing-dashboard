# Gỡ nhận định tự động: xóa lịch chạy và key đã lưu trên máy này.
#   powershell -ExecutionPolicy Bypass -File GoCai.ps1
Unregister-ScheduledTask -TaskName 'SHS Marcom - Nhan dinh tu dong' -Confirm:$false -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:LOCALAPPDATA 'SHS-Marcom') -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Đã gỡ lịch chạy và xóa key đã lưu.'
