/* ============================================================
   Riot 官网交互脚本
   ============================================================ */

/**
 * 下载地址跟着 GitHub 最新正式 Release 走。
 * 发 Riot_0.1.1 时资产会变成 Riot_0.1.1_aarch64.dmg，写死 0.1.0 就会下到旧包。
 * 没拉到接口时退回 /releases/latest 页面，不要链到某个过期文件名。
 */
const RELEASES_PAGE = "https://github.com/riot-org/Riot/releases/latest";
const RELEASES_API = "https://api.github.com/repos/riot-org/Riot/releases/latest";
const RELEASE_CACHE = "riot.latest-release.v3"; // 换键即可作废所有旧格式缓存
const RELEASE_TTL = 10 * 60 * 1000; // 缓存 10 分钟：长开的标签页里也能拿到新版本

const LANG_KEY = "riot.lang";

const DOWNLOADS = {
  mac: {
    url: RELEASES_PAGE,
    labelKey: "os.mac.label",
    metaKey: "os.mac.meta",
    size: 0,
  },
  win: {
    url: RELEASES_PAGE,
    labelKey: "os.win.label",
    metaKey: "os.win.meta",
    size: 0,
  },
};

/** 页面文案。HTML 里的中文是没开 JavaScript 时的兜底，开了就以这里为准。 */
const I18N = {
  zh: {
    "meta.title": "Riot · 强大好用的 Harness",
    "meta.description":
      "Riot 是装在自己机器上、强大好用的 Harness，基于 Rust 内核、自带 Chromium 浏览器和系统级命令沙箱。可接入 Claude、GPT、DeepSeek、GLM、Kimi、Qwen 与 Ollama，支持写代码、操作网页、保存交互小应用、定时任务与 Linux 服务器 Docker 部署。源码公开，个人与非营利用途免费。",
    "meta.og":
      "强大好用的本地 Harness，支持接入任何模型，自带 Chromium 浏览器和系统级命令沙箱，数据不经第三方中转，源码公开。",
    skip: "跳到主要内容",
    "nav.home": "Riot 首页",
    "nav.primary": "主导航",
    "nav.security": "安全",
    "nav.mobile": "移动端导航",
    "nav.download": "下载 Riot",
    "nav.downloadShort": "下载",
    "menu.open": "打开菜单",
    "menu.close": "关闭菜单",
    "lang.group": "语言",
    "footer.home": "回到 Riot 首页",
    "hero.badge": "Rust 内核 · 本机执行 · 自带浏览器与沙箱",
    "hero.heading": "强大好用的 Harness",
    "hero.sub": "接任意模型，在自己机器上写代码、操网页、跑任务。",
    "hero.download": "下载 Riot",
    "hero.see": "查看功能",
    "hero.meta": "macOS · Windows · Linux 服务器",
    "hero.demoHint": "在线交互预览",
    "hero.demoActive": "交互中 · 移出恢复滚动",
    "hero.demoActiveTouch": "退出交互",
    "hero.shieldHint": "点击进入交互 · 移出恢复页面滚动",
    "hero.shieldAria": "点击进入 Riot 交互预览",
    "hero.scrollCue": "向下体验实时预览",
    "pager.aria": "页面区块导航",
    "pager.hero": "首页",
    "pager.preview": "交互预览",
    "pager.harness": "核心架构",
    "pager.capabilities": "延伸能力",
    "pager.security": "安全边界",
    "pager.download": "下载",
    "hero.demoFull": "全屏打开",
    "hero.demoTitle": "Riot 工作空间交互预览",
    "hero.caption": "Riot 工作空间界面",
    "models.aria": "支持的模型服务",
    "models.label": "可接入",
    "harness.eyebrow": "01 / Harness",
    "harness.title": "稳在 Rust 内核，",
    "harness.sub": "顺在完整工作流。",
    "h.core.h": "Rust 独立内核与上下文可控",
    "h.core.p": "自动压缩、费用透明，断线续跑且不崩界面。",
    "h.models.h": "多模型原生适配",
    "h.models.p": "兼容 Anthropic / OpenAI / Ollama，中途换模型不丢现场。",
    "h.lsp.h": "LSP 闭环与 Worktree 回退",
    "h.lsp.p": "复用本机语言服务当场修报错，随时分叉或回退文件。",
    "h.ask.h": "Plan 规划与人工接管",
    "h.ask.p": "大改动先审方案再动手，关键分叉挂起等你拍板。",
    "h.gh.h": "GitHub PR 与项目记忆",
    "h.gh.p": "开 PR、追 CI、回 Review 先给草稿，按仓库记住规范。",
    "h.cli.h": "CLI 与扩展生态",
    "h.cli.p": "riot exec 接脚本和 CI，原生支持 MCP、Skills、插件与 Hooks。",
    "group.more": "桌面与服务器延伸能力",
    "cap.prev": "上一项",
    "cap.next": "下一项",
    "cap.apps.h": "本地小应用",
    "cap.apps.alt": "应用示意：存下来的小工具排在应用库里，一句话就能接着改",
    "cap.apps.h4": "把回答里的交互组件存成长期工具",
    "cap.apps.p": "点一下存进应用库，随时一句话继续迭代或一键撤销。",
    "cap.browser.h": "内置浏览器",
    "cap.browser.alt": "内置浏览器示意：Agent 在页面中导航、填表与点击，步骤同步显示",
    "cap.browser.h4": "自带 Chromium，页面操作全程可见",
    "cap.browser.p": "侧边栏实时看页面，直接点选 DOM 元素附进对话修改。",
    "cap.multi.h": "多 Agent 协作",
    "cap.multi.alt": "多 Agent 协作示意：主任务把检索、分析与实现分给三个子 Agent",
    "cap.multi.h4": "把大任务拆给后台子 Agent 并行跑",
    "cap.multi.p": "检索、分析与实现拆分并行推进，结果自动汇总回当前会话。",
    "cap.remote.h": "远程连接",
    "cap.remote.alt": "远程连接示意：手机浏览器与桌面 Riot 同步同一个会话和终端",
    "cap.remote.h4": "用手机或另一台设备的浏览器续接桌面会话",
    "cap.remote.p": "浏览器远程连上桌面端 Riot，对话、终端与页面实时同步。",
    "cap.server.h": "Linux 服务器部署",
    "cap.server.alt":
      "服务器部署示意：用 Docker 在 Linux 服务器上运行 riot-server，再用浏览器访问",
    "cap.server.h4": "Docker 无界面运行，合上电脑继续干活",
    "cap.server.p": "x86_64 / arm64 容器长期驻留，随时通过隧道打开界面介入。",
    "cap.schedule.h": "定时任务",
    "cap.schedule.alt": "定时任务示意：按每日、工作日、每周或延时编排的任务列表",
    "cap.schedule.h4": "按计划自动执行，错过会补跑",
    "cap.schedule.p": "按日、工作日或延时定时跑任务，休眠错过唤醒后自动补齐。",
    "cap.docs.h": "本地文档处理",
    "cap.docs.alt": "文档能力示意：一句需求生成 Word、Excel、PPT 与 PDF",
    "cap.docs.h4": "直接生成和修改 Word、Excel、PPT 与 PDF",
    "cap.docs.p": "办公文档读写、公式重算与版式检查全部在本机完成。",
    "cap.pentest.h": "授权安全测试",
    "cap.pentest.alt":
      "安全渗透示意：只对授权范围内的站点测试，结果整理成按严重度排序的报告",
    "cap.pentest.h4": "内置 Web 安全测试工具与严重度报告",
    "cap.pentest.p": "限定授权域名做爬取、Fuzz 与密钥扫描，越界访问必先拦截确认。",
    "security.eyebrow": "02 / 安全",
    "security.line1": "在自己机器上跑命令，",
    "security.line2": "先把边界划清楚。",
    "sec.data.h": "数据直连模型，无第三方中转",
    "sec.data.p":
      "文件读写与命令执行都在本机完成；使用远程模型时，仅把当前任务所需上下文发给你自己配置的模型服务。",
    "sec.sandbox.h": "三平台系统级命令沙箱",
    "sec.sandbox.p":
      "macOS 和 Linux 默认开启沙箱，限制 Agent 运行的命令只能写入项目目录；Windows 可在设置里一键安装系统沙箱。",
    "sec.trust.h": "陌生仓库先确认再加载",
    "sec.trust.p":
      "克隆来的陌生项目，其自带的 hooks、技能和自定义命令在你点「信任此项目」之前不会加载，避免打开目录就执行任意代码。",
    "sec.perm.h": "三档权限，沙箱兜底",
    "sec.perm.p":
      "每次询问、自动、全部放行按任务切换。「自动」模式只在命令沙箱生效时才直接执行命令，没有沙箱保护照常弹窗问你。",
    "sec.apps.h": "小应用声明式权限隔离",
    "sec.apps.p":
      "保存的应用跑在隔离沙箱页中，可访问域名和后台服务能力都写在声明里；导入他人分享的应用必须先过权限确认页。",
    "sec.exec.h": "无头模式默认拒绝越权",
    "sec.exec.p":
      "通过 riot exec 在脚本或 CI 里无人值守运行时，本该由人确认的操作一律拒绝并告知模型，退出前在 stderr 列出所有被拒项。",
    "download.eyebrow": "03 / 下载",
    "download.title": "下载 Riot",
    "download.detect": "选择你的系统。",
    "download.recommend": "为你推荐",
    "dl.mac.desc": "已完成 Apple 签名公证。拖进「应用程序」，填上模型 API Key 即可使用。",
    "dl.mac.btn": "下载 macOS 版",
    "dl.win.desc": "运行安装程序，填上模型 API Key 即可使用。",
    "dl.win.btn": "下载 Windows 版",
    "dl.win.first": "首次运行如被 SmartScreen 拦下，点「更多信息 → 仍要运行」。",
    "dl.linux.h": "Linux 服务器",
    "dl.linux.sub": "Docker 镜像 · x86_64 / arm64",
    "dl.copy": "复制",
    "dl.copyAria": "复制命令",
    "dl.copyDone": "已复制",
    "dl.copyFail": "请手动复制",
    "dl.deploy": "部署说明",
    "dl.deployHref":
      "https://github.com/riot-org/Riot/blob/master/README.md#linux-服务器部署",
    "dl.note": "源码公开，个人与非营利用途免费，商业使用需另行授权。",
    "dl.source": "源码与构建说明",
    "os.mac.label": "下载 macOS 版",
    "os.mac.meta": ".dmg · 仅 Apple Silicon",
    "os.win.label": "下载 Windows 版",
    "os.win.meta": "NSIS 安装包 · x64",
    "os.linux": "Linux 上没有桌面版，可以用下面的 Docker 镜像部署服务器版。",
    "os.mac.note": "macOS 版只支持 Apple Silicon（M1 及之后的芯片），Intel Mac 无法运行。",
    "os.win.note": "Windows 安装包适用于 x64 设备。",
    size: "约 {n} MB",
    "footer.tag": "强大好用的 Harness。",
    "footer.nav": "资源链接",
    "footer.arch": "架构文档",
    "footer.releases": "更新日志",
    "footer.security": "安全设计",
  },
  en: {
    "meta.title": "Riot · A powerful, easy-to-use harness",
    "meta.description":
      "Riot is a powerful, easy-to-use local harness with a Rust core, built-in Chromium browser, and OS-level command sandbox. Connect Claude, GPT, DeepSeek, GLM, Kimi, Qwen, or Ollama to edit code, drive web pages, save interactive tools as local apps, run scheduled tasks, or deploy on a Linux server with Docker. Source-available, free for personal and noncommercial use.",
    "meta.og":
      "A powerful, easy-to-use local harness for any model, with built-in Chromium and an OS-level command sandbox. No third-party relay; source-available.",
    skip: "Skip to content",
    "nav.home": "Riot home",
    "nav.primary": "Primary",
    "nav.security": "Security",
    "nav.mobile": "Mobile",
    "nav.download": "Download",
    "nav.downloadShort": "Download",
    "menu.open": "Open menu",
    "menu.close": "Close menu",
    "lang.group": "Language",
    "footer.home": "Back to Riot home",
    "hero.badge": "Rust core · Local execution · Built-in browser & sandbox",
    "hero.heading": "A powerful, easy-to-use harness.",
    "hero.sub":
      "Connect any model to code, browse, and run tasks on your own machine.",
    "hero.download": "Download Riot",
    "hero.see": "See features",
    "hero.meta": "macOS · Windows · Linux server",
    "hero.demoHint": "Live Preview",
    "hero.demoActive": "Interactive · Move out to scroll",
    "hero.demoActiveTouch": "Exit preview",
    "hero.shieldHint": "Click to interact · Move out to scroll page",
    "hero.shieldAria": "Click to interact with Riot preview",
    "hero.scrollCue": "Scroll to live preview",
    "pager.aria": "Page sections",
    "pager.hero": "Home",
    "pager.preview": "Preview",
    "pager.harness": "Core",
    "pager.capabilities": "Features",
    "pager.security": "Security",
    "pager.download": "Download",
    "hero.demoFull": "Open fullscreen",
    "hero.demoTitle": "Riot workspace interactive preview",
    "hero.caption": "Riot workspace",
    "models.aria": "Supported model providers",
    "models.label": "Works with",
    "harness.eyebrow": "01 / Harness",
    "harness.title": "Solid Rust core,",
    "harness.sub": "built for real workflows.",
    "h.core.h": "Rust kernel & context control",
    "h.core.p": "Auto-compacts near limits, tracks cost, reconnects cleanly, and isolates crashes.",
    "h.models.h": "Multi-model adapters",
    "h.models.p": "Anthropic, OpenAI, and Ollama supported—switch models mid-session without losing context.",
    "h.lsp.h": "LSP loop & worktree rewind",
    "h.lsp.p": "Uses local language servers to catch errors immediately, with branching worktrees and file rewind.",
    "h.ask.h": "Plan mode & handoffs",
    "h.ask.p": "Inspect code and review a plan before edits; pause on decisions until you pick an option.",
    "h.gh.h": "GitHub PRs & project memory",
    "h.gh.p": "Open PRs, fix CI, draft review replies with gh, and keep per-repo conventions automatically.",
    "h.cli.h": "CLI & full extensibility",
    "h.cli.p": "Run headless jobs in scripts or CI with riot exec, plus MCP, skills, plugins, and hooks.",
    "group.more": "Beyond the editor",
    "cap.prev": "Previous",
    "cap.next": "Next",
    "cap.apps.h": "Local apps",
    "cap.apps.alt": "Apps: saved tools in the app library, updated with one sentence",
    "cap.apps.h4": "Save generated widgets as reusable tools",
    "cap.apps.p": "Pin chat widgets to your library, iterate in chat, or undo in one click.",
    "cap.browser.h": "Built-in browser",
    "cap.browser.alt": "Built-in browser: the agent navigates, fills forms, and clicks, with each step shown",
    "cap.browser.h4": "Embedded Chromium with element picking",
    "cap.browser.p": "Watch Chromium live in the side panel and click elements to attach DOM context.",
    "cap.multi.h": "Multi-agent",
    "cap.multi.alt": "Multi-agent: the main task splits search, analysis, and implementation across three sub-agents",
    "cap.multi.h4": "Fan out subtasks to background sub-agents",
    "cap.multi.p": "Split search, logs, and coding across background sub-agents into one workspace.",
    "cap.remote.h": "Remote access",
    "cap.remote.alt": "Remote access: a phone browser and desktop Riot share one session and terminal",
    "cap.remote.h4": "Continue a desktop session from another browser",
    "cap.remote.p": "Connect from any phone or laptop with live chat, terminal, and browser sync.",
    "cap.server.h": "Linux server deploy",
    "cap.server.alt": "Server deploy: run riot-server with Docker on a Linux server, then open it in a browser",
    "cap.server.h4": "Headless Docker image for 24/7 runs",
    "cap.server.p": "Run x86_64 / arm64 containers on your server and tune in over an SSH tunnel.",
    "cap.schedule.h": "Scheduled tasks",
    "cap.schedule.alt": "Schedules: a task list set to daily, weekdays, weekly, or delayed",
    "cap.schedule.h4": "Run recurring or delayed jobs automatically",
    "cap.schedule.p": "Run jobs daily, weekdays, or delayed, with automatic catch-up after sleep.",
    "cap.docs.h": "Local documents",
    "cap.docs.alt": "Documents: one request produces Word, Excel, PowerPoint, and PDF",
    "cap.docs.h4": "Create and edit Word, Excel, PowerPoint, and PDF",
    "cap.docs.p": "Generate or edit office files with local formula eval and layout checks.",
    "cap.pentest.h": "Authorized security testing",
    "cap.pentest.alt": "Security testing: only authorized sites are tested, and findings are a report sorted by severity",
    "cap.pentest.h4": "Built-in web security scans with scoped guards",
    "cap.pentest.p": "Run scoped crawl, fuzz, and secret scans with strict out-of-scope approval.",
    "security.eyebrow": "02 / Security",
    "security.line1": "Local execution,",
    "security.line2": "with clear boundaries.",
    "sec.data.h": "Direct to your model provider",
    "sec.data.p":
      "Tools run locally on your machine. When using a remote model, only the context needed for the task is sent to the API provider you configured.",
    "sec.sandbox.h": "OS-level command sandbox",
    "sec.sandbox.p":
      "On by default on macOS and Linux, restricting agent commands to write only inside the project directory. On Windows, install the OS sandbox once in Settings.",
    "sec.trust.h": "Project trust gate",
    "sec.trust.p":
      "Hooks, skills, and commands bundled in a cloned repository do not load until you click Trust, preventing untrusted repos from running code on open.",
    "sec.perm.h": "Three permission modes",
    "sec.perm.p":
      "Pick Ask every time, Auto, or Allow all per task. Auto runs commands directly only when the sandbox is active; without it, Riot still prompts.",
    "sec.apps.h": "Sandboxed local apps",
    "sec.apps.p":
      "Saved apps run in a sandboxed page with allowed domains and background services declared up front. Imported apps require reviewing that manifest before opening.",
    "sec.exec.h": "Fail-safe headless CI",
    "sec.exec.p":
      "When riot exec runs unattended in scripts or CI, any action that would require approval is denied, reported back to the model, and summarized on stderr before exit.",
    "download.eyebrow": "03 / Download",
    "download.title": "Download Riot",
    "download.detect": "Choose your system.",
    "download.recommend": "Recommended",
    "dl.mac.desc":
      "Signed and notarized for macOS. Drag into Applications and add a model API key.",
    "dl.mac.btn": "Download for macOS",
    "dl.win.desc": "Run the installer, then add a model API key in Settings.",
    "dl.win.btn": "Download for Windows",
    "dl.win.first": "If SmartScreen blocks the first run, click More info → Run anyway.",
    "dl.linux.h": "Linux server",
    "dl.linux.sub": "Docker image · x86_64 / arm64",
    "dl.copy": "Copy",
    "dl.copyAria": "Copy command",
    "dl.copyDone": "Copied",
    "dl.copyFail": "Copy it manually",
    "dl.deploy": "Deploy guide",
    "dl.deployHref":
      "https://github.com/riot-org/Riot/blob/master/README.en.md#linux-server",
    "dl.note":
      "Source-available. Free for personal and noncommercial use; commercial use needs a separate license.",
    "dl.source": "Source and build notes",
    "os.mac.label": "Download for macOS",
    "os.mac.meta": ".dmg · Apple Silicon only",
    "os.win.label": "Download for Windows",
    "os.win.meta": "NSIS installer · x64",
    "os.linux":
      "There is no desktop build for Linux. Deploy the server image with Docker below.",
    "os.mac.note":
      "The macOS build only supports Apple Silicon (M1 and later). It does not run on Intel Macs.",
    "os.win.note": "The Windows installer is for x64 machines.",
    size: "about {n} MB",
    "footer.tag": "A powerful, easy-to-use harness.",
    "footer.nav": "Resources",
    "footer.arch": "Architecture",
    "footer.releases": "Releases",
    "footer.security": "Security",
  },
};

