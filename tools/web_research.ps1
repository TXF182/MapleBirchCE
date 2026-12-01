# web_research.ps1 — 本地 web2md 抓取入口：网页/PDF/Office 转 Markdown，静态优先、--js 回退本机 Edge，无需 Firecrawl key。
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Target,

    [string]$Out,

    [switch]$Js,

    [switch]$Stdout,

    [ValidateRange(1, 300)]
    [int]$Timeout = 60,

    [ValidateRange(0, 60)]
    [int]$Wait = 2
)

$ErrorActionPreference = 'Stop'
$web2md = 'C:\Users\27352\ai-tools\bin\web2md.cmd'
if (-not (Test-Path -LiteralPath $web2md)) {
    throw "web2md 入口不存在：$web2md。先按 docs\ai-workflow.md 检查本地 AI 栈。"
}

$webArgs = @($Target)
if ($Out) {
    $Out = [IO.Path]::GetFullPath($Out)
    $parent = Split-Path -Parent $Out
    if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    $webArgs += @('-o', $Out)
}
if ($Js) { $webArgs += '--js' }
if ($Stdout) { $webArgs += '--stdout' }
if ($Timeout -gt 0) { $webArgs += @('--timeout', "$Timeout") }
if ($Wait -gt 0) { $webArgs += @('--wait', "$Wait") }

& $web2md @webArgs
exit $LASTEXITCODE
