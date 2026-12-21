<#
.SYNOPSIS
  The Last Echo - ComfyUI API client (local only, no credentials needed).
.DESCRIPTION
  Actions:
    check     Verify the local ComfyUI server answers on $BaseUrl (/system_stats).
    models    List installed checkpoints / LoRAs / key nodes from /object_info.
    generate  Submit an API-format workflow JSON, wait for completion, and
              download output images into assets/incoming/.
  Examples:
    powershell -File tools\comfyui-client.ps1 -Action check
    powershell -File tools\comfyui-client.ps1 -Action models
    powershell -File tools\comfyui-client.ps1 -Action generate -Workflow workflows\pixel_art_api_template.json -OutDir assets\incoming\hero\idle
.NOTES
  Base URL defaults to http://127.0.0.1:8188 (ComfyUI default, localhost only).
  Override with -BaseUrl or $env:COMFYUI_URL. Never expose this port publicly.
#>
param(
  [ValidateSet('check','models','generate')] [string]$Action = 'check',
  [string]$BaseUrl = $(if ($env:COMFYUI_URL) { $env:COMFYUI_URL } else { 'http://127.0.0.1:8188' }),
  [string]$Workflow,
  [string]$OutDir = 'assets\incoming',
  [int]$TimeoutSec = 600
)
$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')

function Invoke-Comfy([string]$Path, [string]$Method = 'GET', $Body = $null) {
  $params = @{ Uri = "$BaseUrl$Path"; Method = $Method; TimeoutSec = 30; UseBasicParsing = $true }
  if ($Body) { $params.Body = ($Body | ConvertTo-Json -Depth 20); $params.ContentType = 'application/json' }
  Invoke-RestMethod @params
}

if ($Action -eq 'check') {
  try {
    $stats = Invoke-Comfy '/system_stats'
    Write-Output "OK: ComfyUI server responding at $BaseUrl"
    $sys = $stats.system
    if ($sys) { Write-Output "  os=$($sys.os) python=$($sys.python_version) frontend=$($sys.frontend_version)" }
    $dev = @($stats.devices)[0]
    if ($dev) { Write-Output "  device=$($dev.name) type=$($dev.type) vram_total=$($dev.vram_total)" }
  } catch {
    Write-Output "NOT RUNNING: no ComfyUI server answered at $BaseUrl"
    Write-Output "  $($_.Exception.Message)"
    Write-Output "Start ComfyUI (Desktop app or run_nvidia_gpu.bat / run_cpu.bat), then re-run: -Action check"
    exit 2
  }
  exit 0
}

if ($Action -eq 'models') {
  $info = Invoke-Comfy '/object_info'
  $ckpt = $info.CheckpointLoaderSimple.input.required.ckpt_name[0]
  Write-Output "== Checkpoints ($($ckpt.Count)) =="
  $ckpt | ForEach-Object { Write-Output "  $_" }
  $lora = $info.LoraLoader.input.required.lora_name[0]
  Write-Output "== LoRAs ($($lora.Count)) =="
  $lora | ForEach-Object { Write-Output "  $_" }
  foreach ($n in 'LayerDiffuse','LoadImage','ImageScale','SaveImage','KSampler','VAEDecode') {
    $present = $null -ne $info.$n
    Write-Output ("node {0}: {1}" -f $n, $(if ($present) { 'present' } else { 'MISSING' }))
  }
  exit 0
}

if ($Action -eq 'generate') {
  if (-not $Workflow -or -not (Test-Path $Workflow)) { throw "Pass -Workflow <api-format workflow json>" }
  # fail fast if server is down
  try { Invoke-Comfy '/system_stats' | Out-Null } catch { throw "ComfyUI not reachable at $BaseUrl - start it first (-Action check)." }
  $prompt = Get-Content $Workflow -Raw | ConvertFrom-Json
  $clientId = [guid]::NewGuid().ToString()
  $res = Invoke-Comfy '/prompt' 'POST' @{ prompt = $prompt; client_id = $clientId }
  $pid_ = $res.prompt_id
  Write-Output "Submitted prompt $pid_ - waiting (this can take minutes on CPU)... leave the server running."
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  $hist = $null
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 3
    $h = Invoke-Comfy "/history/$pid_"
    if ($h.$pid_) { $hist = $h.$pid_; break }
  }
  if (-not $hist) { throw "Timed out after $TimeoutSec s waiting for prompt $pid_. It may still finish in ComfyUI; check its queue/history." }
  $status = $hist.status.status_str
  Write-Output "Finished with status: $status"
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
  $saved = 0
  foreach ($nodeKey in $hist.outputs.PSObject.Properties.Name) {
    $nodeOut = $hist.outputs.$nodeKey
    foreach ($img in @($nodeOut.images)) {
      if (-not $img.filename) { continue }
      $url = "$BaseUrl/view?filename=$([uri]::EscapeDataString($img.filename))&subfolder=$([uri]::EscapeDataString($img.subfolder))&type=$([uri]::EscapeDataString($img.type))"
      $dest = Join-Path $OutDir $img.filename
      Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
      Write-Output "  saved $dest"
      $saved++
    }
  }
  if ($saved -eq 0) { Write-Output "WARNING: workflow completed but produced no downloadable images. Inspect it in the ComfyUI UI." }
  Write-Output "Next steps (manual QC before integration): check transparency/dimensions against the white-hooded reference, clean chroma-key or re-run with a transparency workflow, then move validated frames into assets/characters/... with metadata."
  exit 0
}
