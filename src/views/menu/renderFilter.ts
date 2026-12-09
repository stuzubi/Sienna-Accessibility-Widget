import addStylesheet from "../../utils/addStylesheet";
import {
    userSettings
} from '@/globals/userSettings';
import { generateCSSFromConfig } from "../../utils/cssGenerator"
import { FILTERS, SVG_FILTERS } from "../../enum/Filters";
import { disableBackgroundMarking, enableBackgroundMarking } from "../../utils/backgroundMarker";

const THEMES_USING_BACKGROUND_MARKS = ["dark-contrast", "light-contrast"];

export default function renderFilter() {
    let { states } = userSettings
    let { contrast } = states;

    // Inject SVG filters if not present
    if (!document.getElementById('asw-filters-svg')) {
        const div = document.createElement('div');
        div.id = 'asw-filters-svg';
        div.style.display = 'none';
        div.innerHTML = SVG_FILTERS;

        // Insert at the very top of body
        document.body.insertBefore(div, document.body.firstChild);
    }

    if (THEMES_USING_BACKGROUND_MARKS.includes(contrast)) {
        enableBackgroundMarking();
    } else {
        disableBackgroundMarking();
    }

    let css = "";

    let filter = FILTERS[contrast];

    if (filter) {
        css = generateCSSFromConfig({
            ...filter,
            selector: `html.aws-filter`
        })
    }

    addStylesheet({
        css,
        id: 'asw-filter-style'
    });

    document.documentElement.classList.toggle("aws-filter", Boolean(contrast));
}