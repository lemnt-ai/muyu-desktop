$ErrorActionPreference = 'Stop'
$target = 'x86_64-pc-windows-msvc'
$required = @('AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET', 'AZURE_TENANT_ID', 'AZURE_SIGNING_ENDPOINT', 'AZURE_SIGNING_ACCOUNT', 'AZURE_SIGNING_PROFILE')
foreach ($name in $required) {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name))) { throw "Missing signing setting: $name" }
}
$endpoint = [uri]$env:AZURE_SIGNING_ENDPOINT
if ($endpoint.Scheme -ne 'https' -or $endpoint.Host -notmatch '^[a-z0-9]+\.codesigning\.azure\.net$' -or $endpoint.AbsolutePath -ne '/' -or $endpoint.Query -or $endpoint.Fragment -or $endpoint.UserInfo -or -not $endpoint.IsDefaultPort) {
    throw 'Use the official HTTPS regional Artifact Signing endpoint.'
}
$sdk = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/bin'
$signTool = Get-ChildItem $sdk -Directory | Where-Object { $_.Name -match '^10\.0\.\d+\.\d+$' -and [version]$_.Name -ge [version]'10.0.22621.755' } |
    Sort-Object { [version]$_.Name } -Descending |
    ForEach-Object { Join-Path $_.FullName 'x64/signtool.exe' } |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
$dlib = Join-Path $env:RUNNER_TEMP 'signing-tools/Microsoft.ArtifactSigning.Client/bin/x64/Azure.CodeSigning.Dlib.dll'
if (-not $signTool -or -not (Test-Path -LiteralPath $dlib)) { throw 'Signing SDK or Microsoft signing library is missing.' }
$work = Join-Path $env:RUNNER_TEMP ("muyu-signing-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
try {
    $metadataFile = Join-Path $work 'metadata.json'
    $configFile = Join-Path $work 'tauri.signing.json'
    @{
        Endpoint = $env:AZURE_SIGNING_ENDPOINT
        CodeSigningAccountName = $env:AZURE_SIGNING_ACCOUNT
        CertificateProfileName = $env:AZURE_SIGNING_PROFILE
        ExcludeCredentials = @('ManagedIdentityCredential', 'WorkloadIdentityCredential', 'SharedTokenCacheCredential', 'VisualStudioCredential', 'VisualStudioCodeCredential', 'AzureCliCredential', 'AzurePowerShellCredential', 'AzureDeveloperCliCredential', 'InteractiveBrowserCredential')
    } | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8NoBOM $metadataFile
    # Tauri invokes this before packaging the app binary, and for the finished installers.
    @{
        bundle = @{ windows = @{ signCommand = @{
            cmd = $signTool
            args = @('sign', '/fd', 'SHA256', '/tr', 'http://timestamp.acs.microsoft.com', '/td', 'SHA256', '/dlib', $dlib, '/dmdf', $metadataFile, '/d', 'Muyu Desktop', '%1')
        } } }
    } | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8NoBOM $configFile
    npm run tauri -- build --target $target --bundles msi,nsis --config $configFile
    if ($LASTEXITCODE -ne 0) { throw 'Tauri signing build failed.' }
    $release = Join-Path $PWD "src-tauri/target/$target/release"
    $bundle = Join-Path $release 'bundle'
    $app = Get-Item -LiteralPath (Join-Path $release 'muyu-desktop.exe')
    $msi = @(Get-ChildItem -LiteralPath (Join-Path $bundle 'msi') -Filter '*.msi' -File)
    $nsis = @(Get-ChildItem -LiteralPath (Join-Path $bundle 'nsis') -Filter '*.exe' -File)
    if ($msi.Count -ne 1 -or $nsis.Count -ne 1) { throw 'Expected both MSI and NSIS installers.' }
    foreach ($file in @($app) + $msi + $nsis) {
        & $signTool verify /pa /all /v /tw $file.FullName
        if ($LASTEXITCODE -ne 0) { throw "Signature or timestamp verification failed: $($file.Name)" }
        $signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
        if ($signature.Status -ne 'Valid' -or -not $signature.TimeStamperCertificate) { throw "Not a trusted timestamped signature: $($file.Name)" }
    }
    @($msi + $nsis | ForEach-Object {
        $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash.ToLowerInvariant()
        "$hash  $($_.Directory.Name)/$($_.Name)"
    }) | Set-Content -Encoding utf8NoBOM (Join-Path $bundle 'SHA256SUMS.txt')
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force
}
