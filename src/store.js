'use strict';

/**
 * 计数存储：按「日期分桶」记数，每天零点归零不需要额外清理逻辑。
 * 数据文件：<userData>/counts.json
 * 结构：{ "records": { "2026-12-04": 1288, "2026-12-03": 8412 } }
 */

const fs = require('fs');
const path = require('path');
const { DEFAULT_SKIN, SKIN_MAP } = require('./skins');

let file = null;
let data = { records: {}, settings: { skin: DEFAULT_SKIN } };

const pad = (n) => String(n).padStart(2, '0');

/** 本地日期键：YYYY-MM-DD */
function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function init(userDataDir) {
  file = path.join(userDataDir, 'counts.json');
  load();
}

function load() {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      data.records = parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
      data.settings = Object.assign({ skin: DEFAULT_SKIN }, parsed.settings || {});
      if (!SKIN_MAP[data.settings.skin]) data.settings.skin = DEFAULT_SKIN;
    }
  } catch {
    data = { records: {}, settings: { skin: DEFAULT_SKIN } }; // 首次启动或文件损坏，从空开始
  }
}

function save() {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file); // 原子写入，避免半截文件
  } catch (err) {
    console.error('[store] save failed:', err);
  }
}

/** 今日计数 */
function today() {
  return data.records[dayKey()] || 0;
}

/** +1，返回今日最新值 */
function inc() {
  const k = dayKey();
  data.records[k] = (data.records[k] || 0) + 1;
  save();
  return data.records[k];
}

/** 最近 n 天（含今天），按日期倒序 */
function history(n = 7) {
  return Object.entries(data.records)
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .slice(0, n)
    .map(([day, count]) => ({ day, count }));
}

/** 历史累计 */
function total() {
  return Object.values(data.records).reduce((s, v) => s + v, 0);
}

/** 手动把今天清零（右键菜单用） */
function resetToday() {
  data.records[dayKey()] = 0;
  save();
}

/** 当前皮肤 id */
function getSkin() {
  return data.settings.skin || DEFAULT_SKIN;
}

/** 切换皮肤（非法 id 忽略），返回最终生效的 id */
function setSkin(id) {
  if (!SKIN_MAP[id]) return getSkin();
  data.settings.skin = id;
  save();
  return id;
}

/** 供渲染进程使用的一份快照 */
function snapshot() {
  return {
    day: dayKey(),
    today: today(),
    total: total(),
    history: history(7),
    skin: getSkin()
  };
}

module.exports = { init, dayKey, today, inc, history, total, resetToday, snapshot, getSkin, setSkin };