function currentLang() {
  return document.documentElement.dataset.lang === "en" ? "en" : "zh";
}

function t(key) {
  const pack = I18N[currentLang()] || I18N.zh;
  return pack[key] ?? I18N.zh[key] ?? key;
}

function applyI18n() {
  const lang = currentLang();
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.title = t("meta.title");
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", t("meta.description"));
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", t("meta.title"));
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute("content", t("meta.og"));
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    el.alt = t(el.dataset.i18nAlt);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle));
  });
  document.querySelectorAll("[data-i18n-href]").forEach((el) => {
    el.href = t(el.dataset.i18nHref);
  });
  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    const on = btn.dataset.setLang === lang;
    btn.setAttribute("aria-pressed", String(on));
    btn.classList.toggle("is-current", on);
  });
}

function setLang(lang) {
  if (lang !== "en" && lang !== "zh") return;
  document.documentElement.dataset.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* 隐私模式 */
  }
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  const menu = document.getElementById("mobile-menu");
  const burger = document.getElementById("nav-burger");
  if (menu && burger && !menu.hidden) {
    menu.hidden = true;
    burger.setAttribute("aria-expanded", "false");
  }
  applyI18n();
  applyOS();
  initDownloadMeta();
  syncDemoLang(lang, false);
}

function syncDemoLang(lang, initial) {
  const frame = document.getElementById("riot-demo-frame");
  if (!frame) return;
  if (initial) {
    const targetSrc = `demo/index.html?lang=${lang}`;
    if (frame.getAttribute("src") !== targetSrc) {
      frame.setAttribute("src", targetSrc);
    }
    return;
  }
  try {
    frame.contentWindow?.postMessage({ type: "riot-demo-lang", lang }, "*");
  } catch {
    /* ignore */
  }
}

