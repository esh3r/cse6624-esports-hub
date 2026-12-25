// keys for localStorage
const THEME_KEY = "su_esports_theme";
const FOLLOW_KEY = "su_esports_followed";
const APPS_KEY = "su_esports_applications";

// backup players if fetch breaks
const ROSTER_FALLBACK = [
  {
    "id": "bekzat-igl",
    "name": "Bekzat Bolat",
    "nickname": "legenda3256",
    "division": "CS2",
    "role": "In-Game Leader (IGL)",
    "rank": "FACEIT Level 10 \u00b7 2,450 ELO",
    "image": "images/beka.jpeg",
    "alt": "Counter-Strike 2 crosshair emblem for Satbayev Wolves",
    "bio": "Calls mid-round rotations and utility setups for the CS2 varsity lineup."
  },
  {
    "id": "amir-awp",
    "name": "Amir Zhamalov",
    "nickname": "amortbtw",
    "division": "CS2",
    "role": "Primary AWPer",
    "rank": "FACEIT Level 10 \u00b7 2,310 ELO",
    "image": "images/amir.jpeg",
    "alt": "Esports training room monitors illustration",
    "bio": "Anchors Mirage and Inferno sites; MVP of the 2026 Almaty Inter-Uni Cup."
  },
  {
    "id": "sultan-mid",
    "name": "Sultan Abdi",
    "nickname": "sul1a",
    "division": "Dota 2",
    "role": "Midlaner (Pos 2)",
    "rank": "Immortal \u00b7 Rank 1,800 EU",
    "image": "images/sultan.jpeg",
    "alt": "Dota 2 lane emblem in team green colors",
    "bio": "Tempo-setting midlaner specializing in Puck, Ember Spirit, and Storm Spirit."
  }
];

// roster stuff
let rosterData = [];
let activeFilter = "all";
let searchQuery = "";

// dark mode button
const themeBtn = document.getElementById("themeToggle");

// turns dark mode on or off
function applyTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  if (themeBtn) {
    themeBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
    themeBtn.setAttribute("aria-pressed", String(isDark));
  }
}

if (themeBtn) {
  const savedDark = localStorage.getItem(THEME_KEY) === "dark";
  applyTheme(savedDark);

  themeBtn.addEventListener("click", () => {
    const nextDark = !document.body.classList.contains("dark-mode");
    localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light");
    applyTheme(nextDark);
  });
}

// hours calculator on home page
const calcBtn = document.getElementById("calcHoursBtn");
if (calcBtn) {
  calcBtn.addEventListener("click", () => {
    const scrims = Number(document.getElementById("calcScrims").value);
    const hours = Number(document.getElementById("calcHoursPerBlock").value);
    const out = document.getElementById("calcOutput");
    // check bad numbers
    if (Number.isNaN(scrims) || Number.isNaN(hours) || scrims < 0 || hours < 0) {
      out.textContent = "Enter non-negative numbers.";
      return;
    }
    const total = scrims * hours;
    out.textContent = `Estimated weekly load: ${total.toFixed(1)} hours.`;
  });
}

// faq open/close
document.querySelectorAll(".faq-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const panelId = btn.getAttribute("aria-controls");
    const panel = document.getElementById(panelId);
    const expanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!expanded));
    if (panel) panel.hidden = expanded;
  });
});

// roster elements
const rosterGrid = document.getElementById("rosterGrid");
const filterButtons = document.querySelectorAll("[data-filter]");
const searchInput = document.getElementById("rosterSearch");
const followCountEl = document.getElementById("followCount");
const sourceNoteEl = document.getElementById("rosterSourceNote");

// get followed ids safely
function readFollowedIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FOLLOW_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// save followed ids
function writeFollowedIds(ids) {
  localStorage.setItem(FOLLOW_KEY, JSON.stringify(ids));
}

