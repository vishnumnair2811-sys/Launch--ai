const state = {
  user: null,
  route: window.location.pathname,
  view: "dashboard",
  onboardingStep: 0,
  onboarding: {
    business: { name: "", category: "", description: "", audience: "", website: "", location: "" },
    products: "",
    goals: ""
  }
};

const views = [
  ["dashboard", "Dashboard", "grid"],
  ["posts", "View posts", "file"],
  ["assets", "Assets", "image"],
  ["business", "Your business", "building"],
  ["analytics", "Analytics", "chart"],
  ["settings", "Settings", "gear"]
];

const icons = {
  google: `<svg class="google-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#fbbc05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"/><path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z"/></svg>`,
  grid: `<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>`,
  file: `<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6"/></svg>`,
  image: `<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 13l2.5-3 3 4 2-2.5L20 17M8 8h.01"/></svg>`,
  building: `<svg viewBox="0 0 24 24"><path d="M4 22V3h11v19M15 8h5v14M8 7h3M8 11h3M8 15h3M8 19h3"/></svg>`,
  chart: `<svg viewBox="0 0 24 24"><path d="M4 19V5M4 19h17M8 16v-5M13 16V8M18 16v-9"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/><path d="M4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4"/></svg>`
};

const app = document.querySelector("#app");

init();

async function init() {
  const session = await api("/api/session");
  state.user = session.user;
  routeFromLocation();
  render();
}

function routeFromLocation() {
  const path = window.location.pathname;
  if (path === "/onboarding") state.route = "/onboarding";
  else if (path === "/app") state.route = "/app";
  else state.route = "/";

  if (state.user && !state.user.onboarded && state.route === "/app") {
    history.replaceState(null, "", "/onboarding");
    state.route = "/onboarding";
  }
  if (state.user && state.user.onboarded && state.route === "/onboarding") {
    history.replaceState(null, "", "/app");
    state.route = "/app";
  }
}

function render() {
  if (state.route === "/app" && state.user) return renderApp();
  if (state.route === "/onboarding" && state.user) return renderOnboarding();
  return renderLanding();
}

