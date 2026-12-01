# ai_search.ps1 — 本地 XERJ 检索入口：查 CE 源码、测试、工具、文档与 DoL 游戏 passage；无需登录或 API key。
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Query,

    [ValidateSet('mbce-src', 'mbce-tests', 'mbce-tools', 'mbce-docs', 'dol-game', 'dol-game-aux', 'dol-tools', 'dol-docs', 'dol-learnings')]
    [string]$Prefix = 'mbce-src',

    [ValidateSet('search', 'def')]
    [string]$Mode = 'search',

    [ValidateRange(1, 50)]
    [int]$Limit = 8,

    [ValidateRange(0, 8000)]
    [int]$Full = 1200,

    [switch]$NoStart
)

$ErrorActionPreference = 'Stop'
$root = 'C:\Users\27352\ai-tools'
$xerj = Join-Path $root 'bin\xerj.cmd'
$starter = Join-Path $root 'bin\xerj-start.cmd'
if (-not (Test-Path -LiteralPath $xerj)) {
    throw "XERJ 入口不存在：$xerj。先按 docs\ai-workflow.md 检查本地 AI 栈。"
}

function Test-XerjReady {
    try {
        $r = Invoke-WebRequest -Uri 'http://127.0.0.1:9200/' -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -lt 500)
    } catch {
        return $false
    }
}

if (-not $NoStart -and -not (Test-XerjReady)) {
    if (-not (Test-Path -LiteralPath $starter)) { throw "XERJ 未启动且缺少启动器：$starter" }
    & $starter | Out-Null
    Start-Sleep -Seconds 2
    if (-not (Test-XerjReady)) { throw 'XERJ 启动后仍未就绪；检查 C:\Users\27352\ai-tools\xerj-server.err.log。' }
}

$xerjArgs = @($Mode, $Query, '--prefix', $Prefix)
if ($Mode -eq 'search') {
    $xerjArgs += @('-k', "$Limit", '--full', "$Full")
} else {
    $xerjArgs += @('-k', "$Limit")
}

& $xerj @xerjArgs
exit $LASTEXITCODE
