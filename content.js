chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPageContent") {
    const clone = document.body.cloneNode(true);
    ["script", "style", "nav", "footer", "header", "aside", "noscript"].forEach(tag => {
      clone.querySelectorAll(tag).forEach(el => el.remove());
    });
    let text = clone.innerText || clone.textContent || "";
    text = text.replace(/\s+/g, " ").trim();
    if (text.length > 3000) {
      text = text.slice(0, 3000) + "... [content truncated]";
    }
    sendResponse({ content: text, title: document.title, url: location.href });
  }
  return true;
});
