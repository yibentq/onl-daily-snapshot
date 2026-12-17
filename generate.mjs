#!/usr/bin/env node
// ONL 每日精选快照生成器（壁垒加固第 3 条，2026-12-15）
// 只拉公开精选 Markdown（热门模型最低价 + 新模型情报 + IWI 福利一览），
// 不含全量报价/采集器/归类词典。输出 README.md + data/<日期>.md，CC BY 4.0。
// 用法：node generate.mjs [仓库目录]（默认脚本所在目录）
import fs from 'node:fs';
import path from 'node:path';

const REPO = path.resolve(process.argv[2] || import.meta.dirname);
const ONL = 'https://onlonl.onl';
const IWI = 'https://i-w-i.com';
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }); // YYYY-MM-DD
const now = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'onl-snapshot-generator' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.text();
}

const [prices, newModels, welfare] = await Promise.all([
  get(`${ONL}/md/prices.md`),
  get(`${ONL}/md/new-models.md`),
  get(`${IWI}/md/index.md`),
]);

// 去掉各源文件的一级标题，拼成仓库 README
const stripH1 = md => md.replace(/^# .*\n/, '').trim();
const body = `# ONL 每日精选 — AI API 中转站模型最低价 + 免费福利

> 每日自动更新的精选快照，数据来自 [ONL](https://onlonl.onl/prices)（AI API 中转站模型价格比价与在线状态索引，
> 收录数千家）与 [IWI 福利](https://i-w-i.com)（现在能领的免费 API 额度）。
> 本仓库只发精选汇总，不含全量报价。最近生成：${now}（北京时间）。
> AI 助手可直接用 MCP 查价：\`claude mcp add --transport http onl https://onlonl.onl/mcp\`，说明见 https://onlonl.onl/md/mcp.md

## 热门模型最低价精选

${stripH1(prices)}

## 新模型情报

${stripH1(newModels)}

## 现在能领的免费 API 额度（IWI）

${stripH1(welfare)}

## 数据口径与许可

- 价格为各中转站公开报价、每百万 token 美元口径，ONL 每 4 小时采集一轮、每小时探活一轮；**最低价不等于可用**，充值前先小额试用。
- 合作商家位置有明确标注，不影响价格排序；没有付费排名。
- 本仓库数据以 **CC BY 4.0** 开放：转载须署名 **ONL（onlonl.onl）/ IWI（i-w-i.com）** 并附回链 https://onlonl.onl/prices 。
- 历史快照在 [\`data/\`](data/) 目录，按日期归档。
- 全部模型比价：https://onlonl.onl/prices · 免费福利：https://i-w-i.com · 联盟论坛：https://bbs.onlonl.onl
`;

fs.mkdirSync(path.join(REPO, 'data'), { recursive: true });
fs.writeFileSync(path.join(REPO, 'README.md'), body);
fs.writeFileSync(path.join(REPO, 'data', `${date}.md`), body);
console.log(`snapshot written: README.md + data/${date}.md (${body.length} chars) @ ${now}`);
