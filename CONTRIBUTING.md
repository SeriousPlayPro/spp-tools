# Contributing to SeriousPlayPro Tools

Thank you for helping. These tools are used by LEGO® SERIOUS PLAY® facilitators in real sessions, so small, careful improvements matter more than big rewrites.

You do not need to code to contribute:

- **Report a problem** — something does not work, looks wrong or is hard to use: [open an issue](../../issues/new/choose) ("Something is not working").
- **Suggest a question** for the question bank: open an issue ("Suggest a build question"), or e-mail marko@seriousplaypro.com.
- **Suggest a tool** you would use in every session: open an issue ("Idea for a tool").
- **Improve wording or translations**: point to the text and suggest the change in an issue.

## Working on the code

Each tool lives in `tools/<name>/` as plain HTML, CSS and JavaScript:

```
tools/<name>/<name>.js     the tool
tools/<name>/<name>.css    its styles (shared look: tools/common/common.css)
tools/<name>/index.html    a standalone page — open it in a browser to try the tool
```

There is no build step and there are no dependencies. To work on a tool, open its `index.html` in a browser (for the model capture and session report tools, serve the folder, e.g. `python3 -m http.server`, so the browser allows on-device storage).

`spp-tools.php` is the small WordPress plugin that shows the tools on seriousplaypro.com with the shortcode `[spp_tool name="<name>"]`. A new tool is registered in `sppt_tools()`.

### Ground rules for tools

1. **Privacy first.** Nothing a facilitator types or photographs leaves the browser. No analytics, no external requests, no fonts or scripts from other servers.
2. **Works offline and on a phone.** Touch targets at least 44 px; layouts tested at 390 px wide.
3. **Accessible.** Real buttons and labels, keyboard use, visible focus, `aria-live` for changing results, respect `prefers-reduced-motion`.
4. **Plain language.** Short sentences, no jargon, British or American English is fine — be consistent within a tool.
5. **Small and readable.** Plain JavaScript (ES5-style is fine), no frameworks. Prefer clear code over clever code.
6. **Trademarks.** Write "LEGO® SERIOUS PLAY®" in full at first mention, do not use LEGO logos or product photos, and keep the "not sponsored, authorised or endorsed" line.
7. **Content you have the right to share.** Only your own words or openly licensed material. Do not copy paid training materials or other people's proprietary methods.

### Pull requests

1. Fork the repository and create a branch (`fix-timer-sound`, `add-energy-check`).
2. Keep each pull request to one change. Describe what it does and how you tested it (browsers, phone/desktop).
3. A maintainer reviews it, may suggest changes, and merges it. Merged changes go to seriousplaypro.com with the next plugin release.

## Licence

Code: MIT. Content (questions, texts, documentation): CC BY-SA 4.0 — see `LICENSE-CONTENT.md`. By contributing you agree that your contribution is published under these licences. Contributors are named in the release notes.

## Be kind

Please read the [code of conduct](CODE_OF_CONDUCT.md). Facilitators from every training background are welcome here.
