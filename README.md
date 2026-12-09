# Figma Chinese UI Helper

An unofficial Chrome extension that displays common Figma web controls in Simplified Chinese. A small, exact-match dictionary runs in the browser; there is no account, translation service, or API key.

## Try it

1. Download or clone this repository, then open Chrome 138 or newer.
2. Go to `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**.
3. Select this repository's folder, then open or refresh the Figma website. Supported interface labels should appear in Simplified Chinese.
4. Toggle the extension from its toolbar popup. Reload the page for a complete display reset. Remove the extension to uninstall it.

## Scope

The extension targets common menu, toolbar, dialog, and similar interface text. The dictionary is intentionally incomplete and may need updates as Figma's interface changes. The script avoids known canvas, editable text, and layer-tree areas; it changes the page display only and does not intentionally edit design data. It stores its toggle on this device and adds no external network requests.

## Development

With Node.js 20 or newer, run `npm test` and `npm run check`. No package installation is needed. Tests cover translation behavior, manifest scope, and packaged assets. A browser check on the live Figma website is separate; use a blank file and check that the menu changes, canvas content does not, and turning off the extension restores the labels.

Not affiliated with or endorsed by Figma. Figma is used here to identify the service that the extension works with.
