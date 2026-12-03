import type {
  AppearanceApplied,
  HostAppearance,
  HostChannel,
  LinkStatus,
  Transport,
} from "@riot-types";
import { TransportDisconnected } from "@riot-types";
import { setLocaleChoice } from "@riot-i18n";

export type {
  AppearanceApplied,
  HostAppearance,
  HostChannel,
  LinkStatus,
  Transport,
};
export { TransportDisconnected };

/* ── 官网与 Demo 语言同步 ───────────────────────────── */
function syncInitialLocale(): "zh" | "en" {
  let lang: "zh" | "en" | null = null;
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "en" || q === "zh") lang = q;
    if (!lang) {
      const saved = window.localStorage.getItem("riot.locale");
      if (saved === "en-US") lang = "en";
      else if (saved === "zh-CN") lang = "zh";
    }
    if (!lang) {
      lang = (navigator.language || "").toLowerCase().startsWith("en") ? "en" : "zh";
    }
    window.localStorage.setItem("riot.locale", lang === "en" ? "en-US" : "zh-CN");
  } catch {
    lang = "zh";
  }
  return lang;
}

const INITIAL_LANG = syncInitialLocale();

if (typeof window !== "undefined") {
  try {
    // 1440px 逻辑桌面宽下，280(侧栏) + 660(对话) + 500(浏览器) 三栏比例最协调。
    if (!window.localStorage.getItem("riot.layout.drawer")) {
      window.localStorage.setItem("riot.layout.drawer", "500");
    }
  } catch {
    /* ignore */
  }

  // 嵌在官网首屏 iframe 里时，阻止应用冷启动时的自动 focus 把父页面往下滚动。
  // 一旦用户在 iframe 内发生点击或键盘输入，立刻恢复原生 focus。
  if (window.self !== window.top) {
    const origFocus = HTMLElement.prototype.focus;
    let allowFocus = false;
    const unlock = () => {
      allowFocus = true;
    };
    window.addEventListener("pointerdown", unlock, { capture: true, once: true });
    window.addEventListener("keydown", unlock, { capture: true, once: true });
    window.setTimeout(unlock, 2500);
    HTMLElement.prototype.focus = function (options?: FocusOptions) {
      if (!allowFocus) return;
      return origFocus.call(this, options);
    };
  }

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "riot-demo-lang" && (data.lang === "zh" || data.lang === "en")) {
      setLocaleChoice(data.lang === "en" ? "en-US" : "zh-CN");
    }
  });
}

/* ── 虚拟仓库文件与 Diff ──────────────────────────── */
const VIRTUAL_FILES: Record<string, string> = {
  "/workspace/acme-api/Cargo.toml": `[package]
name = "acme-api"
version = "0.4.2"
edition = "2024"

[dependencies]
axum = "0.8"
jsonwebtoken = "9.3"
serde = { version = "1", features = ["derive"] }
tokio = { version = "1", features = ["full"] }
`,
  "/workspace/acme-api/README.md": `# acme-api

Authentication and session gateway service.

## Running tests

\`\`\`bash
cargo test --workspace
\`\`\`
`,
  "/workspace/acme-api/src/main.rs": `mod auth;

#[tokio::main]
async fn main() {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8080")
        .await
        .expect("bind port 8080");
    println!("acme-api listening on 127.0.0.1:8080");
    drop(listener);
}
`,
  "/workspace/acme-api/src/auth/jwt.rs": `use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, PartialEq, Eq)]
pub enum AuthError {
    Expired,
    InvalidSignature,
}

pub fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

/// Validates token expiration with explicit clock-skew leeway.
pub fn verify_exp(exp: u64, now: u64, leeway_secs: u64) -> Result<(), AuthError> {
    if exp.saturating_add(leeway_secs) <= now {
        return Err(AuthError::Expired);
    }
    Ok(())
}
`,
  "/workspace/acme-api/tests/jwt_ttl.rs": `use acme_api::auth::jwt::{verify_exp, AuthError};

#[test]
fn rejects_exact_boundary_expiration() {
    assert_eq!(verify_exp(1000, 1000, 0), Err(AuthError::Expired));
}

#[test]
fn honors_leeway_window() {
    assert_eq!(verify_exp(1000, 1015, 30), Ok(()));
    assert_eq!(verify_exp(1000, 1030, 30), Err(AuthError::Expired));
}
`,
  "/workspace/web-console/package.json": `{
  "name": "web-console",
  "private": true,
  "version": "1.2.0",
  "scripts": {
    "dev": "vite",
    "test": "vitest run"
  }
}
`,
};

const NOW = Date.now();

/* ── 演示会话与数据状态 ───────────────────────────── */
const demoConfig = {
  providers: [
    {
      id: "anthropic",
      name: "Anthropic",
      protocol: "anthropic",
      baseUrl: "https://api.anthropic.com",
      apiKeyEnv: "ANTHROPIC_API_KEY",
      sampling: {},
      models: [
        {
          id: "claude-sonnet-4-5",
          name: "Claude Sonnet 4.5",
          vision: true,
          contextWindow: 200_000,
          price: { input: 3, output: 15, cacheRead: 0.3 },
        },
        {
          id: "claude-opus-4-5",
          name: "Claude Opus 4.5",
          vision: true,
          contextWindow: 200_000,
          price: { input: 15, output: 75, cacheRead: 1.5 },
        },
      ],
    },
    {
      id: "deepseek",
      name: "DeepSeek",
      protocol: "openai",
      baseUrl: "https://api.deepseek.com",
      apiKeyEnv: "DEEPSEEK_API_KEY",
      sampling: {},
      models: [
        {
          id: "deepseek-chat",
          name: "DeepSeek Chat",
          vision: false,
          contextWindow: 128_000,
          price: { input: 0.27, output: 1.1, cacheRead: 0.07 },
        },
        {
          id: "deepseek-reasoner",
          name: "DeepSeek Reasoner",
          vision: false,
          contextWindow: 128_000,
          price: { input: 0.55, output: 2.19, cacheRead: 0.14 },
        },
      ],
    },
    {
      id: "ollama",
      name: "Ollama (Local)",
      protocol: "openai",
      baseUrl: "http://127.0.0.1:11434/v1",
      apiKeyEnv: "OLLAMA_API_KEY",
      sampling: {},
      models: [
        {
          id: "qwen2.5-coder:14b",
          name: "Qwen 2.5 Coder 14B",
          vision: false,
          contextWindow: 32_768,
        },
      ],
    },
  ],
  activeProvider: "anthropic",
  activeModel: "claude-sonnet-4-5",
  projects: ["/workspace/acme-api", "/workspace/web-console"],
  defaultMode: "auto",
  askTimeoutSecs: 300,
  maxTurns: 40,
  web: {
    fetchEnabled: true,
    searchEnabled: true,
    searxngUrl: "",
    distillModel: "",
  },
  mcpServers: [
    {
      id: "github",
      name: "GitHub",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-github"],
      enabled: true,
    },
  ],
  plugins: [],
  pluginMarketplaces: [],
  prompts: [],
  compactThresholdTokens: 160_000,
  visionModel: "",
  subagentModel: "",
  sandbox: "workspaceWrite",
  sandboxAllowRead: [],
  sessionRecall: true,
  nextStep: true,
  remote: { enabled: false, bind: "loopback", port: 7823 },
};

const isEn = INITIAL_LANG === "en";

const sessions: Array<Record<string, unknown>> = [
  {
    id: "demo-perm",
    root: "/workspace/acme-api",
    title: isEn ? "Run tests & approve command" : "运行测试与权限确认",
    seq: 1,
    sampling: {},
    mode: "ask",
    planning: false,
    thinking: { mode: "fixed", level: "medium" },
    multitask: false,
    pythonVenv: null,
    systemPrompt: null,
    provider: "anthropic",
    model: "claude-sonnet-4-5",
    busy: false,
    awaitingUser: true,
    forkedFrom: null,
    createdAtMs: NOW - 35 * 60_000,
  },
  {
    id: "demo-ask",
    root: "/workspace/web-console",
    title: isEn ? "Session expiration strategy" : "登录会话过期策略决策",
    seq: 2,
    sampling: {},
    mode: "auto",
    planning: false,
    thinking: { mode: "fixed", level: "medium" },
    multitask: false,
    pythonVenv: null,
    systemPrompt: null,
    provider: "deepseek",
    model: "deepseek-chat",
    busy: false,
    awaitingUser: true,
    forkedFrom: null,
    createdAtMs: NOW - 18 * 60_000,
  },
  {
    id: "demo-main",
    root: "/workspace/acme-api",
    title: isEn ? "Fix JWT boundary check & tests" : "修复 JWT 过期边界校验并补测试",
    seq: 3,
    sampling: {},
    mode: "auto",
    planning: false,
    thinking: { mode: "fixed", level: "high" },
    multitask: false,
    pythonVenv: null,
    systemPrompt: null,
    provider: "anthropic",
    model: "claude-sonnet-4-5",
    busy: false,
    awaitingUser: false,
    forkedFrom: null,
    createdAtMs: NOW - 4 * 60_000,
  },
];

