# Run only if installing the patch ZIP over the previous project folder.
$oldPhoto = Join-Path $PSScriptRoot 'apps\web\public\alumni\jahon_nogiron.jpg'
if (Test-Path -LiteralPath $oldPhoto) {
    Remove-Item -LiteralPath $oldPhoto -Force
    Write-Host 'Old alumni photo removed from public site assets.'
} else {
    Write-Host 'Old alumni photo was already absent.'
}
