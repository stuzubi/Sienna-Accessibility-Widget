// @ts-ignore
import template from "./menu.html";

import FilterButtons from "./FilterButtons";
import ContentButtons from "./ContentButtons";
import ToolButtons from "../../enum/TOOL_PRESETS";

import renderButtons from "./renderButtons";
import adjustFontSize from "../../tools/adjustFontSize";
import renderTools from "./renderTools";
import reset from "./reset";

import { ILanguage, LANGUAGES } from "../../i18n/Languages";

import css from "./menu.css";
import { pluginConfig } from "@/globals/pluginConfig";
import { userSettings, saveUserSettings, setUserStateSettings, setUserProfile } from "@/globals/userSettings";
import { changeLanguage } from "@/i18n/changeLanguage";
import toggleMenu from "./toggleMenu";
import { $widget } from "../widget/widget";
import { PROFILES } from "../../enum/PROFILE_PRESETS";
import { t } from "../../i18n/translate";
import pageStructure from "@/tools/pageStructure";
import renderFilter from "./renderFilter";
import VISUAL_PRESETS from "@/enum/VISUAL_PRESETS";
import EXTRA_PRESETS from "@/enum/EXTRA_PRESETS";
import runAccessibility from "./runAccessibility";
import toggleScreenReader from "./toggleScreenReader";
import { announce, announceState } from "@/tools/screenReader";

function activeProfile(): string | undefined {
    const settings = userSettings as { activeProfile?: string; states?: { activeProfile?: string } };
    return settings.activeProfile || settings.states?.activeProfile;
}

/**
 * Shows the saved settings on the menu's toggles: the check mark for sighted users, aria-pressed for
 * screen readers. Page Structure opens a dialog and has no state.
 */
