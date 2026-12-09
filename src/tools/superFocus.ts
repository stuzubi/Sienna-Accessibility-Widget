import { injectToolCSS } from "../utils/cssGenerator";

/**
 * Highlight Focus: a thick frame around whatever has keyboard focus, for sites whose own focus outline is
 * faint or missing. The frame follows its element when the page or a scrolling container moves.
 */
export const superFocusConfig = {
    id: 'super-focus',
    enable: false,
    css: `
        .asw-super-focus-highlight {
            position: fixed;
            pointer-events: none;
            z-index: 10000000;
            border: 4px solid #FF9800;
            border-radius: 4px;
            box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.6);
            display: none;
        }

        .asw-super-focus-highlight.active {
            display: block;
        }
    `
};

const PADDING = 4;

let highlight: HTMLElement | null = null;
let target: HTMLElement | null = null;
let frame = 0;

function place() {
    frame = 0;
    if (!highlight) return;

    const rect = target?.getBoundingClientRect();
    if (!target || !target.isConnected || !rect || (rect.width === 0 && rect.height === 0)) {
        highlight.classList.remove('active');
        return;
    }

    Object.assign(highlight.style, {
        top: `${rect.top - PADDING}px`,
        left: `${rect.left - PADDING}px`,
        width: `${rect.width + PADDING * 2}px`,
        height: `${rect.height + PADDING * 2}px`,
    });
    highlight.classList.add('active');
}

function schedulePlace() {
    if (!frame) frame = requestAnimationFrame(place);
}

function onFocusIn(event: FocusEvent) {
    target = event.target instanceof HTMLElement ? event.target : null;
    schedulePlace();
}

function onFocusOut() {
    target = null;
    highlight?.classList.remove('active');
}

export default function superFocus(enable = false) {
    injectToolCSS({
        ...superFocusConfig,
        enable
    });

    if (enable) {
        if (highlight) return;

        highlight = document.createElement('div');
        highlight.className = 'asw-super-focus-highlight';
        document.body.appendChild(highlight);

        document.addEventListener('focusin', onFocusIn, true);
        document.addEventListener('focusout', onFocusOut, true);
        // Capture catches scrolling inside containers too, such as the widget's own menu.
        document.addEventListener('scroll', schedulePlace, { capture: true, passive: true });
        window.addEventListener('resize', schedulePlace);

        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
            target = document.activeElement;
            schedulePlace();
        }
    } else {
        highlight?.remove();
        highlight = null;
        target = null;
        cancelAnimationFrame(frame);
        frame = 0;

        document.removeEventListener('focusin', onFocusIn, true);
        document.removeEventListener('focusout', onFocusOut, true);
        document.removeEventListener('scroll', schedulePlace, { capture: true });
        window.removeEventListener('resize', schedulePlace);
    }
}
