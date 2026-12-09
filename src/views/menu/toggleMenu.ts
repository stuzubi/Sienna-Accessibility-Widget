import { $menu } from "./menu";
import { $widget } from "../widget/widget";

export function isMenuOpen(): boolean {
    return !!$menu && $menu.style.display !== "none";
}

/**
 * Opens or closes the menu dialog. Opening moves focus into it; closing hands focus back to the
 * floating button unless the caller moves it somewhere else.
 */
export default function toggleMenu(open = !isMenuOpen(), { restoreFocus = true } = {}) {
    if (!$menu) return;

    $menu.style.display = open ? "block" : "none";

    const $btn = $widget.querySelector<HTMLElement>(".asw-menu-btn");
    $btn?.setAttribute("aria-expanded", String(open));

    if (open) {
        ($menu.querySelector(".asw-menu-close") as HTMLElement | null)?.focus();
    } else if (restoreFocus) {
        $btn?.focus();
    }
}