export function syncMenuState($root: ParentNode = document) {
    const states: Record<string, unknown> = userSettings.states || {};

    $root.querySelectorAll<HTMLElement>(".asw-menu .asw-btn").forEach((btn) => {
        const key = btn.dataset.key;
        if (key === "page-structure") return;

        const isActive = btn.classList.contains("asw-filter") ? states.contrast === key : !!states[key];
        btn.classList.toggle("asw-selected", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
    });

    $root.querySelectorAll<HTMLElement>(".asw-menu .asw-profile-btn").forEach((btn) => {
        const isActive = activeProfile() === btn.dataset.key;
        btn.classList.toggle("asw-selected", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
    });

    const fontSize = Number(states.fontSize) || 1;
    $root.querySelectorAll(".asw-menu .asw-amount").forEach((el) => {
        el.textContent = `${Math.round(fontSize * 100)}%`;
    });
}

function focusableIn($el: HTMLElement): HTMLElement[] {
    return Array.from($el.querySelectorAll<HTMLElement>("button, select, [href], input, [tabindex]:not([tabindex='-1'])"))
        .filter((el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0);
}

function renderProfiles() {
    return PROFILES.map(profile => {
        const isActive = activeProfile() === profile.key;
        return `
            <button class="asw-profile-btn ${isActive ? 'asw-selected' : ''}" 
                 data-key="${profile.key}" 
                 type="button"
                 aria-pressed="${isActive}">
                <div class="asw-profile-icon" aria-hidden="true">
                    ${profile.icon}
                </div>
                <div class="asw-profile-content">
                    <div class="asw-profile-title asw-translate" data-translate="${profile.label}">${t(profile.label)}</div>
                    <div class="asw-profile-desc asw-translate" data-translate="${profile.description}">${t(profile.description)}</div>
                </div>
                <div class="asw-profile-toggle"></div>
            </button>
        `;
    }).join('');
}

export default function renderMenu() {
    const $container: HTMLElement = document.createElement("div");
    $container.innerHTML = `<style>${css}</style>` + template;

    const $menu = $container.querySelector<HTMLElement>(".asw-menu");
    if (pluginConfig?.position?.includes("right")) {
        $menu.style.right = '0px';
        $menu.style.left = 'auto';
    }

    $menu.querySelector(".content").innerHTML = renderButtons(ContentButtons);
    $menu.querySelector(".visual-navigation").innerHTML = renderButtons(VISUAL_PRESETS, 'asw-visual');
    $menu.querySelector(".tools").innerHTML = renderButtons(EXTRA_PRESETS, 'asw-tools');
    $menu.querySelector(".contrast").innerHTML = renderButtons(FilterButtons, 'asw-filter');
    $menu.querySelector(".profiles").innerHTML = renderProfiles();

    syncMenuState($container);

    // *** Translations ***
    if (!userSettings.lang && pluginConfig?.lang) {
        userSettings.lang = pluginConfig.lang;
    }

    if (!LANGUAGES.some(lang => lang.code === userSettings.lang)) {
        userSettings.lang = "en";
    }

    const $lang = $menu.querySelector("#asw-language");
    const langOptions = LANGUAGES.map((lang: ILanguage) => `<option value="${lang.code}">${lang.label}</option>`).join('');
    $lang.innerHTML = langOptions;
    $lang.value = userSettings.lang;
    $lang.addEventListener("change", (event) => {
        changeLanguage(event.target.value);
    });

    // *** Utils ***
    $container.querySelectorAll('.asw-menu-close, .asw-overlay').forEach((el) =>
        el.addEventListener('click', () => toggleMenu(false))
    );

    // Escape closes the dialog; Tab and Shift+Tab stay inside it.
    $menu.addEventListener("keydown", (event: KeyboardEvent) => {
        if (event.key === "Escape") {
            event.stopPropagation();
            toggleMenu(false);
            return;
        }

        if (event.key !== "Tab") return;

        const focusable = focusableIn($menu);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    });

    $container.querySelectorAll('.asw-menu-reset').forEach((el) =>
        el.addEventListener('click', reset)
    );

    // *** Controls ***
    $menu.querySelectorAll(".asw-plus, .asw-minus").forEach((el: HTMLElement) => {
        el.addEventListener("click", () => {
            const difference = 0.1;

            let fontSize = userSettings?.states?.fontSize || 1;
            if (el.classList.contains('asw-minus')) {
                fontSize -= difference;
            } else {
                fontSize += difference;
            }

            fontSize = Math.max(fontSize, 0.1);
            fontSize = Math.min(fontSize, 2);
            fontSize = Number(fontSize.toFixed(2));

            adjustFontSize(fontSize);
            userSettings.states.fontSize = fontSize;
            syncMenuState();
            announce(`${Math.round(fontSize * 100)}%`);

            saveUserSettings();
        });
    });

    $menu.querySelectorAll(".asw-profile-btn").forEach((el: HTMLElement) => {
        el.addEventListener("click", () => {
            let key = el.dataset.key;
            let profile = PROFILES.find(p => p.key === key);
            const isSelected = activeProfile() !== key;

            if (isSelected) {
                setUserProfile(key, { ...profile.settings });
            } else {
                setUserProfile('', {});
            }

            syncMenuState();
            runAccessibility();
            announceState(el);

            if(profile.settings['screen-reader']) {
                toggleScreenReader(userSettings?.states?.['screen-reader']);
            }
        });
    });

    $menu.querySelectorAll(".asw-btn").forEach((el: HTMLElement) => {
        el.addEventListener("click", () => {
            const key = el.dataset.key;

            if (key === "page-structure") {
                pageStructure(true);
                return;
            }

            if (el.classList.contains("asw-filter")) {
                userSettings.states.contrast = userSettings.states.contrast === key ? false : key;
                syncMenuState();
                renderFilter();
            } else {
                userSettings.states[key] = !userSettings.states[key];
                syncMenuState();
                renderTools();
            }

            saveUserSettings();

            // The screen reader announces its own switch.
            if (key !== "screen-reader") announceState(el);
        });
    });

    $menu.querySelector(".asw-btn[data-key='screen-reader']").addEventListener("click", () => {
        toggleScreenReader(userSettings.states['screen-reader']);
    });

    $widget.appendChild($container);

    return $container;
}