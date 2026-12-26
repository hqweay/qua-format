import { formatUtil } from './format.js'

const zh = qua.locale.startsWith('zh')

const T = zh
  ? {
      commandBlock: '优化排版：选中块',
      commandPage: '优化排版：整页',
      menuBlock: '优化排版（含子块）',
      noTarget: '先选中要排版的块，或把光标放在某一块上。',
      noPage: '没有打开的页面。',
      nothing: '没有需要排版的块',
      formatted: (n) => `已排版 ${n} 块`,
      formattedDay: (date, n) => `已排版 ${date} 的 ${n} 块`,
      incomplete: '内容没有读全（页面太大或还没加载完），这次没有改动。',
      oldApp: '当前 Qua 版本还不支持行内内容（content）读写，请更新 Qua 后再用。',
    }
  : {
      commandBlock: 'Format text: selected blocks',
      commandPage: 'Format text: current page',
      menuBlock: 'Format text (with sub-blocks)',
      noTarget: 'Select the blocks to format, or put the caret on one.',
      noPage: 'No page is open.',
      nothing: 'Nothing needed formatting',
      formatted: (n) => `Formatted ${n} block${n === 1 ? '' : 's'}`,
      formattedDay: (date, n) => `Formatted ${n} block${n === 1 ? '' : 's'} in ${date}`,
      incomplete: 'The content was not read in full (too large or still loading); nothing was changed.',
      oldApp: 'This Qua version cannot read/write inline content (content); update Qua first.',
    }

/* ------------------------------------------------------------ 哪些块不动 */

/** 这些块自身的 content 不是正文（日记日期、属性定义、查询/自动化名字），只处理它们的子块 */
const SKIP_IDENTITIES = new Set(['journal', 'schema', 'query', 'automation'])
/** 代码块标题、引述抬头不进排版（代码块整块跳过；引述正文在子块里） */
const SKIP_TYPES = new Set(['core/code', 'core/quote'])

function skipOwnContent(block) {
  if (SKIP_TYPES.has(block.type)) return true
  if (block.date !== undefined) return true
  const ids = block.identities || []
  return ids.some((id) => SKIP_IDENTITIES.has(id))
}

function isJournal(block) {
  return block.date !== undefined || (block.identities || []).includes('journal')
}

/* ------------------------------------------------------------ 格式化一行 run 数组 */

/**
 * 只改 `t === 'text'` 且不是行内代码（`marks.code`）的 run；其余 run 原样保留。
 * 原样保留的还包括 marks / cloze / 原子 run 的 id 与所有字段。
 * 每段文字的排版各自进行，但段首/段尾原本区分相邻 run 的空格保留（除非在行首/行尾）。
 */
export function formatRuns(content) {
  if (!Array.isArray(content) || content.length === 0) return null
  const last = content.length - 1
  let changed = false
  const next = content.map((run, index) => {
    if (run.t !== 'text' || run.marks?.code) return run
    const v = run.v
    const lead = index > 0 && v.startsWith(' ')
    const tail = index < last && v.endsWith(' ')
    let formatted = formatUtil.formatContent(formatUtil.cleanSpacesBetweenChineseCharacters(v))
    if (lead && !formatted.startsWith(' ')) formatted = ' ' + formatted
    if (tail && !formatted.endsWith(' ')) formatted = formatted + ' '
    if (formatted === v) return run
    changed = true
    return { ...run, v: formatted }
  })
  return changed ? next : null
}

/* ------------------------------------------------------------ 读整棵子树 */

const BATCH = 50
const READ_BUDGET = { maxNodes: 5000, maxChildren: 1000 }
/** 宿主的 get-block 没带 content：是还不支持保真读写的旧版 Qua */
const INCOMPATIBLE = { incompatible: true }

/**
 * 按层 BFS 读完整棵子树（深度不限）：get-block 的 depth 上限是 5，所以每次只取直接子块。
 * 任何一块没读全（incomplete / 子块被预算截断）就整次停手，不写半棵树。
 */
async function readTree(rootIds) {
  const nodes = []
  const seen = new Set()
  let queue = []
  for (const id of rootIds) {
    if (typeof id === 'string' && id !== '' && !seen.has(id)) {
      seen.add(id)
      queue.push(id)
    }
  }
  while (queue.length > 0) {
    const batch = queue.splice(0, BATCH)
    const r = await qua.api('get-block', {
      blocks: batch.map((id) => ({ id })),
      includeChildren: true,
      depth: 1,
      budget: READ_BUDGET,
    })
    const results = r.results || []
    for (const item of results) {
      if (!item || !item.exists || !item.block) continue
      const block = item.block
      if (!Array.isArray(block.content)) return INCOMPATIBLE
      if (item.incomplete || block.incomplete || block.childrenTruncated) return null
      // depth:1 对「子块还有子块」必然报 depth 截断——那是下一层要读的，不算没读全
      if (item.truncated && item.truncated.reason !== 'depth') return null
      nodes.push(block)
      for (const child of block.children || []) {
        if (child && typeof child.id === 'string' && !seen.has(child.id)) {
          seen.add(child.id)
          queue.push(child.id)
        }
      }
    }
  }
  return nodes
}

/* ------------------------------------------------------------ 排版并对发生变化的块写回 */

async function formatTrees(rootIds) {
  const nodes = await readTree(rootIds)
  if (nodes === INCOMPATIBLE) {
    await qua.toast(T.oldApp, 'warn')
    return
  }
  if (!nodes) {
    await qua.toast(T.incomplete, 'warn')
    return
  }
  const updates = []
  for (const block of nodes) {
    if (skipOwnContent(block)) continue
    const next = formatRuns(block.content)
    if (next) updates.push({ id: block.id, content: next })
  }
  if (updates.length === 0) {
    await qua.toast(T.nothing, 'info')
    return
  }
  for (const update of updates) {
    await qua.api('update-block', { block: { id: update.id }, content: update.content })
  }
  let label = T.formatted(updates.length)
  if (rootIds.length === 1) {
    const root = nodes.find((b) => b.id === rootIds[0])
    if (root && isJournal(root) && typeof root.date === 'string' && root.date !== '') {
      label = T.formattedDay(root.date, updates.length)
    }
  }
  await qua.toast(label, 'ok')
}

async function runBlocks(context) {
  const ids = [...new Set((context.blockIds || []).filter((id) => typeof id === 'string' && id !== ''))]
  if (ids.length === 0) {
    await qua.toast(T.noTarget, 'warn')
    return
  }
  await formatTrees(ids)
}

async function runPage(context) {
  const pageId = context.pageId
  if (typeof pageId !== 'string' || pageId === '') {
    await qua.toast(T.noPage, 'warn')
    return
  }
  await formatTrees([pageId])
}

/* ------------------------------------------------------------ 登记 */

qua.command({
  id: 'format-block',
  title: T.commandBlock,
  icon: 'lucide:wand-sparkles',
  run: runBlocks,
})

qua.command({
  id: 'format-page',
  title: T.commandPage,
  icon: 'lucide:wand-sparkles',
  run: runPage,
})

qua.menu({
  id: 'format-block',
  title: T.menuBlock,
  icon: 'lucide:wand-sparkles',
  on: 'block',
  run: runBlocks,
})
