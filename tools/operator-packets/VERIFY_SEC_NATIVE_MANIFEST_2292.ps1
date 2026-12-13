# #2292 ten-file read-only Native manifest preflight (4 SEC + 3 IONQ + 3 D1).
# No credentials, provider calls or writes.
# Execute on the approved Windows operator PC; output is metadata only.
$ErrorActionPreference = 'Stop'
$DataRoot = 'E:\ZGmini\data'
$ConfigPath = Join-Path $DataRoot 'pc-writer\config.json'
$Required = @(
  'lib/ionq-submissions-public.mjs',
  'lib/company-public-directory.mjs',
  'lib/company-security-identity.mjs',
  'lib/company-detail-route.mjs',
  'lib/ionq-filing-public.mjs',
  'lib/ionq-financial-history-public.mjs',
  'lib/ionq-supplemental-public.mjs',
  'scripts/pc-writer/d1.mjs',
  'scripts/pc-writer/d1-transient.mjs',
  'scripts/pc-writer/d1-diagnostics.mjs'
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
  $ConfigInfo = Get-Item -LiteralPath $ConfigPath -Force -ErrorAction Stop
  if ($ConfigInfo.Length -lt 2 -or $ConfigInfo.Length -gt 131072) {
    throw 'CONFIG_SIZE_INVALID'
  }
  $InitialConfigHash = (Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant()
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
  # Reject Windows junctions/symlinks at each fixed directory boundary.
  $FixedDirs = @(
    'E:\ZGmini',
    $DataRoot,
    (Join-Path $DataRoot 'pc-writer'),
    (Join-Path $DataRoot 'pc-writer\writer-b-install-once'),
    $Journal,
    'E:\ZGmini\projects',
    'E:\ZGmini\projects\core-releases',
    $Root,
    (Join-Path $Root 'lib'),
    (Join-Path $Root 'scripts'),
    (Join-Path $Root 'scripts\pc-writer')
  )
  foreach ($Directory in $FixedDirs) {
    $DirInfo = Get-Item -LiteralPath $Directory -Force -ErrorAction Stop
    if (!$DirInfo.PSIsContainer -or
        ($DirInfo.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
      throw 'NATIVE_PATH_REDIRECTED'
    }
  }
  foreach ($FixedFile in @($ConfigPath,$ManifestPath)) {
    $FileInfo = Get-Item -LiteralPath $FixedFile -Force -ErrorAction Stop
    if ($FileInfo.PSIsContainer -or
        ($FileInfo.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
      throw 'NATIVE_PATH_REDIRECTED'
    }
  }
  $ManifestInfo = Get-Item -LiteralPath $ManifestPath -Force -ErrorAction Stop
  if ($ManifestInfo.Length -lt 2 -or $ManifestInfo.Length -gt 33554432) {
    throw 'MANIFEST_SIZE_INVALID'
  }
  $ActualManifestHash = (Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
  $Report.manifestSha256Matches = $ActualManifestHash -ceq $Selector.manifestSha256
  if (!$Report.manifestSha256Matches) { throw 'MANIFEST_HASH_MISMATCH' }
  $Manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $ExpectedRoot = [IO.Path]::GetFullPath($Root).TrimEnd('\')
  $ActualRoot = if ($Manifest.root -is [string]) { [IO.Path]::GetFullPath($Manifest.root).TrimEnd('\') } else { '' }
  $Report.manifestIdentityMatches = $Manifest.schema -ceq 'ZGMINI_NATIVE_CORE_RELEASE_V1' -and
    $Manifest.source -ceq $Selector.source -and
    $Manifest.requestId -ceq $Selector.requestId -and
    $ActualRoot -ieq $ExpectedRoot -and $Manifest.files -is [array]
  if (!$Report.manifestIdentityMatches) { throw 'MANIFEST_IDENTITY_MISMATCH' }
  if ($Manifest.executionConfigSha256 -cnotmatch '^[a-f0-9]{64}$' -or
      $Manifest.closureSha256 -cnotmatch '^[a-f0-9]{64}$') {
    throw 'MANIFEST_CLOSURE_METADATA_INVALID'
  }
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        $InventoryFile.path -notmatch '^[^\\:\x00-\x1f]+(?:/[^\\:\x00-\x1f]+)*$' -or
        @($InventoryFile.path.Split('/') | Where-Object { $_ -eq '.' -or $_ -eq '..' }).Count -gt 0 -or
        $InventoryFile.sha256 -cnotmatch '^[a-f0-9]{64}$' -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','MANIFEST_CLOSURE_METADATA_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
 -or
      $Manifest.closureSha256 -cnotmatch '^[a-f0-9]{64}
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
) {
    throw 'MANIFEST_CLOSURE_METADATA_INVALID'
  }
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
 -or
        @($InventoryFile.path.Split('/') | Where-Object { $_ -eq '.' -or $_ -eq '..' }).Count -gt 0 -or
        $InventoryFile.sha256 -cnotmatch '^[a-f0-9]{64}
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
 -or
      $Manifest.closureSha256 -cnotmatch '^[a-f0-9]{64}
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
) {
    throw 'MANIFEST_CLOSURE_METADATA_INVALID'
  }
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
 -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
 -or
      $Manifest.closureSha256 -cnotmatch '^[a-f0-9]{64}
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
) {
    throw 'MANIFEST_CLOSURE_METADATA_INVALID'
  }
  # Match Native's global case-insensitive inventory uniqueness contract.
  if ($Manifest.files.Count -lt 1 -or $Manifest.files.Count -gt 100000) {
    throw 'MANIFEST_INVENTORY_INVALID'
  }
  $SeenPaths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($InventoryFile in $Manifest.files) {
    if ($InventoryFile.path -isnot [string] -or
        [string]::IsNullOrWhiteSpace($InventoryFile.path) -or
        !$SeenPaths.Add($InventoryFile.path)) {
      throw 'MANIFEST_INVENTORY_INVALID'
    }
  }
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
  # Fail closed on changes observed between the first and last read.
  if ((Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Selector.manifestSha256) {
    throw 'MANIFEST_CHANGED_DURING_CHECK'
  }
  if ((Get-FileHash -LiteralPath $ConfigPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $InitialConfigHash) {
    throw 'CONFIG_CHANGED_DURING_CHECK'
  }
  foreach ($Entry in $Report.files) {
    $File = Join-Path $Root ($Entry.path.Replace('/','\'))
    $ManifestEntry = @($Manifest.files | Where-Object { $_.path -ceq $Entry.path })
    if ($ManifestEntry.Count -ne 1 -or
        (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestEntry[0].sha256) {
      throw 'NATIVE_FILE_CHANGED_DURING_CHECK'
    }
  }
  $Report.status = 'PASS'
  $Report.code = 'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'
} catch {
  $Allowed = @('CONFIG_MISSING','CONFIG_SIZE_INVALID','SELECTOR_INVALID','NATIVE_OR_MANIFEST_MISSING','MANIFEST_HASH_MISMATCH','MANIFEST_SIZE_INVALID','MANIFEST_IDENTITY_MISMATCH','MANIFEST_INVENTORY_INVALID','REQUIRED_NATIVE_FILE_UNVERIFIED','NATIVE_PATH_REDIRECTED','MANIFEST_CHANGED_DURING_CHECK','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK')
  $Report.code = if ($Allowed -ccontains $_.Exception.Message) { $_.Exception.Message } else { 'READONLY_PREFLIGHT_FAILED' }
}
$Report | ConvertTo-Json -Depth 8