function initI18n() {
  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => setLang(btn.dataset.setLang));
  });
  applyI18n();
  syncDemoLang(currentLang(), true);
}

/* ---------- 鼠标追光边框 ---------- */
function initSpotlight() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let active = null;
  document.addEventListener(
    "pointermove",
    (e) => {
      const card = e.target.closest?.(".spotlight-card");
      if (!card) {
        active = null;
        return;
      }
      active = card;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerleave",
    () => {
      active = null;
    },
    { passive: true },
  );
  void active;
}

/** 全站统一版本号，注入 HTML 里所有 .js-version 占位。拉到最新 Release 后再改。 */
let VERSION = "";

function versionLabel(tag) {
  const v = String(tag || "")
    .replace(/^Riot_/i, "")
    .replace(/^v/i, "");
  return v ? `v${v}` : "";
}

function pickAsset(assets, suffix) {
  return (assets || []).find(
    (a) => typeof a.name === "string" && a.name.endsWith(suffix),
  );
}

function assetInfo(assets, suffix) {
  const a = pickAsset(assets, suffix);
  if (!a) return { url: "", size: 0 };
  return { url: a.browser_download_url, size: Number(a.size) || 0 };
}

function formatSize(bytes) {
  if (!bytes) return "";
  return t("size").replace("{n}", String(Math.round(bytes / (1024 * 1024))));
}

