# 本地 AI 工作流（DoL / MapleBirchCE）

> 目的：把 XERJ、web2md 和豆包本地技能接进 CE 的真实开发闭环——改码前摸影响、适配前查声明、写文档前抓一手来源、交付前留证据。
> 原则：**工具只负责检索/抓取，结论必须回源码、测试或原始文档核对**。本文不替代 `AGENTS.md`、`dol-mce-dev`、`run_all.ps1`。

## 1. 入口

| 需要什么 | 本地入口 | 说明 |
|---|---|---|
| 查 CE 源码 / 测试 / 工具 / 文档 | `tools\ai_search.ps1` | XERJ 本地索引；前缀 `mbce-*` |
| 查 DoL 游戏 passage / tools / docs / learnings | `tools\ai_search.ps1 -Prefix dol-*` | `dol-game` 是游戏本体抽出的 161 份 passage 文本 |
| 抓网页 / PDF / Office 一手资料 | `tools\web_research.ps1` | 静态优先；`-Js` 用本机 Edge；无 API key |
| 看本地栈健康 | `ai-status` | XERJ HTTP、web2md、Python 库、已删运行时 |
| 需要完整工作流/技能路由 | `C:\Users\27352\Doubao\skills\dol-ai-workflow\SKILL.md` | 需求澄清 → 规格 → 实现 → TDD → 审查 → 交接 |

## 2. 接入开发闭环

1. **改码前**：`tools\snap.ps1` 存基线；用 `tools\ai_search.ps1` 查符号、适配器键、测试断言、相关文档。先查 `mbce-src`，再查 `mbce-tests` / `mbce-tools`；跨端行为查 `dol-game`。
2. **需求不清**：走 `grilling`；落规格走 `to-spec`；工作量大到一轮放不下走 `wayfinder`。
3. **实现**：走 `implement` + `tdd`，只改 `javascript\src\*.js`。
4. **审查**：走 `code-review`；涉及输入/密钥/文件/API 时加读 `dol-ai-workflow\references\ecc\security-review\SKILL.md`。
5. **验证/打包/实测**：仍以 `dol-mce-dev` 为准：`tools\run_all.ps1` → `tools\pack.ps1` → `real_smoke.ps1` / IDB 对账。
6. **适配第三方模组**：先按 `dol-mce-adapt` 跑 `check_mod_updates` / `audit_adapters` / `resolve_missing`；用 `ai_search.ps1` 查现有声明和测试，不凭记忆补键。
7. **知识沉淀**：可复用模式进 `.learnings\LEARNINGS.md`；缺陷进 `.learnings\ERRORS.md`（先读 §0）；改完跑对应校验。

## 3. 索引与查询

```powershell
# 符号定义
.\tools\ai_search.ps1 -Mode def -Query mbCEUndoOne -Prefix mbce-src

# 跨文件检索
.\tools\ai_search.ps1 -Query "mbCEUndoOne onPassageOverride" -Prefix mbce-src -Limit 8 -Full 1200

# 查测试/工具/文档
.\tools\ai_search.ps1 -Query "real_smoke baseline" -Prefix mbce-tools

# 查游戏 passage
.\tools\ai_search.ps1 -Query "Street Bully Paint" -Prefix dol-game

# 重建索引
& 'C:\Users\27352\Doubao\skills\dol-ai-workflow\scripts\index-dol.ps1' -Scope mbce
& 'C:\Users\27352\Doubao\skills\dol-ai-workflow\scripts\index-dol.ps1' -Scope dol
```

| 前缀 | 内容 |
|---|---|
| `mbce-src` | `javascript\src` |
| `mbce-tests` | `tests` |
| `mbce-tools` | `tools`，排除 `_modcache`、`_archive_releases` |
| `mbce-docs` | `docs` |
| `dol-game` | `game-index\game-part*.txt`：16,088 个 passage 按每 100 个抽成文本，共 161 份 |
| `dol-game-aux` | `game` 其余小文件（排除主 HTML、图片、zip/modpack） |
| `dol-tools` / `dol-docs` / `dol-learnings` | 消费端工具 / 文档 / 知识台账 |

