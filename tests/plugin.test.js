/** 插件命令与菜单：用打包后的 index.js 在 vm 里跑，假 qua 只实现 get-block / update-block。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const BUNDLE = readFileSync(new URL('../index.js', import.meta.url), 'utf8')
const ASSET = 'a'.repeat(64)

const text = (v, marks) => (marks ? { t: 'text', v, marks } : { t: 'text', v })
const ref = (id, extra) => ({ t: 'ref', id, ...extra })

function load(defs, { locale = 'zh-CN', oldApp = false } = {}) {
  const map = new Map()
  for (const d of defs) map.set(d.id, { type: 'outline', identities: [], children: [], content: [], ...d, parentId: d.parentId ?? null })
  const childrenOf = (id) => [...map.values()].filter((b) => b.parentId === id)
  const commands = new Map()
  const menus = []
  const toasts = []
  const calls = []
  const updates = []

  const summaryOf = (b, includeChildren, depth) => {
    const s = {
      id: b.id,
      parentId: b.parentId,
      type: b.type,
      identities: b.identities,
      ...(oldApp ? {} : { content: structuredClone(b.content) }),
      text: '',
      ...(b.date !== undefined ? { date: b.date } : {}),
      ...(b.incomplete ? { incomplete: { at: b.id, reason: 'not-loaded' } } : {}),
      ...(b.childrenTruncated ? { childrenTruncated: true } : {}),
    }
    if (includeChildren && depth > 0) {
      const kids = childrenOf(b.id)
      s.childrenCount = kids.length
      s.children = kids.map((k) => summaryOf(k, includeChildren, depth - 1))
    }
    return s
  }

  const api = async (name, args) => {
    calls.push({ name, args: structuredClone(args) })
    if (name === 'get-block') {
      const include = args.includeChildren === true && (args.depth ?? 1) > 0
      const depth = args.depth ?? 1
      const readOne = (r) => {
        const b = map.get(r.id)
        if (!b) return { exists: false, warnings: ['unknown block'] }
        const out = { exists: true, block: summaryOf(b, include, depth), warnings: [] }
        if (b.incomplete) out.incomplete = { at: b.id, reason: 'not-loaded' }
        return out
      }
      if (args.block) return readOne(args.block)
      const results = (args.blocks || []).map(readOne)
      return { exists: results.some((r) => r.exists), results, warnings: [] }
    }
    if (name === 'update-block') {
      assert.equal(args.text, undefined, '写正文只准用 content')
      assert.ok(Array.isArray(args.content), '必须带 content 数组')
      const b = map.get(args.block.id)
      if (!b) throw new Error('block not found')
      updates.push({ id: b.id, content: structuredClone(args.content) })
      b.content = structuredClone(args.content)
      return { blockId: b.id, updated: true, changed: ['content'], created: { tags: [], choices: [] } }
    }
    throw new Error(`unexpected api: ${name}`)
  }

  const qua = {
    locale,
    command: (c) => commands.set(c.id, c),
    menu: (m) => menus.push(m),
    slash: () => {},
    api,
    toast: (msg, kind) => toasts.push({ msg, kind }),
  }
  vm.runInNewContext(BUNDLE, { qua })
  const run = (id, context) => commands.get(id).run(context)
  return { commands, menus, toasts, calls, updates, run, map }
}

test('登记两条命令 + 一条块右键菜单（中英文标题都有）', () => {
  const zh = load([])
  assert.deepEqual([...zh.commands.keys()].sort(), ['format-block', 'format-page'])
  assert.equal(zh.commands.get('format-block').title, '优化排版：选中块')
  assert.equal(zh.commands.get('format-page').title, '优化排版：整页')
  assert.equal(zh.menus.length, 1)
  assert.equal(zh.menus[0].on, 'block')
  assert.equal(zh.menus[0].title, '优化排版（含子块）')
  const en = load([], { locale: 'en' })
  assert.equal(en.commands.get('format-block').title, 'Format text: selected blocks')
  assert.equal(en.menus[0].title, 'Format text (with sub-blocks)')
})

test('format-block：只改 text run，marks/颜色/引用/行内代码原样保留，不碰页与兄弟块', async () => {
  const h = load([
    { id: 'p', content: [text('页面  abc')] },
    {
      id: 'b1',
      parentId: 'p',
      content: [
        text('中文abc和 '),
        text('代码  abc', { code: true }),
        text('见 '),
        ref('rf1', { to: 'target', flavor: 'tag', anchor: '显示名', label: '快照', marks: { ink: 'red' } }),
        text('hello你好', { bold: true }),
        { t: 'asset', id: 'im1', asset: ASSET, label: 'x.png' },
        { t: 'link', id: 'lk1', v: '示例', url: 'https://example.com/a', title: '说明' },
      ],
    },
    {
      id: 'b2',
      parentId: 'b1',
      content: [text('已 ok'), text('本就ok', { code: true })],
    },
  ])
  await h.run('format-block', { blockIds: ['b1'], pageId: 'p' })

  assert.deepEqual(h.updates.map((u) => u.id), ['b1'], '只写有变化的块')
  const before = h.map.get('b1').content
  assert.deepEqual(before, [
    text('中文 abc 和 '),
    text('代码  abc', { code: true }),
    text('见 '),
    ref('rf1', { to: 'target', flavor: 'tag', anchor: '显示名', label: '快照', marks: { ink: 'red' } }),
    text('hello 你好', { bold: true }),
    { t: 'asset', id: 'im1', asset: ASSET, label: 'x.png' },
    { t: 'link', id: 'lk1', v: '示例', url: 'https://example.com/a', title: '说明' },
  ])
  assert.deepEqual(h.map.get('p').content, [text('页面  abc')], '页根不在选中范围')
  assert.deepEqual(h.toasts, [{ msg: '已排版 1 块', kind: 'ok' }])
})

test('run 边界空格保留（除非在行首/行尾）；行尾空格去掉', async () => {
  const h = load([
    {
      id: 'b',
      content: [text('中文abc'), text(' def', { bold: true }), { t: 'asset', id: ASSET, asset: ASSET }, text(' ghi ')],
    },
  ])
  await h.run('format-block', { blockIds: ['b'], pageId: 'b' })
  assert.deepEqual(h.map.get('b').content, [
    text('中文 abc'),
    text(' def', { bold: true }),
    { t: 'asset', id: ASSET, asset: ASSET },
    text(' ghi'),
  ])
})

test('format-page：整页（含 5 层以外的深子树）都排；不碰别的页', async () => {
  const defs = [
    { id: 'p', content: [text('页面  abc')] },
    { id: 'other', content: [text('别的页  abc')] },
  ]
  let parent = 'p'
  for (let i = 1; i <= 7; i++) {
    const id = `d${i}`
    defs.push({ id, parentId: parent, content: [text(i === 7 ? '你好world' : '中文 ok')] })
    parent = id
  }
  const h = load(defs)
  await h.run('format-page', { pageId: 'p', blockIds: ['other'] })
  assert.equal(h.map.get('p').content[0].v, '页面 abc')
  assert.equal(h.map.get('d7').content[0].v, '你好 world')
  assert.deepEqual(h.map.get('other').content, [text('别的页  abc')], 'format-page 不处理 blockIds')
  // BFS 按层读：每一批最多 50 个 block，每次都只要直接子块（depth:1）
  const gets = h.calls.filter((c) => c.name === 'get-block')
  assert.ok(gets.length >= 2)
  for (const c of gets) {
    assert.equal(c.args.includeChildren, true)
    assert.equal(c.args.depth, 1)
    assert.ok(c.args.blocks.length <= 50)
  }
  assert.deepEqual(h.updates.map((u) => u.id).sort(), ['d7', 'p'])
  assert.equal(h.toasts[0].msg, '已排版 2 块')
})

test('非正文块只跳过它自己的 content，子块照排；journal 根跳过并在提示里带上日期', async () => {
  const h = load([
    { id: 'p', content: [text('页 面')] },
    { id: 'code', parentId: 'p', type: 'core/code', content: [text('中文abc')] },
    { id: 'code-kid', parentId: 'code', content: [text('你好world')] },
    { id: 'quote', parentId: 'p', type: 'core/quote', content: [text('中文abc')] },
    { id: 'quote-kid', parentId: 'quote', content: [text('你好world')] },
    { id: 'query', parentId: 'p', identities: ['query'], content: [text('中文abc')] },
    { id: 'query-kid', parentId: 'query', content: [text('你好world')] },
    { id: 'j', identities: ['journal'], date: '2026-12-26', content: [text('中文abc')] },
    { id: 'j-entry', parentId: 'j', content: [text('你好world')] },
    { id: 'j2', identities: ['journal'], date: '2026-12-25', content: [text('你好world')] },
  ])
  await h.run('format-page', { pageId: 'p' })
  assert.deepEqual(h.updates.map((u) => u.id).sort(), ['code-kid', 'p', 'query-kid', 'quote-kid'])
  assert.equal(h.map.get('code').content[0].v, '中文abc')
  assert.equal(h.map.get('quote').content[0].v, '中文abc')
  assert.equal(h.map.get('query').content[0].v, '中文abc')

  const h2 = load([
    { id: 'j', identities: ['journal'], date: '2026-12-26', content: [text('中文abc')] },
    { id: 'j-entry', parentId: 'j', content: [text('你好world')] },
    { id: 'j-next', identities: ['journal'], date: '2026-12-25', content: [text('中文abc')] },
  ])
  await h2.run('format-page', { pageId: 'j', blockIds: ['j-next'] })
  assert.deepEqual(h2.updates.map((u) => u.id), ['j-entry'], '日志流里只排锚点那天的子块，不扫别的天')
  assert.equal(h2.map.get('j').content[0].v, '中文abc', '日记日期块本身不可写正文')
  assert.equal(h2.map.get('j-next').content[0].v, '中文abc')
  assert.deepEqual(h2.toasts, [{ msg: '已排版 2026-12-26 的 1 块', kind: 'ok' }])
})

test('读不全（incomplete / childrenTruncated）就整次停手：零写入 + 警告', async () => {
  const a = load([
    { id: 'p', content: [text('你好world')] },
    { id: 'kid', parentId: 'p', incomplete: true, content: [text('你好world')] },
  ])
  await a.run('format-page', { pageId: 'p' })
  assert.deepEqual(a.updates, [])
  assert.equal(a.toasts[0].kind, 'warn')
  assert.match(a.toasts[0].msg, /没有读全/)
  assert.equal(a.map.get('p').content[0].v, '你好world', '停手时连已读到的块也不写')

  const b = load([{ id: 'big', content: [text('你好world')], childrenTruncated: true }])
  await b.run('format-page', { pageId: 'big' })
  assert.deepEqual(b.updates, [])
  assert.equal(b.toasts[0].kind, 'warn')
})

test('没有可改的块 / 没有目标：不写库，给提示', async () => {
  const h = load([
    { id: 'b', content: [text('你好 world'), text('ok', { code: true })] },
    { id: 'p', content: [text('页面')] },
  ])
  await h.run('format-block', { blockIds: ['b'], pageId: 'p' })
  assert.deepEqual(h.updates, [])
  assert.deepEqual(h.toasts, [{ msg: '没有需要排版的块', kind: 'info' }])

  await h.run('format-block', { blockIds: [], pageId: 'p' })
  assert.equal(h.updates.length, 0)
  assert.deepEqual(h.toasts[1], { msg: '先选中要排版的块，或把光标放在某一块上。', kind: 'warn' })

  await h.run('format-page', { pageId: '' })
  assert.deepEqual(h.toasts[2], { msg: '没有打开的页面。', kind: 'warn' })
})

test('英文界面：提示是英文', async () => {
  const h = load([{ id: 'j', identities: ['journal'], date: '2026-12-26', content: [] }, { id: 'j-e', parentId: 'j', content: [text('你好world')] }], { locale: 'en' })
  await h.run('format-page', { pageId: 'j' })
  assert.deepEqual(h.toasts, [{ msg: 'Formatted 1 block in 2026-12-26', kind: 'ok' }])
})

test('旧版 Qua（get-block 还没有 content）：提示要更新，零写入', async () => {
  const h = load([{ id: 'b', content: [text('你好world')] }], { oldApp: true })
  await h.run('format-block', { blockIds: ['b'], pageId: 'b' })
  assert.deepEqual(h.updates, [])
  assert.equal(h.toasts.length, 1)
  assert.equal(h.toasts[0].kind, 'warn')
  assert.match(h.toasts[0].msg, /content/)
})