function renderLanding() {
  const params = new URLSearchParams(window.location.search);
  const message = params.get("auth") === "missing-google-config"
    ? "Google OAuth is ready in the backend. Add your credentials to .env to enable real sign in."
    : "";

  app.innerHTML = `
    <main class="page">
      <header class="topbar">
        <div class="shell topbar-inner">
          <a class="brand" href="/"><span class="mark">L</span><span>LaunchDesk</span></a>
          <nav class="nav">
            <button data-scroll="workflow">Workflow</button>
            <button data-scroll="features">Features</button>
            <button data-scroll="security">Security</button>
            <a class="primary" href="/auth/google">${icons.google} Sign in with Google</a>
          </nav>
        </div>
      </header>
      <section class="shell hero">
        <div class="hero-copy">
          <div class="eyebrow">Google sign in / onboarding / business content hub</div>
          <h1>LaunchDesk</h1>
          <p>The launch workspace for small businesses that need one clean place to collect brand details, organize product images, draft posts, and keep every customer-facing asset ready.</p>
          <div class="hero-actions">
            <a class="primary" href="/auth/google">${icons.google} Start with Google</a>
            <button class="secondary" data-demo>Preview dashboard</button>
          </div>
          <div class="hero-proof">
            <span><strong>3-step</strong> onboarding</span>
            <span><strong>1</strong> business profile</span>
            <span><strong>Ready</strong> for real OAuth</span>
          </div>
          ${message ? `<div class="notice">${escapeHtml(message)}</div>` : ""}
        </div>
        <div class="hero-visual" aria-label="LaunchDesk dashboard preview">
          <div class="visual-card one">
            <div class="mock-header">
              <div><div class="mock-title">Business launch board</div><div class="muted">Products, posts, images, and goals in one place</div></div>
              <div class="mock-pill">Ready</div>
            </div>
            <div class="mock-grid">
              <div class="mock-tile"><div class="mock-image"></div><div class="bar"></div><div class="bar short"></div></div>
              <div class="mock-tile"><div class="mock-image"></div><div class="bar"></div><div class="bar short"></div></div>
              <div class="mock-tile"><div class="mock-image"></div><div class="bar"></div><div class="bar short"></div></div>
            </div>
          </div>
          <div class="visual-card two"><div class="metric">3</div><div class="muted">onboarding slides</div></div>
          <div class="visual-card three"><strong>Next post</strong><p class="muted">New arrivals carousel, draft saved for Instagram and LinkedIn.</p><div class="bar"></div><div class="bar short"></div></div>
        </div>
      </section>
      <section id="workflow" class="landing-section shell">
        <div class="section-kicker">From first login to useful dashboard</div>
        <div class="landing-heading">
          <h2>Guide every new user into a complete business profile.</h2>
          <p>Instead of dropping people into an empty app, LaunchDesk asks for the exact context needed to make the dashboard useful from day one.</p>
        </div>
        <div class="step-grid">
          <article class="step-card"><span>01</span><h3>Business info</h3><p>Name, category, audience, location, website, and positioning are saved to the user profile.</p></article>
          <article class="step-card"><span>02</span><h3>Products and images</h3><p>Capture product lines during onboarding, then upload product images in the asset library.</p></article>
          <article class="step-card"><span>03</span><h3>Goals</h3><p>Store launch priorities so posts, assets, and business actions stay pointed at the right outcomes.</p></article>
        </div>
      </section>
      <section id="features" class="landing-section feature-band shell">
        <div class="section-kicker">Built for small business operators</div>
        <div class="landing-heading">
          <h2>All the practical pieces, without the heavy software feeling.</h2>
          <p>LaunchDesk keeps the main workflows close: post planning, product assets, editable business info, and settings.</p>
        </div>
        <div class="feature-grid">
          <div class="feature"><strong>Dashboard overview</strong><p>Quick counts for posts, assets, and goals with a business snapshot on the first screen.</p></div>
          <div class="feature"><strong>View posts</strong><p>Create drafts for Instagram, LinkedIn, Facebook, email, or any launch channel you use.</p></div>
          <div class="feature"><strong>Asset library</strong><p>Upload product photos and campaign images so they are tied to the right business account.</p></div>
          <div class="feature"><strong>Your business</strong><p>Edit the core business profile any time as the brand, audience, or offer changes.</p></div>
          <div class="feature"><strong>Analytics placeholder</strong><p>A dedicated page is ready for post performance and goal reporting when metrics are added.</p></div>
          <div class="feature"><strong>Settings</strong><p>Account and storage details stay easy to find, with logout already wired into the app.</p></div>
        </div>
      </section>
      <section id="security" class="landing-section shell security-section">
        <div>
          <div class="section-kicker">Backend included</div>
          <h2>Google OAuth, sessions, user records, and image storage are already wired.</h2>
          <p>The current build runs on a Node backend with signed cookies, Google OAuth routes, JSON-backed user data, and local upload storage. It is ready for a real domain once production OAuth credentials and persistent storage are configured.</p>
        </div>
        <div class="security-list">
          <div><strong>OAuth callback</strong><span>/auth/google/callback</span></div>
          <div><strong>User data</strong><span>Business profile, goals, posts, assets</span></div>
          <div><strong>Production path</strong><span>Move database and uploads to managed services</span></div>
        </div>
      </section>
      <section class="landing-cta shell">
        <div>
          <div class="section-kicker">Ready to launch</div>
          <h2>Start with Google, complete onboarding, and open your business dashboard.</h2>
        </div>
        <div class="hero-actions">
          <a class="primary" href="/auth/google">${icons.google} Sign in with Google</a>
          <button class="secondary" data-demo>Preview dashboard</button>
        </div>
      </section>
    </main>
  `;

  bind("[data-scroll]", "click", (event) => document.querySelector(`#${event.currentTarget.dataset.scroll}`).scrollIntoView({ behavior: "smooth" }));
  bind("[data-demo]", "click", () => {
    state.user = demoUser();
    state.route = "/app";
    history.pushState(null, "", "/app");
    render();
  });
}

function renderOnboarding() {
  const steps = [
    businessSlide(),
    productsSlide(),
    goalsSlide()
  ];

  app.innerHTML = `
    <main class="onboarding">
      <section class="onboarding-card">
        <header class="onboarding-head">
          <div class="brand"><span class="mark">L</span><span>LaunchDesk setup</span></div>
          <div class="progress">${[0, 1, 2].map((step) => `<span class="dot ${step === state.onboardingStep ? "active" : ""}"></span>`).join("")}</div>
        </header>
        <div class="slide">${steps[state.onboardingStep]}</div>
      </section>
    </main>
  `;

  hydrateOnboardingInputs();
  bind("[data-next]", "click", nextOnboarding);
  bind("[data-back]", "click", () => {
    state.onboardingStep = Math.max(0, state.onboardingStep - 1);
    renderOnboarding();
  });
  bind("[data-finish]", "click", finishOnboarding);
}