const histories: Record<string, { messages: Array<Record<string, unknown>>; pendingAsks: Array<Record<string, unknown>> }> = {
  "demo-perm": {
    messages: [
      {
        id: "p-u1",
        role: "user",
        content: [
          {
            type: "text",
            text: isEn
              ? "Run the workspace test suite and verify all auth tests pass."
              : "跑一下整个 workspace 的测试，确认认证模块全部通过。",
          },
        ],
      },
      {
        id: "p-a1",
        role: "assistant",
        content: [
          {
            type: "text",
            text: isEn
              ? "I'll run `cargo test --workspace` in `/workspace/acme-api`."
              : "我先在 `/workspace/acme-api` 下运行 `cargo test --workspace`。",
          },
          {
            type: "tool_use",
            id: "p-tu-1",
            name: "Bash",
            input: {
              command: "cargo test --workspace",
              description: isEn ? "Run workspace test suite" : "运行项目测试套件",
            },
          },
        ],
        usage: {
          input_tokens: 18200,
          output_tokens: 190,
          cache_read_tokens: 12000,
          cache_creation_tokens: 0,
        },
      },
    ],
    pendingAsks: [
      {
        request_id: "req-perm-1",
        detail: {
          tool_name: "Bash",
          tool_use_id: "p-tu-1",
          summary: { key: "transcript.permission.title" },
          reason: { kind: "mode", mode: "ask" },
          preview: {
            kind: "command",
            cwd: "/workspace/acme-api",
            command: "cargo test --workspace",
          },
          suggestions: [
            {
              type: "add_rule",
              decision: "allow",
              tool: "Bash",
              pattern: "cargo test *",
              scope: "project",
            },
          ],
        },
      },
    ],
  },
  "demo-ask": {
    messages: [
      {
        id: "a-u1",
        role: "user",
        content: [
          {
            type: "text",
            text: isEn
              ? "Refactor the login timeout behavior in web-console."
              : "帮我重构 web-console 里的登录超时续期逻辑。",
          },
        ],
      },
      {
        id: "a-a1",
        role: "assistant",
        content: [
          {
            type: "tool_use",
            id: "a-tu-1",
            name: "AskUserQuestion",
            input: {
              question: isEn
                ? "How should session expiration be handled?"
                : "会话过期策略希望怎么处理？",
            },
          },
        ],
        usage: {
          input_tokens: 24500,
          output_tokens: 210,
          cache_read_tokens: 16000,
          cache_creation_tokens: 0,
        },
      },
    ],
    pendingAsks: [
      {
        request_id: "req-ask-1",
        detail: {
          tool_name: "AskUserQuestion",
          tool_use_id: "a-tu-1",
          summary: { key: "transcript.ask.ariaLabel" },
          reason: { kind: "mode", mode: "auto" },
          suggestions: [],
          preview: {
            kind: "choice",
            allow_multiple: false,
            question: isEn
              ? "How should session expiration be handled?"
              : "会话过期策略希望怎么处理？",
            options: [
              {
                id: "sliding",
                label: isEn
                  ? "Sliding expiration (renew on each active request)"
                  : "沿用滑动过期（每次请求自动续期）",
              },
              {
                id: "refresh",
                label: isEn
                  ? "Fixed TTL + Refresh Token rotation"
                  : "固定 TTL + Refresh Token 轮换",
              },
            ],
          },
        },
      },
    ],
  },
  "demo-main": {
    messages: [
      {
        id: "m-u1",
        role: "user",
        content: [
          {
            type: "text",
            text: isEn
              ? "Check the boundary condition for expired JWT tokens in src/auth/jwt.rs, fix it, and run tests."
              : "帮我排查 src/auth/jwt.rs 里 token 过期边界校验的问题，修好后跑测试验证。",
          },
        ],
      },
      {
        id: "m-a1",
        role: "assistant",
        content: [
          {
            type: "thinking",
            duration_ms: 1420,
            text: isEn
              ? "Inspecting `src/auth/jwt.rs` to check how `exp` is compared against current timestamp and leeway."
              : "先读取 `src/auth/jwt.rs`，确认 `exp` 与当前时间戳及 leeway 窗口的边界比较逻辑。",
          },
          {
            type: "tool_use",
            id: "tu-read-1",
            name: "Read",
            input: { file_path: "src/auth/jwt.rs" },
          },
        ],
      },
      {
        id: "m-tr-1",
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "tu-read-1",
            is_error: false,
            content: {
              type: "text",
              text: "18: pub fn verify_exp(exp: u64, now: u64, leeway_secs: u64) -> Result<(), AuthError> {\n19:     if exp + leeway_secs < now { return Err(AuthError::Expired); }\n20:     Ok(())\n21: }",
            },
          },
        ],
      },
      {
        id: "m-a2",
        role: "assistant",
        content: [
          {
            type: "tool_use",
            id: "tu-edit-1",
            name: "Edit",
            input: {
              file_path: "src/auth/jwt.rs",
              old_string: "    if exp + leeway_secs < now { return Err(AuthError::Expired); }",
              new_string: "    if exp.saturating_add(leeway_secs) <= now {\n        return Err(AuthError::Expired);\n    }",
            },
          },
          {
            type: "tool_use",
            id: "tu-bash-1",
            name: "Bash",
            input: {
              command: "cargo test --workspace",
              description: isEn ? "Run workspace test suite" : "运行 workspace 测试",
            },
          },
        ],
      },
      {
        id: "m-tr-2",
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "tu-edit-1",
            is_error: false,
            content: { type: "text", text: "Updated src/auth/jwt.rs" },
          },
          {
            type: "tool_result",
            tool_use_id: "tu-bash-1",
            is_error: false,
            content: {
              type: "text",
              text: "running 4 tests\ntest auth::jwt::tests::valid_token ... ok\ntest rejects_exact_boundary_expiration ... ok\ntest honors_leeway_window ... ok\ntest result: ok. 4 passed; 0 failed",
            },
          },
        ],
      },
      {
        id: "m-a3",
        role: "assistant",
        content: [
          {
            type: "text",
            text: isEn
              ? "Fixed the boundary check in `src/auth/jwt.rs`:\n\n1. Changed `< now` to `<= now` so tokens at exact expiration are rejected.\n2. Used `saturating_add(leeway_secs)` to avoid `u64` overflow.\n3. Added unit tests in `tests/jwt_ttl.rs` and verified `cargo test --workspace` passes (`4 passed; 0 failed`)."
              : "已修复 `src/auth/jwt.rs` 的过期边界问题：\n\n1. 将 `< now` 改为 `<= now`，确保刚好到达过期时间点即拒绝。\n2. 改用 `exp.saturating_add(leeway_secs)` 避免 `u64` 溢出。\n3. 在 `tests/jwt_ttl.rs` 补充了边界用例，`cargo test --workspace` 全部通过（`4 passed; 0 failed`）。",
          },
          {
            type: "tool_use",
            id: "tu-next-1",
            name: "NextStep",
            input: {
              recap: isEn
                ? "Fixed exact-boundary JWT expiration and verified 4 workspace tests pass."
                : "已修复 JWT 边界过期判断，补充 2 个单测并跑通全部测试。",
              ask: isEn ? "What would you like to do next?" : "接下来继续哪一步？",
              options: isEn
                ? ["Review diff in panel", "Draft PR summary"]
                : ["生成 PR 描述", "检查还有无其他溢出点"],
            },
          },
        ],
        usage: {
          input_tokens: 76400,
          output_tokens: 1840,
          cache_read_tokens: 61200,
          cache_creation_tokens: 2400,
        },
      },
      {
        id: "m-tr-3",
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "tu-next-1",
            is_error: false,
            content: { type: "text", text: "ok" },
          },
        ],
      },
    ],
    pendingAsks: [],
  },
};

const appStorage = new Map<string, Record<string, unknown>>();

