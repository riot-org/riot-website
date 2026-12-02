import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const riotRoot = "/Users/caiwu/code/Riot";
const reqFromRiot = createRequire(path.join(riotRoot, "package.json"));

const { default: react } = reqFromRiot("@vitejs/plugin-react");
const { defineConfig } = reqFromRiot("vite");
const decodePlain = createRequire(reqFromRiot.resolve("micromark")).resolve(
  "decode-named-character-reference",
);

const mockTransportPath = path.resolve(__dirname, "mockTransport.ts");
const fileViewerStubPath = path.resolve(__dirname, "fileViewerStub.tsx");
const widgetFramePath = path.resolve(riotRoot, "src-tauri/assets/widget-frame.html");
const typesPath = path.resolve(riotRoot, "src/bridge/transport/types.ts");
const i18nPath = path.resolve(riotRoot, "src/i18n/index.ts");

function riotDemoPlugin() {
  return {
    name: "riot-website-demo-aliases",
    enforce: "pre",
    resolveId(source, importer) {
      if (source === "@riot-types") return typesPath;
      if (source === "@riot-i18n") return i18nPath;
      if (source === "@file-viewer/react") return fileViewerStubPath;
      if (
        importer &&
        path.normalize(importer).endsWith(path.join("src", "bridge", "index.ts")) &&
        source === "./transport"
      ) {
        return mockTransportPath;
      }
      return null;
    },
    transform(code, id) {
      if (path.normalize(id).endsWith(path.join("src", "components", "Widget.tsx"))) {
        return {
          code: code.replace(
            "return `${location.origin}/__riot_widget`;",
            'return new URL("widget-frame.html", location.href).href;',
          ),
          map: null,
        };
      }
      return null;
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "widget-frame.html",
        source: fs.readFileSync(widgetFramePath, "utf8"),
      });
    },
  };
}

export default defineConfig({
  root: riotRoot,
  base: "./",
  plugins: [riotDemoPlugin(), react()],
  resolve: {
    alias: {
      "decode-named-character-reference": decodePlain,
    },
  },
  build: {
    outDir: path.resolve(__dirname, "../demo"),
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 3500,
    rollupOptions: {
      input: path.resolve(riotRoot, "index.html"),
    },
  },
});
