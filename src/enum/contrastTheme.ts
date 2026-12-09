/**
 * Dark and light contrast recolor the whole page, not only text tags: text, borders and icons switch to
 * one color, and every element that had its own background gets the theme background (see
 * utils/backgroundMarker.ts), so no light container or colored card is left behind. Boxes that stood
 * out from their surroundings (cards, colored buttons) get a slightly different surface color. Transparent layers
 * stay transparent, pictures and video keep their colors, and text on a background picture gets a
 * solid backing. Interactive elements get a dashed outline, so buttons, links and fields stay
 * recognizable once their colored backgrounds are gone.
 */

const SCOPE = "html.aws-filter";

// The page rules skip the widget's own UI, which gets the matching theme from widgetThemeCSS.
export const WIDGET_ROOTS = [
    ".asw-container",
    ".asw-rg-container",
    ".asw-floating-tooltip",
    ".asw-super-focus-highlight",
    ".asw-structure-overlay",
    ".asw-structure-modal",
];

const MEDIA = "img, picture, video, canvas, iframe, object, embed";

const INTERACTIVE = [
    "a[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    "[role=button]",
    "[role=link]",
    "[role=checkbox]",
    "[role=radio]",
    "[role=switch]",
    "[role=tab]",
    "[role=menuitem]",
    "[contenteditable=true]",
].join(", ");

// Text set straight on a background picture gets a solid backing, as the picture's colors are unknown.
const TEXT_ON_PICTURE = "p, span, h1, h2, h3, h4, h5, h6, label, li, time, small, strong, b, em, a";

const NOT_WIDGET = `:not(${WIDGET_ROOTS.join(", ")}, ${WIDGET_ROOTS.map((root) => `${root} *`).join(", ")})`;

export interface IContrastTheme {
    background: string;
    surfaceBackground: string;
    translucentBackground: string;
    text: string;
}

export function contrastThemeCSS({ background, surfaceBackground, translucentBackground, text }: IContrastTheme): string {
    return `
${SCOPE}, ${SCOPE} body {
    background-color: ${background} !important;
    color: ${text} !important;
}
${SCOPE} body [data-asw-bg=opaque]${NOT_WIDGET}:not(${MEDIA}) {
    background-color: ${background} !important;
}
${SCOPE} body [data-asw-bg=surface]${NOT_WIDGET}:not(${MEDIA}) {
    background-color: ${surfaceBackground} !important;
}
${SCOPE} body [data-asw-bg=translucent]${NOT_WIDGET}:not(${MEDIA}) {
    background-color: ${translucentBackground} !important;
}
${SCOPE} body [data-asw-bg-image]${NOT_WIDGET} :is(${TEXT_ON_PICTURE}) {
    background-color: ${background} !important;
    -webkit-box-decoration-break: clone !important;
    box-decoration-break: clone !important;
}
${SCOPE} body *${NOT_WIDGET}:not(${MEDIA}) {
    color: ${text} !important;
    border-color: ${text} !important;
    outline-color: ${text} !important;
    box-shadow: none !important;
    text-shadow: none !important;
    -webkit-text-fill-color: ${text} !important;
}
${SCOPE} body *${NOT_WIDGET}::placeholder {
    color: ${text} !important;
    -webkit-text-fill-color: ${text} !important;
    opacity: .8 !important;
}
${SCOPE} body :is(svg, svg *)[fill]:not([fill=none])${NOT_WIDGET} {
    fill: currentColor !important;
}
${SCOPE} body :is(svg, svg *)[stroke]:not([stroke=none])${NOT_WIDGET} {
    stroke: currentColor !important;
}
${SCOPE} body :is(${INTERACTIVE})${NOT_WIDGET} {
    outline: 1px dashed ${text} !important;
    outline-offset: 2px !important;
}
${SCOPE} body :is(${INTERACTIVE})${NOT_WIDGET}:focus-visible {
    outline: 3px solid ${text} !important;
}
${SCOPE} body a[href]${NOT_WIDGET} {
    text-decoration: underline !important;
}
${SCOPE} body :is(${MEDIA})${NOT_WIDGET} {
    border-color: ${text} !important;
}
${widgetThemeCSS({ background, surfaceBackground, text })}`;
}

// Repeated classes outrank the widget's own stylesheet, which sits later in the document.
const MENU = `${SCOPE} body .asw-container.asw-container`;
const STRUCTURE = `${SCOPE} body .asw-structure-modal.asw-structure-modal`;

/**
 * The menu, its button and the page structure dialog in the contrast theme: plain theme background,
 * controls on the surface color with a solid border, the selected state as a thick outline.
 */
function widgetThemeCSS({ background, surfaceBackground, text }: Omit<IContrastTheme, "translucentBackground">): string {
    const controls = [
        ".asw-card", ".asw-btn", ".asw-profile-btn", ".asw-select", ".asw-menu-reset", ".asw-menu-close",
        ".asw-plus", ".asw-minus", ".asw-adjust-font", ".asw-menu-reset-footer-btn", ".asw-profile-icon",
        ".asw-profile-toggle",
    ].join(", ");

    return `
${MENU} :is(.asw-menu, .asw-menu-header, .asw-menu-btn),
${STRUCTURE}, ${STRUCTURE} :is(.asw-structure-header, .asw-tabs-nav, .asw-tab-btn.asw-active) {
    background: ${background} !important;
    box-shadow: none !important;
}
${MENU} :is(${controls}),
${STRUCTURE} :is(.asw-structure-item, .asw-structure-tag) {
    background: ${surfaceBackground} !important;
    border: 2px solid ${text} !important;
    box-shadow: none !important;
}
${MENU}, ${MENU} *, ${STRUCTURE}, ${STRUCTURE} * {
    color: ${text} !important;
    -webkit-text-fill-color: ${text} !important;
    opacity: 1 !important;
}
${MENU} :is(svg:not([fill=none]), svg [fill]:not([fill=none])),
${STRUCTURE} :is(svg:not([fill=none]), svg [fill]:not([fill=none])) {
    fill: ${text} !important;
}
${MENU} :is(svg, svg *)[stroke]:not([stroke=none]), ${STRUCTURE} :is(svg, svg *)[stroke]:not([stroke=none]) {
    stroke: ${text} !important;
}
${MENU} .asw-profile-toggle::after {
    background: ${text} !important;
    box-shadow: none !important;
}
${MENU} .asw-profile-btn.asw-selected .asw-profile-toggle {
    background: ${text} !important;
}
${MENU} .asw-profile-btn.asw-selected .asw-profile-toggle::after {
    background: ${background} !important;
}
${MENU} .asw-menu-btn {
    border-color: ${background} !important;
    outline-color: ${text} !important;
}
${MENU} :is(.asw-btn, .asw-profile-btn).asw-selected {
    outline: 4px solid ${text} !important;
    outline-offset: 2px !important;
}
${MENU} :is(.asw-btn, .asw-profile-btn).asw-selected::after {
    background: ${text} !important;
    color: ${background} !important;
    -webkit-text-fill-color: ${background} !important;
    border-color: ${background} !important;
}
${MENU} :focus-visible, ${STRUCTURE} :focus-visible {
    outline: 3px dashed ${text} !important;
    outline-offset: 3px !important;
}
${MENU} .asw-overlay {
    background: transparent !important;
}
`;
}
