# Working on this site

Static site (HTML, CSS, vanilla JS), no build step. See README.md.

## Modern Web Guidance

The `modern-web-guidance` skill (from GoogleChrome/modern-web-guidance) is installed in
`.claude/skills/`. Before changing HTML, CSS or client-side JS, search it first:

```sh
npx -y modern-web-guidance@latest search "<2-5 word query>"
npx -y modern-web-guidance@latest retrieve "<guide-id>"
```

Usage telemetry is turned off for this repo in `.mwgrc`.

**Browser support:** Baseline Widely available features can be used freely. Newer features
are fine as progressive enhancement when the site still looks and works right without them
(keep the existing fallback, e.g. `max-height` for the mobile menu). No polyfills.

Bump the `?v=` query on `style.css` and `main.js` in `index.html` when either file changes.
