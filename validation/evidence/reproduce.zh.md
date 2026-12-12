# 验收复现

| 输入 | 固定版本 |
| --- | --- |
| 生产 main 源码 | `5a74ec0be53230a6956be08f96f083ebb4036be3` |
| 发布阻断修复前 PR #14 | `0f90445055b01433bd0fb100fed25f5863e0487b` |
| 最终候选 | `69c29e7b76f53762a2181df99f15268dea65ca7f` |
| GitHub Actions 验收工具 | `688ad37d5ab31d42ada967668668326c94e91af2` |

## 正确性

最终托管工作流从锁文件安装依赖，在独立目录检出指定产品版本。TypeScript、单元测试、生产构建与浏览器分片均要求命令正常退出。浏览器测试前构建相同候选，单测启用了与 main 相同的零执行防护。未分片发现清单与所有分片的用例 ID、项目名、次数和结果须一致。 [固定工作流](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/.github/workflows/release-validation.yml) · [托管核对器](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/validation/reconcile.py)

具备 Node 24、Chromium 和 Playwright 系统依赖的独立检出目录可复跑下列命令。使用系统 Chromium 时可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定其绝对路径。测试使用合成档案。

```bash
npm ci
npm run typecheck
NODE_OPTIONS='--test-reporter=spec --test-reporter-destination=stdout --test-reporter=./scripts/require-executed-tests.mjs --test-reporter-destination=stderr' npm test
npm run build
npm run test:web -- --retries=0
```

[523 个浏览器场景逐项结果](measurements/browser-cases.jsonl) · [七项独立重复和单元测试计数](tests.json) · [存储容量失败观测](measurements/quota.jsonl) · [大备份内存观测](measurements/import-2000.json) · [阻断修复涉及的产品文件](measurements/changed-files.tsv)

28 种嵌套集合和导入批次另通过正常写入接口运行 84 个上下界检查。每次使用独立存储，再创建新客户端读取。 [结果](measurements/member-limits.jsonl) · [脚本](replay-member-limits.mjs)

```bash
node --experimental-strip-types qa/validation/evidence/replay-member-limits.mjs product evidence/performance/fixtures
```

## 性能

每个配对在同一主机、同一浏览器进程中轮换先后顺序，用独立源隔离两个构建。三种合成数据分别含 40、500、1,000 次历史训练和一个活动会话，页面开测前比较完整存储字节的 SHA‑256，结束时核对唯一完成组、ID、重量、次数及历史条数。没有采样剔除或自动重试。托管复测使用 Chrome 158，原审计环境复测使用 Chromium 151。配对以外的绝对值分开报告。 [夹具生成器](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/validation/performance/fixtures.mjs) · [固定哈希](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/validation/performance/reference-fixtures.json)

使用并列的 `qa/`、`product/`、`baseline/` 独立检出目录，在公共父目录调用固定的性能脚本。先在 `product/` 执行 `npm ci`，并将 `CHROMIUM` 设为本机 Chromium 可执行文件。每组对照分别使用新的结果目录和专用 runner。脚本生成夹具、比对哈希、构建两个版本、运行 20 轮并核对 120 个样本。 [性能运行脚本](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/validation/performance/run-ci.sh) · [测量定义](https://github.com/96gb7p6wfp-a11y/gym/blob/688ad37d5ab31d42ada967668668326c94e91af2/validation/performance/bench.mjs)

```bash
bash qa/validation/performance/run-ci.sh
```

持久保存的压缩样本使用 JSON Lines，每行记录一次浏览器上下文。每种规模和构建分别取 20 个样本，p95 为第 19 个有序值。 [托管生产对照样本](measurements/benchmark-main-samples.jsonl.gz) · [托管原 PR 对照样本](measurements/benchmark-pr14-samples.jsonl.gz) · [原环境对照样本](measurements/original-environment-samples.jsonl.gz)

## 兼容性与回滚

降级演练在进程内的独立存储副本中执行。给定旧 main 检出路径、最终候选检出路径和已生成的夹具目录后，脚本用旧版客户端核对旧版视图、候选保存的历史及备份恢复结果。适用范围是本次实际测试的三个夹具。 [降级演练脚本](replay-rollback.mjs) · [逐规模结果](measurements/rollback.jsonl)

```bash
node --experimental-strip-types qa/validation/evidence/replay-rollback.mjs baseline product evidence/performance/fixtures
```

上述降级命令应在 baseline 为生产 main 的对照目录运行。手机空间、WebKit 的内存回收和原生分享机制仍按实机清单验收。 [发布及恢复步骤](RELEASE.zh.md)
