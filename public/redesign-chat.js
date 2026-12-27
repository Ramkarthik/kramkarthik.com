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
      (show ? get("heading") : launch).focus({ preventScroll: true });
      if (!show) { code.value = ""; clearChallenge(); }
      else availability();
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
    const submit = get("submit"), warning = get("warning");
    let token = "", widget, loading, generation = 0;
    function clearChallenge() {
      generation++;
      token = "";
      submit.disabled = true;
      if (widget !== undefined) window.turnstile?.remove(widget);
      widget = undefined;
    }
    function challenge() {
      clearChallenge();
      const current = generation;
      const fail = () => {
        if (current !== generation) return;
        token = "";
        submit.disabled = true;
        warning.textContent = "Verification expired or unavailable. Reopen the panel to try again.";
      };
      const render = () => {
        if (current !== generation || panel.hidden) return;
        try {
          widget = window.turnstile.render(get("challenge"), {
            sitekey: "0x4AAAAAAHDnL10hzpG_v4px", action: "redesign", theme: "light",
            size: get("challenge").clientWidth < 300 ? "compact" : "flexible", "response-field": false,
            callback: value => {
              if (current !== generation) return;
              token = value;
              submit.disabled = !token;
              warning.textContent = "";
            },
            "expired-callback": fail, "error-callback": fail, "timeout-callback": fail
          });
        } catch { fail(); }
      };
      if (window.turnstile) return render();
      loading ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.onload = resolve;
        script.onerror = () => { script.remove(); loading = null; reject(); };
        document.head.append(script);
      });
      loading.then(render, fail);
    }
    root.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) {
        event.preventDefault();
        toggle(false);
      }
    });
    const resize = () => {
      const viewport = window.visualViewport;
      if (!viewport) return;
      panel.style.setProperty("--chat-height", viewport.height + "px");
      this.style.setProperty("--keyboard", Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px");
      if (!panel.hidden && root.activeElement?.matches("input,textarea")) root.activeElement.scrollIntoView({block:"nearest"});
    };
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    resize();
    const api = "https://redesign.kramkarthik.com/api";
    const notice = get("notice");
    const request = (path, options = {}) => fetch(api + path, {
      ...options, credentials:"omit", redirect:"error", cache:"no-store", referrerPolicy:"no-referrer",
      signal:AbortSignal.timeout(10000)
    });
    let requestId = 0;
    function present(state) {
      notice.textContent = "Redesigns are temporarily unavailable. Reopen this panel to try again.";
      form.hidden = true;
      allowCode(false);
      if (state.status === "busy") {
        const name = typeof state.designerName === "string" && state.designerName.length <= 60 ? state.designerName : "";
        notice.textContent = (name || "Someone") + " is designing right now. Check back soon.";
      }
      if (state.status === "used") {
        const link = document.createElement("a");
        const id = state.designId;
        link.href = "https://redesign.kramkarthik.com/" + (/^[A-Za-z0-9_-]{1,64}$/.test(id || "") ? "designs/" + id : "");
        link.textContent = "View today’s design in the gallery";
        const reset = new Date(state.resetAt);
        const when = Number.isFinite(+reset) ? reset.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : "midnight IST";
        notice.replaceChildren(link, ". The next opening is " + when + ".");
        form.hidden = false;
        allowCode(true);
        challenge();
      }
      if (state.status === "ip_limit") notice.textContent = "This network has used its five attempts. Try again after midnight IST.";
      if (state.status === "daily_limit") notice.textContent = "All ten attempts have been used today. Try again after midnight IST.";
      if (state.status === "available") {
        notice.textContent = "";
        form.hidden = false;
        challenge();
      }
    }
    async function availability() {
      const id = ++requestId;
      clearChallenge();
      form.hidden = true;
      notice.textContent = "Checking today’s opening…";
      try {
        const response = await request("/availability");
        if (!response.ok) throw Error();
        const state = await response.json();
        if (!panel.hidden && id === requestId) present(state);
      } catch {
        if (!panel.hidden && id === requestId) present({status:"disabled"});
      }
    }
    this.hidden = false;
  }
});
