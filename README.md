# AI Page Assistant — Chrome Extension

Summarize any webpage and ask questions with Claude AI.

## Load in Chrome (Developer Mode)

1. Open Chrome → address bar → `chrome://extensions`
2. Top-right: enable **Developer mode**
3. Click **Load unpacked**
4. Select the `ai-page-assistant` folder
5. Pin the extension to your toolbar

## First Use

1. Click the extension icon on any webpage
2. Click ⚙ (settings) → paste your Pateway API key → Save
3. Click **Summarize This Page** or type a question

## API Key

Get your key from pateway.ai. The key is stored locally in your browser only — never sent anywhere except the Pateway API.

## Stack

- Manifest V3 Chrome Extension
- Vanilla JS (no dependencies)
- Claude API via Pateway (claude-haiku-4-5-20251001)
