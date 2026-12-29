# 00-auth uç noktalarını test eder.
# Çalıştırma (proje klasöründe, PowerShell veya cmd):
#   powershell -ExecutionPolicy Bypass -File scripts\test-auth.ps1

param([string]$Base = "http://localhost:5678/webhook")
$script:Base = $Base
. "$PSScriptRoot\_common.ps1"

Write-Host "Hedef: $Base`n"
$email = "test$(Get-Random -Maximum 999999)@ornek.com"

Test-Case "Kayıt (yeni kullanıcı)"         "auth/register" @{ name = "Test Öğrenci"; email = $email; password = "gizli,123" } 201 | Out-Null
Test-Case "Kayıt (aynı e-posta)"           "auth/register" @{ name = "Test"; email = $email; password = "gizli123" } 409 | Out-Null
Test-Case "Kayıt (geçersiz e-posta)"       "auth/register" @{ name = "Test"; email = "yanlis"; password = "gizli123" } 400 | Out-Null
Test-Case "Kayıt (kısa şifre)"             "auth/register" @{ name = "Test"; email = "x$email"; password = "123" } 400 | Out-Null
$login = Test-Case "Giriş (doğru şifre, virgüllü)" "auth/login" @{ email = $email; password = "gizli,123" } 200 `
    -Check { param($j) $j.data.token } -CheckDesc "oturum anahtarı"
Test-Case "Giriş (yanlış şifre)"           "auth/login" @{ email = $email; password = "yanlis" } 401 | Out-Null
Test-Case "Giriş (eksik alan)"             "auth/login" @{ email = $email } 401 | Out-Null
$token = if ($login) { $login.data.token } else { "" }
Test-Case "Çıkış"                          "auth/logout" @{} 200 $token | Out-Null
Test-Case "Çıkıştan sonra eski anahtar"    "courses/list" @{} 401 $token | Out-Null

Show-Summary "Kimlik doğrulama"