边界：XERJ 当前是 **lexical** 检索（Query-1 语义模型未安装）；命中是线索，不是结论。`dol-game` 的路径是 `game-part*.txt`，行号是分片内行号，回查以 passage 名和原文为准。

## 4. 一手资料

```powershell
.\tools\web_research.ps1 "https://example.com"
.\tools\web_research.ps1 "https://example.com" -Js
.\tools\web_research.ps1 "C:\path\doc.pdf" -Out "C:\Users\27352\ai-tools\research\doc.md"
```

- DoL Wiki 有 Cloudflare 年龄门，静态请求可能 403；`-Js` 走本机 Edge，只抓技术页并遵守站点条款。
- `web2md` 是单页/单文件 scrape，不是 Firecrawl 的批量 crawl / 搜索 / 代理池。
- 公开 GitHub 可无认证读取；push / Release 仍需要 PAT，且只在用户当轮明确说“发布”时执行。

## 5. 矩阵与知识同步

| 改动 | 必须同步 |
|---|---|
| 新增/修改 `tools\*.js|ps1|py` | `node tools\gen_arch_data.js` → `node tools\gen_arch_html.js --out <html>`；工具矩阵自动收录 |
| 新增/修改技能 `SKILL.md` | 同上；技能索引自动收录 |
| 适配器声明变化 | `gen_adapter_matrix.js` → `gen_key_registry.js` → `gen_cheat_matrix.js` → `gen_arch_data.js` |
| 可复用经验 | `.learnings\LEARNINGS.md` 正文 + `python .learnings\build_index.py`，再 `--check` |
| 缺陷/机制坑 | `.learnings\ERRORS.md` §0 格式 + `node .learnings\check_errors.js` |

## 6. 验收

```powershell
.\tools\ai_search.ps1 -Mode def -Query mbCEUndoOne -Prefix mbce-src
# 期望：08c-undo-center-handlers.js:270

.\tools\ai_search.ps1 -Query "Street Bully Paint" -Prefix dol-game -Limit 3
# 期望：game-part151.txt 附近的 passage

.\tools\web_research.ps1 "https://example.com" -Stdout
# 期望：退出码 0，输出 Markdown 正文
```

`tools\ai_search.ps1` 和 `tools\web_research.ps1` 只负责入口与参数校验；真正的索引/抓取逻辑在 `C:\Users\27352\ai-tools`，升级或排障先跑 `ai-status`。

## 7. 与正式门禁的关系

- 本文和两个 wrapper **不是** `run_all.ps1` 的一部分，不改变任何门禁阈值、断言条数或 fail-closed 语义。
- 发布、升版、清理用户文件仍按 `dol-mce-dev` 的硬约束执行；本工作流只增加“查得到、抓得到、留得下”的能力。
- 技能文件不在 git 仓库；改 `dol-*` 技能前按 `DoL-Project\AGENTS.md` §2 备份到 `%TEMP%` 并留 diff。

## 8. 跨环境同步（Windows 开发机 ↔ 云主机）

- Git 真源是 GitHub `main`；云主机同步先 `git fetch origin main`，用 `git diff HEAD` / `git show origin/main:<file>` 核对未提交改动是否已被远端包含，确认后再 `git reset --hard origin/main`，不要对未核对的工作区直接硬重置。
- 仓库内代码与文档走 git；`.codegraph/arch-data.json`（以及旧 `.codegraph/codegraph.db`）被 `.gitignore` 忽略，属于各机器本地文件，同步后各机各自跑 `node tools/gen_arch_data.js` 重建图谱。
- Windows `C:\Users\27352\Doubao\skills` 是技能源目录，不随仓库同步；`gen_arch_data.js` 默认读取该目录，也可用 `MCE_SKILLS_DIR` 覆盖。云主机没有该目录时，按云主机实际技能根生成或保留本地图谱，不回写仓库。
- 若 Windows 上 `api.github.com` 被 hosts 指到旧 IP，API 会返回 301/404；先核对公共 DNS，再用临时解析（curl `--resolve` 或本地 fetch 预加载）完成 push/release，不改系统 hosts；发布仍按 `dol-mce-dev` 第 7 节回读资产 SHA。
