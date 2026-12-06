# Chat Bubbles for AI

Make AI chat websites look like **WhatsApp** or **Messenger**.

A lightweight Chrome extension (Manifest V3) that restyles the conversation on
popular AI chat sites into familiar messaging-app bubbles: your messages on the
right, the AI's replies on the left, with optional timestamps and read ticks.

No tracking, no network requests, no accounts. It only changes how the page
looks, locally in your browser.

---

## Supported sites

| Site        | Address                          | Status                              |
|-------------|----------------------------------|-------------------------------------|
| ChatGPT     | chatgpt.com, chat.openai.com     | Supported (layout changes often)    |
| Gemini      | gemini.google.com                | Supported                           |
| Claude      | claude.ai                        | Supported                           |
| Grok        | grok.com                         | Supported (less tested)             |
| DeepSeek    | chat.deepseek.com                | Supported                           |
| Perplexity  | perplexity.ai                    | Supported (layout is least chat-like) |

Grok inside X (x.com/i/grok) is not covered.

---

## Features

- Two styles: **WhatsApp** (green/white bubbles, wallpaper, squared corners,
  time with double ticks) and **Messenger** (blue/grey rounded bubbles).
- Colors: match the site automatically, or force Light or Dark.
- Optional timestamps and read ticks.
- Adjustable bubble width (50% to 95%).
- Code blocks, tables, links, math and inline code stay readable.
- Live settings: changes apply instantly, no page reload needed.
- One toggle to turn everything off.
- Works with streaming replies and single-page navigation.

---

## Installation (developer mode)

The extension is not on the Chrome Web Store, so you load it manually.

1. Download this repository (green **Code** button, then **Download ZIP**) or
   clone it:
   `git clone https://github.com/YOUR-USERNAME/ai-chat-bubbles.git`
2. If you downloaded a ZIP, unzip it.
3. Open `chrome://extensions` in Chrome. (Edge: `edge://extensions`,
   Brave: `brave://extensions`.)
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the folder that directly contains
   `manifest.json`.
6. Optional: pin the extension from the puzzle-piece menu to reach its settings.
7. Open or refresh a supported AI site. Tabs that were already open must be
   refreshed (Ctrl+Shift+R) before the extension takes effect.

### Updating

Pull or download the new version, go to `chrome://extensions`, and click the
refresh icon on the extension's card. Then refresh your AI tabs.

---

## Usage

Click the extension icon to open the settings popup:

- **Enabled**: master on/off switch.
- **Style**: WhatsApp or Messenger.
- **Colors**: Match site, Light, or Dark.
- **Show time & ticks**: toggles the small time stamp in each bubble.
- **Bubble width**: maximum bubble width as a share of the screen.

Settings are saved with `chrome.storage.sync`, so they follow your Chrome
profile.

---

## How it works

1. A content script runs on the supported sites.
2. A small **adapter** per site finds the user and assistant messages using
   CSS selectors and tags each one with `data-cm-role="user"` or
   `data-cm-role="assistant"`.
3. `content.css` styles the tagged elements as bubbles. Everything is gated on
   an attribute on `<html>`, so the styles do nothing when the extension is
   disabled.
4. A `MutationObserver` (plus a light periodic check) tags new messages as they
   stream in or as you navigate between chats.
5. Light/dark detection reads the site's theme class or text color, so bubbles
   match the site by default.
6. Wrapper elements that carry the site's own bubble background are neutralised
   to avoid double bubbles.

### Project structure

```
ai-chat-bubbles/
├── manifest.json   Extension manifest (MV3), site matches, permissions
├── content.js      Site adapters, message tagging, theme detection, settings
├── content.css     Bubble styles for WhatsApp / Messenger, light / dark
├── popup.html      Settings popup markup
├── popup.css       Settings popup styles
├── popup.js        Settings popup logic (chrome.storage.sync)
├── icons/          Extension icons (16, 48, 128)
└── README.md
```

---

## Customizing and fixing broken sites

AI sites change their page structure often. If bubbles stop appearing on a
site, only that site's adapter needs updating.

1. Open the site, right-click a message, and choose **Inspect**.
2. Look for a stable attribute or class on the message element
   (for example `data-message-author-role`, `data-testid`, or a custom tag).
3. Open `content.js` and edit the matching function near the top
   (`chatgpt`, `gemini`, `claude`, `grok`, `deepseek`, `perplexity`).
   Each one returns a list of `{ el, role }` objects, where `role` is
   `'user'` or `'assistant'`.
4. Reload the extension at `chrome://extensions` and refresh the site.

Tip: if a message element has a `data-cm-role` attribute in the inspector, the
extension found it and the issue is in the CSS. If it has no such attribute,
the adapter's selectors need fixing.

To add a new site:

1. Add its address to `matches` in `manifest.json`.
2. Write an adapter function in `content.js` and register it in the `ADAPTERS`
   map using the site's hostname.

To change colors, edit the CSS variables at the top of `content.css`
(`--cm-out-bg`, `--cm-in-bg`, `--cm-bg`, and so on).

---

## Known limitations

- Class names on some sites (DeepSeek, Grok) are auto-generated and can change
  without notice, which may break detection until the adapter is updated.
- Timestamps show when the extension first saw a message, not when it was
  actually sent, because the sites do not expose send times.
- The input box and page header are not restyled.
- Perplexity's answer-page layout is not a true chat layout, so the result is
  approximate.
- Some A/B-tested or newly released site layouts may not be recognised yet.

---

## Privacy

- No data is collected, stored remotely, or sent anywhere.
- The only permission requested is `storage`, used to save your settings.
- The extension runs only on the sites listed above and never reads or
  transmits your conversations.

---

## Troubleshooting

| Problem                          | Fix                                                                 |
|----------------------------------|---------------------------------------------------------------------|
| "Manifest file is missing"       | You selected the wrong folder. Pick the one containing manifest.json |
| Nothing changes on a site        | Hard-refresh the tab (Ctrl+Shift+R); check the popup says Enabled   |
| Works on some sites, not one     | That site's layout changed; see "Customizing and fixing" above      |
| Colors look wrong                | Set Colors to Light or Dark in the popup instead of "Match site"    |
| Looks odd after an update        | Click refresh on the extension card, then reload the AI tab         |

---

## Contributing

Issues and pull requests are welcome, especially adapter fixes for sites that
have changed. When reporting a broken site, please include the site name,
your browser version, and the HTML of one user message and one AI message
(right-click, Inspect, Copy outerHTML).

---

## License

MIT. See `LICENSE`. Add a LICENSE file with your name and the year.

## Disclaimer

This project is not affiliated with or endorsed by OpenAI, Google, Anthropic,
xAI, DeepSeek, Perplexity, WhatsApp, Meta, or Messenger. All product names and
trademarks belong to their respective owners. The styling is an original,
inspired-by design and uses no assets from those apps.