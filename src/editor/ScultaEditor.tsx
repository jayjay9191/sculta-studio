import { useEffect, useMemo, useRef } from "react";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { autocompletion } from "@codemirror/autocomplete";
import { bracketMatching } from "@codemirror/language";
import { searchKeymap } from "@codemirror/search";
import { AlertTriangle, Sparkles, Wrench } from "lucide-react";
import { openCodeHighlight, scultaCompletionSource, scultaLanguage } from "./scultaLang";
import { applyScultaFixes, parseScultaError } from "../engine/autofix";

interface ScultaEditorProps {
  code: string;
  error: string | null;
  jumpToPart?: { name: string; nonce: number } | null;
  onChange: (nextCode: string) => void;
  onRunNow: () => void;
  onAskAiFix?: (errorText: string) => void;
}

const setErrorLineEffect = StateEffect.define<number | null>();
const setFocusLineEffect = StateEffect.define<number | null>();

const focusLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decos, tr) {
    for (const eff of tr.effects) {
      if (eff.is(setFocusLineEffect)) {
        if (eff.value === null) return Decoration.none;
        const lineNum = Math.min(Math.max(1, eff.value), tr.state.doc.lines);
        const line = tr.state.doc.line(lineNum);
        return Decoration.set([
          Decoration.line({ attributes: { class: "cm-focus-part-line" } }).range(line.from),
        ]);
      }
    }
    return decos.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decos, tr) {
    for (const eff of tr.effects) {
      if (eff.is(setErrorLineEffect)) {
        if (eff.value === null) return Decoration.none;
        const lineNum = Math.min(Math.max(1, eff.value), tr.state.doc.lines);
        const line = tr.state.doc.line(lineNum);
        return Decoration.set([
          Decoration.line({ attributes: { class: "cm-error-line" } }).range(line.from),
        ]);
      }
    }
    return decos.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Alt+Up / Alt+Down nudges the numeric literal under the cursor in real time. */
function nudgeNumberAtCursor(view: EditorView, dir: 1 | -1): boolean {
  const pos = view.state.selection.main.head;
  const line = view.state.doc.lineAt(pos);
  const rel = pos - line.from;
  const re = /-?\d+(?:\.\d+)?/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(line.text)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (rel >= start && rel <= end) {
      const raw = m[0];
      const dotIdx = raw.indexOf(".");
      const decimals = dotIdx === -1 ? 0 : Math.min(4, raw.length - dotIdx - 1);
      const step = decimals === 0 ? 1 : Number((10 ** -Math.min(decimals, 2)).toFixed(2));
      const nextVal = Number((Number(raw) + dir * step).toFixed(decimals));
      const formatted = decimals === 0 ? String(Math.round(nextVal)) : nextVal.toFixed(decimals);
      const absFrom = line.from + start;
      const absTo = line.from + end;
      view.dispatch({
        changes: { from: absFrom, to: absTo, insert: formatted },
        selection: { anchor: absFrom + formatted.length },
      });
      return true;
    }
  }
  return false;
}

export function ScultaEditor({
  code,
  error,
  jumpToPart,
  onChange,
  onRunNow,
  onAskAiFix,
}: ScultaEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunNowRef = useRef(onRunNow);
  onChangeRef.current = onChange;
  onRunNowRef.current = onRunNow;

  const parsedError = useMemo(() => (error ? parseScultaError(error) : null), [error]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const state = EditorState.create({
      doc: code,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        scultaLanguage,
        openCodeHighlight,
        errorLineField,
        focusLineField,
        autocompletion({ override: [scultaCompletionSource] }),
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              onRunNowRef.current();
              return true;
            },
          },
          {
            key: "Alt-ArrowUp",
            run: (v) => nudgeNumberAtCursor(v, 1),
          },
          {
            key: "Alt-ArrowDown",
            run: (v) => nudgeNumberAtCursor(v, -1),
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.lineWrapping,
      ],
    });

    const view = new EditorView({ state, parent: el });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== code) {
      const isFullPresetSwap =
        current.split("\n")[0] !== code.split("\n")[0] ||
        Math.abs(code.length - current.length) > 24;
      view.dispatch(
        isFullPresetSwap
          ? {
              changes: { from: 0, to: current.length, insert: code },
              selection: { anchor: 0 },
              scrollIntoView: true,
            }
          : {
              changes: { from: 0, to: current.length, insert: code },
            }
      );
      if (isFullPresetSwap && !view.hasFocus) {
        window.getSelection()?.removeAllRanges();
      }
    }
  }, [code]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setErrorLineEffect.of(parsedError?.line ?? null),
    });
  }, [parsedError]);

  // Smoothly scroll & pulse-highlight the definition line of a clicked 3D part
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jumpToPart) return;
    const escaped = jumpToPart.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const defRe = new RegExp(`^\\s*${escaped}\\s*=`);
    let foundLine: number | null = null;
    for (let i = 1; i <= view.state.doc.lines; i++) {
      if (defRe.test(view.state.doc.line(i).text)) {
        foundLine = i;
        break;
      }
    }
    if (foundLine === null) return;
    const lineObj = view.state.doc.line(foundLine);
    view.dispatch({
      effects: [
        setFocusLineEffect.of(foundLine),
        EditorView.scrollIntoView(lineObj.from, { y: "center" }),
      ],
    });
    const timer = window.setTimeout(() => {
      viewRef.current?.dispatch({ effects: setFocusLineEffect.of(null) });
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [jumpToPart]);

  const handleApplyAutoFix = () => {
    if (!parsedError) return;
    const { nextCode, applied } = applyScultaFixes(code, parsedError);
    if (applied > 0) {
      onChange(nextCode);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div ref={hostRef} className="flex-1 min-h-0 overflow-hidden" />

      {parsedError && (
        <div
          className="shrink-0 border-t px-3 py-2 flex flex-col gap-1.5"
          style={{
            background: "var(--status-err-soft)",
            borderColor: "var(--status-err)",
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-1.5 min-w-0">
              <AlertTriangle
                size={13}
                strokeWidth={1.8}
                className="shrink-0 mt-0.5"
                style={{ color: "var(--status-err)" }}
              />
              <div className="min-w-0">
                <div
                  className="text-[11px] font-medium break-words"
                  style={{ color: "var(--text-primary)" }}
                >
                  {parsedError.summary}
                </div>
                {parsedError.hint && (
                  <div
                    className="text-[10.5px] mt-0.5 break-words"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    hint: {parsedError.hint}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {parsedError.fixes.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyAutoFix}
                  className="px-2 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-[3px] flex items-center gap-1 cursor-pointer"
                  style={{
                    background: "var(--accent-bg)",
                    color: "var(--accent-fg)",
                  }}
                >
                  <Wrench size={10} />
                  Apply Fix
                </button>
              )}
              {onAskAiFix && (
                <button
                  type="button"
                  onClick={() => onAskAiFix(parsedError.raw)}
                  className="px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] border flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
                  style={{
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    background: "var(--bg-surface)",
                  }}
                >
                  <Sparkles size={10} />
                  AI Fix
                </button>
              )}
            </div>
          </div>

          {parsedError.fixes.length > 0 && (
            <div
              className="px-2 py-1 rounded text-[10.5px] font-mono overflow-x-auto"
              style={{
                background: "var(--bg-canvas)",
                color: "var(--status-ok)",
              }}
            >
              {parsedError.fixes.map((f, idx) => (
                <div key={idx}>
                  {f.line ? `L${f.line}: ` : ""}
                  {f.replacement}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