async function loadLatestRelease() {
  try {
    const cached = sessionStorage.getItem(RELEASE_CACHE);
    if (cached) {
      const { t, data } = JSON.parse(cached);
      // 只信任 TTL 内的缓存；过期就重新请求，保证发新版后很快能看到
      if (data && Date.now() - t < RELEASE_TTL) return data;
    }
  } catch {
    /* 隐私模式 / 禁用存储 / 旧格式 */
  }
  const res = await fetch(RELEASES_API, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`releases/latest ${res.status}`);
  const data = await res.json();
  const slim = {
    tag: data.tag_name,
    mac: assetInfo(data.assets, "_aarch64.dmg"),
    win: assetInfo(data.assets, "_x64-setup.exe"),
  };
  try {
    sessionStorage.setItem(
      RELEASE_CACHE,
      JSON.stringify({ t: Date.now(), data: slim }),
    );
  } catch {
    /* ignore */
  }
  return slim;
}

async function initDownloads() {
  try {
    const latest = await loadLatestRelease();
    if (latest.mac?.url) {
      DOWNLOADS.mac.url = latest.mac.url;
      DOWNLOADS.mac.size = latest.mac.size;
    }
    if (latest.win?.url) {
      DOWNLOADS.win.url = latest.win.url;
      DOWNLOADS.win.size = latest.win.size;
    }
    VERSION = versionLabel(latest.tag);
  } catch {
    /* 没网就停在 Release 页 */
  }
  applyOS();
  initVersion();
  initDownloadMeta();
}

