// Adapted from Mike and Cindy's Christmas card. The snow settles on the actual
// glyphs, so the writing and its trails stay aligned across screen sizes.
const portrait = matchMedia("(max-aspect-ratio: 4/5)");
const tau = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function ramp(t: number, a: number, b: number) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const range = (a: number, b: number) => a + (b - a) * Math.random();

type Flake = { x: number; y: number; z: number; phase: number; r: number; speed: number; alpha: number };
type Point = { x: number; y: number; arrive: number; leave: number; seed: number; r: number };
type Stroke = {
  el: HTMLElement;
  left: number;
  right: number;
  cy: number;
  box: DOMRect;
  before: number;
  duration: number;
  points: Point[];
};

export function createScene(world: HTMLElement) {
  const street = world.querySelector<HTMLElement>(".winter-street")!;
  const sky = world.querySelector<HTMLCanvasElement>("#winter-snow")!.getContext("2d")!;
  const magic = world.querySelector<HTMLCanvasElement>("#winter-magic")!.getContext("2d")!;
  const message = world.querySelector<HTMLElement>("#winter-message")!;
  const crown = message.querySelector<SVGElement>(".crown")!;
  const ornament = message.querySelector<SVGElement>(".ornament")!;
  const dusk = world.querySelector<HTMLElement>("#winter-dusk")!;
  let width = 0,
    height = 0,
    unit: number,
    dpr: number;
  let greetingTime = 0;
  let flakes: Flake[] = [],
    strokes: Stroke[] = [];
  let sparks: { delay: number; x: number; y: number; seed: number }[] = [];
  let wind = 0,
    gust = 0;

  function resize(greeting: boolean) {
    const keepSnow = width === innerWidth && height === innerHeight && flakes.length;
    width = innerWidth;
    height = innerHeight;
    unit = Math.max(0.55, Math.min(width / 1200, height / 720, 1.6));
    dpr = Math.min(devicePixelRatio, 2, 2200 / Math.max(width, height));
    for (const context of [sky, magic]) {
      context.canvas.width = width * dpr;
      context.canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (!keepSnow)
      flakes = Array.from({ length: Math.min(780, Math.max(180, (width * height) / 2200)) }, () => {
        const z = Math.random() ** 2;
        return {
          x: range(-20, width + 20),
          y: range(-20, height + 20),
          z,
          phase: range(0, tau),
          r: (0.65 + z * 2.35) * unit * range(0.7, 1.4),
          speed: (19 + z * 69) * unit * range(0.7, 1.2),
          alpha: range(0.42, 0.9) * (z > 0.88 ? 0.57 : 1),
        };
      });
    if (greeting) {
      prepareGreeting();
      paint(greetingTime);
    }
  }

  // Soft disks for the near snow and small points of light on the garlands.
  function glow(rgb: string) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 48;
    const ctx = sprite.getContext("2d")!;
    const fill = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    for (const [stop, alpha] of [
      [0, 1],
      [0.15, 0.86],
      [0.48, 0.26],
      [1, 0],
    ])
      fill.addColorStop(stop, "rgba(" + rgb + "," + alpha + ")");
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 48, 48);
    return sprite;
  }
  const ice = glow("223,239,255"),
    amber = glow("255,202,100");
  const lights = [
    [174, 250],
    [241, 256],
    [290, 266],
    [341, 283],
    [365, 266],
    [437, 285],
    [465, 298],
    [571, 298],
    [630, 310],
    [705, 319],
    [779, 338],
    [730, 416],
    [736, 471],
    [685, 504],
    [749, 527],
    [712, 551],
    [672, 580],
    [777, 550],
    [767, 587],
    [712, 604],
    [746, 635],
    [494, 632],
    [550, 612],
    [567, 620],
    [764, 634],
    [781, 640],
    [948, 363],
  ];
  const phoneLights = [
    [138, 311],
    [214, 324],
    [273, 335],
    [336, 362],
    [413, 373],
    [488, 379],
    [543, 378],
    [591, 393],
    [638, 388],
    [703, 416],
    [616, 473],
    [614, 529],
    [641, 544],
    [587, 549],
    [598, 573],
    [654, 594],
    [606, 614],
    [567, 624],
    [650, 622],
    [418, 658],
    [434, 665],
    [464, 651],
    [477, 654],
    [641, 664],
    [653, 669],
    [801, 431],
  ];
  function winter(t: number, dt: number, opacity: number) {
    sky.clearRect(0, 0, width, height);
    if (opacity <= 0) return;
    const rect = street.getBoundingClientRect();
    const bulbs = portrait.matches ? phoneLights : lights;
    const [w, h] = portrait.matches ? [941, 1672] : [1672, 941];
    bulbs.forEach(([x, y], i) => {
      const pulse = (0.5 + 0.5 * Math.sin(i * 23 + t * 1.9 + Math.cos(t * 3 + i))) ** 4;
      const radius = (i === bulbs.length - 1 ? 62 : 9 + 19 * pulse) * unit;
      sky.globalAlpha = opacity * (0.13 + 0.52 * pulse);
      sky.drawImage(
        amber,
        rect.x + (rect.width * x) / w - radius,
        rect.y + (rect.height * y) / h - radius,
        2 * radius,
        2 * radius,
      );
    });
    wind += (gust - wind) * dt * 2;
    sky.fillStyle = "#eef7ff";
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x +=
        dt *
        ((10 + wind + 16 * Math.sin(t * 0.64 + f.phase) + 9 * Math.cos(t * 0.25 + f.y / 120)) * (0.47 + f.z));
      if (f.y > height + 14) {
        f.y = -14;
        f.x = range(-10, width + 10);
      }
      if (f.x > width + 14) f.x = -14;
      if (f.x < -14) f.x = width + 14;
      sky.globalAlpha = f.alpha * opacity * (0.83 + 0.17 * Math.sin(t * 2 + f.phase));
      if (f.z > 0.71) {
        const r = f.r * (f.z > 0.93 ? 3.4 : 2.1);
        sky.drawImage(ice, f.x - r, f.y - r, r * 2, r * 2);
      } else {
        sky.beginPath();
        sky.arc(f.x, f.y, f.r, 0, tau);
        sky.fill();
      }
    }
  }

  function prepareGreeting() {
    // Sample the same typefaces and line boxes that the browser uses for the greeting.
    const mask = document.createElement("canvas");
    mask.width = width;
    mask.height = height;
    const ctx = mask.getContext("2d", { willReadFrequently: true })!;
    for (const el of message.querySelectorAll(".salutation,span,p")) el.removeAttribute("style");
    const lines = [];
    const titleLines = Array.from(
      message.querySelectorAll<HTMLElement>(portrait.matches ? "span" : ".salutation"),
    );
    for (const [i, el] of [...titleLines, message.querySelector("p")!].entries()) {
      const style = getComputedStyle(el),
        rect = el.getBoundingClientRect();
      const word = el.textContent!;
      const lineHeight = parseFloat(style.lineHeight);
      ctx.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      ctx.textAlign = "center";
      const metrics = ctx.measureText("Mg");
      const offset =
        ((metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent) -
          (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent)) /
        2;
      const cy = rect.top + lineHeight * 0.5;
      const measured = ctx.measureText(word);
      const left = width / 2 - measured.actualBoundingBoxLeft,
        right = width / 2 + measured.actualBoundingBoxRight;
      ctx.clearRect(0, 0, width, height);
      ctx.fillText(word, width / 2, cy + offset);
      const y0 = Math.max(0, Math.floor(cy + offset - measured.actualBoundingBoxAscent - 1));
      const h = Math.ceil(measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent + 2);
      const pixels = ctx.getImageData(0, y0, width, h).data;
      const points = [];
      const before = el.matches("p") ? 5.95 : 2.65 + i * 1.52;
      const duration = el.matches("p") ? 1.72 : portrait.matches ? 1.5 : 3.12;
      const step = Math.max(1, Math.round(parseFloat(style.fontSize) / (el.matches("p") ? 27 : 48)));
      for (let x = 0; x < width; x += step)
        for (let y = 0; y < h; y += step) {
          if (pixels[(y * width + x) * 4 + 3] < 80) continue;
          const a = (x - left) / (right - left);
          points.push({
            x: x + range(-0.5, 0.5),
            y: y + y0,
            arrive: before + duration * a + range(-0.14, 0.14),
            leave: 11.3 + 1.25 * a + range(-0.22, 0.22),
            seed: Math.random(),
            r: range(0.55, 1.8) * unit,
          });
        }
      lines.push({ el, left, right, cy, box: rect, before, duration, points });
    }
    strokes = lines;
    sparks = Array.from({ length: 1350 }, () => ({
      delay: Math.random(),
      x: range(-1, 1),
      y: range(-1, 1),
      seed: Math.random(),
    }));
  }

  function glitter(x: number, y: number, r: number, alpha: number, gold = false) {
    if (alpha <= 0) return;
    magic.globalAlpha = clamp(alpha);
    if (r > 2.3) {
      const s = r * 3;
      magic.drawImage(gold ? amber : ice, x - s, y - s, s * 2, s * 2);
    }
    magic.fillStyle = gold ? "#ffe4a5" : "#f6fcff";
    magic.beginPath();
    magic.arc(x, y, r, 0, tau);
    magic.fill();
  }
  function rise(t: number) {
    // A helical gust gathers over the pavement and curls into the first letter.
    const first = strokes[0],
      span = Math.min(width * 0.4, height * 0.64);
    for (const p of sparks) {
      const u = (t - 0.28 - p.delay * 1.24) / 2.17;
      if (u < 0 || u > 1.22) continue;
      const a = clamp(u),
        turn = tau * (a * 1.49 - 0.25) + p.x * 0.31;
      const spread = unit * (24 + 45 * p.delay + 23 * Math.cos(a * 7));
      const reach = ramp(a, 0.68, 1);
      const x = (width * 0.5 + span * (0.47 + a * 0.48) * Math.cos(turn)) * (1 - reach) + first.left * reach;
      const y = height * 1.07 + (first.cy - height * 1.07) * a + span * 0.12 * Math.sin(turn) * (1 - reach);
      glitter(
        x + p.x * spread + p.seed * 12,
        y + p.y * spread + 17 * Math.cos(p.seed * 12 + t * 5),
        (0.42 + p.seed ** 3 * 2.7) * unit,
        ramp(u, 0, 0.18) * (1 - ramp(u, 0.87, 1.22)) * (1 - p.delay * 0.75),
        p.seed > 0.92,
      );
    }
  }
  function paint(t: number) {
    const fade = 1 - ramp(t, 11.1, 12.6);

    crown.style.opacity = String(ramp(t, 2.8, 4) * fade);
    ornament.style.opacity = String(ramp(t, 7.12, 8.26) * fade);
    for (const line of strokes) {
      const { el, left, right, cy, before, duration } = line;
      const box = line.box;
      const edge = left + ((right - left) * (t - before - 0.09)) / duration - box.x;
      el.style.maskImage =
        edge < -24
          ? "linear-gradient(transparent,transparent)"
          : edge > box.width + 24
            ? "none"
            : "linear-gradient(90deg,black " + (edge - 24) + "px, transparent " + (edge + 24) + "px)";
      const drift = clamp((t - 11.3) / 1.25);
      const wipe = (left + (right - left) * drift - box.x) / box.width;
      el.style.clipPath =
        drift === 0 ? "none" : "inset(-20% -15% -20% " + (drift === 1 ? 110 : wipe * 100) + "%)";
      if (t < before - 1.3 || t > 14.65) continue;
      for (const p of line.points) {
        const age = t - p.arrive,
          gone = t - p.leave;
        if (age < -1.05 || (age > 0.62 && gone < -0.26) || gone > 2) continue;
        const seed = p.seed;
        let x = p.x,
          y = p.y,
          alpha = 1;
        if (gone > -0.26) {
          const f = Math.max(0, gone);
          x += unit * (f * f * 210 + f * seed * 130 + Math.sin(5 * f + seed * 29) * f * 65);
          y -= unit * f * (80 + seed * 190 + 58 * Math.sin(seed * 34 + f * 4));
          alpha = ramp(gone, -0.26, 0.03) * (1 - ramp(gone, 0.12, 1.16 + seed * 0.8));
        } else {
          const f = Math.max(0, -age);
          x -= unit * f * (125 + 120 * seed + 65 * Math.cos(f * 8 + seed * 5));
          y += unit * f * (54 + 119 * Math.sin(f * 6 + seed * 9));
          alpha = ramp(age, -1.05, -0.23) * (1 - ramp(age, 0.1, 0.62));
        }
        glitter(x, y, p.r, alpha * (0.33 + 0.66 * seed), seed > 0.93);
      }
      const pos = (t - before) / duration;
      if (pos > -0.03 && pos < 1.08) {
        const head = left + (right - left) * pos;
        const strength = ramp(pos, -0.03, 0.08) * (1 - ramp(pos, 0.98, 1.08));
        for (let i = 0; i < 150; i++) {
          const p = sparks[i],
            z = (t * 1.7 + p.delay) % 1;
          glitter(
            head - unit * z * 125 + 12 * p.x,
            cy + unit * (p.y * 44 * z + 16 * Math.sin(z * 7 + t * 6)) + 5 * p.y,
            (0.5 + p.seed ** 3 * 2.5) * unit,
            (1 - z) * strength,
            p.seed > 0.8,
          );
        }
      }
    }
  }

  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    sky.clearRect(0, 0, width, height);
    magic.clearRect(0, 0, width, height);
    world.style.maskImage = "";
    street.style.transform = "";
    dusk.style.opacity = "";
    street.classList.remove("settled");
    for (const el of message.querySelectorAll("[style]")) el.removeAttribute("style");
    strokes = [];
    sparks = [];
  }
  function play(opening: boolean, finished: () => void) {
    stop();
    greetingTime = 0;
    resize(opening);
    const [originX, originY] = world.style.getPropertyValue("--origin").split(" ").map(parseFloat);
    const sweep = Math.hypot(Math.max(originX, width - originX), Math.max(originY, height - originY));
    const start = performance.now();
    let last = start;
    function tick(now: number) {
      // The drifting flakes only need 30 fps after the greeting.
      if (!opening && now > last && now - last < 30) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.06, (now - last) * 0.001);
      last = now;
      // Play the card's 14.65 second choreography in about eight seconds.
      const t = (now - start) * 0.0018;
      let opacity = 1;
      if (opening) {
        if (t >= 14.65) {
          finished();
          return;
        }
        // A soft, widening circle of snow starts at the hanging invitation.
        const edge = 130 * ramp(t, 0, 2.4);
        world.style.maskImage =
          t < 2.4
            ? `radial-gradient(farthest-corner at var(--origin), black ${edge - 30}%, transparent ${edge}%)`
            : "";
        const focus = ramp(t, 1.6, 3.9) * (1 - ramp(t, 12.3, 14.65));
        street.classList.toggle("settled", t > 9.5);
        opacity = 1 - 0.57 * focus;
        dusk.style.opacity = String(focus);
        street.style.transform = `scale(${1 + 0.11 * focus})`;
        magic.clearRect(0, 0, width, height);
        if (t < 2.4) {
          // Snow caught along the advancing edge of the reveal.
          for (const p of sparks) {
            const radius = (sweep * (edge - 15 - p.delay * 9)) / 100;
            const angle = p.x * Math.PI + t * 0.18;
            glitter(
              originX + Math.cos(angle) * radius,
              originY + Math.sin(angle) * radius,
              unit * (0.7 + p.seed ** 3 * 2.5),
              ramp(t, 0, 0.6) * (1 - ramp(t, 1.7, 2.4)) * (0.35 + p.delay * 0.6),
            );
          }
        }
        if (t < 4.3) rise(t);
        greetingTime = t;
        paint(t);
      }
      winter(now * 0.001, dt, opacity);
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  return {
    play,
    stop,
    resize,
    wind(x: number) {
      gust = 22 * (x / width - 0.5);
    },
  };
}
