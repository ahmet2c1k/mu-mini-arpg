export class NotificationLayer {
  constructor(containerEl) {
    this.containerEl = containerEl;
  }

  push(message, level = "info") {
    if (!this.containerEl) return;
    const el = document.createElement("div");
    el.className = `toast toast-${level}`;
    el.textContent = message;
    this.containerEl.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 2400);
  }
}