const OS_ICONS = {
  mac: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>',
  win: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5 10.5 4.4v7.1H3V5.5ZM3 12.5h7.5v7.1L3 18.5v-6ZM11.5 4.25 21 3v8.5h-9.5V4.25ZM21 12.5V21l-9.5-1.35V12.5H21Z"/></svg>',
};

/** Touch devices should see desktop download options, not a macOS installer. */
function detectOS() {
  const platform =
    navigator.userAgentData?.platform || navigator.platform || "";
  const ua = navigator.userAgent || "";
  if (
    /Android|iPhone|iPad|iPod/i.test(ua) ||
    (/Mac/i.test(platform) && navigator.maxTouchPoints > 1)
  )
    return null;
  if (/mac/i.test(platform) || /Mac OS X|Macintosh/i.test(ua)) return "mac";
  if (/win/i.test(platform) || /Windows/i.test(ua)) return "win";
  return null;
}

function applyOS() {
  document.querySelectorAll(".js-dl-mac").forEach((link) => {
    link.href = DOWNLOADS.mac.url;
  });
  document.querySelectorAll(".js-dl-win").forEach((link) => {
    link.href = DOWNLOADS.win.url;
  });
  const os = detectOS();
  if (!os) {
    if (/Linux/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent)) {
      document.getElementById("download-detect").textContent = t("os.linux");
    }
    return;
  }
  const download = DOWNLOADS[os];
  document.querySelectorAll(".js-primary-download").forEach((link) => {
    link.href = download.url;
  });
  document.getElementById("hero-download-label").textContent = t(download.labelKey);
  document.getElementById("hero-os-icon").innerHTML = OS_ICONS[os];
  document.getElementById("hero-download-meta").textContent = t(download.metaKey);
  document.getElementById("download-detect").textContent =
    os === "mac" ? t("os.mac.note") : t("os.win.note");
  const card = document.getElementById(
    os === "mac" ? "dl-card-mac" : "dl-card-win",
  );
  card.classList.add("recommended");
  card.querySelector(".dl-recommend").hidden = false;
}