function businessSlide() {
  return `
    <div class="section-title">
      <div><h1>Business info</h1><p class="muted">Set the profile that powers your dashboard.</p></div>
    </div>
    <div class="form-grid">
      ${input("Business name", "name", "Blue Harbor Studio")}
      ${input("Category", "category", "Skincare, bakery, SaaS, agency...")}
      ${input("Website", "website", "https://example.com")}
      ${input("Location", "location", "Bengaluru, India")}
      ${input("Target audience", "audience", "Busy founders, local shoppers...")}
      <label class="full">Description<textarea data-business="description" placeholder="What do you sell and what makes it special?"></textarea></label>
    </div>
    <div class="row" style="margin-top:20px"><button class="primary" data-next>Next</button></div>
  `;
}

function productsSlide() {
  return `
    <div class="section-title">
      <div><h1>Products and images</h1><p class="muted">List core products now. You can upload product images from the Assets page after setup.</p></div>
    </div>
    <label>Products <span>One per line</span><textarea data-products placeholder="Hydrating face serum&#10;Travel size kit&#10;Gift box"></textarea></label>
    <div class="row" style="margin-top:20px"><button class="secondary" data-back>Back</button><button class="primary" data-next>Next</button></div>
  `;
}

function goalsSlide() {
  return `
    <div class="section-title">
      <div><h1>Goals</h1><p class="muted">Pick the outcomes this workspace should help you drive.</p></div>
    </div>
    <label>Goals <span>One per line</span><textarea data-goals placeholder="Post twice per week&#10;Build a product image library&#10;Track launch performance"></textarea></label>
    <div class="row" style="margin-top:20px"><button class="secondary" data-back>Back</button><button class="primary" data-finish>Open dashboard</button></div>
  `;
}

function input(label, key, placeholder) {
  return `<label>${label}<input data-business="${key}" placeholder="${placeholder}"></label>`;
}

function hydrateOnboardingInputs() {
  document.querySelectorAll("[data-business]").forEach((field) => {
    field.value = state.onboarding.business[field.dataset.business] || "";
    field.addEventListener("input", () => state.onboarding.business[field.dataset.business] = field.value);
  });
  const products = document.querySelector("[data-products]");
  if (products) {
    products.value = state.onboarding.products;
    products.addEventListener("input", () => state.onboarding.products = products.value);
  }
  const goals = document.querySelector("[data-goals]");
  if (goals) {
    goals.value = state.onboarding.goals;
    goals.addEventListener("input", () => state.onboarding.goals = goals.value);
  }
}

function nextOnboarding() {
  state.onboardingStep = Math.min(2, state.onboardingStep + 1);
  renderOnboarding();
}

async function finishOnboarding() {
  const payload = {
    business: state.onboarding.business,
    products: lines(state.onboarding.products),
    goals: lines(state.onboarding.goals)
  };
  const response = await api("/api/onboarding", { method: "POST", body: payload });
  state.user = response.user;
  state.route = "/app";
  history.pushState(null, "", "/app");
  renderApp();
}

function renderApp() {
  app.innerHTML = `
    <main class="app-layout">
      <aside class="sidebar">
        <a class="brand" href="/app"><span class="mark">L</span><span>LaunchDesk</span></a>
        <nav class="side-nav">
          ${views.map(([id, label, icon]) => `<button class="${state.view === id ? "active" : ""}" data-view="${id}">${icons[icon]} ${label}</button>`).join("")}
        </nav>
      </aside>
      <section class="main">
        <header class="app-header">
          <div>
            <h1>${viewTitle()}</h1>
            <p class="muted">${escapeHtml(state.user.business.name || "Your business workspace")}</p>
          </div>
          <div class="profile">
            ${state.user.avatar ? `<img src="${state.user.avatar}" alt="">` : `<span class="avatar-fallback">${initials(state.user.name)}</span>`}
            <div><strong>${escapeHtml(state.user.name)}</strong><div class="muted">${escapeHtml(state.user.email)}</div></div>
          </div>
        </header>
        ${renderView()}
      </section>
    </main>
  `;

  bind("[data-view]", "click", (event) => {
    state.view = event.currentTarget.dataset.view;
    renderApp();
  });
  bind("[data-save-business]", "click", saveBusiness);
  bind("[data-create-post]", "click", createPost);
  bind("[data-delete-post]", "click", deletePost);
  bind("[data-upload-asset]", "change", uploadAsset);
  bind("[data-delete-asset]", "click", deleteAsset);
  bind("[data-logout]", "click", logout);
}

