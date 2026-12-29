# Changelog

本文件记录这个插件的所有重要变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.4.5] - 2026-12-29

### Changed

- 适配 DSH 0.3.0：`lib/http.js` 的 HTTP 端点不再自己调用 `ctx.connection.admit`，改为在 `ctx.webServer.register` 上声明 `auth: 'required'`，由 WebServer 做 host/origin 围栏和凭据认证，再把已认证的 Peer 交给 handler；handler 只再检查 `peer.principal.kind === 'owner'` 与 CSRF 头。DSH 0.3 起 Connection 把凭据校验移到 `connection.authentication` 子服务，直接调 `admit` 会抛 `cannot get property "connection.authentication" without inject` 导致端点全部 403，所以 `ctx.connection` 的注入也去掉了。
- `engines.dsh` 从 `>=0.2.2-rc.1 <0.2.3-0` 改为 `^0.3.0-rc.4`：支持 0.3.0-rc.4 起的 0.3.x；0.2.2 那一代留在 0.4.4。中英文 README 的兼容性表格、徽章、运行要求、已知限制、路线图和 CI 表同步到新范围，并写清 0.3 的认证变化和不再支持的版本。
- CI 与发版流水线 pin 的 `DSH_VERSION` 从 `0.2.2-rc.5` 提到 `0.3.0-rc.4`。
- 测试跟着新的 Peer 契约调整：`test/http.test.mjs` 与 `test/smoke-host.mjs` 不再 stub `connection.admit`，改为把 WebServer 的 Peer 直接传给 handler，并断言路由带 `auth: 'required'`；`test/e2e-host.mjs` 的匿名请求现在由 WebServer 认证门先行拒绝（纯文本 401），不再断言 JSON 错误包；客户端契约（slot、`inputActions`、`configForms`、`useSessionStatus`）没变，`client.js` 无需改动。

### Tests

- DSH `0.3.0-rc.4`（本机桌面版自带）上真实宿主 e2e 14 项、浏览器 e2e 9 项全部通过；typecheck、108 项单测、宿主 smoke、pack check 通过。

## [0.4.4] - 2026-11-24

### Changed

- 明确标注支持的 DSH 版本范围：`package.json` 的 `engines.dsh` 从 `^0.2.2-rc.1` 改成 `>=0.2.2-rc.1 <0.2.3-0`。上限用 `<0.2.3-0` 而不是 `<0.2.3`，因为 DSH 校验这个范围时开着 `includePrerelease`，写 `<0.2.3` 会把 0.2.3 的预发布版一起放进来。中英 README 新增「兼容性」一节，写清范围含义、声明位置、已回归版本和不在范围内的版本。
- 跟随最新 DSH 发布：CI 与发版流水线里 pinned 的 `DSH_VERSION` 从 `0.2.2-rc.1` 提到 `0.2.2-rc.5`（npm `latest`），并在两处 workflow 注明这个 pin 和 `engines.dsh` 要一起改。
- 中英 README 的版本徽章、运行要求、已知限制和路线图同步到新范围。

### Tests

- 在 `0.2.2-rc.1`、`0.2.2-rc.3`（桌面版自带）、`0.2.2-rc.5` 三个真实运行时上跑了完整回归：宿主 e2e 14 项、浏览器 e2e 9 项全部通过，说明 0.2.2 这一代的 Host 服务（`llm`、`agentDefaultModel`、`sessions`、`webServer`、`connection.admit`）和客户端 slot 契约（`conversation.input.dock`、`settings.general.item`、`inputActions`、`configForms`）没有变化，插件代码无需改动。
- 记录了 0.2.3-alpha.2 的实测结论：`connection.admit` 现在走 `connection.authentication` 子服务，未注入时调用会抛 `cannot get property "connection.authentication" without inject`，插件端点因此全部 403——这就是范围上限卡在 0.2.3 之前的原因，也是将来适配 0.2.3 时的第一处改动点。

## [0.4.3] - 2026-11-14

### Changed

- 重写 README（中英同步）：按标准 README 结构重排，补真实界面截图、`dsh plugin add` 安装命令，以及 `/predict` 和 `/prefs` 的 HTTP 端点表；英文版修掉「其余 8 项配置」等与代码不一致的说法。

### Tests

- 浏览器 e2e 处理启动后延迟挂载的未登录弹窗：静默窗口从 250ms 提到 1 秒，建议条出现后再清一次弹窗并断言界面无模态框，避免首击被遮罩拦截导致 CI 失败。

## [0.4.2] - 2026-11-14

### Changed

- 重新设计插件图标（`icon.svg`）：换成和 `dsh-session-trash` 同一套画法——薄荷渐变圆角底、墨蓝输入条、珊瑚发送点，一条待填入的建议气泡落进输入条；128 画布，按 36px 插件列表尺寸收形，替代原来的蓝色描边输入框。`assets/icon-512.png` 同步按新图标重出。

## [0.4.1] - 2026-11-13

### Changed

