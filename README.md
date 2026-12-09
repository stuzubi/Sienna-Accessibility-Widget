# Accessibility Widget

A self-hosted accessibility widget for websites: content, color and tool adjustments, accessibility profiles, a screen reader and 50+ languages. It loads as a single script and keeps its settings in `localStorage`.

## Build

```bash
npm ci
npm run build
```

The browser bundle is `dist/accessibility-widget.umd.js`. Embed it with a script tag:

```html
<script src="/path/to/accessibility-widget.js" data-asw-position="bottom-right" data-asw-offset="20,20"></script>
```

## Origin and licence

This is a fork of [bennyluk/Sienna-Accessibility-Widget](https://github.com/bennyluk/Sienna-Accessibility-Widget) at version 2.1.0, the last MIT-licensed release, with the upstream branding removed. Do not merge upstream 2.2.0 or later: those releases use a proprietary licence.

MIT, see [LICENSE](LICENSE).
