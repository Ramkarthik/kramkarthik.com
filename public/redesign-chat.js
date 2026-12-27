customElements.define("redesign-chat", class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    root.append(this.querySelector("template").content);
    const get = id => root.getElementById(id);
    const launch = get("launch"), panel = get("panel");
    const toggle = show => {
      launch.setAttribute("aria-expanded", String(show));
      panel.hidden = !show;
      if (!show) code.value = "";
    };
    launch.onclick = () => toggle(panel.hidden);
    get("close").onclick = () => toggle(false);
    const form = get("form"), prompt = get("prompt");
    form.onsubmit = event => {
      event.preventDefault();
      const secretCode = override.open ? code.value : "";
      code.value = "";
      if (code.required && !secretCode) override.open = true;
    };
    prompt.oninput = () => {
      const length = [...prompt.value.normalize("NFC").trim()].length;
      get("count").textContent = length + " / 500" + (length < 10 ? " · 10 characters minimum" : "");
      prompt.setCustomValidity(length >= 10 && length <= 500 ? "" : "Use 10 to 500 characters.");
    };
    const code = get("code"), override = get("override");
    override.ontoggle = () => { if (!override.open) code.value = ""; };
    const allowCode = used => {
      code.required = used;
      override.hidden = false;
      if (used) override.open = true;
    };
    allowCode(false);
    this.hidden = false;
  }
});