- 重写预测提示词（`prompt.txt`）：先把助手最后一条消息归类（提问 / 完成 / 受阻 / 解释），要求建议落到具体的文件、命令、测试、错误或选项上，用用户自己的语气，并给出正反例；「换一条」要求换分支而不是改写措辞。
- 上下文只取**真人** `user`/`assistant` 消息。DSH 把 runtime-context、skill-catalog、time-context 等注入成 `role:user`，以前会挤进最近几轮并挤掉真正的对话；现在按 `source.kind` 过滤。
- 长消息保留头尾而不是只留开头——结论、追问和下一步通常在末尾；末尾没有「已完成的助手回复」时不再请求模型（回合还在跑就不预测）。
- 载荷新增 `task`（首个用户请求作锚点）、`language`（按文字系统检测）、`actions`（上一轮工具调用的名称、简短目标、成功/失败，不含输出）和 `previous`（换一条时已展示的建议，避免重复）。
- 新增 `includeToolActivity` 配置（默认开启）；`maxOutputTokens` 默认从 64 提到 96，避免中文建议在 64 token 处被截断。

### Tests

- 提示词载荷单测覆盖注入上下文过滤、长消息头尾裁剪、语言检测、任务锚点、工具动作清洗/去重；生成器与预测层断言未完成的回合不调用模型、`previous` 只透传给同一条建议的换一条请求。

## [0.4.0] - 2026-11-13

### Added

- 切回会话时的补预测（`view` 模式）：浏览器半在打开 / 切回会话时不再用 `cached`，改为发 `{sessionId, mode:"view"}`；宿主按会话记住上次被询问时的 seq，缓存命中当前 offset 就直接回显，检测到会话在你上次询问之后有了新记录（通常是那一轮在你查看别的会话时跑完）才补生成一条建议（只生成一次）。这次补生成只在有明确结果后才记为已询问：中途被中止（切走或开始打字）或被最小间隔拦下的那次不算，下次切回会重试。没询问过、没变化的会话仍然零模型调用；回合结束时的默认请求、`↻ 换一条`（`refresh`）和只读回放的 `cached` 模式不变。

### Tests

- 宿主单元测试、宿主 smoke、浏览器半 DOM 与 e2e 覆盖 `view`：缓存回显不走模型、有新记录才补一条、没前进不补、没询问过不补；被中止或被最小间隔拦下的补生成不算已询问，下次 `view` 会重试；浏览器 e2e 的挂载断言从 `cached` 改为 `view`。

## [0.3.2] - 2026-11-12

### Changed

- 文档（仅 README，无运行时代码变更）：中英文 README 顶部互加语言切换和仓库 / Issues / CHANGELOG / 许可链接；修正不准确描述——建议长度是提示词要求 ≤100 字符（代码硬上限 200）而不是 120，设置开关写入的是 DSH 的 settings 文档并落到 profile patch、覆盖插件管理器里的基础配置，e2e job 实际运行在 Node 24；架构图按中日韩字符的双列显示宽度重新对齐；用户向章节前置、维护者章节后置；补充运行环境、界面示意、已知限制和 MIT 许可段。

## [0.3.1] - 2026-11-12

### Added

- GitHub Actions CI（`.github/workflows/ci.yml`）：Ubuntu Node 22/24 与 Windows Node 22 上跑 `tsc --checkJs`、单元测试和宿主 smoke test；另有单独的覆盖率门槛（`lib/**`）与打包内容校验。Windows 覆盖是为了证明测试入口不依赖 shell glob。
- 标签触发的发版流水线（`.github/workflows/release.yml`）：推送 `vX.Y.Z` 标签后校验标签与 `package.json` 版本一致、重跑全部检查，再用 npm Trusted Publishing（OIDC，无需 `NPM_TOKEN`）`npm publish --provenance`，最后创建 GitHub Release。
- 工程校验脚本：`scripts/check-release.mjs` 校验 `package.json`、`CHANGELOG.md` 与 git 标签三方一致；`scripts/check-pack.mjs` 校验 npm tarball 的文件清单（运行所需文件都在、测试/CI/开发文件都不在）。
- 宿主侧单元测试：`lib/config.js`、`lib/generate.js`、`lib/http.js`、`lib/predictions.js` 现在有独立的 `node:test` 用例，覆盖率门槛落在 CI 里；`test/run-unit.mjs` 自己枚举测试文件，Windows 与 POSIX shell 行为一致。
- Dependabot：每周检查 npm 依赖与 GitHub Actions 版本；minor/patch 自动开 PR，测试工具链（TypeScript / jsdom / React / `@types/node`）的 major 走手动升级。
- 真实宿主端到端（`test/e2e-host.mjs`）：在临时 `DSH_HOME` 里用生成的 `web` profile `link:` 本仓库、启动真实 `dsh web`，验证插件确实被宿主加载、`/composer-prefill/prefs` 返回配置与 entry id、未打开会话的 predict 不触发模型调用，以及 405/403/400/16 KiB 围栏。
- 浏览器端到端（`test/e2e-browser.mjs`，Playwright + headless Chromium）：在真实 DSH 界面里验证建议条从 `cached` 回放出现、点击填入草稿、清空后本地恢复且不再发请求、`↻` 发 `refresh` 换一条、`✕` 后打字再清空也不回来，以及设置 → 通用开关写穿到真实宿主。
- `test:e2e` / `test:e2e:host` / `test:e2e:browser` 脚本；CI 与 release 流水线各加一个 e2e job（真实 Host 套件 + 浏览器套件），发版前多一道真机闸门。

