# Builds StemFissionPlayer.exe (next to the app files) with the C# compiler that ships with Windows (.NET Framework 4).
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /target:exe /platform:x64 /optimize+ /utf8output `
  /win32icon:"$here\app.ico" `
  /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll `
  /out:"$here\..\StemFissionPlayer.exe" "$here\Launcher.cs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "built $(Resolve-Path "$here\..\StemFissionPlayer.exe")"