const DEMO_APP_SOURCES: Record<string, string> = {
  "stock-watch": `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { padding: 18px 20px; max-width: 960px; margin: 0 auto; }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .eyebrow { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--accent); font-weight: 600; margin-bottom: 4px; }
  .title-row { display: flex; align-items: baseline; gap: 10px; }
  .sub { font-size: 12.5px; color: var(--text-dim); }
  .controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .seg { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--bg-side); border: 1px solid var(--border); }
  .seg button { border: none; background: transparent; padding: 4px 10px; border-radius: 6px; font-size: 12px; color: var(--text-dim); }
  .seg button.active { background: var(--bg-card); color: var(--text); border: 1px solid var(--border-strong); }
  .ai-btn { border-color: var(--accent); color: var(--text); font-weight: 500; font-size: 12.5px; }
  .tickers { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 10px; margin-bottom: 16px; }
  .tcard { text-align: left; padding: 11px 12px; border-radius: 10px; background: var(--bg-side); border: 1px solid var(--border); transition: border-color .15s, background .15s; }
  .tcard.active { background: var(--bg-card); border-color: var(--accent); }
  .tcard-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
  .sym { font-weight: 600; font-size: 13px; }
  .chg { font-size: 11.5px; font-weight: 600; }
  .up { color: var(--ok); }
  .down { color: var(--danger); }
  .price { font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .ma-note { font-size: 11px; color: var(--text-faint); margin-top: 2px; }
  .chart-card { padding: 16px; border-radius: 12px; background: var(--bg-side); border: 1px solid var(--border); margin-bottom: 14px; }
  .chart-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
  .stats { display: flex; gap: 18px; flex-wrap: wrap; font-size: 12.5px; }
  .stat-k { color: var(--text-dim); margin-right: 5px; }
  .legend { display: flex; gap: 14px; font-size: 12px; color: var(--text-dim); }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 99px; margin-right: 5px; vertical-align: middle; }
  svg.chart { width: 100%; height: 220px; display: block; overflow: visible; }
  .badge { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 99px; font-size: 11.5px; border: 1px solid var(--border); background: var(--bg-card); }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="eyebrow">${isEn ? "WATCHLIST · MA20 / MA60 CROSS" : "自选股行情 · 均线跟踪"}</div>
      <div class="title-row">
        <h2 id="cur-title" style="margin:0">NVDA · NVIDIA</h2>
        <span class="badge" id="cur-signal">MA20 &gt; MA60</span>
      </div>
      <div class="sub" id="cur-sub">${isEn ? "Click any ticker to inspect trend & ask Riot" : "点击股票切换 K 线与 20/60 日均线趋势"}</div>
    </div>
    <div class="controls">
      <div class="seg" id="range-seg">
        <button data-range="1M">1M</button>
        <button data-range="3M" class="active">3M</button>
        <button data-range="6M">6M</button>
      </div>
      <button class="ai-btn" id="ask-ai">${isEn ? "Analyze with Riot ↗" : "让 Riot 复盘 ↗"}</button>
    </div>
  </div>

  <div class="tickers" id="tickers"></div>

  <div class="chart-card">
    <div class="chart-head">
      <div class="stats" id="stats"></div>
      <div class="legend">
        <span><span class="dot" style="background:var(--text)"></span>Close</span>
        <span><span class="dot" style="background:var(--accent)"></span>MA20</span>
        <span><span class="dot" style="background:#60a5fa"></span>MA60</span>
      </div>
    </div>
    <svg class="chart" id="chart" viewBox="0 0 640 220" preserveAspectRatio="none"></svg>
  </div>
<script>
(() => {
  const DATA = {
    NVDA: { name: "NVIDIA", price: 142.84, chg: "+2.41%", up: true, base: 118, trend: 25, ma20: 138.2, ma60: 131.6 },
    AAPL: { name: "Apple", price: 234.12, chg: "+0.86%", up: true, base: 221, trend: 13, ma20: 230.9, ma60: 226.4 },
    MSFT: { name: "Microsoft", price: 428.50, chg: "-0.34%", up: false, base: 432, trend: -3, ma20: 426.1, ma60: 422.8 },
    TSLA: { name: "Tesla", price: 346.20, chg: "+3.92%", up: true, base: 268, trend: 78, ma20: 324.5, ma60: 289.0 },
    AMD:  { name: "AMD", price: 138.90, chg: "-1.15%", up: false, base: 152, trend: -13, ma20: 142.3, ma60: 147.8 }
  };
  let curSym = "NVDA";
  let curRange = "3M";

  function makeSeries(sym, range) {
    const d = DATA[sym];
    const pts = range === "1M" ? 18 : range === "3M" ? 28 : 40;
    const seed = sym.charCodeAt(0) * 13 + range.charCodeAt(0);
    const close = [];
    for (let i = 0; i < pts; i++) {
      const t = i / (pts - 1);
      const wave = Math.sin(i * 0.65 + seed) * 3.8 + Math.cos(i * 0.28 + seed) * 2.4;
      close.push(Number((d.base + d.trend * t + wave).toFixed(2)));
    }
    close[close.length - 1] = d.price;
    const ma20 = close.map((_, i) => {
      const slice = close.slice(Math.max(0, i - 5), i + 1);
      return slice.reduce((a, b) => a + b, 0) / slice.length;
    });
    const ma60 = close.map((_, i) => {
      const slice = close.slice(0, i + 1);
      return slice.reduce((a, b) => a + b, 0) / slice.length;
    });
    return { close, ma20, ma60 };
  }

  function render() {
    const tWrap = document.getElementById("tickers");
    tWrap.innerHTML = Object.keys(DATA).map((sym) => {
      const d = DATA[sym];
      const bull = d.ma20 >= d.ma60;
      return '<button class="tcard ' + (sym === curSym ? 'active' : '') + '" data-sym="' + sym + '">' +
        '<div class="tcard-top"><span class="sym">' + sym + '</span><span class="chg ' + (d.up ? 'up' : 'down') + '">' + d.chg + '</span></div>' +
        '<div class="price">$' + d.price.toFixed(2) + '</div>' +
        '<div class="ma-note">' + d.name + ' · ' + (bull ? 'MA20↑' : 'MA20↓') + '</div>' +
      '</button>';
    }).join("");
    tWrap.querySelectorAll("[data-sym]").forEach((btn) => {
      btn.addEventListener("click", () => {
        curSym = btn.getAttribute("data-sym");
        window.riot?.storage?.set("lastSymbol", curSym).catch(() => {});
        render();
      });
    });

    const d = DATA[curSym];
    const bull = d.ma20 >= d.ma60;
    document.getElementById("cur-title").textContent = curSym + " · " + d.name;
    const sig = document.getElementById("cur-signal");
    sig.textContent = bull ? "MA20 > MA60 · Bullish" : "MA20 < MA60 · Watch";
    sig.style.color = bull ? "var(--ok)" : "var(--warn)";

    document.getElementById("stats").innerHTML =
      '<span><span class="stat-k">Last</span><strong>$' + d.price.toFixed(2) + '</strong></span>' +
      '<span><span class="stat-k">MA20</span><strong>$' + d.ma20.toFixed(2) + '</strong></span>' +
      '<span><span class="stat-k">MA60</span><strong>$' + d.ma60.toFixed(2) + '</strong></span>';

    const { close, ma20, ma60 } = makeSeries(curSym, curRange);
    const all = close.concat(ma20, ma60);
    const min = Math.min(...all) * 0.992;
    const max = Math.max(...all) * 1.008;
    const span = Math.max(1, max - min);
    const W = 640, H = 200, padY = 12;
    const toPath = (arr) => arr.map((v, i) => {
      const x = (i / (arr.length - 1)) * W;
      const y = padY + (1 - (v - min) / span) * (H - padY * 2);
      return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");

    const svg = document.getElementById("chart");
    svg.innerHTML =
      '<line x1="0" y1="55" x2="640" y2="55" stroke="var(--border)" stroke-dasharray="3 4" />' +
      '<line x1="0" y1="110" x2="640" y2="110" stroke="var(--border)" stroke-dasharray="3 4" />' +
      '<line x1="0" y1="165" x2="640" y2="165" stroke="var(--border)" stroke-dasharray="3 4" />' +
      '<path d="' + toPath(ma60) + '" fill="none" stroke="#60a5fa" stroke-width="1.8" opacity="0.85" />' +
      '<path d="' + toPath(ma20) + '" fill="none" stroke="var(--accent)" stroke-width="2" />' +
      '<path d="' + toPath(close) + '" fill="none" stroke="var(--text)" stroke-width="2.2" />';
  }

  document.getElementById("range-seg").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      curRange = btn.getAttribute("data-range");
      document.querySelectorAll("#range-seg button").forEach((b) => b.classList.toggle("active", b === btn));
      render();
    });
  });

  document.getElementById("ask-ai").addEventListener("click", () => {
    window.riot?.sendPrompt?.("分析 " + curSym + " 当前 MA20 / MA60 均线斜率与支撑位风险");
  });

  window.riot?.storage?.get("lastSymbol").then((s) => {
    if (typeof s === "string" && DATA[s]) { curSym = s; render(); }
  }).catch(() => {});

  render();
})();
</` + `script>
</body>
</html>`,
  "weekly-digest": `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { padding: 18px 20px; max-width: 960px; margin: 0 auto; }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .eyebrow { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--accent); font-weight: 600; margin-bottom: 4px; }
  .sub { font-size: 12.5px; color: var(--text-dim); }
  .filters { display: flex; gap: 6px; flex-wrap: wrap; }
  .pill { padding: 4px 11px; border-radius: 999px; font-size: 12px; background: var(--bg-side); border: 1px solid var(--border); color: var(--text-dim); }
  .pill.active { background: var(--bg-card); color: var(--text); border-color: var(--accent); }
  .kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
  .kpi { padding: 11px 13px; border-radius: 10px; background: var(--bg-side); border: 1px solid var(--border); }
  .kpi-k { font-size: 11px; color: var(--text-faint); text-transform: uppercase; letter-spacing: .05em; }
  .kpi-v { font-size: 18px; font-weight: 700; margin-top: 3px; font-variant-numeric: tabular-nums; }
  .card { border-radius: 12px; background: var(--bg-side); border: 1px solid var(--border); overflow: hidden; margin-bottom: 14px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; border-top: 1px solid var(--border); font-size: 13px; }
  .row:first-child { border-top: none; }
  .row-l { min-width: 0; }
  .msg { font-weight: 500; }
  .meta { font-size: 11.5px; color: var(--text-dim); margin-top: 2px; }
  .repo { font-family: ui-monospace, monospace; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: var(--bg-card); border: 1px solid var(--border); color: var(--text-dim); white-space: nowrap; }
  .md-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--border); font-size: 12px; color: var(--text-dim); }
  pre { margin: 0; padding: 12px 14px; font-size: 12px; line-height: 1.55; white-space: pre-wrap; color: var(--text); }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="eyebrow">${isEn ? "GIT WEEKLY DIGEST" : "本周代码提交周报"}</div>
      <h2 style="margin:0">${isEn ? "Commit Summary · This Week" : "本周提交汇总"}</h2>
      <div class="sub">${isEn ? "Local git history across workspace repositories" : "自动汇总本地工作区 Git 提交记录"}</div>
    </div>
    <div class="filters" id="filters">
      <button class="pill active" data-repo="all">${isEn ? "All" : "全部"}</button>
      <button class="pill" data-repo="acme-api">acme-api</button>
      <button class="pill" data-repo="web-console">web-console</button>
    </div>
  </div>

  <div class="kpis" id="kpis"></div>
  <div class="card" id="commits"></div>
  <div class="card">
    <div class="md-head">
      <span>Markdown Preview</span>
      <button id="copy-md" style="font-size:12px;padding:3px 10px">${isEn ? "Copy Markdown" : "复制周报"}</button>
    </div>
    <pre id="md-out"></pre>
  </div>
<script>
(() => {
  const COMMITS = [
    { repo: "acme-api", sha: "9f31c2a", title: "fix(jwt): reject exact boundary expiration & guard overflow", diff: "+15 -1", when: "2h ago" },
    { repo: "acme-api", sha: "4d08b19", title: "test(auth): add boundary ttl unit tests in jwt_ttl.rs", diff: "+28 -0", when: "2h ago" },
    { repo: "web-console", sha: "c72e014", title: "feat(session): add refresh token rotation hook", diff: "+64 -18", when: "Yesterday" },
    { repo: "web-console", sha: "1a84f30", title: "refactor(auth): tighten 401 retry guard on stale tabs", diff: "+31 -22", when: "2d ago" }
  ];
  let repo = "all";

  function render() {
    const list = repo === "all" ? COMMITS : COMMITS.filter((c) => c.repo === repo);
    document.getElementById("kpis").innerHTML =
      '<div class="kpi"><div class="kpi-k">Commits</div><div class="kpi-v">' + list.length + '</div></div>' +
      '<div class="kpi"><div class="kpi-k">Diff</div><div class="kpi-v" style="color:var(--ok)">' + (repo === "acme-api" ? "+43 -1" : repo === "web-console" ? "+95 -40" : "+138 -41") + '</div></div>' +
      '<div class="kpi"><div class="kpi-k">Scope</div><div class="kpi-v">' + (repo === "all" ? "2 Repos" : repo) + '</div></div>';

    document.getElementById("commits").innerHTML = list.map((c) =>
      '<div class="row">' +
        '<div class="row-l"><div class="msg">' + c.title + '</div><div class="meta"><code>' + c.sha + '</code> · ' + c.diff + ' · ' + c.when + '</div></div>' +
        '<span class="repo">' + c.repo + '</span>' +
      '</div>'
    ).join("");

    document.getElementById("md-out").textContent =
      "## Weekly Engineering Digest (" + (repo === "all" ? "all repos" : repo) + ")\\n" +
      list.map((c) => "- [" + c.repo + "] " + c.title + " (" + c.sha + ")").join("\\n");
  }

  document.getElementById("filters").querySelectorAll("[data-repo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      repo = btn.getAttribute("data-repo");
      document.querySelectorAll("#filters .pill").forEach((b) => b.classList.toggle("active", b === btn));
      render();
    });
  });

  document.getElementById("copy-md").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    navigator.clipboard?.writeText(document.getElementById("md-out").textContent || "").catch(() => {});
    btn.textContent = "Copied ✓";
    setTimeout(() => { btn.textContent = "${isEn ? "Copy Markdown" : "复制周报"}"; }, 1400);
  });

  render();
})();
</` + `script>
</body>
</html>`,
};

