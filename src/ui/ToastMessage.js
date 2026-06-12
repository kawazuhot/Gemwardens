class ToastMessage {
  constructor(root) {
    this.root = root.querySelector("[data-toast]");
  }

  show(message, kind = "normal") {
    this.root.textContent = message;
    this.root.dataset.kind = kind;
    this.root.classList.remove("toast-show");
    void this.root.offsetWidth;
    this.root.classList.add("toast-show");
  }
}
