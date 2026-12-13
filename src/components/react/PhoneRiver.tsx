import { useEffect, useRef, useState } from "react";

// Frame numbers in the 24 fps source. A tap can reverse the camera anywhere
// along this shot, including the long route from Ridgeline back to the creek.
const stops = [0, 72, 191];
const media = "/videos/valley/phone-";
const last = stops[2];

interface Props {
  index: number;
  active: boolean;
  paused: boolean;
}

// The poster, looping water and camera shot all fill the same fixed rectangle.
// Neither a change of view nor a change of browser chrome moves the riverbanks.
export default function PhoneRiver({ index, active, paused }: Props) {
  const water = useRef<HTMLVideoElement>(null);
  const flight = useRef<HTMLVideoElement>(null);
  const position = useRef(0);
  const destination = stops[index];
  const previous = useRef(destination);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const loop = water.current!;
    const film = flight.current!;
    if (!active) return;

    const changed = previous.current !== destination;
    previous.current = destination;
    // A pause freezes the displayed frame. Only a new arrow press while
    // paused needs a still, including when reduced motion is preferred.
    if (paused && !changed && !failed && film.hasAttribute("src")) return;
    if (paused || failed) {
      position.current = destination;
      film.hidden = loop.hidden = true;
      return;
    }

    let frame = 0;
    let requested = -1;
    let disposed = false;
    let start: number | undefined;
    const from = position.current;
    const duration = Math.min(3600, 350 + Math.abs(destination - from) * 22);
    const hero = film.closest("section")!;
    const end = document.getElementById("cta-section")!;
    let bendAt = 0;
    let ridgeAt = 0;

    function measure() {
      // Measure document distances, not the browser's changing visual viewport.
      bendAt = hero.offsetHeight * 1.35;
      ridgeAt = Math.max(bendAt + 1, end.offsetTop - hero.offsetHeight * .5);
      schedule();
    }

    function draw() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const view = position.current;
      const bend = Math.max(view, stops[1]);
      const next = y < bendAt
        ? view + (bend - view) * y / bendAt
        : bend + (last - bend) * Math.min(1, (y - bendAt) / (ridgeAt - bendAt));
      requested = Math.round(next);
      if (!requested) {
        film.hidden = true;
        loop.hidden = false;
        if (loop.paused) loop.play().catch(() => { /* Low power mode keeps the matching still. */ });
      } else if (film.readyState >= 1 && !film.seeking) {
        // Don't stack seeks during a fling. The completion handler always
        // picks up the latest requested frame and skips obsolete ones.
        if (Math.floor(film.currentTime * 24) !== requested) {
          film.currentTime = (requested + .25) / 24;
        } else if (film.readyState >= 2) {
          present();
        }
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function tick(now: number) {
      if (position.current !== destination && film.readyState >= 1 && !film.seeking) {
        start ??= now;
        const t = Math.min(1, (now - start) / duration);
        position.current = t === 1 ? destination : from + (destination - from) * t * t * (3 - 2 * t);
      }
      draw();
      if (position.current !== destination && start !== undefined) schedule();
    }

    function present() {
      if (disposed) return;
      if (position.current !== destination) schedule();
      if (requested <= 0) return;
      film.hidden = false;
      loop.pause();
      loop.hidden = true;
      if (Math.floor(film.currentTime * 24) !== requested) schedule();
    }

    if (!loop.hasAttribute("src")) loop.src = media + "loop.mp4";
    if (!film.hasAttribute("src")) film.src = media + "flyover.mp4";
    film.addEventListener("loadedmetadata", schedule);
    film.addEventListener("loadeddata", schedule);
    film.addEventListener("seeked", present);
    window.addEventListener("scroll", schedule, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(hero.parentElement!);
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      film.removeEventListener("seeked", present);
      film.removeEventListener("loadedmetadata", schedule);
      film.removeEventListener("loadeddata", schedule);
      loop.pause();
    };
  }, [active, paused, destination, failed]);

  return (
    <div className="phone-river" aria-hidden="true">
      <img src={media + (paused || failed ? destination : 0) + ".webp"} alt="" fetchPriority="high" />
      <video ref={water} playsInline muted loop preload="auto" poster={media + "0.webp"} />
      <video ref={flight} playsInline muted preload="auto" hidden onError={() => setFailed(true)} />
    </div>
  );
}
