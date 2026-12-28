# Use an x64 MSVC developer shell or pass the toolchain and SDK directories.
param([string]$Toolset=$env:VCToolsInstallDir,
      [string]$Sdk=$env:WindowsSdkDir,
      [string]$Version=$env:WindowsSDKVersion)
$ErrorActionPreference='Stop'
$project=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).ProviderPath
$work=Join-Path $project 'screenshots\players\tmp'
New-Item -ItemType Directory -Path $work -Force | Out-Null
$env:TEMP=$work
$env:TMP=$work
if ($Toolset -and $Sdk -and $Version) {
    $Version=$Version.TrimEnd('\')
    $env:Path="$Toolset\bin\Hostx64\x64;$env:Path"
    $env:LIB="$Toolset\lib\x64;$Sdk\Lib\$Version\um\x64;$Sdk\Lib\$Version\ucrt\x64"
    $env:INCLUDE="$Toolset\include;$Sdk\Include\$Version\shared;$Sdk\Include\$Version\um;$Sdk\Include\$Version\ucrt"
}
$compiler=(Get-Command -Name 'cl.exe' -CommandType Application -ErrorAction Stop).Source
& $compiler /nologo /arch:AVX2 /O2 /fp:precise /EHsc /std:c++20 /utf-8 /DNDEBUG /MT /W3 /Fo"$work\player-check.obj" /Fe"$work\player-check.exe" /Fd"$work\player-check.pdb" (Join-Path $PSScriptRoot 'check.cpp')
if ($LASTEXITCODE -ne 0){throw 'Compilation failed'}
