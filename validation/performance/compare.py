"""Write paired diagnostics for the successful, exclusive before/after session."""
import json
from pathlib import Path
from statistics import median

def comparison(folder):
    report=json.loads((folder/'summary.json').read_text())
    rows={(g['source'],g['workouts']):g for g in report['groups']}
    pairing={(x['stage'],x['workouts']):x for x in report['pairedDiagnostics']}
    stages=[('cold','首次启动'),('warm','热启动'),('offline','缓存离线启动'),('delayed','HTML 延迟 1500 ms'),('complete','完成组至反馈帧'),('write','完成组至本地主存储返回')]
    lines=['# 修复前后性能核验','',f"共完成 {report['successes']}/{report['planned']} 次测量。原始 #14 和修复后的候选使用相同的三个历史夹具。下表单位为毫秒。每行的两列变动均是组间相减；配对差则是同一轮中修复版减去原版之后再取中位数。", '', '| 历史训练次数 | 阶段 | 原版中位数 / p95 | 修复后中位数 / p95 | 中位数差 | p95 差 | 配对差中位数 | 修复后较慢轮次 |','| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |']
    for n in (40,500,1000):
        for key,title in stages:
            before, after=(rows[(src,n)]['metrics'][key] for src in ('before','fixed'))
            if not before['n'] or not after['n']: continue
            pair=pairing[(key,n)]
            lines.append(f"| {n} | {title} | {before['median']:.1f} / {before['p95']:.1f} | {after['median']:.1f} / {after['p95']:.1f} | {after['median']-before['median']:+.1f} | {after['p95']-before['p95']:+.1f} | {pair['medianPairedDeltaMs']:+.1f} | {pair['slowerPairedRounds']}/{pair['n']} |")
    lines.extend(['','同一组每个条件最多 20 个样本。p95 取最近秩，20 次时是排序后的第 19 次。单个尾部时间变动需要结合配对轮次，并通过更多独立运行确认。时间由 Chromium 在 Linux 主机上测量，不代表实体 iPhone 的系统调度或闪存持久化。'])
    (folder/'comparison.zh.md').write_text('\n'.join(lines)+'\n')

if __name__=='__main__':
    comparison(Path(__file__).resolve().parent)