// draw player cards
function renderRosterCards() {
  if (!rosterGrid) return;

  const followedIds = readFollowedIds();
  if (followCountEl) {
    followCountEl.textContent = String(followedIds.length);
  }

  const visiblePlayers = rosterData.filter((player) => {
    const matchesDivision =
      activeFilter === "all" ||
      (activeFilter === "following" && followedIds.includes(player.id)) ||
      player.division === activeFilter;

    const hay = `${player.name} ${player.nickname} ${player.division} ${player.role}`.toLowerCase();
    const matchesSearch = !searchQuery || hay.includes(searchQuery);
    return matchesDivision && matchesSearch;
  });

  if (visiblePlayers.length === 0) {
    rosterGrid.innerHTML = "<p>No players match this filter yet.</p>";
    return;
  }

  rosterGrid.innerHTML = visiblePlayers
    .map((player) => {
      const isFollowed = followedIds.includes(player.id);
      const handleText = player.nickname ? ` (${player.nickname})` : "";
      return `
        <article class="card">
          <img src="${player.image}" alt="${player.alt}" class="player-img" />
          <h3>${player.name}${handleText}</h3>
          <p><strong>Division:</strong> ${player.division}</p>
          <p><strong>Role:</strong> ${player.role} &middot; ${player.rank}</p>
          <button
            type="button"
            class="follow-btn"
            data-player-id="${player.id}"
            aria-pressed="${isFollowed}"
          >
            ${isFollowed ? "Following" : "Follow Player"}
          </button>
        </article>
      `;
    })
    .join("");
}

// load json, or fallback if broken
async function initRoster() {
  if (!rosterGrid) return;
  try {
    const res = await fetch("data/roster.json");
    if (!res.ok) throw new Error("Fetch failed");
    const json = await res.json();
    rosterData = Array.isArray(json) && json.length ? json : ROSTER_FALLBACK;
    if (sourceNoteEl) sourceNoteEl.textContent = "Source: data/roster.json";
  } catch {
    rosterData = ROSTER_FALLBACK;
    if (sourceNoteEl) sourceNoteEl.textContent = "Source: ROSTER_FALLBACK (local fallback)";
  }
  renderRosterCards();
}

if (rosterGrid) {
  initRoster();

  // follow button click
  rosterGrid.addEventListener("click", (event) => {
    const btn = event.target.closest(".follow-btn");
    if (!btn) return;

    const id = btn.dataset.playerId;
    const ids = readFollowedIds();
    const idx = ids.indexOf(id);

    if (idx === -1) ids.push(id);
    else ids.splice(idx, 1);

    writeFollowedIds(ids);
    renderRosterCards();
  });

  // filter buttons
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeFilter = btn.dataset.filter || "all";
      renderRosterCards();
    });
  });

  // search box
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      renderRosterCards();
    });
  }
}

// form stuff
const tryoutForm = document.getElementById("tryoutForm");
const savedAppsList = document.getElementById("savedApplications");
const hoursInput = document.getElementById("weeklyHours");
const trackPreview = document.getElementById("trackPreview");

// show error under input
function setFieldError(input, message) {
  if (!input) return;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  const errorEl = document.getElementById(`${input.id}Error`);
  if (errorEl) errorEl.textContent = message;
}

// track text from hours
function updateTrackPreview() {
  if (!hoursInput || !trackPreview) return;
  const hours = Number(hoursInput.value) || 0;
  trackPreview.textContent =
    hours >= 20 ? "Varsity Roster Track" : "Academy & Scrim Sub Squad";
}