function initNav() {
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 32);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initMobileMenu() {
  const burger = document.getElementById("nav-burger");
  const menu = document.getElementById("mobile-menu");
  const desktop = window.matchMedia("(min-width: 701px)");
  const setOpen = (open) => {
    menu.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? t("menu.close") : t("menu.open"));
  };
  burger.addEventListener("click", () => setOpen(menu.hidden));
  menu.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      setOpen(false);
      if (link.hash) {
        const target = document.getElementById(link.hash.slice(1));
        if (target) {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      } else {
        burger.focus();
      }
    }),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      setOpen(false);
      burger.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (
      !menu.hidden &&
      !menu.contains(event.target) &&
      !burger.contains(event.target)
    )
      setOpen(false);
  });
  document.addEventListener("focusin", (event) => {
    if (
      !menu.hidden &&
      !menu.contains(event.target) &&
      !burger.contains(event.target)
    )
      setOpen(false);
  });
  desktop.addEventListener("change", () => {
    if (desktop.matches) setOpen(false);
  });
}

/** 页脚年份 */
function initYear() {
  const el = document.getElementById("year");
  if (el) el.textContent = String(new Date().getFullYear());
}

/** 统一注入版本号。没拉到 Release 时占位藏着，避免文案里写死某一个版本。 */
function initVersion() {
  document.querySelectorAll(".js-version").forEach((el) => {
    el.textContent = VERSION;
  });
  document.querySelectorAll(".js-ver").forEach((el) => {
    el.hidden = !VERSION;
  });
}

/** 下载卡片底下的「v0.1.1 · 约 158 MB」跟资产走，包变大了不用改文案。 */
function initDownloadMeta() {
  document.querySelectorAll(".dl-meta[data-os]").forEach((el) => {
    const os = el.getAttribute("data-os");
    const parts = [];
    if (VERSION) parts.push(VERSION);
    if (DOWNLOADS[os]?.size) parts.push(formatSize(DOWNLOADS[os].size));
    el.textContent = parts.join(" · ");
  });
}

/** 区块滚到视口时淡入。同一组卡片错开一点出场；减少动态效果时直接显示。 */
function initReveal() {
  const groups = [
    ".product-preview",
    ".section-heading",
    ".dev-card",
    ".cap-carousel",
    ".principles > article",
    ".download-heading",
    ".dl-grid > .dl-card",
    ".dl-server",
  ];
  const items = [];
  groups.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", `${(i % 3) * 0.08}s`);
      items.push(el);
    });
  });
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -4% 0px" },
  );
  items.forEach((el) => io.observe(el));
}

