import { injectToolCSS } from "../utils/cssGenerator";
import { t } from "../i18n/translate";
import { getFullSentence } from "../utils/dom";
import { speak, stopSpeaking } from "../utils/speech";

const HOVER_DELAY_MS = 300;

const READABLE_BLOCKS = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "dt", "dd", "blockquote", "figcaption", "caption",
  "td", "th", "label", "legend", "summary", "button", "a", "select", "input", "textarea",
  "[role=button]", "[role=link]", "[role=heading]",
].join(",");
const CONTAINERS = ["A", "DIV", "SECTION", "ARTICLE", "MAIN", "HEADER", "FOOTER", "NAV", "ASIDE", "FORM"];
// Nothing behind the open menu or page structure dialog is read.
const STOP_AT = ".asw-menu, .asw-overlay, .asw-structure-modal, .asw-structure-overlay";

let currentElement: HTMLElement | null = null;
let hoverTimer: number | undefined;
let listeners: { pointermove: (e: PointerEvent) => void; pointerdown: () => void; focusin: (e: FocusEvent) => void } | null = null;
let lastPointer = { x: -1, y: -1 };

function normalize(text: string | null | undefined): string {
  return text?.trim().replace(/\s+/g, " ") ?? "";
}

function hasOwnText(el: Element): boolean {
  return Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
}

function stateOf(el: HTMLElement): string {
  const pressed = el.getAttribute("aria-pressed") ?? el.getAttribute("aria-checked");
  if (pressed === "true") return t("On");
  if (pressed === "false") return t("Off");
  return "";
}

function textOf(el: HTMLElement): string {
  if (el instanceof HTMLImageElement) return normalize(el.alt || el.title);

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    const label = el.getAttribute("aria-label") || el.labels?.[0]?.innerText || ("placeholder" in el ? el.placeholder : "");
    const value = el instanceof HTMLSelectElement ? el.selectedOptions[0]?.text : el.value;
    return normalize([label, value].filter(Boolean).join(": "));
  }

  // Text shown in capitals by CSS is read as written, not spelled out letter by letter.
  const shownInCapitals = getComputedStyle(el).textTransform === "uppercase";
  const text =
    normalize(el.getAttribute("aria-label")) ||
    (shownInCapitals && normalize(el.textContent)) ||
    (normalize(el.innerText) ? getFullSentence(el) : normalize(el.title));
  return [text, stateOf(el)].filter(Boolean).join(", ");
}

/**
 * The text under the pointer. Looks through transparent overlays such as stretched card links, and widens
 * inline text (a <strong> inside a <p>) to its paragraph, heading, list item or control.
 */
function readableAt(x: number, y: number): HTMLElement | null {
  let labelled: HTMLElement | null = null;

  for (const el of document.elementsFromPoint(x, y) as HTMLElement[]) {
    if (el === document.body || el === document.documentElement) break;

    if (el instanceof HTMLImageElement && el.alt) return el;

    const isContainer = CONTAINERS.includes(el.nodeName);
    // Icon-only controls such as the widget's own button: their label is all there is to read.
    if (!isContainer && el.matches(READABLE_BLOCKS) && el.getAttribute("aria-label")) return el;

    if (hasOwnText(el) || (!isContainer && el.matches(READABLE_BLOCKS) && normalize(el.innerText))) {
      const block = el.closest<HTMLElement>(READABLE_BLOCKS);
      return block && normalize(block.innerText) ? block : el;
    }

    if (!labelled && el.getAttribute("aria-label")) labelled = el;
    if (el.matches(STOP_AT)) break;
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

function read(el: HTMLElement, { repeat = false } = {}) {
  if (el === currentElement && !repeat) return;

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

/**
 * Speaks a short message in the widget's language, if the screen reader is on.
 */
export function announce(text: string) {
  if (listeners) speak(text);
}

/**
 * Reads a menu control again after it was switched, so its new state is heard.
 */
export function announceState(el: HTMLElement) {
  if (listeners) read(el, { repeat: true });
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
        // Chrome sends a move without movement when the layout shifts under a resting pointer
        // (zooming the menu, for one); that should not interrupt what is being read.
        if (event.clientX === lastPointer.x && event.clientY === lastPointer.y) return;
        lastPointer = { x: event.clientX, y: event.clientY };

        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          const el = readableAt(event.clientX, event.clientY);
          if (el) read(el);
        }, HOVER_DELAY_MS);
      },
      // A click acts on what was hovered; a read still pending would talk over its announcement.
      pointerdown: () => window.clearTimeout(hoverTimer),
      focusin: (event) => {
        const el = event.target as HTMLElement;
        if (el instanceof HTMLElement) read(el);
      },
    };

    document.addEventListener("pointermove", listeners.pointermove, { passive: true });
    document.addEventListener("pointerdown", listeners.pointerdown, true);
    document.addEventListener("focusin", listeners.focusin);
  } else {
    window.clearTimeout(hoverTimer);
    stopSpeaking();

    if (listeners) {
      document.removeEventListener("pointermove", listeners.pointermove);
      document.removeEventListener("pointerdown", listeners.pointerdown, true);
      document.removeEventListener("focusin", listeners.focusin);
      listeners = null;
    }

    resetHighlight();
    currentElement = null;
  }
}