// read saved apps
function readApplications() {
  try {
    const parsed = JSON.parse(localStorage.getItem(APPS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// draw saved apps list
function renderApplications() {
  if (!savedAppsList) return;
  const apps = readApplications();

  if (apps.length === 0) {
    savedAppsList.innerHTML = "<li>No saved applications yet.</li>";
    return;
  }

  savedAppsList.innerHTML = apps
    .map(
      (app, index) => `
        <li class="saved-item">
          <span>${app.nickname} &mdash; ${app.game} (${app.studyYear}, ${app.hours}h/wk)</span>
          <button type="button" data-remove-index="${index}">Remove</button>
        </li>
      `
    )
    .join("");
}

if (hoursInput) {
  updateTrackPreview();
  hoursInput.addEventListener("input", updateTrackPreview);
}

if (savedAppsList) {
  renderApplications();
  // delete one saved app
  savedAppsList.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-index]");
    if (!btn) return;
    const index = Number(btn.dataset.removeIndex);
    const apps = readApplications();
    apps.splice(index, 1);
    localStorage.setItem(APPS_KEY, JSON.stringify(apps));
    renderApplications();
  });
}

if (tryoutForm) {
  tryoutForm.addEventListener("submit", async (event) => {
    event.preventDefault(); // stop page reload

    const nickInput = document.getElementById("nickname");
    const emailInput = document.getElementById("universityEmailInput");
    const gameInput = document.getElementById("primaryGame");
    const roleInput = document.getElementById("roleRank");
    const agreeInput = document.getElementById("agreeRules");
    const checkedYear = tryoutForm.querySelector('input[name="studyYear"]:checked');
    const statusBox = document.getElementById("formStatus");

    let valid = true;

    const nickname = nickInput.value.trim();
    if (nickname.length < 2) {
      setFieldError(nickInput, "Enter a nickname (at least 2 characters).");
      valid = false;
    } else {
      setFieldError(nickInput, "");
    }

    const universityEmail = emailInput.value.trim().toLowerCase();
    const satbayevPattern = /^[^\s@]+@(?:[a-z0-9-]+\.)*satbayev\.university$/i;
    if (!satbayevPattern.test(universityEmail)) {
      setFieldError(emailInput, "Use a @satbayev.university email address.");
      valid = false;
    } else {
      setFieldError(emailInput, "");
    }

    const role = roleInput.value.trim();
    if (!role) {
      setFieldError(roleInput, "Enter your preferred role and rank.");
      valid = false;
    } else {
      setFieldError(roleInput, "");
    }

    const hours = Number(hoursInput.value);
    if (!Number.isFinite(hours) || hours < 2 || hours > 40) {
      setFieldError(hoursInput, "Weekly hours must be between 2 and 40.");
      valid = false;
    } else {
      setFieldError(hoursInput, "");
    }

    if (!agreeInput.checked) {
      setFieldError(agreeInput, "Please confirm the club rules checkbox.");
      valid = false;
    } else {
      setFieldError(agreeInput, "");
    }

    if (!valid) {
      if (statusBox) statusBox.textContent = "Fix the highlighted fields above.";
      return;
    }

    const submitButton = tryoutForm.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    if (statusBox) statusBox.textContent = "Sending application...";

    try {
      // send to formspree
      const response = await fetch(tryoutForm.action, {
        method: "POST",
        body: new FormData(tryoutForm),
        headers: { Accept: "application/json" }
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const message = result?.errors?.map((error) => error.message).join("; ") ||
          result?.error || `Formspree returned HTTP ${response.status}`;
        throw new Error(message);
      }

      // save copy locally even if storage is weird
      try {
        const apps = readApplications();
        apps.push({
          nickname,
          email: universityEmail,
          game: gameInput.value,
          studyYear: checkedYear ? checkedYear.value : "Year 1",
          role,
          hours
        });
        localStorage.setItem(APPS_KEY, JSON.stringify(apps));
        renderApplications();
      } catch (error) {
        console.warn("Application sent, but local saving failed:", error);
      }

      tryoutForm.reset();
      updateTrackPreview();
      if (statusBox) statusBox.textContent = "Application sent successfully.";
    } catch (error) {
      if (statusBox) statusBox.textContent = `Could not send application: ${error.message}`;
    } finally {
      if (submitButton) submitButton.disabled = false; // re-enable button
    }
  });
}