function viewTitle() {
  return views.find(([id]) => id === state.view)?.[1] || "Dashboard";
}

function renderView() {
  if (state.view === "posts") return postsView();
  if (state.view === "assets") return assetsView();
  if (state.view === "business") return businessView();
  if (state.view === "analytics") return analyticsView();
  if (state.view === "settings") return settingsView();
  return dashboardView();
}

function dashboardView() {
  return `
    <div class="grid">
      <div class="panel span-4 stat"><span class="muted">Posts</span><b>${state.user.posts.length}</b><span>Drafts and published ideas</span></div>
      <div class="panel span-4 stat"><span class="muted">Assets</span><b>${state.user.assets.length}</b><span>Product images saved</span></div>
      <div class="panel span-4 stat"><span class="muted">Goals</span><b>${state.user.goals.length}</b><span>Business outcomes tracked</span></div>
      <div class="panel span-7">
        <h2>Recent posts</h2>
        <div class="list">${state.user.posts.slice(0, 4).map(postItem).join("") || empty("No posts yet. Create your first draft in View posts.")}</div>
      </div>
      <div class="panel span-5">
        <h2>Goals</h2>
        <div class="list">${state.user.goals.map((goal) => `<div class="list-item"><span>${escapeHtml(goal)}</span><span class="mock-pill">Active</span></div>`).join("") || empty("Add goals from onboarding or settings later.")}</div>
      </div>
      <div class="panel span-12">
        <h2>Business snapshot</h2>
        <p>${escapeHtml(state.user.business.description || "Add a clear business description so every post and asset has useful context.")}</p>
      </div>
    </div>
  `;
}

function postsView() {
  return `
    <div class="grid">
      <div class="panel span-5">
        <h2>New post</h2>
        <div class="form-grid">
          <label class="full">Title<input data-post-title placeholder="Spring launch carousel"></label>
          <label>Channel<select data-post-channel><option>Instagram</option><option>LinkedIn</option><option>Facebook</option><option>Email</option></select></label>
          <label>Status<select data-post-status><option>Draft</option><option>Ready</option><option>Published</option></select></label>
          <label class="full">Body<textarea data-post-body placeholder="Write the caption, idea, or campaign notes..."></textarea></label>
        </div>
        <div class="row" style="margin-top:16px"><button class="primary" data-create-post>Create post</button></div>
      </div>
      <div class="panel span-7">
        <h2>All posts</h2>
        <div class="list">${state.user.posts.map(postItem).join("") || empty("No posts yet.")}</div>
      </div>
    </div>
  `;
}

function postItem(post) {
  return `
    <div class="list-item">
      <div><strong>${escapeHtml(post.title)}</strong><div class="muted">${escapeHtml(post.channel)} / ${escapeHtml(post.status)} / ${new Date(post.createdAt).toLocaleDateString()}</div></div>
      ${post.id ? `<button class="danger" data-delete-post="${post.id}">Delete</button>` : ""}
    </div>
  `;
}

function assetsView() {
  return `
    <div class="section-title">
      <div><h1>Product images</h1><p class="muted">Upload PNG, JPG, or WebP images for products and campaigns.</p></div>
      <label class="primary">Upload image<input data-upload-asset type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
    </div>
    <div class="asset-grid">${state.user.assets.map(assetItem).join("") || empty("No assets uploaded yet.")}</div>
  `;
}

function assetItem(asset) {
  return `
    <article class="asset">
      <img src="${asset.url}" alt="${escapeHtml(asset.name)}">
      <div class="asset-footer"><span>${escapeHtml(asset.name)}</span><button class="danger" data-delete-asset="${asset.id}">Delete</button></div>
    </article>
  `;
}

function businessView() {
  const business = state.user.business;
  return `
    <div class="panel">
      <div class="form-grid">
        ${businessInput("Business name", "name", business.name)}
        ${businessInput("Category", "category", business.category)}
        ${businessInput("Website", "website", business.website)}
        ${businessInput("Location", "location", business.location)}
        ${businessInput("Target audience", "audience", business.audience)}
        <label class="full">Description<textarea data-business-edit="description">${escapeHtml(business.description)}</textarea></label>
      </div>
      <div class="row" style="margin-top:16px"><button class="primary" data-save-business>Save business info</button></div>
    </div>
  `;
}

