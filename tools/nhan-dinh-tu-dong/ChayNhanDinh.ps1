<#
  SHS MARCOM OVERVIEW: viết Nhận định & đề xuất tự động bằng Claude Code.
  Mỗi lần chạy:
    1. Đăng nhập API dashboard bằng key Admin đã lưu (mã hóa theo tài khoản Windows của anh).
    2. Hỏi máy chủ kỳ nào (Tuần / Tháng / Quý vừa kết thúc) chưa có nhận định, kèm bản số liệu.
    3. Nhờ Claude Code (gói Claude đang đăng nhập trên máy) viết nhận định.
    4. Lưu ngược vào tab Nhận định, ghi người viết "Claude Code · <tên key>".
  Không bao giờ ghi đè nhận định do người viết. Không có kỳ nào thiếu thì chỉ ghi nhật ký rồi thoát.
  Chạy tay:  powershell -ExecutionPolicy Bypass -File ChayNhanDinh.ps1 [-ThuKhongLuu] [-VietLai] [-Ky Tuần,Tháng]
#>
param(
  [switch]$ThuKhongLuu,          # chỉ in kết quả, không lưu lên dashboard
  [switch]$VietLai,              # viết lại kể cả kỳ đã có bản Claude
  [string[]]$Ky = @('Tuần', 'Tháng', 'Quý')
)
$ErrorActionPreference = 'Stop'
$Dir = Join-Path $env:LOCALAPPDATA 'SHS-Marcom'
$CfgFile = Join-Path $Dir 'config.json'
$KeyFile = Join-Path $Dir 'admin.key'
$LogFile = Join-Path $Dir 'nhat-ky.log'
$PromptFile = Join-Path $PSScriptRoot 'yeu-cau.txt'
$Utf8 = New-Object System.Text.UTF8Encoding($false)
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

function Log($msg) {
  $line = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $msg
  Write-Host $line
  Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

function Invoke-ShsApi($body) {
  $json = $body | ConvertTo-Json -Depth 6 -Compress
  $r = Invoke-WebRequest -Uri $script:ApiUrl -Method Post -Body $Utf8.GetBytes($json) `
        -ContentType 'text/plain; charset=utf-8' -UseBasicParsing -MaximumRedirection 5 -TimeoutSec 300
  $text = $Utf8.GetString($r.RawContentStream.ToArray())
  $data = $text | ConvertFrom-Json
  if (-not $data.ok) { throw ('Dashboard báo lỗi: ' + $data.error) }
  return $data
}

function Find-Claude {
  $c = Get-Command claude -ErrorAction SilentlyContinue
  if ($c) { return $c.Source }
  foreach ($p in @("$env:USERPROFILE\.local\bin\claude.exe", "$env:APPDATA\npm\claude.cmd")) { if (Test-Path $p) { return $p } }
  throw 'Không tìm thấy lệnh claude. Kiểm tra Claude Code đã cài và mở được trong PowerShell.'
}

function Split-Reco([string]$t) {
  $m = [regex]::Match($t, '(?im)^##\s*Đề xuất\s*$')
  if (-not $m.Success) { return @($t.Trim(), '') }
  return @($t.Substring(0, $m.Index).Trim(), $t.Substring($m.Index + $m.Length).Trim())
}

New-Item -ItemType Directory -Force -Path $Dir | Out-Null
try {
  if (-not (Test-Path $CfgFile) -or -not (Test-Path $KeyFile)) { throw 'Chưa cài đặt. Chạy CaiDat.ps1 trước.' }
  $cfg = Get-Content $CfgFile -Raw -Encoding UTF8 | ConvertFrom-Json
  $script:ApiUrl = $cfg.ApiUrl
  $sec = ([IO.File]::ReadAllText($KeyFile)).Trim() | ConvertTo-SecureString   # bỏ xuống dòng cuối file, nếu không sẽ lỗi định dạng
  $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))

  $login = Invoke-ShsApi @{ action = 'login'; key = $key }
  $key = $null
  # Từ 15/12/2026 vai trò đổi (Chủ hệ thống / Super Admin / Thành viên): cần quyền Quản lý ở MARCOM OVERVIEW.
  $u = $login.user
  if (-not ($u.owner -or $u.super -or ($u.perms -contains 'marcom.admin'))) { throw 'Key đã lưu chưa có quyền Quản lý MARCOM OVERVIEW.' }
  $token = $login.token

  $pd = Invoke-ShsApi @{ action = 'marcom.insight.pending'; token = $token; kinds = $Ky; force = [bool]$VietLai }
  foreach ($w in @($pd.warnings)) { Log ('Cảnh báo số liệu: ' + $w) }
  foreach ($sk in @($pd.skipped)) { Log ('Bỏ qua: ' + $sk) }
  $items = @($pd.items | Where-Object { $_ })
  if ($items.Count -eq 0) { Log 'Không có kỳ nào cần viết nhận định.'; exit 0 }

  $claude = Find-Claude
  $ask = [IO.File]::ReadAllText($PromptFile, $Utf8)
  $work = Join-Path $Dir 'lam-viec'; New-Item -ItemType Directory -Force -Path $work | Out-Null
  try { [Console]::OutputEncoding = $Utf8 } catch {}
  $OutputEncoding = $Utf8
  $fail = 0
  foreach ($it in $items) {
    Log ("Viết nhận định " + $it.label + " (" + $it.from + " đến " + $it.to + ")...")
    $errFile = Join-Path $Dir 'claude-loi.txt'
    Push-Location $work
    $ErrorActionPreference = 'Continue'   # Windows PowerShell coi dòng stderr của claude là lỗi nếu để Stop
    try {
      $out = ($ask + "`n" + $it.data) | & $claude -p 'Viết nhận định theo đúng yêu cầu và khung ở đầu vào. Chỉ trả lời bằng văn bản, không dùng công cụ.' 2> $errFile
      $code = $LASTEXITCODE
    } finally { $ErrorActionPreference = 'Stop'; Pop-Location }
    $text = ($out -join "`n")
    $i = $text.IndexOf('## ')
    if ($code -ne 0 -or $i -lt 0) {
      $fail++
      $err = ''; if (Test-Path $errFile) { $err = [string](Get-Content $errFile -Raw -Encoding UTF8) }
      $msg = ($err + ' ' + $text).Trim(); if ($msg.Length -gt 400) { $msg = $msg.Substring(0, 400) }
      Log ("LỖI Claude Code (mã " + $code + "): " + $msg)
      continue
    }
    $parts = Split-Reco $text.Substring($i)
    if ($ThuKhongLuu) { Write-Host "`n===== " $it.label "=====`n" $parts[0] "`n--- Đề xuất ---`n" $parts[1]; continue }
    Invoke-ShsApi @{ action = 'marcom.insight.save'; token = $token; kind = $it.kind; from = $it.from; to = $it.to;
                     text = $parts[0]; reco = $parts[1]; source = 'claude-code' } | Out-Null
    Log ('Đã lưu nhận định ' + $it.label + '.')
  }
  if ($fail -gt 0) { exit 2 }
} catch {
  Log ('LỖI: ' + $_.Exception.Message)
  exit 1
}
