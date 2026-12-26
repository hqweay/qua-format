/** 排版规则单测：规则住在 src/format.js 与 src/standard-names.js。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatUtil } from '../src/format.js'

const fmt = (s) => formatUtil.formatContent(formatUtil.cleanSpacesBetweenChineseCharacters(s))

test('标点与全半角：中文语境的逗号句号感叹号和引号转成中文标点', () => {
  assert.equal(fmt('你好,世界!'), '你好，世界！')
  assert.equal(fmt('等等...'), '等等……')
  assert.equal(fmt('"你好"'), '「你好」')
})

test('中英文、数字之间补空格，多余空格收紧', () => {
  assert.equal(fmt('你好world'), '你好 world')
  assert.equal(fmt('hello你好'), 'hello 你好')
  assert.equal(fmt('中文  English'), '中文 English')
  assert.equal(fmt('ＡＢＣ１２３'), 'ABC123')
  assert.equal(fmt('行末空格   '), '行末空格')
})

test('括号与中文并列用全角，英文语境保持半角', () => {
  assert.equal(fmt('这是(我的 milk) 和 (my 我的)'), '这是（我的 milk）和（my 我的）')
  assert.equal(fmt('（hello）'), '(hello)')
})

test('标准名大小写归一；日期与连字符空格收紧', () => {
  assert.equal(fmt('macos app 和 ios'), 'MacOS App 和 iOS')
  assert.equal(fmt('2020 - 04 - 20 是 日期'), '2020-04-20 是日期')
})

test('ascii 角引号不误插多余的 f', () => {
  assert.equal(fmt('word 『 word'), 'word ‘word')
  assert.ok(!fmt('a 『 b').includes('f'))
})

test('连续中文之间的空格删掉；制表符/多空格合并', () => {
  assert.equal(formatUtil.cleanSpacesBetweenChineseCharacters('中 文\t字 abc'), '中文字 abc')
  assert.equal(formatUtil.cleanSpacesBetweenChineseCharacters('a   b'), 'a b')
})

test('代码围栏内的行不动，围栏外的照常排', () => {
  const src = '```\n你好,world\n```\n你好,world'
  const out = formatUtil.formatContent(src)
  assert.ok(out.includes('```\n你好,world\n```'))
  assert.ok(out.endsWith('你好，world'))
})

test('幂等：排过再排不再变', () => {
  for (const s of ['你好,世界!', '你好world', '中文  English', '这是(我的 milk)', '"你好"', 'macos app']) {
    const once = fmt(s)
    assert.equal(fmt(once), once, s)
  }
})
