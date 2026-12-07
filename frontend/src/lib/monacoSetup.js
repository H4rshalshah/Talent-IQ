/*
 * Monaco is bundled with the app instead of being fetched from a CDN.
 *
 * The default @monaco-editor/react loader injects
 * `https://cdn.jsdelivr.net/npm/monaco-editor@x/min/vs/loader.js`. When that
 * request is blocked (ad blocker, corporate proxy, ISP or offline), the loader
 * rejects its promise with the raw DOM error event — the user saw
 * "[object Event]" and the editor never appeared. Importing the package
 * directly removes the network dependency entirely.
 *
 * Only the editor core plus syntax highlighting are imported: the languages
 * offered by the problem editor (JS, Python, Java, C/C++, C#, Go, Rust, PHP,
 * Ruby) need tokenizers, not the TypeScript/JSON/CSS language services, which
 * would require their own workers.
 */
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/editor/editor.all";
import "monaco-editor/esm/vs/basic-languages/monaco.contribution";
import { loader } from "@monaco-editor/react";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";

self.MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

loader.config({ monaco });

export default monaco;
