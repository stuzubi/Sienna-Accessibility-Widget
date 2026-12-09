/**
 * Records how each page element's own background looked before a contrast theme was applied, in
 * data-asw-bg: "surface" for a solid fill that stood out from what lies behind it (cards, colored
 * buttons, panels), "opaque" for a solid fill in the same color as behind it, "translucent" for a
 * see-through tint (overlays, backdrops) and "none" without a background color. Elements with a
 * background picture also get data-asw-bg-image, so the themes can back the text on top of it.
 *
 * The contrast themes only repaint marked elements, so a transparent overlay stretched over a card
 * stays transparent instead of hiding what lies under it. Elements added later (client-side rendering)
 * are marked as they appear.
 */
import { WIDGET_ROOTS } from "@/enum/contrastTheme";

const ATTRIBUTE = "data-asw-bg";
const IMAGE_ATTRIBUTE = "data-asw-bg-image";
const OPAQUE_ALPHA = 0.9;
// Fills about as wide as the window are page backgrounds (themed wrappers, headers), not boxes.
const PAGE_WIDTH_SHARE = 0.9;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT", "TEMPLATE", "HEAD", "TITLE", "BR"]);
const WIDGET_SELECTOR = WIDGET_ROOTS.join(", ");

// Original background color of every element with a solid fill, keyed before any theme repaints it.
let solidColors = new WeakMap<Element, string>();
let observer: MutationObserver | undefined;
let pending: Element[] = [];
let frame = 0;

function backgroundAlpha(color: string): number {
    if (!color || color === "transparent") return 0;
    const match = color.match(/rgba?\(([^)]+)\)/);
    if (!match) return 1;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 4) return 1;
    const alpha = parts[3];
    return alpha.endsWith("%") ? parseFloat(alpha) / 100 : parseFloat(alpha);
}

function colorBehind(element: Element): string {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const color = solidColors.get(parent);
        if (color) return color;
    }
    return "rgb(255, 255, 255)";
}

function classify(element: Element) {
    if (SKIP_TAGS.has(element.tagName) || element.hasAttribute(ATTRIBUTE) || element.closest(WIDGET_SELECTOR)) return;

    const style = getComputedStyle(element);
    const color = style.backgroundColor;
    const alpha = backgroundAlpha(color);

    if (alpha >= OPAQUE_ALPHA) {
        const isBox = color !== colorBehind(element) && element.getBoundingClientRect().width < window.innerWidth * PAGE_WIDTH_SHARE;
        element.setAttribute(ATTRIBUTE, isBox ? "surface" : "opaque");
        solidColors.set(element, color);
    } else {
        element.setAttribute(ATTRIBUTE, alpha > 0 ? "translucent" : "none");
    }

    if (style.backgroundImage.includes("url(")) {
        element.setAttribute(IMAGE_ATTRIBUTE, "");
    }
}

function markTree(root: Element) {
    classify(root);
    root.querySelectorAll("*").forEach(classify);
}

function flush() {
    frame = 0;
    const roots = pending;
    pending = [];
    roots.forEach((root) => {
        if (root.isConnected) markTree(root);
    });
}

export function enableBackgroundMarking() {
    if (observer) return;

    markTree(document.body);

    observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) pending.push(node as Element);
            });
        });
        if (pending.length && !frame) frame = requestAnimationFrame(flush);
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

export function disableBackgroundMarking() {
    observer?.disconnect();
    observer = undefined;
    pending = [];
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    solidColors = new WeakMap();
    document.querySelectorAll(`[${ATTRIBUTE}]`).forEach((element) => {
        element.removeAttribute(ATTRIBUTE);
        element.removeAttribute(IMAGE_ATTRIBUTE);
    });
}
