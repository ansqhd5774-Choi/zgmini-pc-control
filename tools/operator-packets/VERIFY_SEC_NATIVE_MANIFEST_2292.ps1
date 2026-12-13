# #2292 read-only Native manifest preflight. No credentials, provider calls or writes.
# Execute on the approved Windows operator PC; output is metadata only.
$ErrorActionPreference = 'Stop'
$DataRoot = 'E:\ZGmini\data'
$ConfigPath = Join-Path $DataRoot 'pc-writer\config.json'
$Required = @(
  'lib/ionq-submissions-public.mjs',
  'lib/company-public-directory.mjs',
  'lib/company-security-identity.mjs',
  'lib/company-detail-route.mjs'
)
$Report = [ordered]@{
  schema = 'ZGMINI_SEC_NATIVE_PREFLIGHT_2292_V1'
  status = 'STATE_UNKNOWN'
  code = 'NOT_VERIFIED'
  manifestSha256Matches = $false
  manifestIdentityMatches = $false
  files = @()
  providerCalls = 0
  d1Writes = 0
  operationalWrites = 0
}
try {
  if (!(Test-Path -LiteralPath $ConfigPath -PathType Leaf)) { throw 'CONFIG_MISSING' }
  $Config = Get-Content -LiteralPath $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $Selector = $Config.coreRelease
  if (!$Selector -or $Selector.source -notmatch '^[a-f0-9]{40}$' -or
      $Selector.requestId -notmatch '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' -or
      $Selector.manifestSha256 -notmatch '^[a-f0-9]{64}$') { throw 'SELECTOR_INVALID' }
  $Root = Join-Path 'E:\ZGmini\projects\core-releases' $Selector.source
  $Journal = Join-Path (Join-Path $DataRoot 'pc-writer\writer-b-install-once') $Selector.requestId
  $ManifestPath = Join-Path $Journal 'core-runtime.json'
  if (!(Test-Path -LiteralPath $Root -PathType Container) -or
      !(Test-Path -LiteralPath $ManifestPath -PathType Leaf)) { throw 'NATIVE_OR_MANIFEST_MISSING' }
  $ActualManifestHash = (Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
  $Report.manifestSha256Matches = $ActualManifestHash -ceq $Selector.manifestSha256
  if (!$Report.manifestSha256Matches) { throw 'MANIFEST_HASH_MISMATCH' }
  $Manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $ExpectedRoot = [IO.Path]::GetFullPath($Root).TrimEnd('\')
  $ActualRoot = if ($Manifest.root -is [string]) { [IO.Path]::GetFullPath($Manifest.root).TrimEnd('\') } else { '' }
  $Report.manifestIdentityMatches = $Manifest.schema -ceq 'ZGMINI_NATIVE_CORE_RELEASE_V1' -and
    $Manifest.source -ceq $Selector.source -and
    $ActualRoot -ieq $ExpectedRoot -and $Manifest.files -is [array]
  if (!$Report.manifestIdentityMatches) { throw 'MANIFEST_IDENTITY_MISMATCH' }
  foreach ($Relative in $Required) {
    $Rows = @($Manifest.files | Where-Object { $_.path -ceq $Relative })
    $Entry = [ordered]@{path=$Relative;state='UNVERIFIED';manifestEntries=$Rows.Count;sha256Matches=$false}
    if ($Rows.Count -eq 1 -and $Rows[0].sha256 -cmatch '^[a-f0-9]{64}$') {
      $File = Join-Path $Root ($Relative.Replace('/','\'))
      if (Test-Path -LiteralPath $File -PathType Leaf) {
        $Info = Get-Item -LiteralPath $File -Force
        if (($Info.Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0 -and $Info.Length -le 2097152) {
          $Entry.sha256Matches = (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -ceq $Rows[0].sha256
          if ($Entry.sha256Matches) { $Entry.state = 'PIN_VERIFIED' }
        }
      }
    }
    $Report.files += [pscustomobject]$Entry
  }
  if (@($Report.files | Where-Object { $_.state -ne 'PIN_VERIFIED' }).Count -gt 0) {
    throw 'REQUIRED_NATIVE_FILE_UNVERIFIED'
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_FOUR_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_IDENTITY_MISMATCH','REQUIRED_NATIVE_FILE_UNVERIFIED')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
