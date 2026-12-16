# tools/publish.ps1 — GitHub Git Data API 严格推送备用通道
#
# 口径与 tools/push_api.js 一致（fail-closed），用于 github.com:443 直连失败时替代 git push：
#   1) 只读 HEAD/index，不读工作区字节：index tree 必须等于 HEAD tree（有暂存改动直接拒绝）
#   2) 只补传远端缺失的 blob；每个 blob 回读 sha 必须与本地一致
#   3) 建全量 tree（mode 取自 HEAD），sha 必须等于本地 HEAD tree，不等即拒绝提交
#   4) commit 的 parent = 远端 HEAD；PATCH refs/heads/<branch> 一律 force=false（非快进即失败）
#
# 与「发布工具」旧版的区别：未提交的工作区改动不会被上传；并发提交不会被强推覆盖；可执行位不丢。
# 版本双源门禁复用 tools/lib/guard.js（存在则强制跑，-SkipGuard 可显式跳过）。
#
# 用法：
#   .\tools\publish.ps1 -DryRun                 # 只做本地门禁：不联网、不取 token、不上传
#   .\tools\publish.ps1                         # 推送本地 HEAD（提交信息取 HEAD）
#   .\tools\publish.ps1 -Message "补发：..."     # 覆盖提交信息
#   .\tools\publish.ps1 -Branch main -Owner TXF182 -Repo MapleBirchCE
#
# Release 不在这里做：先 tools/pack.ps1 打包，再 node tools/release.js 发 Release。

[CmdletBinding()]
param(
    [string]$Owner = 'TXF182',
    [string]$Repo = 'MapleBirchCE',
    [string]$Branch = 'main',
    [string]$Root,
    [string]$Message,
    [switch]$DryRun,
    [switch]$SkipGuard
)

$ErrorActionPreference = 'Stop'
if (-not $Root) { $Root = Split-Path -Parent $PSScriptRoot }
$Root = (Resolve-Path -LiteralPath $Root).Path

$ApiBase = 'https://api.github.com'
$GitExe = if ($env:GIT_EXE) { $env:GIT_EXE } else { 'git' }
[Console]::OutputEncoding = [Text.Encoding]::UTF8

function Invoke-Git {
    param([string[]]$GitArgs)
    & $GitExe -C $Root @GitArgs
}

function Get-GitText {
    param([string[]]$GitArgs)
    ((Invoke-Git -GitArgs $GitArgs) -join "`n").Trim()
}

function Get-Token {
    if ($env:GITHUB_TOKEN) { return $env:GITHUB_TOKEN.Trim() }
    $inputText = "protocol=https`nhost=github.com`n`n"
    $out = $inputText | & $GitExe credential fill 2>$null
    $line = ($out -split "`n" | Where-Object { $_ -match '^password=' } | Select-Object -First 1)
    if (-not $line) {
        throw '取不到 GitHub 凭据：先往 Windows 凭据管理器存一条 github.com 的 PAT，或设 GITHUB_TOKEN 环境变量'
    }
    return (($line -replace '^password=', '').Trim())
}

# 从 git 对象库取原始字节（不经任何文本编码转换）
function Get-BlobBytes {
    param([string]$Sha)
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $GitExe
    $psi.Arguments = '-C "' + $Root + '" cat-file blob ' + $Sha
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = [System.Diagnostics.Process]::Start($psi)
    $ms = New-Object System.IO.MemoryStream
    $p.StandardOutput.BaseStream.CopyTo($ms)
    $err = $p.StandardError.ReadToEnd()
    $p.WaitForExit()
    if ($p.ExitCode -ne 0) { throw "cat-file 失败 $Sha：$err" }
    return ,$ms.ToArray()
}

