import { createScene } from "./scene";

const key = "campbell-christmas";
type Preferences = { music: boolean; snow: boolean; time: number };

function readPreferences(): Preferences | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function setupChristmas() {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const button = (id: string) => document.querySelector<HTMLButtonElement>("#" + id)!;
  const invite = button("christmas-invite");
  const back = button("winter-back");
  const skip = button("winter-skip");
  const music = button("winter-audio");
  const snow = button("winter-motion");
  const carol = document.querySelector<HTMLAudioElement>("#carol")!;
  const world = document.getElementById("winter-world")!;
  const site = document.getElementById("site-content")!;
  const status = document.getElementById("winter-status")!;
  let scene: ReturnType<typeof createScene> | undefined;
  let preferences: Preferences | null = null;
  let opening = false;
  let timeout = 0;

  function save() {
    try {
      if (preferences) {
        preferences.time = carol.currentTime;
        sessionStorage.setItem(key, JSON.stringify(preferences));
      } else {
        sessionStorage.removeItem(key);
      }
    } catch {
      // In private browsing the switch can still work for the current page.
    }
  }

  function syncSound() {
    music.setAttribute("aria-pressed", String(!carol.paused));
    music.title = carol.paused ? "Play Silent Night" : "Mute Silent Night";
  }

  function playMusic() {
    if (preferences?.music && !document.hidden) {
      // Some browsers require a fresh gesture after following an internal link.
      carol.play().catch(syncSound);
    } else {
      carol.pause();
    }
    syncSound();
  }

  function showSite() {
    window.clearTimeout(timeout);
    opening = false;
    site.inert = false;
    root.classList.remove("greeting");
    root.classList.toggle("christmas", !!preferences);
    window.dispatchEvent(new Event("christmaschange"));
    updateSnow();
  }

  function finishGreeting() {
    if (!opening) return;
    const focusBack = document.activeElement === skip;
    showSite();
    if (!reduced.matches) {
      site.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 800,
        easing: "ease-out",
      });
    }
    if (focusBack) back.focus({ preventScroll: true });
  }

  function updateSnow() {
    const enabled = !!preferences?.snow;
    snow.setAttribute("aria-pressed", String(enabled));
    snow.title = enabled ? "Pause snow" : "Start snow";
    if (!enabled || document.hidden) {
      scene?.stop();
      return;
    }
    scene ??= createScene(world);
    scene.play(opening, finishGreeting);
  }

  function restore() {
    preferences = readPreferences();
    if (preferences) {
      if (reduced.matches) preferences.snow = false;
      carol.currentTime = preferences.time;
    }
    showSite();
    playMusic();
  }

  invite.hidden = false;
  invite.addEventListener("click", () => {
    const box = invite.getBoundingClientRect();
    world.style.setProperty("--origin", `${box.x + box.width / 2}px ${box.y + box.height / 2}px`);
    preferences = { music: true, snow: !reduced.matches, time: 0 };
    opening = true;
    root.classList.add("greeting");
    window.dispatchEvent(new Event("christmaschange"));
    site.inert = true;
    carol.currentTime = 0;
    save();
    playMusic();
    status.textContent = "Merry Christmas from our families to yours";
    skip.focus({ preventScroll: true });
    // Keep the return and skip controls usable even if rendering is unavailable.
    timeout = window.setTimeout(finishGreeting, reduced.matches ? 2500 : 9000);
    updateSnow();
    document.fonts.ready.then(() => {
      if (opening) scene?.resize(true);
    });
  });

  back.addEventListener("click", () => {
    preferences = null;
    playMusic();
    save();
    status.textContent = "";
    showSite();
    invite.focus({ preventScroll: true });
  });

  skip.addEventListener("click", finishGreeting);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") finishGreeting();
  });
  window.addEventListener("wheel", finishGreeting, { passive: true });
  window.addEventListener("touchmove", finishGreeting, { passive: true });
  window.addEventListener("pointermove", (event) => {
    if (preferences?.snow) scene?.wind(event.clientX);
  });
  window.addEventListener("resize", () => {
    if (preferences?.snow) scene?.resize(opening);
  });
  reduced.addEventListener("change", () => {
    if (!preferences) return;
    preferences.snow = !reduced.matches;
    if (opening) finishGreeting();
    else updateSnow();
    save();
  });

  snow.addEventListener("click", () => {
    if (!preferences) return;
    preferences.snow = !preferences.snow;
    updateSnow();
    save();
  });
  music.addEventListener("click", () => {
    if (!preferences) return;
    preferences.music = carol.paused;
    playMusic();
    save();
  });
  carol.addEventListener("pause", syncSound);
  carol.addEventListener("play", syncSound);
  document.addEventListener("visibilitychange", () => {
    if (!preferences) return;
    if (document.hidden) save();
    if (opening) finishGreeting();
    else updateSnow();
    playMusic();
  });
  window.addEventListener("pagehide", () => {
    if (preferences) save();
    carol.pause();
    scene?.stop();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restore();
  });
  restore();
}