### Fixed

- 设置 → 通用里的「输入预测」开关在真实 DSH 里其实**没有落盘**：`showPredictions` 没有标记 `volatile`，`@deepseek-ai/dsh-settings` 因此不会为本插件暴露设置命名空间，开关只停留在客户端乐观状态，写入被宿主拒绝。现在该字段改为 `.volatile()`，开关会写进 profile patch，宿主 `/composer-prefill/prefs` 即时反映（由浏览器 e2e 发现并回归）。其余 8 个调优字段仍走插件管理器的普通配置。

### Changed

- `npm test` 改由 `test/run-unit.mjs` 驱动；新增 `typecheck`、`test:coverage`、`pack:check`、`release:check`、`verify` 脚本，`prepublishOnly` 会在本地发布前跑完整 `verify`。
- 宿主代码（`index.js` + `lib/**`）纳入 `tsc --checkJs`：新增 `tsconfig.json` 与 `types/dsh-context.d.ts`，JSDoc 类型与 DSH 服务契约对齐。浏览器半 `client.js` 不在检查范围内。
- `.gitignore` 补齐覆盖率、tarball、临时目录与本地 DSH 数据。
- 支持基线收紧到 **Node 22.13+**（原 `>=20`）：Node 20 已 EOL，pnpm 11 在 Node < 22.13 上无法运行，DSH 运行时本身是 Node 24；`engines.node`、CI 矩阵（Ubuntu 22/24 + Windows 22）与 `@types/node` 同步调整。
- README 中英文补上 CI 徽章、工程基线、发版流程与新的开发命令。

## [0.3.0] - 2026-11-12

### Added

- **`↻ 换一条`** on the suggestion row. A reroll skips the Host cache and the
  minimum interval, supersedes any generation already running for the session,
  and replaces the cached entry. The row shows `换一条中…` while the request is
  in flight, and an empty result keeps the current suggestion instead of
  blanking the row.
- **Settings → General switch.** A "输入预测 / Composer predictions" row mirrors
  and writes `showPredictions`. It reads the effective value and the Loader
  entry id from a new `POST /composer-prefill/prefs` endpoint, then writes
  through DSH's shared `configForms` document — the same one the Plugin
  Manager's form edits — so the choice persists in the profile.
- **Attempt-aware rerolls.** The Host counts how many times a suggestion was
  requested for one turn and sends `attempt` with the conversation payload.
  From attempt 2 the model is asked for a different angle rather than the same
  obvious message; the counter resets with each new turn.

### Changed

- The HTTP surface is split into two exact routes: `/composer-prefill/predict`
  and `/composer-prefill/prefs`.
- Accepting is disabled while a reroll is in flight, so the stale text cannot
  be inserted by a stray Tab.

### Tests

- Host smoke test covers refresh (cache bypass, interval bypass, cache
  replacement), prefs (switch value, entry id, missing entry id), attempt
  counting and both endpoints' guards.
- Browser-half DOM test covers the reroll progress state, the empty-reroll
  fallback and the settings row's read/write path.

## [0.2.0] - 2026-11-12

### Added

- Real prediction generation: one bounded `ctx.llm` call on the session's own
  route, context taken from `session.deriveMessages()` (last N turns, plain
  text only), sanitized to one line, never written to the session log.
- Per-`(session, log offset)` LRU cache, request coalescing and a minimum
  interval between generations.
- `mode: "cached"` replay: re-opening a session shows the suggestion again
  without any model call.
- Clearing the composer restores the last suggestion locally, without a
  request.
- `prompt.txt`: the system prompt is re-read when its mtime changes, so tuning
  it never needs a restart.

### Fixed

- The prepared LLM call no longer rejects its own dispatch: every request
  control is chosen in `prepareCall`, and `stream()` receives only the
  non-config fields.
- `max-tokens` finishes still yield their first line instead of being dropped;
  `timeoutMs` raised to 8s and `maxOutputTokens` to 64.

## [0.1.0] - 2026-11-12

### Added

- Bundle skeleton: Host row with a schemastery `Config`, Client module that
  registers a suggestion row in `conversation.input.dock`.
- Borderless suggestion strip matched to the composer's own material, typography
  and text inset.
- Guarded `Tab` accept (bubble phase, `[data-composer-card]`, IME and
  `defaultPrevented` checks), click-to-accept through `inputActions` with a
  `draftRev` CAS, `Esc`/`✕` dismissal.

[Unreleased]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.5...HEAD
[0.4.5]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.4...v0.4.5
[0.4.4]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.3...v0.4.4
[0.4.3]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/wangxiaocuo/dsh-composer-prefill/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/wangxiaocuo/dsh-composer-prefill/releases/tag/v0.3.0

<!-- v0.1.0 and v0.2.0 predate the repository's first tag and have no link targets. -->