function Invoke-GhApi {
    param(
        [string]$Method,
        [string]$UriPath,
        $Body,
        [switch]$Allow404,
        [int]$MaxTry = 3
    )
    for ($i = 1; $i -le $MaxTry; $i++) {
        try {
            $p = @{
                Uri = "$ApiBase$UriPath"
                Method = $Method
                Headers = $script:Headers
                TimeoutSec = 180
            }
            if ($PSBoundParameters.ContainsKey('Body') -and $null -ne $Body) {
                $p.Body = ($Body | ConvertTo-Json -Depth 8 -Compress)
                $p.ContentType = 'application/json; charset=utf-8'
            }
            return Invoke-RestMethod @p
        } catch {
            $status = 0
            if ($_.Exception.Response) { try { $status = [int]$_.Exception.Response.StatusCode } catch { } }
            $detail = $_.ErrorDetails.Message
            if (-not $detail) { $detail = $_.Exception.Message }
            if ($Allow404 -and $status -eq 404) { return $null }
            if (($status -eq 0 -or $status -ge 500) -and $i -lt $MaxTry) {
                Start-Sleep -Seconds ([Math]::Pow(2, $i))
                continue
            }
            throw "API $Method $UriPath 失败（HTTP $status）：$detail"
        }
    }
}

try {
    Write-Host "`n▶ 发布通道：Git Data API（$Owner/$Repo 分支 $Branch）" -ForegroundColor Cyan
    Write-Host "  仓库根目录：$Root"

    # ---------- 1. 本地门禁 ----------
    $unmerged = Get-GitText @('ls-files', '-u')
    if ($unmerged) { throw "index 存在未合并条目（stage≠0），先解决冲突：$unmerged" }

    $headTree = Get-GitText @('rev-parse', 'HEAD^{tree}')
    $indexTree = Get-GitText @('write-tree')
    Write-Host "index 条目 = $((Get-GitText @('ls-files')).Split("`n").Count)"
    Write-Host "HEAD tree  = $headTree"
    Write-Host "index tree = $indexTree / 一致=$($indexTree -eq $headTree)"
    if ($indexTree -ne $headTree) {
        throw 'index 与 HEAD 不一致（有暂存改动）——先 git add && git commit，再推送'
    }

    $dirty = Get-GitText @('status', '--porcelain', '-uno')
    if ($dirty) {
        Write-Host '  注意：工作区有未提交改动，本次只推送 HEAD 已提交内容（不会上传工作区）' -ForegroundColor Yellow
    }

    if (-not $SkipGuard) {
        $guardJs = Join-Path $Root 'tools\lib\guard.js'
        if (Test-Path -LiteralPath $guardJs) {
            if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
                throw '版本双源门禁需要 node，但 PATH 中找不到 node（确需跳过请加 -SkipGuard）'
            }
            Push-Location -LiteralPath $Root
            try {
                & node -e "require('./tools/lib/guard').ensureVersionSources(process.cwd(),{requireReadme:false})"
                if ($LASTEXITCODE -ne 0) {
                    throw '版本双源门禁未通过（boot.json / 01-core.js 缺失、不一致，或工作区与 HEAD 不符）'
                }
            } finally { Pop-Location }
            Write-Host '  版本双源门禁：通过'
        }
    }

    # ---------- 2. 读 HEAD 树（mode + blob sha + path） ----------
    $raw = (Invoke-Git -GitArgs @('-c', 'core.quotepath=false', 'ls-tree', '-r', 'HEAD')) -join "`n"
    $entries = @()
    foreach ($line in ($raw -split "`n")) {
        $l = $line.TrimEnd("`r")
        if (-not $l) { continue }
        if ($l -notmatch '^(\d{6}) (\w+) ([0-9a-f]{40})\t(.+)$') { throw "ls-tree 行无法解析：$l" }
        $entries += [pscustomobject]@{
            Mode = $Matches[1]
            Type = $Matches[2]
            Sha = $Matches[3]
            Path = $Matches[4]
        }
    }
    if ($entries.Count -eq 0) { throw 'HEAD 树为空，没有可推送的文件' }
    Write-Host "  HEAD 条目 = $($entries.Count)"

    if ($DryRun) {
        Write-Host "`n[DryRun] 本地门禁通过：index == HEAD，可安全推送（未联网、未取 token、未上传）" -ForegroundColor Green
        Write-Host 'DONE_DRY'
        exit 0
    }

    # ---------- 3. 远端 HEAD 与已有 blob ----------
    $token = Get-Token
    $script:Headers = @{
        Authorization = "Bearer $token"
        Accept = 'application/vnd.github+json'
        'X-GitHub-Api-Version' = '2022-11-28'
        'User-Agent' = 'MapleBirchCE-publish-ps'
    }
    Write-Host '  token 获取成功'

    $ref = Invoke-GhApi -Method GET -UriPath "/repos/$Owner/$Repo/git/refs/heads/$Branch" -Allow404
    $parentSha = if ($ref) { $ref.object.sha } else { $null }
    $existing = @{}
    if ($parentSha) {
        Write-Host "  远端 HEAD = $parentSha"
        $parentCommit = Invoke-GhApi -Method GET -UriPath "/repos/$Owner/$Repo/git/commits/$parentSha"
        $parentTree = Invoke-GhApi -Method GET -UriPath "/repos/$Owner/$Repo/git/trees/$($parentCommit.tree.sha)?recursive=1"
        if ($parentTree.truncated) {
            Write-Host '  远端 tree 列表被截断 → 全量上传' -ForegroundColor Yellow
        } else {
            foreach ($e in $parentTree.tree) { if ($e.type -eq 'blob') { $existing[$e.sha] = $true } }
            Write-Host "  远端 blob = $($existing.Count)"
        }
    } else {
        Write-Host "  远端还没有分支 $Branch，将创建首个提交" -ForegroundColor Yellow
    }

    # ---------- 4. 补传缺失 blob ----------
    $uploaded = 0
    $skipped = 0
    foreach ($e in $entries) {
        if ($e.Type -ne 'blob') { continue }
        if ($parentSha -and $existing.ContainsKey($e.Sha)) { $skipped++; continue }
        $bytes = Get-BlobBytes -Sha $e.Sha
        $b64 = [Convert]::ToBase64String($bytes)
        $blob = Invoke-GhApi -Method POST -UriPath "/repos/$Owner/$Repo/git/blobs" -Body @{ content = $b64; encoding = 'base64' }
        if ($blob.sha -ne $e.Sha) {
            throw "blob sha 不一致：$($e.Path) 本地 $($e.Sha) 远端 $($blob.sha)"
        }
        $uploaded++
        if ($uploaded % 20 -eq 0) { Write-Host "  blob 上传 $uploaded" }
    }
    Write-Host "  blob 处理完成：复用 $skipped / 上传 $uploaded"

    # ---------- 5. 建树并校验 ----------
    $treeEntries = @()
    foreach ($e in $entries) {
        $treeEntries += @{ path = $e.Path; mode = $e.Mode; type = $e.Type; sha = $e.Sha }
    }
    $tree = Invoke-GhApi -Method POST -UriPath "/repos/$Owner/$Repo/git/trees" -Body @{ tree = $treeEntries }
    Write-Host "  tree = $($tree.sha) / 本地 HEAD tree = $headTree / 一致=$($tree.sha -eq $headTree)"
    if ($tree.sha -ne $headTree) {
        throw "tree sha 不一致：远端 $($tree.sha) ≠ 本地 HEAD tree $headTree（拒绝提交）"
    }

    # ---------- 6. 提交（parent = 远端 HEAD） ----------
    $localMsg = Get-GitText @('log', '-1', '--format=%B', 'HEAD')
    $msg = if ($Message) { $Message.Trim() } else { $localMsg }
    $msg = $msg + "`n`n（通道：Git Data API —— github.com:443 直连失败；内容树 = 本地 HEAD tree，逐 blob sha 校验一致）"
    $commitBody = @{ message = $msg; tree = $tree.sha }
    if ($parentSha) { $commitBody.parents = @($parentSha) }
    $commit = Invoke-GhApi -Method POST -UriPath "/repos/$Owner/$Repo/git/commits" -Body $commitBody
    Write-Host "  commit = $($commit.sha)"

    # ---------- 7. 快进分支（force=false，绝不强推） ----------
    if ($parentSha) {
        $upd = Invoke-GhApi -Method PATCH -UriPath "/repos/$Owner/$Repo/git/refs/heads/$Branch" -Body @{ sha = $commit.sha; force = $false }
    } else {
        $upd = Invoke-GhApi -Method POST -UriPath "/repos/$Owner/$Repo/git/refs" -Body @{ ref = "refs/heads/$Branch"; sha = $commit.sha }
    }
    Write-Host "REF_UPDATED $($upd.object.sha) TREE $($tree.sha)" -ForegroundColor Green
    Write-Host 'DONE_PUSH'
    Write-Host "`n完成。Release：先 tools/pack.ps1，再 node tools/release.js" -ForegroundColor Green
} catch {
    Write-Host "FAIL: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
