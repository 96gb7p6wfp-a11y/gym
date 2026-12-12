# 关键使用路径的实际执行记录

以下用例均来自最终候选 `69c29e7` 的完整测试。每项只有一次执行。不同路径可以共享用例，另行运行的 70 次重复不计入 523 项。文中列出场景源代码，可在机器记录中按相同标题或用例 ID 找到对应分片。

[全部 523 个场景](measurements/browser-cases.jsonl) · [各分片及七项专项重复次数](tests.json)

## 开始、续训、完成与历史

卧推 60 kg × 8；第二组手调为 62.5 kg × 7。完成、撤销、再完成，跨柏林午夜恢复并核对最终历史和原模板。

- 4/4 通过。 [native-workout.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/native-workout.web.spec.ts)
- 7/7 通过。 [trust-workout-lifecycle.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/trust-workout-lifecycle.web.spec.ts)

## 自动带入与手动输入

按器械查找上次工作组，同场前一组可带入。覆盖徒手、单侧和无历史情形，并在 Focus 和 Quick Log 中核对手改数值。

- 2/2 通过。 [trust-prefill.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/trust-prefill.web.spec.ts)
- 1/1 通过。 [coach-logging.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/coach-logging.web.spec.ts)

## 快速点按与保存失败

触屏、鼠标、指针和键盘重复十次只完成目标组。写入失败时保留输入；完成、撤销和休息计时只在主库写入成功后更新。

- 6/6 通过。 [v16-completion.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/v16-completion.web.spec.ts)
- 5/5 通过。 [v16-all-sets.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/v16-all-sets.web.spec.ts)
- 4/4 通过。 [native-completion-durability.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/native-completion-durability.web.spec.ts)

## 退出、中断与多窗口

关闭标签或刷新时核对活动训练、计时截止点和撤销目标。其他窗口已完成、撤销或恢复备份时，无权覆盖更新后的记录。

- 7/7 通过。 [workout-continuity.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/workout-continuity.web.spec.ts)
- 8/8 通过。 [v14-backup.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/v14-backup.web.spec.ts)

## 离线与应用更新

已安装的壳可在文档网络悬挂时启动；断网可完成训练。新 Service Worker 安装失败、正在训练或尚有未保存设置时保留当前状态。

- 3/3 通过。 [native-offline.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/native-offline.web.spec.ts)
- 6/6 通过。 [pwa-update.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/pwa-update.web.spec.ts)

## 剂量与医疗设置

已选剂量从预览到持久化核对动作和每个处方字段；另测恢复选择、显式恢复原剂量、受限冲击以及排球赛前热身。

- 5/5 通过。 [pre-workout-dose.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/pre-workout-dose.web.spec.ts)
- 10/10 通过。 [pre-workout-choice.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/pre-workout-choice.web.spec.ts)
- 7/7 通过。 [pre-workout-premium.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/pre-workout-premium.web.spec.ts)
- 3/3 通过。 [v9-primer-guidance.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/v9-primer-guidance.web.spec.ts)

## 触屏与辅助输入

在小屏测量触控区域，滚动长列表并选择远端动作，确认外接键盘焦点和原生滚动行为。

- 7/7 通过。 [jump-measurement.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/jump-measurement.web.spec.ts)
- 4/4 通过。 [select-scroll.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/select-scroll.web.spec.ts)
- 5/5 通过。 [focus-shell.web.spec.ts](https://github.com/96gb7p6wfp-a11y/gym/blob/69c29e7b76f53762a2181df99f15268dea65ca7f/tests/focus-shell.web.spec.ts)

测试后端与浏览器使用合成档案。手机视口、真实浏览器触控事件、关闭标签及离线重开已覆盖。系统终止整个 iOS 进程、WebKit 在存储压力下的行为、系统文件分享、VoiceOver 和锁屏音效需真机验收。
