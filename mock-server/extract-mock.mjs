/* 从原型页 dsh_v2_cicd.html 中抽出内置样例数据，落成 mock-server/data/*.json
 * 目的：让「页内回落样例」与「mock-server 返回值」共用同一份数据，避免两处漂移。
 * 用法：node mock-server/extract-mock.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, '..', 'dsh_v2_cicd.html');
const outDir = path.join(here, 'data');
const src = fs.readFileSync(htmlPath, 'utf8');

/* 取 const NAME = [ ... ]; 形式的花括号 / 方括号字面量 */
function sliceLiteral(name) {
  const at = src.indexOf('const ' + name + ' = ');
  if (at < 0) throw new Error('未找到常量 ' + name);
  const start = src.indexOf('[', at);
  let depth = 0, i = start, inStr = null;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (inStr) { if (ch === '\\') { i++; continue; } if (ch === inStr) inStr = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  return src.slice(start, i);
}

/* 取 state 对象里的某个字段字面量 */
function sliceStateField(name) {
  const at = src.indexOf('\n    ' + name + ': ');
  if (at < 0) throw new Error('未找到 state 字段 ' + name);
  let start = at + ('\n    ' + name + ': ').length;
  while (src[start] === ' ') start++;
  const open = src[start];
  let depth = 0, i = start, inStr = null;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (inStr) { if (ch === '\\') { i++; continue; } if (ch === inStr) inStr = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') { depth--; if (depth === 0) { i++; break; } }
  }
  return src.slice(start, i);
}

const ev = lit => Function('return (' + lit + ')')();

const data = {
  parentEnvs: ev(sliceLiteral('CICD_PARENT_ENVS')),
  systems: ev(sliceLiteral('CICD_SYSTEMS')),
  subsystems: ev(sliceLiteral('CICD_SUBSYSTEMS')),
  deployGroups: ev(sliceStateField('cdDeployGroups')),
  deployRequests: ev(sliceStateField('cdDeployRequests')),
  serverLogGroups: ev(sliceStateField('cdServerLogGroups')),
  pipelineNodes: ev(sliceStateField('cdPipelineNodes'))
};

fs.mkdirSync(outDir, { recursive: true });
for (const [k, v] of Object.entries(data)) {
  const file = path.join(outDir, k + '.json');
  fs.writeFileSync(file, JSON.stringify(v, null, 2) + '\n');
  console.log('写入 ' + path.relative(process.cwd(), file) + ' (' + Array.isArray(v) ? v.length : Object.keys(v).length + ' 项' + ')');
}