const demoApps = [
  {
    id: "stock-watch",
    name: isEn ? "Watchlist & MA20" : "看盘程序",
    description: isEn
      ? "Live quotes with 20/60-day moving averages"
      : "自选股行情与 20/60 日均线",
    domains: ["api.market.example"],
    declaredDomains: ["api.market.example"],
    trusted: true,
    usedMs: NOW - 120_000,
    origin: "widget",
    createdMs: NOW - 86_400_000,
    updatedMs: NOW - 120_000,
    dir: "/workspace/.riot/apps/stock-watch",
    missingSource: false,
    server: null,
    hasCover: false,
    coverRev: "1",
  },
  {
    id: "weekly-digest",
    name: isEn ? "Commit Digest" : "提交周报",
    description: isEn
      ? "Summarize git commits per repository"
      : "按仓库汇总本周代码提交",
    domains: [],
    declaredDomains: [],
    trusted: true,
    usedMs: NOW - 3_600_000,
    origin: "widget",
    createdMs: NOW - 172_800_000,
    updatedMs: NOW - 3_600_000,
    dir: "/workspace/.riot/apps/weekly-digest",
    missingSource: false,
    server: null,
    hasCover: false,
    coverRev: "1",
  },
];

const demoSchedules = [
  {
    id: "sched-daily-ci",
    name: isEn ? "Morning dependency audit" : "每日依赖与测试巡检",
    prompt: isEn
      ? "Run cargo test and summarize any new outdated crates."
      : "检查依赖更新并跑一次 cargo test。",
    root: "/workspace/acme-api",
    enabled: true,
    repeat: { kind: "daily", time: "09:00" },
    createdAtMs: NOW - 5 * 86_400_000,
    lastRunMs: NOW - 6 * 3_600_000,
    lastRunLocal: "09:00",
    nextRunMs: NOW + 18 * 3_600_000,
    nextRunLocal: "09:00",
    runs: [],
    skipWindows: [],
  },
];

/* ── 事件分发与流式模拟 ───────────────────────────── */
const sessionChannels = new Map<string, HostChannel<Record<string, unknown>>>();
const globalListeners = new Map<string, Set<(payload: unknown) => void>>();

function emitGlobal(event: string, payload: unknown) {
  const set = globalListeners.get(event);
  if (!set) return;
  for (const cb of set) {
    try {
      cb(payload);
    } catch {
      /* ignore */
    }
  }
}

function pushEvent(sessionId: string, event: Record<string, unknown>) {
  const ch = sessionChannels.get(sessionId);
  if (ch?.onmessage) ch.onmessage(event);
}

function streamReply(sessionId: string, userText: string) {
  const session = sessions.find((s) => s.id === sessionId);
  const hist = histories[sessionId];
  if (!session || !hist) return;

  const en =
    window.localStorage.getItem("riot.locale") === "en-US" ||
    /^[a-zA-Z0-9\s.,?!'"-:;()]+$/.test(userText);

  const msgId = `demo-a-${Date.now()}`;
  const model = String(session.model || "claude-sonnet-4-5");
  let reply = en
    ? `Handled in local web demo (\`${model}\`).\n\nReceived: **${userText}**\n\nIn the desktop / server app, Riot executes tools in your local OS sandbox and streams real diffs, LSP diagnostics, and test results right here.`
    : `已在本地网页演示环境收到（当前模型 \`${model}\`）：**${userText}**\n\n在桌面端或 Linux 服务器版中，Riot 会直接在你的 OS 命令沙箱里读文件、跑测试并附上实时 diff 与 LSP 诊断。`;

  if (userText.includes("PR")) {
    reply = en
      ? "Draft PR summary:\n\n- **Fix**: Reject JWT at exact `exp + leeway == now` boundary in `src/auth/jwt.rs`\n- **Safety**: Switch addition to `saturating_add`\n- **Tests**: Added 2 unit tests (`4 passed; 0 failed`)\n\n> Draft only — waiting for your confirmation before `gh pr create`."
      : "已为你拟好 PR 草稿（发送前待你确认）：\n\n- **修复**：`src/auth/jwt.rs` 中将 `< now` 收紧为 `<= now`，避免过期边界放行\n- **安全**：改用 `saturating_add` 防止 `u64` 溢出\n- **测试**：新增 `tests/jwt_ttl.rs` 边界用例，`cargo test --workspace` 全部通过";
  } else if (userText.includes("diff") || userText.includes("溢出")) {
    reply = en
      ? "Checked remaining arithmetic in `src/auth/`: no other unchecked timestamp additions found."
      : "已顺手检查完 `src/auth/` 下其余时间戳计算，没有发现其它未做饱和加法的地方。";
  }

  session.busy = true;
  emitGlobal("sessions_changed", [...sessions]);
  pushEvent(sessionId, { type: "request_start", turn: 1, model });

  const chunks = reply.match(/.{1,12}/gs) || [reply];
  let idx = 0;
  const timer = window.setInterval(() => {
    if (idx < chunks.length) {
      pushEvent(sessionId, {
        type: "delta",
        kind: "text",
        message_id: msgId,
        text: chunks[idx++],
      });
      return;
    }
    window.clearInterval(timer);
    const fullMsg = {
      id: msgId,
      role: "assistant",
      content: [{ type: "text", text: reply }],
      usage: {
        input_tokens: 79200,
        output_tokens: 340,
        cache_read_tokens: 68000,
        cache_creation_tokens: 0,
      },
    };
    hist.messages.push(fullMsg);
    session.busy = false;
    pushEvent(sessionId, { type: "message", ...fullMsg });
    pushEvent(sessionId, { type: "done", reason: { reason: "completed" } });
    emitGlobal("sessions_changed", [...sessions]);
  }, 24);
}

/* ── 虚拟目录树（DirPicker / Venv）──────────────────── */
const VIRTUAL_DIR_TREE: Record<string, { parent: string | null; children: string[] }> = {
  "/": { parent: null, children: ["workspace"] },
  "/workspace": { parent: "/", children: ["acme-api", "web-console"] },
  "/workspace/acme-api": { parent: "/workspace", children: [".venv", "src", "tests"] },
  "/workspace/acme-api/.venv": { parent: "/workspace/acme-api", children: ["bin", "lib"] },
  "/workspace/acme-api/.venv/bin": { parent: "/workspace/acme-api/.venv", children: [] },
  "/workspace/acme-api/.venv/lib": { parent: "/workspace/acme-api/.venv", children: [] },
  "/workspace/acme-api/src": { parent: "/workspace/acme-api", children: ["auth"] },
  "/workspace/acme-api/src/auth": { parent: "/workspace/acme-api/src", children: [] },
  "/workspace/acme-api/tests": { parent: "/workspace/acme-api", children: [] },
  "/workspace/web-console": { parent: "/workspace", children: ["src"] },
  "/workspace/web-console/src": { parent: "/workspace/web-console", children: [] },
};

function browseVirtualDir(rawPath: unknown) {
  const req = typeof rawPath === "string" ? rawPath.trim().replace(/\/+$/, "") || "/" : "/workspace";
  const exact = VIRTUAL_DIR_TREE[req];
  const resolved = exact ? req : "/workspace";
  const node = VIRTUAL_DIR_TREE[resolved];
  return {
    path: resolved,
    parent: node.parent,
    entries: node.children.map((name) => ({
      name,
      path: resolved === "/" ? `/${name}` : `${resolved}/${name}`,
    })),
    error: null,
    missing: exact ? null : req,
  };
}

/* ── 内置浏览器状态与离屏画面渲染 ─────────────────────── */
interface MockBrowserTab {
  id: number;
  url: string;
  title: string;
  history: string[];
  historyIdx: number;
}

interface MockBrowserSession {
  tabs: MockBrowserTab[];
  active: number;
  nextTabId: number;
  width: number;
  height: number;
  scale: number;
  frameChannel?: HostChannel<ArrayBuffer>;
  tabWatcher?: HostChannel<boolean>;
}

const browserSessions = new Map<string, MockBrowserSession>();

function normalizeDemoUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "http://127.0.0.1:8080/dashboard";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(trimmed)) return `http://${trimmed}`;
  return `https://${trimmed}`;
}

function titleForUrl(url: string): string {
  if (url.includes("127.0.0.1:8080") || url.includes("acme-api")) {
    return "acme-api · Auth Dashboard";
  }
  if (url.includes("riot.dev")) {
    return "Riot Docs · Local Agent Harness";
  }
  try {
    const u = new URL(url);
    const path = u.pathname && u.pathname !== "/" ? u.pathname : "";
    return `${u.host}${path}`;
  } catch {
    return url;
  }
}

function makeDefaultTab(id: number): MockBrowserTab {
  const url = "http://127.0.0.1:8080/dashboard";
  return {
    id,
    url,
    title: titleForUrl(url),
    history: [url],
    historyIdx: 0,
  };
}

function ensureBrowserSession(sessionId: string): MockBrowserSession {
  let bs = browserSessions.get(sessionId);
  if (!bs) {
    const first = makeDefaultTab(1);
    bs = {
      tabs: [first],
      active: first.id,
      nextTabId: 2,
      width: 440,
      height: 760,
      scale: 2,
    };
    browserSessions.set(sessionId, bs);
  } else if (bs.tabs.length === 0) {
    const first = makeDefaultTab(bs.nextTabId++);
    bs.tabs.push(first);
    bs.active = first.id;
  }
  return bs;
}

function toBrowserPanelState(bs: MockBrowserSession) {
  return {
    active: bs.active,
    tabs: bs.tabs.map((t) => ({
      id: t.id,
      url: t.url,
      title: t.title,
      canBack: t.historyIdx > 0,
      canForward: t.historyIdx < t.history.length - 1,
    })),
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (maxW <= 12) return "";
  if (ctx.measureText(text).width <= maxW) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(text.slice(0, mid) + "…").width <= maxW) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo > 0 ? text.slice(0, lo) + "…" : "…";
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [cur, ...words.slice(i + 1)].join(" ");
        lines.push(fitText(ctx, rest, maxW));
        return lines;
      }
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

