# Split any 5-second workshop transition video into 150 WebP frames (30 fps x 5 sec)
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/extract-frames.ps1 -VideoPath ".\my-transition.mp4"
#
# After running, set `pipelineFrames.enabled: true` in `src/data/workshop.js`.

param(
  [Parameter(Mandatory = $true)]
  [string]$VideoPath,
  [int]$Fps = 30,
  [int]$DurationSec = 5,
  [int]$Quality = 82,
  [string]$OutDir = "public/assets/pipeline-frames"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $VideoPath)) {
  throw "Video file not found: $VideoPath"
}

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg is not installed or not in PATH. Install with: winget install Gyan.FFmpeg"
}

New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
Remove-Item "$OutDir\frame_*.webp" -ErrorAction SilentlyContinue

$maxFrames = $Fps * $DurationSec
Write-Host "Extracting $maxFrames frames ($Fps fps x ${DurationSec}s) from $VideoPath -> $OutDir ..."

& ffmpeg -y -i $VideoPath -t $DurationSec -vf "fps=$Fps,scale=1280:-2:flags=lanczos" -frames:v $maxFrames -c:v libwebp -q:v $Quality -compression_level 4 "$OutDir\frame_%04d.webp"

$count = (Get-ChildItem "$OutDir\frame_*.webp").Count
Write-Host "Done! Extracted $count frames into $OutDir."
Write-Host "Next: set pipelineFrames.enabled = true and pipelineFrames.count = $count in src/data/workshop.js"
