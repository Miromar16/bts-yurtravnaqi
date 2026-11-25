# Run from bst-navigator root after deploying the new Worker.
# Keeps the Telegram webhook secret configured in Cloudflare.
$ErrorActionPreference = 'Stop'
$site = 'https://bst-navigator.qabul.workers.dev'
$botSecure = Read-Host 'TELEGRAM_BOT_TOKEN (from BotFather)' -AsSecureString
$hookSecure = Read-Host 'TELEGRAM_WEBHOOK_SECRET (must match Cloudflare Runtime Secret)' -AsSecureString
$token = [System.Net.NetworkCredential]::new('', $botSecure).Password
$secret = [System.Net.NetworkCredential]::new('', $hookSecure).Password
if ($secret.Length -lt 20) { throw 'Webhook secret too short' }
try {
  $result = Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$token/setWebhook" -Body @{
    url = "$site/api/telegram/webhook"
    secret_token = $secret
    allowed_updates = '["message","callback_query"]'
  }
  if (-not $result.ok) { throw "Telegram failed to set webhook" }
  Write-Host 'Webhook set: message and callback_query enabled.'
  $status = Invoke-RestMethod -Method Get -Uri "https://api.telegram.org/bot$token/getWebhookInfo"
  Write-Host ('URL: ' + $status.result.url)
  Write-Host ('Allowed updates: ' + ($status.result.allowed_updates -join ', '))
} finally {
  Remove-Variable token, secret, botSecure, hookSecure -ErrorAction SilentlyContinue
}
