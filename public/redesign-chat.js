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
      else if (!sending && !jobId) availability();
    };
    launch.onclick = () => toggle(panel.hidden);
    get("close").onclick = () => toggle(false);
    const form = get("form"), prompt = get("prompt");
    let sending = false, jobId;
    const validJob = value => typeof value === "string" && /^[A-Za-z0-9_-]{32}$/.test(value);
    const errors = new Map(Object.entries({
      INVALID_NAME:"Use a display name of 2 to 30 characters.",
      INVALID_HANDLE:"Check your X handle.",
      INVALID_PROMPT:"Use 10–500 characters without contact details or links.",
      INVALID_CODE:"Check the access code.",
      IP_LIMIT:"This network has used its attempts today.",
      DAILY_LIMIT:"All redesign attempts have been used today.",
      BUSY:"Someone is designing right now.", SLOT_USED:"Today’s design is live. Reopen the panel to check availability.",
      TOO_MANY_REQUESTS:"Too many attempts. Try again later."
    }));
    form.onsubmit = async event => {
      event.preventDefault();
      const secretCode = override.open ? code.value : "";
      code.value = "";
      if (sending || jobId || !token || form.hidden) return;
      if (code.required && !secretCode) { override.open = true; return; }
      const name = get("name").value.trim(), xHandle = get("handle").value.trim();
      const body = JSON.stringify({ name, xHandle, prompt:prompt.value.trim(), turnstileToken:token, ...(secretCode ? {secretCode} : {}) });
      sending = true;
      clearChallenge();
      warning.textContent = "Sending your idea…";
      try {
        const response = await request("/redesigns", {method:"POST", headers:{"Content-Type":"application/json"}, body});
        const result = await response.json();
        if (response.status !== 202 || !validJob(result.jobId)) {
          if (!panel.hidden) challenge();
          notice.textContent = errors.get(result.error) || "Submission unavailable. Check your details and try again.";
          return;
        }
        jobId = result.jobId;
        try { sessionStorage.setItem(storageKey, jobId); } catch { /* This tab can still follow progress. */ }
        form.reset();
        form.hidden = true;
        progress("queued");
        poll();
      } catch {
        form.hidden = true;
        notice.textContent = "We couldn’t confirm delivery. Reopen the panel to check availability.";
      } finally {
        sending = false;
      }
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
      get("intro").hidden = false;
      list.hidden = true;
      get("links").hidden = true;
      get("preview").hidden = true;
      get("preview").removeAttribute("src");
      warning.textContent = "";
      override.open = false;
      prompt.oninput();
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
    const stages = ["queued","moderating","generating","verifying","reviewing","saving","publishing","deploying"];
    const labels = ["Waiting to start","Checking your request","Designing your theme","Checking readability","Reviewing screenshots","Saving the design","Publishing your design","Waiting for the site to go live"];
    const list = get("progress");
    function progress(stage) {
      const index = stage === "live" ? labels.length : stages.indexOf(stage);
      if (index < 0) return;
      get("intro").hidden = true;
      list.hidden = false;
      list.replaceChildren(...labels.map((text,i) => {
        const item = document.createElement("li");
        item.textContent = (i < index ? "✓ " : i === index ? "● " : "○ ") + text;
        if (index === i) item.setAttribute("aria-current","step");
        return item;
      }));
      notice.textContent = labels[index] || "";
      if (list.dataset.stage !== stage) panel.scrollTop = 0;
      list.dataset.stage = stage;
    }
    let timer;
    async function poll() {
      const expected = jobId;
      if (!validJob(expected)) return;
      try {
        const response = await request("/jobs/" + expected);
        if (response.status === 404) {
          notice.textContent = "This job is no longer available.";
          finish();
          return;
        }
        if (!response.ok) throw Error();
        const job = await response.json();
        if (jobId !== expected) return;
        if (job.jobId !== expected) throw Error();
        progress(job.stage);
        if (stages.includes(job.stage) && [1,2,3].includes(job.round)) notice.append(" · Round " + job.round + " of 3");
        const failure = new Map([
          ["failed","We couldn’t complete this design safely."],
          ["rejected","This request couldn’t be approved."],
          ["cancelled","This design was cancelled."],
          ["unconfirmed","We’re still checking the deployment."]
        ]).get(job.stage);
        if (["saving","publishing","deploying","live"].includes(job.stage) &&
            typeof job.screenshot === "string" && /^\/api\/shots\/[A-Za-z0-9_-]{1,64}\/home-desktop\.png$/.test(job.screenshot)) {
          const preview = get("preview");
          preview.onload = () => { preview.hidden = false; };
          preview.onerror = () => { preview.hidden = true; };
          preview.src = "https://redesign.kramkarthik.com" + job.screenshot;
        }
        if (job.stage === "live" && typeof job.designId === "string" && /^[\w-]{1,64}$/.test(job.designId)) {
          notice.textContent = "Your design is live!";
          const links = get("links");
          links.hidden = false;
          function link(label, href) {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = label;
            a.rel = "noopener noreferrer";
            return a;
          }
          const gallery = "https://redesign.kramkarthik.com/designs/" + job.designId;
          links.replaceChildren(link("Open blog","https://kramkarthik.com/"), " · ", link("Gallery entry",gallery));
          const share = new URL("https://twitter.com/intent/tweet");
          share.searchParams.set("text","I redesigned Ramkarthik’s blog for a day.");
          share.searchParams.set("url",gallery);
          links.append(" · ", link("Share on X",share.href));
        }
        if (failure) notice.textContent = failure;
        if (["live","failed","cancelled","rejected"].includes(job.stage)) {
          if (job.stage === "live" && !notice.textContent) notice.textContent = "Check the gallery for the latest design.";
          finish();
          return;
        }
        if (!stages.includes(job.stage) && job.stage !== "unconfirmed") throw Error();
      } catch {
        notice.textContent = "Reconnecting to your design…";
      }
      timer = setTimeout(poll, 2000);
    }
    const storageKey = "redesign:pending";
    try { jobId = sessionStorage.getItem(storageKey); } catch { /* Storage blocked. */ }
    if (validJob(jobId)) {
      form.hidden = true;
      progress("queued");
      toggle(true);
      poll();
    } else jobId = undefined;
    function finish() {
      clearTimeout(timer);
      jobId = undefined;
      try { sessionStorage.removeItem(storageKey); } catch { /* No persisted job. */ }
    }
    if (location.hash === "#redesign" && panel.hidden) toggle(true);
    this.hidden = false;
  }
});
