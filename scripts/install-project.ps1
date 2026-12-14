param(
  [Parameter(Mandatory=$true)][string]$ProjectDir
)
# Solo / project-local install: definitions live only in this project's .opencode directory.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..')).Path
$opencodeDir = Join-Path $ProjectDir '.opencode'
$skillsDest = Join-Path $opencodeDir 'skills'
$agentsDest = Join-Path $opencodeDir 'agents'
New-Item -ItemType Directory -Path $skillsDest, $agentsDest -Force | Out-Null

Get-ChildItem (Join-Path $root 'skills') -Directory | ForEach-Object {
  $target = Join-Path $skillsDest $_.Name
  # Copy-Item into an existing directory nests a duplicate (<id>/<id>). Replace deterministically.
  if (Test-Path $target) { Remove-Item $target -Recurse -Force }
  Copy-Item $_.FullName $target -Recurse -Force
}
Get-ChildItem (Join-Path $root 'agents') -File -Filter '*.md' | ForEach-Object {
  Copy-Item $_.FullName (Join-Path $agentsDest $_.Name) -Force
}
Write-Host "Project install complete: $opencodeDir"
Write-Host 'Run `/reload` in OpenCode. Project definitions override global ones.'
