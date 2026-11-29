// Run independently of the chat bundle so that the painting and skip button work on a cold visit.
(() => {
  const template = document.getElementById("first-visit-opening");
  if (!template || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;

  const dialog = template.content.querySelector("dialog");
  const art = dialog.querySelector(".opening-art");
  const seenKey = "tree-chat-opening-seen";
  try {
    const seen = localStorage.getItem(seenKey);
    // The previous mobile opening recorded "1" even when its image never loaded.
    const portrait = matchMedia(dialog.querySelector("source").media).matches;
    if (seen && !(seen === "1" && portrait)) return;
    if (localStorage.getItem("tree-chat-lang") === "en") {
      dialog.lang = "en";
      for (const label of dialog.querySelectorAll("[data-en]")) {
        label.textContent = label.dataset.en;
      }
    }
  } catch {
    // The opening can still play when browser storage is unavailable.
  }

  let painted = false;
  let timer = window.setTimeout(() => finish(false), 8000);

  function finish(remember) {
    if (!dialog.isConnected) return;
    clearTimeout(timer);
    if (remember) {
      try {
        localStorage.setItem(seenKey, "seen");
      } catch {
        // Dismissing the opening never requires storage.
      }
    }
    if (dialog.close) dialog.close();
    dialog.remove();
  }

  async function reveal() {
    if (art.decode) {
      try {
        await art.decode();
      } catch {
        if (!art.naturalWidth) return;
      }
    }
    if (painted || !dialog.isConnected || !art.naturalWidth) return;
    painted = true;
    dialog.classList.add("is-painted");
    clearTimeout(timer);
    timer = window.setTimeout(() => finish(!document.hidden), 2700);
  }

  art.addEventListener("load", reveal);
  art.addEventListener("error", () => finish(false));
  dialog.querySelector("button").addEventListener("click", () => finish(true));
  dialog.addEventListener("cancel", () => finish(true));
  dialog.addEventListener("animationend", (event) => {
    if (event.target === dialog && event.animationName === "opening-leave")
      finish(!document.hidden);
  });

  template.replaceWith(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open", "");
  if (art.complete && art.naturalWidth) void reveal();
})();
