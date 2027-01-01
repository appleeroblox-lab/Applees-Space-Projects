"use strict";

(() => {
  const STATS_ENDPOINT = "./stats.json";
  const REFRESH_MS = 45000;
  const MOBILE_VERSION = "0.1.19";
  const mobileUrl = version => `https://github.com/appleeroblox-lab/Applees-Space-Projects/releases/download/mobile-v${version}/TZG-Mobile-${version}.apk`;

  const projects = [
    {
      placeId: "135329454168418",
      name: "The Zero Gravity 2",
      image: "images/TZG2_Page.webp",
      status: "development",
      description: "The next chapter in space exploration. New worlds, new possibilities, a bigger universe.",
      url: "https://www.roblox.com/games/135329454168418/The-Zero-Gravity-2"
    },
    {
      placeId: "103215463627191",
      name: "The Zero Gravity",
      image: "images/TZG_Page.webp",
      status: "public",
      description: "Head into space and discover the universe in the original The Zero Gravity experience.",
      url: "https://www.roblox.com/games/103215463627191/The-Zero-Gravity"
    },
    {
      placeId: "132650472829217",
      name: "Text To Speech Test",
      image: "images/TTS_Test.webp",
      status: "public",
      description: "An experimental playground for text to speech. Turn your words into something you can hear.",
      url: "https://www.roblox.com/games/132650472829217/Text-To-Speech-Test"
    },
    {
      placeId: "mobile",
      name: "The Zero Gravity Mobile Edition",
      image: "images/TZG-Mobile.png",
      status: "development",
      description: "Sign in to explore, mine and chat. Internet required. Guest saves stay on this device and do not transfer to a new account. Install as an update to keep local data.",
      version: MOBILE_VERSION,
      bytes: 184723003,
      sha256: "5fe73cbac042c578a4b465078171aa59309f6b16e59ab25171adc9e615b415a4",
      url: mobileUrl(MOBILE_VERSION)
    },
    {
      placeId: "web",
      name: "The Zero Gravity Web Edition",
      image: "images/web.webp",
      status: "public",
      description: "Fly between planets on your own or explore with friends in your browser.",
      url: "https://applees-tzg-web-edition.space/"
    }
  ];

  const grid = document.querySelector("#game-grid");
  const search = document.querySelector("#search");
  const filter = document.querySelector("#filter");
  const sort = document.querySelector("#sort");
  const statsStatus = document.querySelector("#stats-status");
  const totalPlaying = document.querySelector("#total-playing");

  const stats = new Map();
  const cards = new Map();

  const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  });

  let firstNavigation = true;
  let refreshing = false;

  function isCount(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
  }

  function formatCount(value) {
    return isCount(value) ? numberFormat.format(value) : "Unavailable";
  }

  let checkingWeb = false;
  let webSnapshot = null;
  let webFailed = false;

  function validPresence(data) {
    return data && Number.isFinite(Date.parse(data.updatedAt)) &&
      ["offline", "online", "guests"].every(key => Number.isSafeInteger(data[key]) && data[key] >= 0);
  }

  function displayPresence() {
    const card = cards.get("web");
    const note = card.querySelector(".count-note");
    const data = webSnapshot;
    if (!data) {
      note.textContent = "Waiting for player counts. Retrying automatically.";
      return;
    }
    card.querySelectorAll("[data-count]").forEach(el => {
      el.textContent = data[el.dataset.count].toLocaleString("en");
    });
    stats.set("web", { playing: data.online + data.guests });
    const time = new Date(data.updatedAt).toLocaleString();
    note.textContent = "Offline and Online count registered accounts. Guests are online visitors." +
      (webFailed ? " Last snapshot: " + time : "");
    if (sort.value === "playing") renderCollection();
  }

  async function refreshWeb() {
    if (checkingWeb || document.hidden || document.body.dataset.page !== "games") return;
    checkingWeb = true;
    try {
      const response = await fetch("https://zwtcytzaozysxiqixihk.supabase.co/rest/v1/rpc/tzg_studio_presence", {
        headers: { apikey: "sb_publishable_QdcLjF1SXWWHMZsQveySoA_Vl1Tk2dt" },
        credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error("Counts unavailable");
      const data = await response.json();
      if (!validPresence(data)) throw new Error("Invalid counts");
      webSnapshot = data;
      webFailed = false;
    } catch {
      webFailed = true;
    } finally {
      checkingWeb = false;
      displayPresence();
    }
  }

  function navigate() {
    const routes = ["home", "games", "about", "contact", "privacy", "terms"];
    let route = location.hash.replace(/^#\/?/, "");

    if (route === "content") {
      route = document.body.dataset.page || "home";
    }

    if (!routes.includes(route)) route = "home";

    routes.forEach(name => {
      document.getElementById(name).hidden = name !== route;
    });

    document.querySelectorAll("[data-route]").forEach(link => {
      if (link.dataset.route === route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    document.body.dataset.page = route;
    if (route === "games") refreshMobile();
    refreshWeb();

    const prefix = route === "home" ? "" : `${route[0].toUpperCase()}${route.slice(1)} — `;
    document.title = `${prefix}Applee Studios`;

    if (!firstNavigation) {
      window.scrollTo(0, 0);

      const heading = document.querySelector(`#${route} h1`);
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }

    firstNavigation = false;
  }

  const toggle = document.querySelector("#toggle");
  const options = document.querySelector("#options");
  toggle.addEventListener("click", () => {
    options.hidden = !options.hidden;
    toggle.setAttribute("aria-expanded", String(!options.hidden));
    if (!options.hidden) search.focus();
  });

  async function checkApk(file, project) {
    if (file.size !== project.bytes) {
      return `This file is the wrong size for version ${project.version}. Wait for the download to finish or download it again.`;
    }
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    return hex === project.sha256
      ? `Verified. This matches version ${project.version}. Open the APK in Downloads and tap Update or Install.`
      : "This file differs from the published APK. Download a fresh copy before installing.";
  }

  function createCard(project) {
    const card = document.createElement("article");
    if (project.placeId === "mobile") {
      card.innerHTML = `
        <img src="${project.image}" alt="A spacecraft flying above the orbital paths in The Zero Gravity" loading="lazy">
        <div>
          <div class="title"><h2>${project.name}</h2>
            <span class="badge gray">In Development</span>
          </div>
          <p>${project.description}</p>
          <div class="metrics">
            <span><strong>Android 7.1+ · ARM64</strong></span>
            <span>Version ${project.version}</span>
            <span>APK · ${(project.bytes / 1e6).toFixed(1)} MB</span>
            <a href="ME_Logs.txt?v=${project.version}" style="color:inherit">Release notes</a>
            <a href="assets/mobile/privacy.html" style="color:inherit">Privacy</a>
          </div>
          <details>
            <summary>Check a downloaded APK</summary>
            <p class="count-note">Choose the ${project.version} APK to check it on this device. Your file stays here.</p>
            <input type="file" accept=".apk,application/vnd.android.package-archive,application/octet-stream" aria-label="Choose a TZG Mobile APK to verify">
            <p class="count-note" role="status"></p>
          </details>
        </div>
        <a class="btn" href="${project.url}" download="TZG-Mobile-${project.version}.apk" aria-label="Download ${project.name} for Android">Download ↓</a>`;
      const picker = card.querySelector('input[type="file"]');
      const result = card.querySelector('[role="status"]');
      picker.addEventListener("change", async () => {
        const file = picker.files[0];
        if (!file) return;
        picker.disabled = true;
        result.textContent = "Checking the file…";
        try {
          result.textContent = await checkApk(file, project);
        } catch {
          result.textContent = "Couldn’t check this file. Try another browser or download a fresh copy.";
        } finally {
          picker.value = "";
          picker.disabled = false;
        }
      });
      cards.set(project.placeId, card);
      return card;
    }
    const development = project.status === "development";
    const action = development ? "View" : "Play";
    const platform = project.placeId === "web"
      ? '<span>◎ Web</span><span>Offline <b data-count="offline">—</b></span><span>Online <b data-count="online">—</b></span><span>Guests <b data-count="guests">—</b></span>'
      : `<span><i aria-hidden="true"></i>Roblox</span>
         <span><b data-stat="playing">—</b> Playing</span>
         <span><b data-stat="visits">—</b> Visits</span>
         <span><b data-stat="approval">—</b> Approval</span>`;
    card.innerHTML = `
      <img src="${project.image}" alt="" loading="lazy">
      <div>
        <div class="title"><h2>${project.name}</h2>
          <span class="badge ${development ? 'gray' : ''}">${development ? 'In Development' : 'Public'}</span>
        </div>
        <p>${project.description}</p>
        <div class="metrics">${platform}</div>
        ${project.placeId === "web" ? '<p class="count-note">Checking player counts…</p>' : '<details><summary>Votes</summary><span class="votes"></span></details>'}
      </div>
      <a class="btn ${development ? 'gray' : ''}" href="${project.url}" target="_blank" rel="noopener noreferrer" aria-label="${action} ${project.name}">${action} ${development ? '›' : '→'}</a>`;
    cards.set(project.placeId, card);
    return card;
  }

  projects.forEach(project => grid.append(createCard(project)));

  // Refresh only the small release record. The APK is fetched only on a click.
  let readingMobile = false;
  async function refreshMobile() {
    if (readingMobile || document.hidden || document.body.dataset.page !== "games") return;
    readingMobile = true;
    try {
      const response = await fetch("js/mobile.json?t=" + Date.now(), {
        credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return;
      const {version, bytes, sha256} = await response.json();
      if (typeof version !== "string" || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(version) ||
          !Number.isSafeInteger(bytes) || bytes <= 0 ||
          typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) return;
      const index = projects.findIndex(p => p.placeId === "mobile");
      const current = projects[index];
      const displayed = current.version.split(".").map(Number);
      const incoming = version.split(".").map(Number);
      const part = incoming.findIndex((n, i) => n !== displayed[i]);
      if (part < 0 || incoming[part] < displayed[part]) return;
      const updated = {...current, version, bytes, sha256, url: mobileUrl(version)};
      const previous = cards.get("mobile");
      const replacement = createCard(updated);
      replacement.hidden = previous.hidden;
      previous.replaceWith(replacement);
      projects[index] = updated;
    } catch {
      // Keep the last verified link when the connection is unavailable.
    } finally {
      readingMobile = false;
    }
  }

  function renderCollection() {
    const term = search.value.trim().toLowerCase();

    const ordered = projects
      .map((project, index) => ({ ...project, index }))
      .sort((a, b) => {
        if (sort.value === "name") {
          return a.name.localeCompare(b.name);
        }

        if (sort.value === "playing" || sort.value === "visits") {
          const av = stats.get(a.placeId)?.[sort.value];
          const bv = stats.get(b.placeId)?.[sort.value];

          const difference = (isCount(bv) ? bv : -1) - (isCount(av) ? av : -1);
          if (difference) return difference;
        }

        return a.index - b.index;
      });

    let visible = 0;

    ordered.forEach(project => {
      const card = cards.get(project.placeId);
      const matchesSearch = project.name.toLowerCase().includes(term);
      const matchesStatus = filter.value === "all" || filter.value === project.status;

      card.hidden = !matchesSearch || !matchesStatus;

      if (!card.hidden) visible++;
      grid.append(card);
    });

    document.querySelector("#empty").hidden = visible !== 0;
    document.querySelector("#result-count").textContent = `${visible} ${visible === 1 ? "project" : "projects"}`;
  }

  function renderStats(timestamp) {
    let total = 0;
    let allAvailable = true;
    let anyAvailable = false;

    projects.forEach(project => {
      const card = cards.get(project.placeId);
      if (project.placeId === "web" || project.placeId === "mobile") return;
      const data = stats.get(project.placeId) || {};

      const validVotes = isCount(data.upVotes) && isCount(data.downVotes);
      const voteCount = validVotes ? data.upVotes + data.downVotes : 0;

      const approval = validVotes
        ? voteCount > 0
          ? `${Math.round(data.upVotes / voteCount * 100)}%`
          : "No votes"
        : "Unavailable";

      const values = {
        playing: formatCount(data.playing),
        visits: formatCount(data.visits),
        approval
      };

      card.querySelectorAll("[data-stat]").forEach(element => {
        const key = element.dataset.stat;

        element.textContent = values[key] === "Unavailable" ? "—" : values[key];
        element.classList.remove("loading");
        element.classList.toggle("unavailable", values[key] === "Unavailable");

        element.title = isCount(data[key])
          ? data[key].toLocaleString("en")
          : values[key];
      });

      card.querySelector(".votes").textContent = validVotes
        ? `${formatCount(data.upVotes)} likes · ${formatCount(data.downVotes)} dislikes`
        : "Likes: unavailable";

      if (isCount(data.playing)) {
        total += data.playing;
      } else {
        allAvailable = false;
      }

      if (isCount(data.playing) || isCount(data.visits) || validVotes) {
        anyAvailable = true;
      }
    });

    totalPlaying.textContent = allAvailable ? formatCount(total) : "Unavailable";

    if (anyAvailable) {
      const time = new Date(timestamp).toLocaleString();

      statsStatus.textContent = `${Date.now()-timestamp > 900000 ? "Older Roblox snapshot from" : "Roblox snapshot from"} ${time} · Checks every 45 seconds${allAvailable ? "" : " · Some data unavailable"}`;
    } else {
      statsStatus.textContent = "Live Roblox statistics are currently unavailable. Game links still work.";
    }

    renderCollection();
  }

  async function refreshStats() {
    if (!STATS_ENDPOINT || refreshing || document.hidden) return;

    refreshing = true;
    let timestamp;

    if (![...stats.keys()].some(id => id !== "web")) {
      cards.forEach(card => {
        card.querySelectorAll("[data-stat]").forEach(element => {
          element.textContent = "Loading…";
          element.classList.add("loading");
        });
      });
    }

    try {
      const response = await fetch(STATS_ENDPOINT, {
        credentials: "omit",
        cache: "no-store",
        signal: AbortSignal.timeout(12000)
      });

      if (!response.ok) throw new Error("Statistics unavailable");

      const result = await response.json();
      if (!Array.isArray(result.games)) throw new Error("Invalid response");

      if (validPresence(result.web) &&
          (!webSnapshot || Date.parse(result.web.updatedAt) > Date.parse(webSnapshot.updatedAt))) {
        webSnapshot = result.web;
        if (webFailed) displayPresence();
      }
      timestamp = Date.parse(result.updatedAt);
      if (!Number.isFinite(timestamp)) throw new Error("Missing update time");
      projects.forEach(({placeId}) => { if (placeId !== "web") stats.delete(placeId); });

      result.games.forEach(game => {
        if (game && projects.some(project => project.placeId === String(game.placeId))) {
          stats.set(String(game.placeId), game);
        }
      });
    } catch {
      projects.forEach(({placeId}) => { if (placeId !== "web") stats.delete(placeId); });
    } finally {
      refreshing = false;
      renderStats(timestamp);
    }
  }

  search.addEventListener("input", renderCollection);
  filter.addEventListener("change", renderCollection);
  sort.addEventListener("change", renderCollection);

  document.querySelector("#reset").addEventListener("click", () => {
    search.value = "";
    filter.value = "all";
    renderCollection();
    search.focus();
  });


  window.addEventListener("hashchange", navigate);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { refreshStats(); refreshWeb(); refreshMobile(); }
  });

  navigate();
  renderCollection();
  refreshStats();

  window.addEventListener("pageshow", event => {
    if (event.persisted) refreshMobile();
  });
  setInterval(refreshMobile, 5 * 60 * 1000);
  setInterval(refreshWeb, REFRESH_MS);
  setInterval(refreshStats, REFRESH_MS);
})();
