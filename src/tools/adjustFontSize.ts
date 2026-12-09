import {
    ICON_SELECTOR
} from '@/enum/Selectors';
import { WIDGET_ROOTS } from '@/enum/contrastTheme';

const FONT_SIZE_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,a,dl,dt,li,ol,th,td,span,blockquote,.asw-text';
const ICON_SELECTOR_SET = new Set(ICON_SELECTOR);
const WIDGET_SELECTOR = WIDGET_ROOTS.join(', ');

// The widget's own UI is zoomed as a whole (see menu.css), so its layout scales with its text. It never
// shrinks below 80 %, so the menu stays usable to take a smaller size back.
const MIN_WIDGET_ZOOM = 0.8;

export default function adjustFontSize(multiply:number = 1) {
    document.documentElement.style.setProperty('--asw-zoom', String(Math.max(multiply, MIN_WIDGET_ZOOM)));

    document
        .querySelectorAll(FONT_SIZE_SELECTOR)
        .forEach((el: HTMLElement) => {
            // Skip elements that contain any class in ICON_SELECTOR_SET
            if ([...el.classList].some(cls => ICON_SELECTOR_SET.has(cls)) || el.closest(WIDGET_SELECTOR)) {
                return;
            }

            // Get the original font size
            const orgFontSize = Number(el.dataset.aswOrgFontSize) || parseInt(window.getComputedStyle(el).fontSize);

            // If no font size stored in data, set it now
            if (!el.dataset.aswOrgFontSize) {
                el.dataset.aswOrgFontSize = String(orgFontSize);
            }

            // Calculate and apply new font size
            const newFontSize = orgFontSize * multiply;
            el.style.fontSize = `${newFontSize}px`;
        });
}