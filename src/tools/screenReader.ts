import { injectToolCSS } from "../utils/cssGenerator";
import { t } from "../i18n/translate";
import { getFullSentence } from "../utils/dom";
import { speak, stopSpeaking } from "../utils/speech";
import { WIDGET_ROOTS } from "../enum/contrastTheme";

const HOVER_DELAY_MS = 300;

const READABLE_BLOCKS = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "dt", "dd", "blockquote", "figcaption", "caption",
  "td", "th", "label", "legend", "summary", "button", "a", "[role=button]", "[role=link]", "[role=heading]",
].join(",");
const CONTAINERS = ["A", "DIV", "SECTION", "ARTICLE", "MAIN", "HEADER", "FOOTER", "NAV", "ASIDE", "FORM"];

let currentElement: HTMLElement | null = null;
let hoverTimer: number | undefined;
let listeners: { pointermove: (e: PointerEvent) => void; focusin: (e: FocusEvent) => void } | null = null;

function normalize(text: string | null | undefined): string {
  return text?.trim().replace(/\s+/g, " ") ?? "";
}

function hasOwnText(el: Element): boolean {
  return Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
}

function isWidget(el: Element): boolean {
  return !!el.closest(WIDGET_ROOTS.join(", "));
}

function textOf(el: HTMLElement): string {
  if (el instanceof HTMLImageElement) return normalize(el.alt || el.title);
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const label = el.labels?.[0]?.innerText;
    return normalize([el.getAttribute("aria-label") || label || el.placeholder, el.value].filter(Boolean).join(": "));
  }
  return normalize(el.innerText) ? getFullSentence(el) : normalize(el.getAttribute("aria-label") || el.title);
}

/**
 * The text under the pointer. Looks through transparent overlays such as stretched card links, and widens
 * inline text (a <strong> inside a <p>) to its paragraph, heading, list item or control.
 */
function readableAt(x: number, y: number): HTMLElement | null {
  let labelled: HTMLElement | null = null;

  for (const el of document.elementsFromPoint(x, y) as HTMLElement[]) {
    if (el === document.body || el === document.documentElement) break;
    if (isWidget(el)) return null;

    if (el instanceof HTMLImageElement && el.alt) return el;

    const isContainer = CONTAINERS.includes(el.nodeName);
    if (hasOwnText(el) || (!isContainer && el.matches(READABLE_BLOCKS) && normalize(el.innerText))) {
      const block = el.closest<HTMLElement>(READABLE_BLOCKS);
      return block && !isWidget(block) && normalize(block.innerText) ? block : el;
    }

    if (!labelled && el.getAttribute("aria-label")) labelled = el;
  }

  return labelled;
}

/**
 * Content is read in the language it is written in: the nearest lang attribute, else the page's.
 */
function contentLanguage(el: HTMLElement): string | undefined {
  return el.closest("[lang]")?.getAttribute("lang") || undefined;
}

function resetHighlight() {
  currentElement?.classList.remove("asw-reading");
}

function read(el: HTMLElement) {
  if (el === currentElement) return;

  const text = textOf(el);
  if (!text) return;

  resetHighlight();
  currentElement = el;

  speak(text, {
    lang: contentLanguage(el),
    onStart: () => {
      if (currentElement === el) el.classList.add("asw-reading");
    },
    onEnd: () => {
      el.classList.remove("asw-reading");
    },
    onError: () => el.classList.remove("asw-reading"),
  });
}

export const screenReaderConfig = {
  id: "screen-reader",
  enable: false,
  css: `
        html body .asw-reading.asw-reading.asw-reading.asw-reading {
            outline: 3px solid #1a1a1a !important;
            outline-offset: 2px !important;
            background-color: #ffeb3b !important;
            color: #000 !important;
            -webkit-text-fill-color: #000 !important;
            border-radius: 4px !important;
        }
        html body .asw-reading.asw-reading.asw-reading.asw-reading * {
            color: #000 !important;
            -webkit-text-fill-color: #000 !important;
        }
    `,
};

export default function screenReader(enable = false) {
  if (!("speechSynthesis" in window)) {
    if (enable) alert(t("Sorry, your browser does not support the Screen Reader feature (Speech Synthesis)."));
    return;
  }

  injectToolCSS({
    ...screenReaderConfig,
    enable,
  });

  if (enable) {
    if (listeners) return;

    listeners = {
      pointermove: (event) => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          const el = readableAt(event.clientX, event.clientY);
          if (el) read(el);
        }, HOVER_DELAY_MS);
      },
      focusin: (event) => {
        const el = event.target as HTMLElement;
        if (el instanceof HTMLElement && !isWidget(el)) read(el);
      },
    };

    document.addEventListener("pointermove", listeners.pointermove, { passive: true });
    document.addEventListener("focusin", listeners.focusin);
  } else {
    window.clearTimeout(hoverTimer);
    stopSpeaking();

    if (listeners) {
      document.removeEventListener("pointermove", listeners.pointermove);
      document.removeEventListener("focusin", listeners.focusin);
      listeners = null;
    }

    resetHighlight();
    currentElement = null;
  }
}
