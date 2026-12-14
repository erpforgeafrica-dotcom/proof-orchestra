# Install globally: skills and agents available in every OpenCode project.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..')).Path
$destRoot = Join-Path $HOME '.config\opencode'
$skillsDest = Join-Path $destRoot 'skills'
$agentsDest = Join-Path $destRoot 'agents'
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
Write-Host "Global install complete: $skillsDest, $agentsDest"
Write-Host 'Run `/reload` in OpenCode. Config changes apply live; no restart needed.'
