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

// The widget's own UI keeps its look.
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
`;
}
