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
    };
    launch.onclick = () => toggle(panel.hidden);
    get("close").onclick = () => toggle(false);
    this.hidden = false;
  }
});
