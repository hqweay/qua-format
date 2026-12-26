(() => {
  // src/standard-names.js
  var standardNameList = [
    "MySQL",
    "App",
    "Redis",
    "MacOS",
    "iPhone",
    "iPad",
    "Java",
    "iOS",
    "GitHub",
    "GitLab",
    "Spring Boot",
    "Spring MVC",
    "Spring Cloud",
    "Spring Data JPA",
    "MyBatis",
    "Hibernate",
    "Oracle",
    "Maven",
    "IoC",
    "DI",
    "AOP",
    "JVM",
    "NoSQL",
    "SSO",
    "CAS",
    "HTTP ",
    "HTTPS ",
    //避免把https://转换了
    "VS Code",
    "JavaScript",
    "CSS",
    "JSON",
    "API",
    "AJAX",
    "HTML ",
    "JSP",
    "springboot:Spring Boot"
  ];
  var standardNames = standardNameList.map(
    (str) => {
      return {
        key: new RegExp("\\b" + str + "\\b", "gi"),
        value: str
      };
    }
  );

  // src/format.js
  var FormatUtil = class {
    condenseContent(content) {
      content = content.replace(/\t/g, "    ");
      content = content.replace(/(\n){3,}/g, "$1$1");
      content = content.replace(/(\r\n){3,}/g, "$1$1");
      return content;
    }
    getIgnoreBlocks(lines, token = "```") {
      const ignoreBlocks = [];
      let block = null;
      lines.forEach((line, index) => {
        line = line.trim();
        if (line.startsWith(token)) {
          if (!block) {
            block = { start: index, end: null };
          } else {
            if (line === token) {
              block.end = index;
              ignoreBlocks.push(block);
              block = null;
            }
          }
        }
      });
      return ignoreBlocks;
    }
    deleteSpaces(content) {
      content = content.replace(/\s+([\(\)\[\]\{\}<>'":])\s+/g, " $1 ");
      content = content.replace(/([<\(\{\[])\s([<\(\{\[])\s/g, "$1$2 ");
      content = content.replace(/([<\(\{\[])\s([<\(\{\[])\s/g, "$1$2 ");
      content = content.replace(/([<\(\{\[])\s([<\(\{\[])\s/g, "$1$2 ");
      content = content.replace(/([<\(\{\[])\s([<\(\{\[])\s/g, "$1$2 ");
      content = content.replace(/\s([>\)\]\}])\s([>\)\]\}])/g, " $1$2");
      content = content.replace(/\s([>\)\]\}])\s([>\)\]\}])/g, " $1$2");
      content = content.replace(/\s([>\)\]\}])\s([>\)\]\}])/g, " $1$2");
      content = content.replace(/\s([>\)\]\}])\s([>\)\]\}])/g, " $1$2");
      content = content.replace(
        /([`\$])\s*([<\(\[\{])([^\$]*)\s*([`\$])/g,
        "$1$2$3$4"
      );
      content = content.replace(
        /([`\$])\s*([^\$]*)([>\)\]\}])\s*([`\$])/g,
        "$1$2$3$4"
      );
      content = content.replace(/\)\s([_\^])/g, ")$1");
      content = content.replace(/\[\s*\^([^\]\s]*)\s*\]/g, "[^$1]");
      content = content.replace(
        /\s*\[\s*([^\]]+)\s*\]\s*[（(]\s*([^\s\)]*)\s*[)）]\s*/g,
        " [$1]($2) "
      );
      content = content.replace(/\!\[\]\(/g, "![img](");
      content = content.replace(/\s*\[\[\s*([^\]]+)\s*\]\]\s*/g, " [[$1]] ");
      content = content.replace(/\=\=\s\[\[([^\]]+)\]\]\s\=\=/g, "==[[$1]]==");
      content = content.replace(/\!\s\[\[([^\]]+)\]\]/g, "![[$1]]");
      content = content.replace(
        /([\]\)])\s*([，。、《》？『』「」；：【】｛｝—！＠￥％…（）])/g,
        "$1$2"
      );
      content = content.replace(
        /([，。、《》？『』「」；：【】｛｝—！＠￥％…（）])\s*([\[\()])/g,
        "$1$2"
      );
      content = content.replace(/^\s*([\[\(])/g, "$1");
      content = content.replace(
        /!\s*\[\s*([^\]]+)\s*\]\s*[（(]\s*([^\s\)]*)\s*[)）]\s*/g,
        "![$1]($2) "
      );
      content = content.replace(/!\[\[(.*)。(.*)\]\]/g, "![[$1.$2]]");
      content = content.replace(/\s*:\s*\/\s*\/\s*/g, "://");
      content = content.replace(/(\S*)\s*$/g, "$1");
      content = content.replace(/(^-$)/g, "$1 ");
      content = content.replace(/([0-9])\s*([°%])/g, "$1$2");
      content = content.replace(/([0-9])\s*-\s*([0-9])/g, "$1-$2");
      content = content.replace(/([0-9])\s*:\s*([0-9])/g, "$1:$2");
      content = content.replace(/([0-9])\s*,\s*([0-9])/g, "$1,$2");
      content = content.replace(/：\s*/g, "\uFF1A");
      content = content.replace(
        /\s*([，。、《》？『』「」；∶【】｛｝！＠￥％…（）])\s*/g,
        "$1"
      );
      content = content.replace(
        /-([，。、《》？『』「」；∶【】&｛｝！＠￥％…（）])\s*/g,
        "- $1"
      );
      content = content.replace(
        /##([，。、《》？『』「」；∶【】&｛｝！＠￥％…（）])\s*/g,
        "## $1"
      );
      content = content.replace(/-\s*([？&！＠￥％])\s*/g, "- $1 ");
      content = content.replace(
        /^(?<![-|\d.]\s*)\s*([，。、《》？『』「」；∶【】｛｝—！＠￥％…（）])\s*/g,
        "$1"
      );
      return content;
    }
    insertSpace(content) {
      content = content.replace(
        /(?<!\[.*\]\(.*)([\u4e00-\u9fa5\u3040-\u30FF])([a-zA-Z0-9`])/g,
        "$1 $2"
      );
      content = content.replace(
        /(?<!\[.*\]\(.*)([a-zA-Z0-9%`])([*]*[\u4e00-\u9fa5\u3040-\u30FF])/g,
        "$1 $2"
      );
      content = content.replace(/([:])\s*([a-zA-z])/g, "$1 $2");
      return content;
    }
    replacePunctuations(content) {
      content = content.replace(/[.]{3,}/g, "\u2026\u2026");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF]),/g, "$1\uFF0C");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF]);/g, "$1\uFF1B");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF]):/g, "$1\uFF1A");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF])!/g, "$1\uFF01");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF])\?/g, "$1\uFF1F");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF])\\/g, "$1\u3001");
      content = content.replace(/([\u4e00-\u9fa5\u3040-\u30FF])＼s*\:/g, "$1\uFF1A");
      if (!/`.*?`/.test(content)) {
        content = content.replace(/"(.*?)"/g, "\u201C$1\u201D");
      }
      content = content.replace(/‘/g, "\u300E");
      content = content.replace(/’/g, "\u300F");
      content = content.replace(/“/g, "\u300C");
      content = content.replace(/”/g, "\u300D");
      content = content.replace(
        /([\u4e00-\u9fa5\u3040-\u30FF」，。！？：])\.($|\s*)/g,
        "$1\u3002"
      );
      content = content.replace(
        /（([!@#$%^&*()_+-=\[\]{};':"./<>【】「」《》]*\w.*?[!@#$%^&*()_+-=\[\]{};':"./<>]*)）/g,
        " ($1) "
      );
      content = content.replace(
        /([\u4e00-\u9fa5\u3040-\u30FF，。、《》？『』「」；：【】｛｝—！＠￥％…（）])\s*\((.*?)\)/g,
        "$1\uFF08$2\uFF09"
      );
      content = content.replace(
        /(?<![\])])\((.*?)\)\s*([\u4e00-\u9fa5\u3040-\u30FF，。、《》？『』「」；：【】｛｝—！＠￥％…（）])/g,
        "\uFF08$1\uFF09$2"
      );
      content = content.replace(
        /\((.*?[\u4e00-\u9fa5\u3040-\u30FF])\)/g,
        "\uFF08$1\uFF09"
      );
      content = content.replace(
        /\(([\u4e00-\u9fa5\u3040-\u30FF].*?)\)/g,
        "\uFF08$1\uFF09"
      );
      content = content.replace(/(\w)\s*，\s*(\w)/g, "$1, $2");
      content = content.replace(/(\w)\s*。\s*(\w)/g, "$1. $2");
      content = content.replace(/(\w)\s*。\s*(”)/g, "$1. $2");
      content = content.replace(/(\w)\s*；\s*(\w)/g, "$1; $2");
      content = content.replace(/(\w)\s*：\s*/g, "$1: ");
      content = content.replace(/(\w)\s*？\s*(\w)/g, "$1? $2");
      content = content.replace(/(\w)\s*！\s*(\w)/g, "$1! $2");
      content = content.replace(/(\w)\s*＠\s*(\w)/g, "$1@$2");
      content = content.replace(/(\w)\s*＃\s*(\w)/g, "$1#$2");
      content = content.replace(/(\w)\s*％\s*(\w)/g, "$1 % $2");
      content = content.replace(/(\w)\s*＆\s*(\w)/g, "$1 & $2");
      content = content.replace(/(\w)\s*－\s*(\w)/g, "$1 - $2");
      content = content.replace(/(\w)\s*＝\s*(\w)/g, "$1 = $2");
      content = content.replace(/(\w)\s*＋\s*(\w)/g, "$1 + $2");
      content = content.replace(/(\w)\s*｛\s*(\w)/g, "$1 {$2");
      content = content.replace(/(\w)\s*｝\s*(\w)/g, "$1} $2");
      if (!/`.*?`/.test(content)) {
        content = content.replace(/(\w)\s*[【\[]\s*(\w)/g, "$1 [$2");
      }
      content = content.replace(/(\w)\s*[】\]]\s*(\w)/g, "$1] $2");
      content = content.replace(/(\w)\s*｜\s*(\w)/g, "$1 | $2");
      content = content.replace(/(\w)\s*＼\s*(\w)/g, "$1  $2");
      content = content.replace(/(\w)\s*～\s*(\w)/g, "$1~$2");
      content = content.replace(
        /(\w[:;,.!?\'\"’]?[:;,.!?\'\"’]?)\s*「\s*(\w)/g,
        "$1 \u201C$2"
      );
      content = content.replace(
        /(\w[:;,.!?\'\"’]?[:;,.!?\'\"’]?)\s*『\s*(\w)/g,
        "$1 \u2018$2"
      );
      content = content.replace(/(\w[:;,.!?\'\"’]?[:;,.!?\'\"’]?)\s*』/g, "$1\u2019");
      content = content.replace(/(\w[,.!?]?)\s*」\s*([「]?\w?)/g, "$1\u201D $2");
      content = content.replace(/(\w)\s*『\s*(\w)/g, "$1\u2018$2");
      content = content.replace(/(\w)\s*』\s*(\w)/g, "$1\u2019$2");
      content = content.replace(/(\b\w+')\s(\w*\b)/g, "$1$2");
      content = content.replace(/「(.*?)"/g, "\u300C$1\u300D");
      content = content.replace(/「(.*?)”/g, "\u300C$1\u300D");
      content = content.replace(/"(.*?)」/g, "\u300C$1\u300D");
      content = content.replace(
        /“(\w.*?\w[:;,.!?\'\"’]?[:;,.!?\'\"’]?)」/g,
        "\u201C$1\u201D"
      );
      content = content.replace(
        /“(\w.*?\w[:;,.!?\'\"’]?[:;,.!?\'\"’]?)。」/g,
        "\u201C$1.\u201D"
      );
      content = content.replace(/'(\w.*?\w)”/g, "\u201C$1\u201D");
      content = content.replace(/(\w)'(\w)?/g, "$1\u2019$2");
      content = content.replace(/\s*「(\w.*?\w[,.!?]?)」\s*/g, "\u201C$1\u201D ");
      content = content.replace(
        /\s*「(\w.*?\w[:;,.!?’\)]?[:;,.!?’\)]?)」\s*/g,
        "\u201C$1\u201D "
      );
      content = content.replace(/“(\w)」/g, "\u201C$1\u201D");
      content = content.replace(/「(\w)”/g, "\u201C$1\u201D");
      content = content.replace(
        /([\u4e00-\u9fa5\u3040-\u30FF，。、《》？『』「」；：【】｛｝—！＠￥％…（）])\s*“(.*?)”/g,
        "$1\u300C$2\u300D"
      );
      content = content.replace(
        /“(.*?)”\s*([\u4e00-\u9fa5\u3040-\u30FF，。、《》？『』「」；：【】｛｝—！＠￥％…（）])/g,
        "\u300C$1\u300D$2"
      );
      content = content.replace("\u300C\u{1F4CC}\u300D", '"\u{1F4CC}"');
      content = content.replace(/”\s*([,.!?]\1?)/g, "\u201D$1");
      content = content.replace(/[。]{3,}/g, "\u2026\u2026");
      content = content.replace(/([！？]+)\1{1,}/g, "$1");
      content = content.replace(/([。，；：、“”『』〖〗《》【】])\1{1,}/g, "$1");
      content = content.replace(
        /「([^「」]*?)「([^「」]*?)」([^「」]*?)」/g,
        "\u300C$1\u300E$2\u300F$3\u300D"
      );
      content = content.replace(/\*\*(.*?)\s*\*\*/g, "**$1**");
      content = content.replace(/\*\*(.*?)\s*\*\*\s+/g, "**$1** ");
      content = content.replace(/\s+\*\*(.*?)\s*\*\*/g, " **$1**");
      content = content.replaceAll("** **", " ");
      content = content.replaceAll("****", " ");
      content = content.replace(/,([\u4e00-\u9fa5\u3040-\u30FF])/g, "\uFF0C$1");
      standardNames.forEach((ele) => {
        content = content.replace(ele.key, ele.value);
      });
      return content;
    }
    replaceFullNumbersAndChars(content) {
      return content.replace(
        /[\uFF10-\uFF19\uFF21-\uFF5A]/g,
        (c) => String.fromCharCode(c.charCodeAt(0) - 65248)
      );
    }
    cleanSpacesBetweenChineseCharacters = (text) => {
      return text.replace(/(?<=[\u4e00-\u9fa5])[ \t]+(?=[\u4e00-\u9fa5])/g, "").replace(/ +/g, " ");
    };
    formatContent(content) {
      content = this.replaceFullNumbersAndChars(content);
      content = this.condenseContent(content);
      const lines = content.split("\n");
      const ignoreBlocks = this.getIgnoreBlocks(lines);
      content = lines.map((line, index) => {
        if (ignoreBlocks.some(({ start, end }) => {
          return index >= start && index <= end;
        }) || // 避免时间戳／时间段（28:23-32:57）被误加空格
        line.trim() === "-") {
          return line;
        }
        line = this.replacePunctuations(line);
        line = line.replace(/^(\s*)[-\*]\s+(\S)/, "$1- $2");
        line = this.deleteSpaces(line);
        line = this.insertSpace(line);
        line = line.replace(/^(\s*)(\d\.)\s+(\S)/, "$1$2 $3");
        return line;
      }).join("\n");
      content = content.replace(/(\n){2,}$/g, "$1");
      content = content.replace(/(\r\n){2,}$/g, "$1");
      return content.trim();
    }
  };
  var formatUtil = new FormatUtil();

  // src/index.js
  var zh = qua.locale.startsWith("zh");
  var T = zh ? {
    commandBlock: "\u4F18\u5316\u6392\u7248\uFF1A\u9009\u4E2D\u5757",
    commandPage: "\u4F18\u5316\u6392\u7248\uFF1A\u6574\u9875",
    menuBlock: "\u4F18\u5316\u6392\u7248\uFF08\u542B\u5B50\u5757\uFF09",
    noTarget: "\u5148\u9009\u4E2D\u8981\u6392\u7248\u7684\u5757\uFF0C\u6216\u628A\u5149\u6807\u653E\u5728\u67D0\u4E00\u5757\u4E0A\u3002",
    noPage: "\u6CA1\u6709\u6253\u5F00\u7684\u9875\u9762\u3002",
    nothing: "\u6CA1\u6709\u9700\u8981\u6392\u7248\u7684\u5757",
    formatted: (n) => `\u5DF2\u6392\u7248 ${n} \u5757`,
    formattedDay: (date, n) => `\u5DF2\u6392\u7248 ${date} \u7684 ${n} \u5757`,
    incomplete: "\u5185\u5BB9\u6CA1\u6709\u8BFB\u5168\uFF08\u9875\u9762\u592A\u5927\u6216\u8FD8\u6CA1\u52A0\u8F7D\u5B8C\uFF09\uFF0C\u8FD9\u6B21\u6CA1\u6709\u6539\u52A8\u3002",
    oldApp: "\u5F53\u524D Qua \u7248\u672C\u8FD8\u4E0D\u652F\u6301\u884C\u5185\u5185\u5BB9\uFF08content\uFF09\u8BFB\u5199\uFF0C\u8BF7\u66F4\u65B0 Qua \u540E\u518D\u7528\u3002"
  } : {
    commandBlock: "Format text: selected blocks",
    commandPage: "Format text: current page",
    menuBlock: "Format text (with sub-blocks)",
    noTarget: "Select the blocks to format, or put the caret on one.",
    noPage: "No page is open.",
    nothing: "Nothing needed formatting",
    formatted: (n) => `Formatted ${n} block${n === 1 ? "" : "s"}`,
    formattedDay: (date, n) => `Formatted ${n} block${n === 1 ? "" : "s"} in ${date}`,
    incomplete: "The content was not read in full (too large or still loading); nothing was changed.",
    oldApp: "This Qua version cannot read/write inline content (content); update Qua first."
  };
  var SKIP_IDENTITIES = /* @__PURE__ */ new Set(["journal", "schema", "query", "automation"]);
  var SKIP_TYPES = /* @__PURE__ */ new Set(["core/code", "core/quote"]);
  function skipOwnContent(block) {
    if (SKIP_TYPES.has(block.type)) return true;
    if (block.date !== void 0) return true;
    const ids = block.identities || [];
    return ids.some((id) => SKIP_IDENTITIES.has(id));
  }
  function isJournal(block) {
    return block.date !== void 0 || (block.identities || []).includes("journal");
  }
  function formatRuns(content) {
    if (!Array.isArray(content) || content.length === 0) return null;
    const last = content.length - 1;
    let changed = false;
    const next = content.map((run, index) => {
      if (run.t !== "text" || run.marks?.code) return run;
      const v = run.v;
      const lead = index > 0 && v.startsWith(" ");
      const tail = index < last && v.endsWith(" ");
      let formatted = formatUtil.formatContent(formatUtil.cleanSpacesBetweenChineseCharacters(v));
      if (lead && !formatted.startsWith(" ")) formatted = " " + formatted;
      if (tail && !formatted.endsWith(" ")) formatted = formatted + " ";
      if (formatted === v) return run;
      changed = true;
      return { ...run, v: formatted };
    });
    return changed ? next : null;
  }
  var BATCH = 50;
  var READ_BUDGET = { maxNodes: 5e3, maxChildren: 1e3 };
  var INCOMPATIBLE = { incompatible: true };
  async function readTree(rootIds) {
    const nodes = [];
    const seen = /* @__PURE__ */ new Set();
    let queue = [];
    for (const id of rootIds) {
      if (typeof id === "string" && id !== "" && !seen.has(id)) {
        seen.add(id);
        queue.push(id);
      }
    }
    while (queue.length > 0) {
      const batch = queue.splice(0, BATCH);
      const r = await qua.api("get-block", {
        blocks: batch.map((id) => ({ id })),
        includeChildren: true,
        depth: 1,
        budget: READ_BUDGET
      });
      const results = r.results || [];
      for (const item of results) {
        if (!item || !item.exists || !item.block) continue;
        const block = item.block;
        if (!Array.isArray(block.content)) return INCOMPATIBLE;
        if (item.incomplete || block.incomplete || block.childrenTruncated) return null;
        if (item.truncated && item.truncated.reason !== "depth") return null;
        nodes.push(block);
        for (const child of block.children || []) {
          if (child && typeof child.id === "string" && !seen.has(child.id)) {
            seen.add(child.id);
            queue.push(child.id);
          }
        }
      }
    }
    return nodes;
  }
  async function formatTrees(rootIds) {
    const nodes = await readTree(rootIds);
    if (nodes === INCOMPATIBLE) {
      await qua.toast(T.oldApp, "warn");
      return;
    }
    if (!nodes) {
      await qua.toast(T.incomplete, "warn");
      return;
    }
    const updates = [];
    for (const block of nodes) {
      if (skipOwnContent(block)) continue;
      const next = formatRuns(block.content);
      if (next) updates.push({ id: block.id, content: next });
    }
    if (updates.length === 0) {
      await qua.toast(T.nothing, "info");
      return;
    }
    for (const update of updates) {
      await qua.api("update-block", { block: { id: update.id }, content: update.content });
    }
    let label = T.formatted(updates.length);
    if (rootIds.length === 1) {
      const root = nodes.find((b) => b.id === rootIds[0]);
      if (root && isJournal(root) && typeof root.date === "string" && root.date !== "") {
        label = T.formattedDay(root.date, updates.length);
      }
    }
    await qua.toast(label, "ok");
  }
  async function runBlocks(context) {
    const ids = [...new Set((context.blockIds || []).filter((id) => typeof id === "string" && id !== ""))];
    if (ids.length === 0) {
      await qua.toast(T.noTarget, "warn");
      return;
    }
    await formatTrees(ids);
  }
  async function runPage(context) {
    const pageId = context.pageId;
    if (typeof pageId !== "string" || pageId === "") {
      await qua.toast(T.noPage, "warn");
      return;
    }
    await formatTrees([pageId]);
  }
  qua.command({
    id: "format-block",
    title: T.commandBlock,
    icon: "lucide:wand-sparkles",
    run: runBlocks
  });
  qua.command({
    id: "format-page",
    title: T.commandPage,
    icon: "lucide:wand-sparkles",
    run: runPage
  });
  qua.menu({
    id: "format-block",
    title: T.menuBlock,
    icon: "lucide:wand-sparkles",
    on: "block",
    run: runBlocks
  });
})();