/** 复制按钮：data-copy 指向要复制文本的元素 id。 */
function initCopy() {
  document.querySelectorAll(".copy-btn[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const source = document.getElementById(btn.dataset.copy);
      if (!source) return;
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        btn.textContent = t("dl.copyDone");
      } catch {
        btn.textContent = t("dl.copyFail");
      }
      setTimeout(() => {
        btn.textContent = t("dl.copy");
      }, 1600);
    });
  });
}

function initDemoScale() {
  const screen = document.getElementById("mac-screen");
  const viewport = document.getElementById("mac-viewport");
  if (!screen || !viewport) return;

  const LOGICAL_W = 1440;
  const apply = () => {
    const w = screen.clientWidth;
    if (window.innerWidth <= 640 || w <= 0) {
      viewport.style.transform = "";
      return;
    }
    const scale = w / LOGICAL_W;
    viewport.style.transform = `scale(${scale})`;
  };

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(apply);
    ro.observe(screen);
  }
  window.addEventListener("resize", apply, { passive: true });
  apply();
}

function initDemoShield() {
  const device = document.getElementById("mac-device");
  const shield = document.getElementById("mac-shield");
  const pill = document.getElementById("mac-live-pill");
  const label = document.getElementById("mac-live-label");
  if (!device || !shield || !pill || !label) return;

  let active = false;
  let leaveTimer = 0;

  const isDesktopPointer = () =>
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const syncLabel = () => {
    const key = active
      ? isDesktopPointer()
        ? "hero.demoActive"
        : "hero.demoActiveTouch"
      : "hero.demoHint";
    label.dataset.i18n = key;
    label.textContent = t(key);
  };

  const setInteractive = (next) => {
    if (leaveTimer) {
      window.clearTimeout(leaveTimer);
      leaveTimer = 0;
    }
    active = Boolean(next);
    device.classList.toggle("is-interactive", active);
    shield.tabIndex = active ? -1 : 0;
    shield.setAttribute("aria-hidden", String(active));
    pill.setAttribute("aria-pressed", String(active));
    syncLabel();
  };

  shield.addEventListener("click", () => setInteractive(true));
  pill.addEventListener("click", () => setInteractive(!active));

  device.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse" || !active) return;
    window.clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => {
      leaveTimer = 0;
      setInteractive(false);
    }, 350);
  });

  device.addEventListener("pointerenter", () => {
    if (leaveTimer) {
      window.clearTimeout(leaveTimer);
      leaveTimer = 0;
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (active && !device.contains(e.target)) setInteractive(false);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) setInteractive(false);
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!active) return;
      const r = device.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) {
        setInteractive(false);
      }
    },
    { passive: true },
  );

  window.addEventListener(
    "resize",
    () => {
      if (active) syncLabel();
    },
    { passive: true },
  );

  setInteractive(false);
}

function initMacClock() {
  const el = document.getElementById("mac-clock");
  if (!el) return;
  const update = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    el.textContent = `${hh}:${mm}`;
  };
  update();
  window.setInterval(update, 30_000);
}