function businessInput(label, key, value) {
  return `<label>${label}<input data-business-edit="${key}" value="${escapeHtml(value)}"></label>`;
}

function analyticsView() {
  return `
    <div class="panel coming-soon">
      <div>
        <h1>Analytics coming soon</h1>
        <p class="muted">This section is reserved for post performance, asset usage, and goal progress.</p>
        <div class="chart"><i style="height:70px"></i><i style="height:120px"></i><i style="height:92px"></i><i style="height:150px"></i><i style="height:110px"></i></div>
      </div>
    </div>
  `;
}

function settingsView() {
  return `
    <div class="grid">
      <div class="panel span-6">
        <h2>Account</h2>
        <p class="muted">Signed in as ${escapeHtml(state.user.email)}.</p>
        <button class="danger" data-logout>Log out</button>
      </div>
      <div class="panel span-6">
        <h2>Storage</h2>
        <p class="muted">Database: data/db.json</p>
        <p class="muted">Images: uploads/</p>
      </div>
    </div>
  `;
}

async function saveBusiness() {
  const business = {};
  document.querySelectorAll("[data-business-edit]").forEach((field) => business[field.dataset.businessEdit] = field.value);
  if (isDemo()) {
    state.user.business = business;
    return renderApp();
  }
  const response = await api("/api/business", { method: "PUT", body: { business } });
  state.user = response.user;
  renderApp();
}

async function createPost() {
  const payload = {
    title: value("[data-post-title]"),
    channel: value("[data-post-channel]"),
    status: value("[data-post-status]"),
    body: value("[data-post-body]")
  };
  if (isDemo()) {
    state.user.posts.unshift({ ...payload, id: "", createdAt: new Date().toISOString() });
    return renderApp();
  }
  const response = await api("/api/posts", { method: "POST", body: payload });
  state.user = response.user;
  renderApp();
}

async function deletePost(event) {
  const response = await api(`/api/posts/${event.currentTarget.dataset.deletePost}`, { method: "DELETE" });
  state.user = response.user;
  renderApp();
}

async function uploadAsset(event) {
  const file = event.currentTarget.files[0];
  if (!file) return;
  const dataUrl = await fileToDataUrl(file);
  if (isDemo()) {
    state.user.assets.unshift({ id: "", name: file.name, url: dataUrl, createdAt: new Date().toISOString() });
    return renderApp();
  }
  const response = await api("/api/assets", { method: "POST", body: { name: file.name, dataUrl } });
  state.user = response.user;
  renderApp();
}

async function deleteAsset(event) {
  const response = await api(`/api/assets/${event.currentTarget.dataset.deleteAsset}`, { method: "DELETE" });
  state.user = response.user;
  renderApp();
}

async function logout() {
  if (isDemo()) {
    state.user = null;
    state.route = "/";
    history.pushState(null, "", "/");
    return renderLanding();
  }
  await api("/api/logout", { method: "POST" });
  state.user = null;
  state.route = "/";
  history.pushState(null, "", "/");
  renderLanding();
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    method: options.method || "GET",
    headers: options.body ? { "content-type": "application/json" } : {},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function bind(selector, event, handler) {
  document.querySelectorAll(selector).forEach((element) => element.addEventListener(event, handler));
}

function value(selector) {
  return document.querySelector(selector)?.value || "";
}

function lines(value) {
  return String(value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function empty(text) {
  return `<p class="muted">${escapeHtml(text)}</p>`;
}

function initials(name) {
  return String(name || "U").split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function isDemo() {
  return state.user?.id === "demo";
}

function demoUser() {
  return {
    id: "demo",
    name: "Demo Founder",
    email: "founder@example.com",
    avatar: "",
    onboarded: true,
    business: {
      name: "Blue Harbor Studio",
      category: "Product brand",
      description: "A modern product business preparing launch posts, campaign assets, and customer-facing information from one clean workspace.",
      audience: "Design-aware shoppers",
      website: "https://example.com",
      location: "Bengaluru, India"
    },
    products: ["Signature kit", "Travel pack", "Gift bundle"],
    goals: ["Post twice per week", "Build a strong image library", "Prepare launch campaign"],
    posts: [
      { id: "", title: "Launch week announcement", channel: "Instagram", status: "Ready", createdAt: new Date().toISOString() },
      { id: "", title: "Founder story", channel: "LinkedIn", status: "Draft", createdAt: new Date().toISOString() }
    ],
    assets: []
  };
}

window.addEventListener("popstate", () => {
  routeFromLocation();
  render();
});