const SANS_FONT = '"Geist", -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
const MONO_FONT = '"Geist Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function pushBrowserFrame(bs: MockBrowserSession) {
  const ch = bs.frameChannel;
  if (!ch?.onmessage) return;
  const activeTab = bs.tabs.find((t) => t.id === bs.active) || bs.tabs[0];
  if (!activeTab) return;

  const w = Math.max(240, Math.min(Math.round(bs.width || 440), 1280));
  const h = Math.max(280, Math.min(Math.round(bs.height || 760), 900));
  const dpr = Math.min(2, Math.max(1.5, bs.scale || (typeof window !== "undefined" ? window.devicePixelRatio : 2) || 2));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Riot 官网同系深曜石底色 + 上半部建筑细网格 + 暖朱红顶部聚光
  ctx.fillStyle = "#08090a";
  ctx.fillRect(0, 0, w, h);

  const gridLimitY = Math.min(h, Math.round(h * 0.56));
  ctx.strokeStyle = "rgba(255, 255, 255, 0.026)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 28; gx < w; gx += 28) {
    ctx.moveTo(gx + 0.5, 0);
    ctx.lineTo(gx + 0.5, gridLimitY);
  }
  for (let gy = 28; gy < gridLimitY; gy += 28) {
    ctx.moveTo(0, gy + 0.5);
    ctx.lineTo(w, gy + 0.5);
  }
  ctx.stroke();

  const spot = ctx.createRadialGradient(w * 0.25, 28, 12, w * 0.25, 28, Math.max(w, h) * 0.72);
  spot.addColorStop(0, "rgba(235, 90, 60, 0.16)");
  spot.addColorStop(0.55, "rgba(235, 90, 60, 0.04)");
  spot.addColorStop(1, "rgba(8, 9, 10, 0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // 顶部极简导航条（44px，通栏底部分隔线）
  const pad = w < 480 ? 18 : 28;
  const innerW = w - pad * 2;
  const headerH = 44;

  ctx.fillStyle = "rgba(12, 13, 15, 0.86)";
  ctx.fillRect(0, 0, w, headerH);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(0, headerH - 1, w, 1);

  const isDashboard = activeTab.url.includes("127.0.0.1:8080") || activeTab.url.includes("acme-api");
  const isRiotDocs = activeTab.url.includes("riot.dev");

  // 左侧朱红小方块 + 站点名
  ctx.fillStyle = "#eb5a3c";
  ctx.fillRect(pad, 19, 6, 6);

  let hostLabel = activeTab.title;
  if (isDashboard) hostLabel = "acme-api";
  else if (isRiotDocs) hostLabel = "riot.dev";
  else {
    try {
      hostLabel = new URL(activeTab.url).host || activeTab.title;
    } catch {
      hostLabel = activeTab.title;
    }
  }

  // 右侧胶囊（200 OK / HTTPS）
  const badgeText = isDashboard ? "200 OK" : "HTTPS";
  ctx.font = `500 10.5px ${MONO_FONT}`;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeW = Math.round(badgeTextW + 24);
  const badgeX = w - pad - badgeW;
  const badgeY = 11;

  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 22, 999);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.arc(badgeX + 10, badgeY + 11, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d5d8d2";
  ctx.fillText(badgeText, badgeX + 17, badgeY + 14.5);

  ctx.fillStyle = "#f5f5f3";
  ctx.font = `600 12.5px ${SANS_FONT}`;
  ctx.fillText(fitText(ctx, hostLabel, Math.max(60, badgeX - pad - 20)), pad + 13, 26.5);

  let y = headerH + (w < 480 ? 22 : 28);

  if (isDashboard) {
    // Eyebrow + 大标题 + 副标题
    ctx.fillStyle = "#eb5a3c";
    ctx.font = `600 10.5px ${MONO_FONT}`;
    ctx.fillText("LOCAL DEV · :8080", pad, y);
    y += 24;

    ctx.fillStyle = "#f5f5f3";
    ctx.font = `700 ${w < 480 ? 22 : 26}px ${SANS_FONT}`;
    ctx.fillText("Auth Gateway", pad, y);
    y += 19;

    ctx.fillStyle = "#8b8f88";
    ctx.font = `400 12px ${SANS_FONT}`;
    ctx.fillText(fitText(ctx, "JWT boundary check · fix/jwt-ttl", innerW), pad, y);
    y += 22;

    // 2 列紧凑指标卡
    const gap = 10;
    const cardW = (innerW - gap) / 2;
    const cardH = 66;
    const stats = [
      { label: "TESTS", value: "4 / 4", unit: "passed", unitColor: "#4ade80" },
      { label: "P95", value: "1.4ms", unit: "local", unitColor: "#8b8f88" },
    ];
    stats.forEach((st, idx) => {
      const cx = pad + idx * (cardW + gap);
      const cardGrad = ctx.createLinearGradient(0, y, 0, y + cardH);
      cardGrad.addColorStop(0, "rgba(255, 255, 255, 0.036)");
      cardGrad.addColorStop(1, "rgba(255, 255, 255, 0.012)");
      ctx.fillStyle = cardGrad;
      drawRoundedRect(ctx, cx, y, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.085)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#7e827b";
      ctx.font = `500 10px ${MONO_FONT}`;
      ctx.fillText(st.label, cx + 13, y + 20);

      ctx.fillStyle = "#f5f5f3";
      ctx.font = `700 ${w < 480 ? 18 : 21}px ${SANS_FONT}`;
      const valW = ctx.measureText(st.value).width;
      ctx.fillText(st.value, cx + 13, y + 48);

      ctx.fillStyle = st.unitColor;
      ctx.font = `500 11px ${MONO_FONT}`;
      const unitMaxW = Math.max(24, cardW - 26 - valW - 6);
      if (unitMaxW >= 24) {
        ctx.fillText(fitText(ctx, st.unit, unitMaxW), cx + 13 + valW + 7, y + 48);
      }
    });
    y += cardH + 14;

    // Endpoints 清单卡片（极细边框 + 右对齐状态和延迟）
    const rows = [
      { method: "GET", path: "/health", code: "200", codeColor: "#4ade80", ms: "1.8ms" },
      { method: "POST", path: "/auth/verify", code: "401", codeColor: "#eb5a3c", ms: "1.4ms" },
      { method: "POST", path: "/auth/refresh", code: "200", codeColor: "#4ade80", ms: "1.6ms" },
    ];
    const rowH = 38;
    const panelHeadH = 34;
    const panelH = panelHeadH + rows.length * rowH;

    ctx.fillStyle = "#101113";
    drawRoundedRect(ctx, pad, y, innerW, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.085)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#7e827b";
    ctx.font = `500 10.5px ${MONO_FONT}`;
    ctx.fillText("ENDPOINTS", pad + 14, y + 21);

    ctx.textAlign = "right";
    ctx.fillStyle = "#686c66";
    ctx.fillText(fitText(ctx, "verify_exp <= now", innerW * 0.52), pad + innerW - 14, y + 21);
    ctx.textAlign = "left";

    ctx.fillStyle = "rgba(255, 255, 255, 0.065)";
    ctx.fillRect(pad, y + panelHeadH, innerW, 1);

    rows.forEach((row, idx) => {
      const ry = y + panelHeadH + idx * rowH;
      if (idx > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
        ctx.fillRect(pad + 14, ry, innerW - 28, 1);
      }
      const textY = ry + 23;

      ctx.font = `500 10.5px ${MONO_FONT}`;
      ctx.fillStyle = "#7e827b";
      ctx.fillText(row.method, pad + 14, textY);

      const pathX = pad + 52;
      const rightReserve = 82;
      ctx.font = `500 11.5px ${MONO_FONT}`;
      ctx.fillStyle = "#e4e6e1";
      ctx.fillText(fitText(ctx, row.path, Math.max(40, innerW - 52 - rightReserve)), pathX, textY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#7e827b";
      ctx.font = `400 11px ${MONO_FONT}`;
      ctx.fillText(row.ms, pad + innerW - 14, textY);

      ctx.fillStyle = row.codeColor;
      ctx.font = `600 11px ${MONO_FONT}`;
      ctx.fillText(row.code, pad + innerW - 56, textY);
      ctx.textAlign = "left";
    });
    y += panelH + 16;

    // 底部操作按钮组（高对比亮白主按钮 + 暗色描边次按钮，与官网一致）
    if (y + 34 <= h - 14) {
      const primaryW = Math.min(132, Math.floor(innerW * 0.46));
      const secondaryW = Math.min(108, innerW - primaryW - 10);

      ctx.fillStyle = "#f5f5f3";
      drawRoundedRect(ctx, pad, y, primaryW, 34, 999);
      ctx.fill();
      ctx.fillStyle = "#08090a";
      ctx.font = `600 12px ${SANS_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(fitText(ctx, "Verify Token →", primaryW - 16), pad + primaryW / 2, y + 21);

      if (secondaryW >= 78) {
        const sx = pad + primaryW + 10;
        ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
        drawRoundedRect(ctx, sx, y, secondaryW, 34, 999);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#d4d7d0";
        ctx.font = `500 11.5px ${SANS_FONT}`;
        ctx.fillText(fitText(ctx, "Inspect Diff", secondaryW - 14), sx + secondaryW / 2, y + 21);
      }
      ctx.textAlign = "left";
    }
  } else if (isRiotDocs) {
    // Riot Docs 预览
    ctx.fillStyle = "#eb5a3c";
    ctx.font = `600 10.5px ${MONO_FONT}`;
    ctx.fillText("DOCUMENTATION · RIOT.DEV", pad, y);
    y += 28;

    ctx.fillStyle = "#f5f5f3";
    ctx.font = `700 28px ${SANS_FONT}`;
    const wordW = ctx.measureText("Riot").width;
    ctx.fillText("Riot", pad, y);
    ctx.fillStyle = "#eb5a3c";
    ctx.fillText(".", pad + wordW, y);
    y += 22;

    ctx.fillStyle = "#9da19a";
    ctx.font = `400 12.5px ${SANS_FONT}`;
    const descLines = wrapLines(
      ctx,
      "Local agent harness with Rust kernel, OS command sandbox, and built-in Chromium screencast.",
      innerW,
      3,
    );
    descLines.forEach((ln) => {
      ctx.fillText(ln, pad, y);
      y += 18;
    });
    y += 12;

    const topics = [
      { key: "01", title: "Sandbox & Permissions", tag: "OS-level" },
      { key: "02", title: "Chromium Screencast & CDP", tag: "Built-in" },
      { key: "03", title: "Apps, Schedules & MCP", tag: "Local" },
    ];
    const cardGrad = ctx.createLinearGradient(0, y, 0, y + 126);
    cardGrad.addColorStop(0, "rgba(255, 255, 255, 0.036)");
    cardGrad.addColorStop(1, "rgba(255, 255, 255, 0.012)");
    ctx.fillStyle = cardGrad;
    drawRoundedRect(ctx, pad, y, innerW, 126, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.085)";
    ctx.stroke();

    topics.forEach((tp, idx) => {
      const ry = y + idx * 42;
      if (idx > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
        ctx.fillRect(pad + 14, ry, innerW - 28, 1);
      }
      ctx.font = `500 10.5px ${MONO_FONT}`;
      ctx.fillStyle = "#eb5a3c";
      ctx.fillText(tp.key, pad + 14, ry + 25);

      ctx.font = `500 12.5px ${SANS_FONT}`;
      ctx.fillStyle = "#f5f5f3";
      ctx.fillText(fitText(ctx, tp.title, innerW - 110), pad + 40, ry + 25);

      ctx.textAlign = "right";
      ctx.font = `400 10.5px ${MONO_FONT}`;
      ctx.fillStyle = "#7e827b";
      ctx.fillText(tp.tag, pad + innerW - 14, ry + 25);
      ctx.textAlign = "left";
    });
  } else {
    // 任意自定义 URL 的极简编辑感预览卡片
    ctx.fillStyle = "#eb5a3c";
    ctx.font = `600 10.5px ${MONO_FONT}`;
    ctx.fillText("LIVE BROWSER · CDP + SCREENCAST", pad, y);
    y += 26;

    ctx.fillStyle = "#f5f5f3";
    ctx.font = `700 ${w < 480 ? 21 : 24}px ${SANS_FONT}`;
    ctx.fillText(fitText(ctx, activeTab.title, innerW), pad, y);
    y += 20;

    ctx.fillStyle = "#8b8f88";
    ctx.font = `400 11.5px ${MONO_FONT}`;
    ctx.fillText(fitText(ctx, activeTab.url, innerW), pad, y);
    y += 24;

    const cardH = Math.min(180, Math.max(120, h - y - pad));
    const cardGrad = ctx.createLinearGradient(0, y, 0, y + cardH);
    cardGrad.addColorStop(0, "rgba(255, 255, 255, 0.036)");
    cardGrad.addColorStop(1, "rgba(255, 255, 255, 0.012)");
    ctx.fillStyle = cardGrad;
    drawRoundedRect(ctx, pad, y, innerW, cardH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.085)";
    ctx.stroke();

    ctx.fillStyle = "#c7cac4";
    ctx.font = `400 12.5px ${SANS_FONT}`;
    const lines = wrapLines(
      ctx,
      "Live Chromium frame rendered in Riot's side panel. Desktop and server builds stream real web pages and let the agent inspect DOM elements alongside you.",
      innerW - 28,
      4,
    );
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, pad + 14, y + 28 + idx * 19);
    });

    const pillY = y + cardH - 36;
    if (pillY > y + 84) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      drawRoundedRect(ctx, pad + 14, pillY, Math.min(180, innerW - 28), 22, 999);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.stroke();
      ctx.fillStyle = "#8b8f88";
      ctx.font = `500 10.5px ${MONO_FONT}`;
      ctx.fillText(fitText(ctx, "200 OK · Interactive DOM", innerW - 44), pad + 24, pillY + 14.5);
    }
  }

  ctx.restore();

  canvas.toBlob(
    (blob) => {
      if (!blob || !bs.frameChannel?.onmessage) return;
      void blob.arrayBuffer().then((jpegBuf) => {
        if (!bs.frameChannel?.onmessage) return;
        const out = new ArrayBuffer(8 + jpegBuf.byteLength);
        const view = new DataView(out);
        view.setUint32(0, w, true);
        view.setUint32(4, h, true);
        new Uint8Array(out, 8).set(new Uint8Array(jpegBuf));
        bs.frameChannel.onmessage(out);
      });
    },
    "image/jpeg",
    0.94,
  );
}

/* ── 底部模拟终端状态 ─────────────────────────────── */
interface MockTerm {
  id: number;
  root: string;
  shared: boolean;
  line: string;
  onEvent?: HostChannel<{ kind: "data"; data: string } | { kind: "exit" }>;
}

const mockTerms = new Map<number, MockTerm>();
let nextTermId = 1;

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function sendTermText(term: MockTerm, text: string) {
  term.onEvent?.onmessage?.({ kind: "data", data: encodeBase64Utf8(text) });
}

function termPrompt(root: string): string {
  const name = root.split("/").filter(Boolean).pop() || "workspace";
  return `\x1b[32m~/${name}\x1b[0m $ `;
}

function runMockShellCommand(term: MockTerm, cmd: string) {
  const trimmed = cmd.trim();
  if (!trimmed) {
    sendTermText(term, `\r\n${termPrompt(term.root)}`);
    return;
  }
  if (trimmed === "clear") {
    sendTermText(term, `\x1b[2J\x1b[H${termPrompt(term.root)}`);
    return;
  }
  let out = "";
  if (trimmed === "pwd") {
    out = term.root;
  } else if (trimmed === "ls" || trimmed === "ls -la") {
    out = "Cargo.toml  README.md  src/  tests/";
  } else if (trimmed.startsWith("git status")) {
    out = "On branch fix/jwt-ttl\nChanges not staged for commit:\n  modified:   src/auth/jwt.rs\nUntracked:\n  tests/jwt_ttl.rs";
  } else if (trimmed.startsWith("cargo test")) {
    out = "running 4 tests\ntest auth::jwt::tests::valid_token ... ok\ntest rejects_exact_boundary_expiration ... ok\ntest honors_leeway_window ... ok\ntest result: ok. 4 passed; 0 failed";
  } else if (trimmed === "help") {
    out = "Demo commands: ls, pwd, git status, cargo test, clear";
  } else {
    out = `[demo shell] executed: ${trimmed}`;
  }
  sendTermText(term, `\r\n${out.replace(/\n/g, "\r\n")}\r\n${termPrompt(term.root)}`);
}

/* ── MockTransport 实现 ───────────────────────────── */
let didAutoOpenBrowser = false;

class MockTransport implements Transport {
  readonly kind = "web" as const;

  status(): LinkStatus {
    return "open";
  }

  onStatus(cb: (s: LinkStatus) => void): () => void {
    cb("open");
    return () => {};
  }

  onReconnect(): () => void {
    return () => {};
  }

  async setAppearance(): Promise<AppearanceApplied> {
    return { backdrop: false };
  }

  channel<T>(): HostChannel<T> {
    return { onmessage: () => {} };
  }

  async listen<T>(event: string, cb: (payload: T) => void): Promise<() => void> {
    let set = globalListeners.get(event);
    if (!set) {
      set = new Set();
      globalListeners.set(event, set);
    }
    const fn = cb as (payload: unknown) => void;
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  }

  async invoke<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
    switch (cmd) {
      case "get_config":
      case "set_config":
      case "set_api_key": {
        if (cmd === "set_config" && args.config) {
          Object.assign(demoConfig, args.config as Record<string, unknown>);
          emitGlobal("config_changed", {
            config: demoConfig,
            keyStatus: { anthropic: "saved", deepseek: "saved", ollama: "saved" },
            configPath: "~/.riot/config.json",
            officialMarketplace: "riot-official",
          });
        }
        return {
          config: demoConfig,
          keyStatus: { anthropic: "saved", deepseek: "saved", ollama: "saved" },
          configPath: "~/.riot/config.json",
          officialMarketplace: "riot-official",
        } as T;
      }

      case "list_sessions":
        return [...sessions] as T;

      case "create_session": {
        const id = `demo-${Date.now()}-${sessions.length + 1}`;
        const root = String(args.root || "/workspace/acme-api");
        const s = {
          id,
          root,
          title: null,
          seq: sessions.length + 1,
          sampling: {},
          mode: "auto",
          planning: false,
          thinking: { mode: "fixed", level: "high" },
          multitask: false,
          pythonVenv: null,
          systemPrompt: null,
          provider: demoConfig.activeProvider,
          model: demoConfig.activeModel,
          busy: false,
          awaitingUser: false,
          forkedFrom: null,
          createdAtMs: Date.now(),
        };
        sessions.push(s);
        histories[id] = { messages: [], pendingAsks: [] };
        return s as T;
      }

      case "delete_session": {
        const id = String(args.sessionId || "");
        const idx = sessions.findIndex((s) => s.id === id);
        if (idx >= 0) sessions.splice(idx, 1);
        delete histories[id];
        return undefined as T;
      }

      case "rename_session": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.title = String(args.title || "") || null;
        }
        return undefined as T;
      }

      case "set_session_model": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.provider = args.provider;
          s.model = args.model;
        }
        return undefined as T;
      }

      case "set_permission_mode": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.mode = args.mode;
        }
        return undefined as T;
      }

      case "set_session_planning": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.planning = Boolean(args.planning);
        }
        return undefined as T;
      }

      case "set_session_thinking": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) s.thinking = args.thinking;
        return undefined as T;
      }

      case "set_session_multitask": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) s.multitask = Boolean(args.on);
        return undefined as T;
      }

      case "set_session_sampling": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.sampling = (args.sampling as Record<string, unknown>) || {};
        }
        return undefined as T;
      }

      case "set_session_python_venv": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          const v = String(args.path || "").trim();
          s.pythonVenv = v || null;
        }
        return undefined as T;
      }

      case "set_session_system_prompt": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          const p = String(args.prompt || "").trim();
          s.systemPrompt = p || null;
        }
        return undefined as T;
      }

      case "detect_venvs": {
        const s = sessions.find((x) => x.id === args.sessionId);
        return (s?.root === "/workspace/acme-api" ? ["/workspace/acme-api/.venv"] : []) as T;
      }

      case "browse_dirs":
        return browseVirtualDir(args.path) as T;

      case "add_project": {
        const p = String(args.path || "").trim() || "/workspace/acme-api";
        if (!demoConfig.projects.includes(p)) demoConfig.projects.push(p);
        emitGlobal("config_changed", {
          config: demoConfig,
          keyStatus: { anthropic: "saved", deepseek: "saved", ollama: "saved" },
          configPath: "~/.riot/config.json",
          officialMarketplace: "riot-official",
        });
        return p as T;
      }

      case "remove_project": {
        const p = String(args.path || "");
        demoConfig.projects = demoConfig.projects.filter((x) => x !== p);
        emitGlobal("config_changed", {
          config: demoConfig,
          keyStatus: { anthropic: "saved", deepseek: "saved", ollama: "saved" },
          configPath: "~/.riot/config.json",
          officialMarketplace: "riot-official",
        });
        return [...demoConfig.projects] as T;
      }

      case "subscribe_session": {
        const id = String(args.sessionId || "");
        if (args.onEvent) {
          sessionChannels.set(id, args.onEvent as HostChannel<Record<string, unknown>>);
        }
        if (
          !didAutoOpenBrowser &&
          id === "demo-main" &&
          typeof window !== "undefined" &&
          window.innerWidth >= 900
        ) {
          didAutoOpenBrowser = true;
          let tries = 0;
          const openDefaultBrowser = () => {
            if ((globalListeners.get("menu_command")?.size ?? 0) > 0) {
              emitGlobal("menu_command", "toggleBrowser");
            } else if (++tries < 15) {
              window.setTimeout(openDefaultBrowser, 40);
            }
          };
          window.setTimeout(openDefaultBrowser, 60);
        }
        return undefined as T;
      }

      case "get_history": {
        const id = String(args.sessionId || "");
        const h = histories[id] || { messages: [], pendingAsks: [] };
        const s = sessions.find((x) => x.id === id);
        return {
          messages: [...h.messages],
          archived: [],
          busy: Boolean(s?.busy),
          compacting: false,
          pendingAsks: [...h.pendingAsks],
          liveText: "",
          liveThinking: "",
          tasks: [],
          checkpointIds: [],
          redoAvailable: false,
        } as T;
      }

      case "send_turn": {
        const id = String(args.sessionId || "");
        const text = String(args.text || "");
        const hist = histories[id];
        const s = sessions.find((x) => x.id === id);
        if (hist) {
          const userMsg = {
            id: `u-${Date.now()}`,
            role: "user",
            content: [{ type: "text", text }],
          };
          hist.messages.push(userMsg);
          if (s && !s.title) s.title = text.slice(0, 28);
          pushEvent(id, { type: "message", ...userMsg });
          window.setTimeout(() => streamReply(id, text), 120);
        }
        return null as T;
      }

      case "respond_permission": {
        const id = String(args.sessionId || "");
        const askId = String(args.askId || "");
        const response = (args.response || {}) as { decision?: string; choice?: string[] };
        const hist = histories[id];
        const s = sessions.find((x) => x.id === id);
        if (hist) {
          const ask = hist.pendingAsks.find((a) => a.request_id === askId);
          const toolUseId = (ask?.detail as { tool_use_id?: string } | undefined)?.tool_use_id;
          hist.pendingAsks = hist.pendingAsks.filter((a) => a.request_id !== askId);
          if (s) s.awaitingUser = hist.pendingAsks.length > 0;
          pushEvent(id, {
            type: "permission_resolved",
            request_id: askId,
            reason: { kind: "mode", mode: s?.mode || "ask" },
          });
          if (toolUseId) {
            const isDeny = response.decision === "deny";
            const toolResultMsg = {
              id: `tr-${Date.now()}`,
              role: "user",
              content: [
                {
                  type: "tool_result",
                  tool_use_id: toolUseId,
                  is_error: isDeny,
                  content: {
                    type: "text",
                    text: isDeny
                      ? "Denied by user."
                      : response.choice?.length
                        ? `User selected: ${response.choice.join(", ")}`
                        : "running 4 tests\ntest result: ok. 4 passed; 0 failed",
                  },
                },
              ],
            };
            hist.messages.push(toolResultMsg);
            pushEvent(id, { type: "message", ...toolResultMsg });
          }
          emitGlobal("sessions_changed", [...sessions]);
          const note =
            response.decision === "deny"
              ? "User declined this action in demo."
              : response.choice?.length
                ? `Selected: ${response.choice.join(", ")}`
                : "Approved — cargo test --workspace passed (4 passed; 0 failed).";
          window.setTimeout(() => streamReply(id, note), 120);
        }
        return undefined as T;
      }

      case "interrupt": {
        const s = sessions.find((x) => x.id === args.sessionId);
        if (s) {
          s.busy = false;
          pushEvent(String(args.sessionId), {
            type: "done",
            reason: { reason: "aborted", by: "user" },
          });
          emitGlobal("sessions_changed", [...sessions]);
        }
        return true as T;
      }

      case "session_context_breakdown": {
        const s = sessions.find((x) => x.id === args.sessionId);
        const isDeepSeek = s?.provider === "deepseek";
        const isOllama = s?.provider === "ollama";
        const total = isOllama ? 16800 : isDeepSeek ? 93400 : 76400;
        const fixedSum = 7800 + 16200 + 4800 + 4800 + 4200 + 1400 + 2400 + 1500;
        return {
          system_prompt: 7800,
          system_tools: 16200,
          mcp_tools: [
            { name: "mcp__github__get_file_contents", tokens: 4800 },
            { name: "mcp__github__list_issues", tokens: 4800 },
          ],
          skills: 4200,
          custom_instructions: 1400,
          memory_files: [
            { name: "AGENTS.md", tokens: 2400 },
            { name: ".riot/memory/auth.md", tokens: 1500 },
          ],
          messages: Math.max(4000, total - fixedSum),
          since_last_update: 0,
          reported: total,
          total,
          deferred_system_tools: 4800,
          deferred_mcp_tools: [
            { name: "mcp__github__search_code", tokens: 3200 },
            { name: "mcp__github__create_pull_request", tokens: 4100 },
          ],
        } as T;
      }

      case "session_git_changes":
        return {
          repo: true,
          branch: "fix/jwt-ttl",
          base: "main",
          refs: ["main", "fix/jwt-ttl"],
          changes: [
            {
              path: "src/auth/jwt.rs",
              status: "modified",
              added: 3,
              removed: 1,
              truncated: false,
              hunks: [
                {
                  header: "@@ -17,5 +17,7 @@",
                  lines: [
                    { kind: "context", text: "pub fn verify_exp(exp: u64, now: u64, leeway_secs: u64) -> Result<(), AuthError> {" },
                    { kind: "del", text: "    if exp + leeway_secs < now { return Err(AuthError::Expired); }" },
                    { kind: "add", text: "    if exp.saturating_add(leeway_secs) <= now {" },
                    { kind: "add", text: "        return Err(AuthError::Expired);" },
                    { kind: "add", text: "    }" },
                    { kind: "context", text: "    Ok(())" },
                  ],
                },
              ],
            },
            {
              path: "tests/jwt_ttl.rs",
              status: "created",
              added: 12,
              removed: 0,
              truncated: false,
              hunks: [
                {
                  header: "@@ -0,0 +1,12 @@",
                  lines: [
                    { kind: "add", text: "use acme_api::auth::jwt::{verify_exp, AuthError};" },
                    { kind: "add", text: "" },
                    { kind: "add", text: "#[test]" },
                    { kind: "add", text: "fn rejects_exact_boundary_expiration() {" },
                    { kind: "add", text: "    assert_eq!(verify_exp(1000, 1000, 0), Err(AuthError::Expired));" },
                    { kind: "add", text: "}" },
                  ],
                },
              ],
            },
          ],
        } as T;

      case "session_changes":
        return [] as T;

      case "list_dir": {
        const rel = String(args.rel || "").replace(/^\/+|\/+$/g, "");
        if (!rel) {
          return {
            truncated: 0,
            entries: [
              { name: "src", isDir: true, isSymlink: false },
              { name: "tests", isDir: true, isSymlink: false },
              { name: "Cargo.toml", isDir: false, isSymlink: false },
              { name: "README.md", isDir: false, isSymlink: false },
            ],
          } as T;
        }
        if (rel === "src") {
          return {
            truncated: 0,
            entries: [
              { name: "auth", isDir: true, isSymlink: false },
              { name: "main.rs", isDir: false, isSymlink: false },
            ],
          } as T;
        }
        if (rel === "src/auth") {
          return {
            truncated: 0,
            entries: [{ name: "jwt.rs", isDir: false, isSymlink: false }],
          } as T;
        }
        if (rel === "tests") {
          return {
            truncated: 0,
            entries: [{ name: "jwt_ttl.rs", isDir: false, isSymlink: false }],
          } as T;
        }
        return { truncated: 0, entries: [] } as T;
      }

      case "search_files": {
        const q = String(args.query || "").toLowerCase();
        const list = [
          "src/auth/jwt.rs",
          "src/main.rs",
          "tests/jwt_ttl.rs",
          "Cargo.toml",
          "README.md",
        ].filter((p) => !q || p.toLowerCase().includes(q));
        return list as T;
      }

      case "read_file_bytes": {
        const p = String(args.path || "");
        const text =
          VIRTUAL_FILES[p] ||
          `// ${p}\n// Demo workspace file preview\n`;
        return new TextEncoder().encode(text).buffer as T;
      }

      case "apps_list":
        return [...demoApps] as T;

      case "app_get": {
        const app = demoApps.find((a) => a.id === args.id) || demoApps[0];
        const src = DEMO_APP_SOURCES[app.id] || DEMO_APP_SOURCES["stock-watch"];
        return [app, src] as T;
      }

      case "app_permissions":
      case "app_permission_set":
        return [] as T;

      case "app_versions":
      case "app_running":
      case "app_updates":
        return [] as T;

      case "app_activity":
        return { items: [], total: 0 } as T;

      case "app_usage":
        return {
          packageBytes: 42_100,
          historyBytes: 12_800,
          dataBytes: 2_048,
          dataDir: "~/.riot/apps/demo",
        } as T;

      case "app_server_status":
      case "app_server_start":
      case "app_server_stop":
        return { log: "", resident: false, state: "none" } as T;

      case "app_perm_news":
        return { added: [], removed: [] } as T;

      case "app_server_log":
        return { text: "", page: 1, pages: 1, lines: 0 } as T;

      case "app_storage_get": {
        const id = String(args.id || "");
        return { ...(appStorage.get(id) || {}) } as T;
      }

      case "app_storage_set": {
        const id = String(args.id || "");
        const key = String(args.key || "");
        const cur = { ...(appStorage.get(id) || {}) };
        if (args.value === null || args.value === undefined) {
          delete cur[key];
        } else {
          cur[key] = args.value;
        }
        appStorage.set(id, cur);
        return undefined as T;
      }

      case "app_storage_clear": {
        appStorage.delete(String(args.id || ""));
        return undefined as T;
      }

      case "app_frame_token":
        // Static web demo has no app_host HTTP route: return null so appFrameUrl
        // falls back cleanly to static ./widget-frame.html.
        return null as T;

      case "app_trust":
      case "app_update":
      case "app_cover_set":
      case "app_restore": {
        const app = demoApps.find((a) => a.id === args.id) || demoApps[0];
        return app as T;
      }

      case "app_server_scope":
        return { sandboxed: true, readsFiles: false, network: false } as T;

      case "app_ai_complete": {
        const isEnNow =
          typeof window !== "undefined" &&
          window.localStorage.getItem("riot.locale") === "en-US";
        return (
          isEnNow
            ? "(Live Demo) In-app completion responded. Connect any model in desktop Riot for live responses."
            : "（在线演示）应用内模型调用已响应，可在桌面版 Riot 中连接任意模型实时运行。"
        ) as T;
      }

      case "app_use":
      case "app_menubar_set":
      case "app_file_write":
      case "native_labels":
        return undefined as T;

      case "app_file_read":
        return new ArrayBuffer(0) as T;

      case "schedule_list":
        return [...demoSchedules] as T;

      case "schedule_missed":
      case "probe_dirs":
      case "orphan_worktrees":
      case "queue_list":
      case "env_vars_list":
      case "env_var_set":
      case "clipboard_paths":
      case "hooks_list":
      case "plugins_status":
      case "plugins_market":
      case "browser_scope_list":
        return [] as T;

      /* ── 内置浏览器 ────────────────────────── */
      case "browser_open": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        bs.frameChannel = args.onFrame as HostChannel<ArrayBuffer> | undefined;
        window.setTimeout(() => pushBrowserFrame(bs), 40);
        return toBrowserPanelState(bs) as T;
      }

      case "browser_close": {
        const bs = browserSessions.get(String(args.sessionId || ""));
        if (bs) bs.frameChannel = undefined;
        return undefined as T;
      }

      case "browser_state": {
        const bs = browserSessions.get(String(args.sessionId || ""));
        return (bs ? toBrowserPanelState(bs) : { tabs: [], active: 0 }) as T;
      }

      case "browser_watch_tabs": {
        const sid = String(args.sessionId || "");
        const bs = browserSessions.get(sid) || ensureBrowserSession(sid);
        bs.tabWatcher = args.onChange as HostChannel<boolean> | undefined;
        return undefined as T;
      }

      case "browser_navigate": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        const tab = bs.tabs.find((t) => t.id === bs.active) || bs.tabs[0];
        const nextUrl = normalizeDemoUrl(String(args.url || ""));
        if (tab) {
          tab.url = nextUrl;
          tab.title = titleForUrl(nextUrl);
          tab.history = tab.history.slice(0, tab.historyIdx + 1);
          if (tab.history[tab.history.length - 1] !== nextUrl) {
            tab.history.push(nextUrl);
            tab.historyIdx = tab.history.length - 1;
          }
        }
        bs.tabWatcher?.onmessage?.(true);
        pushBrowserFrame(bs);
        return undefined as T;
      }

      case "browser_history": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        const tab = bs.tabs.find((t) => t.id === bs.active) || bs.tabs[0];
        const delta = Number(args.delta || 0);
        if (tab) {
          tab.historyIdx = Math.max(0, Math.min(tab.history.length - 1, tab.historyIdx + delta));
          tab.url = tab.history[tab.historyIdx] || tab.url;
          tab.title = titleForUrl(tab.url);
        }
        bs.tabWatcher?.onmessage?.(true);
        pushBrowserFrame(bs);
        const info = toBrowserPanelState(bs).tabs.find((t) => t.id === tab?.id);
        return (info || {
          id: 1,
          url: "http://127.0.0.1:8080/dashboard",
          title: "acme-api · Auth Dashboard",
          canBack: false,
          canForward: false,
        }) as T;
      }

      case "browser_reload": {
        const bs = browserSessions.get(String(args.sessionId || ""));
        if (bs) pushBrowserFrame(bs);
        return undefined as T;
      }

      case "browser_new_tab": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        const id = bs.nextTabId++;
        const url = "https://riot.dev/docs";
        bs.tabs.push({
          id,
          url,
          title: titleForUrl(url),
          history: [url],
          historyIdx: 0,
        });
        bs.active = id;
        bs.tabWatcher?.onmessage?.(true);
        pushBrowserFrame(bs);
        return toBrowserPanelState(bs) as T;
      }

      case "browser_select_tab": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        bs.active = Number(args.tab);
        bs.tabWatcher?.onmessage?.(true);
        pushBrowserFrame(bs);
        return toBrowserPanelState(bs) as T;
      }

      case "browser_close_tab": {
        const sid = String(args.sessionId || "");
        const bs = ensureBrowserSession(sid);
        const tabId = Number(args.tab);
        const idx = bs.tabs.findIndex((t) => t.id === tabId);
        if (idx >= 0) {
          bs.tabs.splice(idx, 1);
          if (bs.active === tabId) {
            bs.active = bs.tabs[Math.min(idx, bs.tabs.length - 1)]?.id ?? 0;
          }
        }
        bs.tabWatcher?.onmessage?.(true);
        if (bs.tabs.length > 0) pushBrowserFrame(bs);
        return toBrowserPanelState(bs) as T;
      }

      case "browser_resize": {
        const bs = browserSessions.get(String(args.sessionId || ""));
        if (bs) {
          const w = Number(args.width || 360);
          const h = Number(args.height || 580);
          const scale = Number(args.scale || 2);
          if (w > 0 && h > 0) {
            bs.width = w;
            bs.height = h;
            bs.scale = scale;
            pushBrowserFrame(bs);
          }
        }
        return undefined as T;
      }

      case "browser_selection":
        return "" as T;

      case "browser_pick":
        return {
          selector: "#auth-status-card .verify-btn",
          description: 'button.verify-btn "Verify JWT"',
        } as T;

      case "browser_input":
      case "browser_pick_hover":
      case "browser_pick_clear":
      case "browser_scope_revoke":
        return undefined as T;

      /* ── 底部模拟终端 ──────────────────────── */
      case "term_open": {
        const id = nextTermId++;
        const root = typeof args.root === "string" && args.root ? args.root : "/workspace/acme-api";
        const term: MockTerm = {
          id,
          root,
          shared: false,
          line: "",
          onEvent: args.onEvent as MockTerm["onEvent"],
        };
        mockTerms.set(id, term);
        window.setTimeout(() => {
          sendTermText(
            term,
            `\x1b[90mRiot Demo Sandbox · try: ls, pwd, git status, cargo test, help\x1b[0m\r\n${termPrompt(root)}`,
          );
        }, 30);
        return id as T;
      }

      case "term_list":
        return [...mockTerms.values()].map((t) => ({
          id: t.id,
          title: null,
          command: null,
          running: true,
          shared: t.shared,
          owner: null,
        })) as T;

      case "term_attach": {
        const t = mockTerms.get(Number(args.id));
        if (t) {
          t.onEvent = args.onEvent as MockTerm["onEvent"];
          sendTermText(t, termPrompt(t.root));
        }
        return undefined as T;
      }

      case "term_write": {
        const t = mockTerms.get(Number(args.id));
        const data = String(args.data || "");
        if (t && data) {
          for (const ch of data) {
            if (ch === "\r" || ch === "\n") {
              const cmdText = t.line;
              t.line = "";
              runMockShellCommand(t, cmdText);
            } else if (ch === "\x7f" || ch === "\b") {
              if (t.line.length > 0) {
                t.line = t.line.slice(0, -1);
                sendTermText(t, "\b \b");
              }
            } else if (ch === "\x03") {
              t.line = "";
              sendTermText(t, `^C\r\n${termPrompt(t.root)}`);
            } else if (ch >= " ") {
              t.line += ch;
              sendTermText(t, ch);
            }
          }
        }
        return undefined as T;
      }

      case "term_share": {
        const t = mockTerms.get(Number(args.id));
        if (t) t.shared = Boolean(args.shared);
        return undefined as T;
      }

      case "term_close":
        mockTerms.delete(Number(args.id));
        return undefined as T;

      case "term_busy":
        return false as T;

      case "term_resize":
        return undefined as T;

      case "task_history":
        return { task: null, messages: [], descendants: [] } as T;

      case "mcp_export_json":
        return JSON.stringify({ mcpServers: {} }, null, 2) as T;

      case "test_connection":
      case "test_vision":
      case "test_search_backend":
        return "OK (Demo mode)" as T;

      case "remote_rotate_token":
        return "demo-remote-token" as T;

      case "session_compact":
      case "regenerate_turn":
      case "resend_turn":
      case "edit_message":
      case "delete_message":
      case "app_opened":
      case "app_perm_ack":
      case "app_log_clear":
      case "notify":
      case "global_agents_write":
      case "project_trust_set":
      case "memory_save":
      case "memory_delete":
        return undefined as T;

      case "mcp_status":
        return [
          {
            id: "github",
            state: "connected",
            tools: 12,
          },
        ] as T;

      case "skills_list":
        return [
          {
            name: "pr",
            description: "Open a GitHub pull request with gh",
            path: "",
            source: "builtin",
          },
          {
            name: "fix-ci",
            description: "Inspect failing CI logs and fix",
            path: "",
            source: "builtin",
          },
        ] as T;

      case "memory_list":
        return { currentKey: "acme-api", projects: [] } as T;

      case "project_trust_status":
        return { trusted: true, items: [] } as T;

      case "sandbox_status":
        return {
          implemented: true,
          ready: true,
          networkIsolation: true,
          blocker: null,
        } as T;

      case "cli_status":
        return {
          available: true,
          installed: true,
          onPath: true,
          path: "/usr/local/bin/riot",
        } as T;

      case "toolchain_check":
        return [
          { id: "git", ok: true, detail: "git 2.47.1" },
          { id: "gh", ok: true, detail: "gh 2.63.0" },
          { id: "rust-analyzer", ok: true, detail: "rust-analyzer 0.3" },
        ] as T;

      case "slash_commands":
        return [] as T;

      case "list_models":
        return ["claude-sonnet-4-5", "claude-opus-4-5"] as T;

      case "app_version":
        return "0.1.23" as T;

      case "check_update":
        return {
          current: "0.1.23",
          latest: "0.1.23",
          notes: null,
          url: "https://github.com/riot-org/Riot/releases/latest",
          newer: false,
        } as T;

      case "global_agents_read":
        return { path: "~/.riot/AGENTS.md", content: "" } as T;

      case "remote_status":
        return {
          enabled: false,
          running: false,
          url: null,
          connections: 0,
          error: null,
        } as T;

      default:
        return null as T;
    }
  }
}

export const transport: Transport = new MockTransport();
export const webTransport = null;

export const host = {
  kind: transport.kind,
  nativePaths: false,
  openLocal: false,
  nativeWindow: false,
  setAppearance: (appearance: HostAppearance): Promise<AppearanceApplied> =>
    transport.setAppearance(appearance),
} as const;