/** 02 延伸能力横向滚动轨道：标签直达、箭头切换、拖拽与进度条。 */
function initCapCarousel() {
  const rail = document.getElementById("cap-rail");
  const wrap = document.getElementById("cap-rail-wrap");
  const tabsEl = document.getElementById("cap-tabs");
  const prevBtn = document.getElementById("cap-prev");
  const nextBtn = document.getElementById("cap-next");
  const countEl = document.getElementById("cap-count");
  const barEl = document.getElementById("cap-progress-bar");
  if (!rail) return;

  const cards = [...rail.querySelectorAll(".capability")];
  const tabs = [...(tabsEl?.querySelectorAll(".cap-tab") || [])];
  if (!cards.length) return;

  const pad2 = (n) => String(n).padStart(2, "0");

  const sync = () => {
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const x = rail.scrollLeft;

    let idx = 0;
    if (maxScroll > 4 && x >= maxScroll - 8) {
      idx = cards.length - 1;
    } else {
      let bestDist = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.offsetLeft - x);
        if (dist < bestDist) {
          bestDist = dist;
          idx = i;
        }
      });
    }

    tabs.forEach((tab, i) => {
      const active = i === idx;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      if (active && tabsEl) {
        const leftEdge = tab.offsetLeft;
        const rightEdge = leftEdge + tab.offsetWidth;
        if (leftEdge < tabsEl.scrollLeft) {
          tabsEl.scrollLeft = Math.max(0, leftEdge - 8);
        } else if (rightEdge > tabsEl.scrollLeft + tabsEl.clientWidth) {
          tabsEl.scrollLeft = rightEdge - tabsEl.clientWidth + 8;
        }
      }
    });

    if (countEl) countEl.textContent = `${pad2(idx + 1)} / ${pad2(cards.length)}`;
    if (prevBtn) prevBtn.disabled = x <= 4;
    if (nextBtn) nextBtn.disabled = x >= maxScroll - 4;
    if (wrap) wrap.classList.toggle("is-end", maxScroll <= 4 || x >= maxScroll - 8);

    if (barEl) {
      const pct = maxScroll <= 4 ? 100 : 12.5 + (x / maxScroll) * 87.5;
      barEl.style.width = `${Math.min(100, Math.max(12.5, pct)).toFixed(2)}%`;
    }
  };

  let rafId = 0;
  rail.addEventListener(
    "scroll",
    () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        sync();
      });
    },
    { passive: true },
  );

  const scrollToCard = (idx) => {
    const target = cards[Math.max(0, Math.min(cards.length - 1, idx))];
    if (!target) return;
    rail.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const idx = Number(tab.dataset.capIdx);
      if (Number.isFinite(idx)) scrollToCard(idx);
    });
  });

  const stride = () => {
    const cardW = cards[0]?.offsetWidth || 420;
    const gap = 16;
    return cardW + gap;
  };
  prevBtn?.addEventListener("click", () => {
    rail.scrollBy({ left: -stride(), behavior: "smooth" });
  });
  nextBtn?.addEventListener("click", () => {
    rail.scrollBy({ left: stride(), behavior: "smooth" });
  });

  rail.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      rail.scrollBy({ left: stride(), behavior: "smooth" });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      rail.scrollBy({ left: -stride(), behavior: "smooth" });
    }
  });

  // 鼠标按住拖拽横向滚动
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragging = false;
  rail.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartScroll = rail.scrollLeft;
    rail.classList.add("is-dragging");
    rail.setPointerCapture(e.pointerId);
  });
  rail.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rail.scrollLeft = dragStartScroll - (e.clientX - dragStartX);
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove("is-dragging");
  };
  rail.addEventListener("pointerup", endDrag);
  rail.addEventListener("pointercancel", endDrag);

  window.addEventListener("resize", sync, { passive: true });
  sync();
}

/** 桌面端原生 CSS Scroll Snap：保持自由顺滑滚动，松手后由浏览器原生吸附到最近整屏。 */
function initPageSnap() {
  const screens = [...document.querySelectorAll("[data-snap]")];
  const dotsWrap = document.getElementById("page-dots");
  const dots = [...document.querySelectorAll("[data-snap-dot]")];
  const navEl = document.getElementById("nav");
  if (!screens.length || !dotsWrap) return;

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  let rafId = 0;

  const isSnapEnabled = () =>
    window.innerWidth >= 1024 &&
    window.innerHeight >= 680 &&
    !reduceQuery.matches &&
    fineQuery.matches;

  const getNavH = () => navEl?.offsetHeight || 64;

  const getTargetY = (idx) => {
    const maxY = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    if (idx <= 0) return 0;
    if (idx >= screens.length - 1) return maxY;
    const top = Math.round(screens[idx].offsetTop - getNavH());
    return Math.max(0, Math.min(maxY, top));
  };

  const nearestIndex = () => {
    const y = window.scrollY;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < screens.length; i += 1) {
      const dist = Math.abs(getTargetY(i) - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const setActiveDot = (idx) => {
    dots.forEach((dot, i) => {
      const on = i === idx;
      dot.classList.toggle("is-active", on);
      if (on) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  const goTo = (rawIdx) => {
    const idx = Math.max(0, Math.min(screens.length - 1, rawIdx));
    setActiveDot(idx);
    window.scrollTo({ top: getTargetY(idx), behavior: "smooth" });
  };

  const syncMode = () => {
    const on = isSnapEnabled();
    document.documentElement.classList.toggle("is-snap-mode", on);
    dotsWrap.hidden = !on;
    if (on) setActiveDot(nearestIndex());
  };

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.dataset.snapDot);
      if (Number.isFinite(idx)) goTo(idx);
    });
  });

  document.addEventListener("click", (e) => {
    if (!isSnapEnabled()) return;
    const link = e.target.closest?.('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash.length < 2) return;

    let targetIdx = -1;
    if (hash === "#top") {
      targetIdx = 0;
    } else {
      const id = hash.slice(1);
      targetIdx = screens.findIndex((s) => s.id === id);
    }
    if (targetIdx < 0) return;

    e.preventDefault();
    goTo(targetIdx);
    try {
      window.history.replaceState(null, "", hash === "#top" ? "#top" : hash);
    } catch {
      /* ignore */
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!isSnapEnabled() || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        setActiveDot(nearestIndex());
      });
    },
    { passive: true },
  );

  window.addEventListener("resize", syncMode, { passive: true });
  reduceQuery.addEventListener?.("change", syncMode);
  fineQuery.addEventListener?.("change", syncMode);
  syncMode();
}

initI18n();
initCapCarousel();
initDemoScale();
initDemoShield();
initPageSnap();
initMacClock();
initSpotlight();
applyOS();
initDownloads();
initNav();
initMobileMenu();
initYear();
initReveal();
initCopy();
