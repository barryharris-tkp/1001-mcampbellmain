import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Maximize, Minimize, Pause, Play } from "lucide-react";
import ScrollLandscape, { sections } from "./ScrollLandscape";
import PhoneRiver from "./PhoneRiver";
import AmbientAudio from "./AmbientAudio";
import "../../styles/valley.css";

const homeViews = [
  { name: "Creekside", still: "creek", volume: 0.56 },
  { name: "River Bend", still: "bend", volume: 0.34 },
  { name: "Ridgeline", still: "ridge", volume: 0.16 },
];
const flights: Record<string, string> = {
  "0-1": "climb", "1-2": "rise", "2-1": "lower", "1-0": "descend",
};
const media = "/videos/valley/";
const portraitQuery = "(max-width: 700px) and (orientation: portrait)";

export default function Hero({ scrollScenes = false }: { scrollScenes?: boolean }) {
  const views = scrollScenes ? sections : homeViews;
  const hero = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [flight, setFlight] = useState<string>();
  const [backdrop, setBackdrop] = useState(0);
  const [paused, setPaused] = useState(true);
  const [visible, setVisible] = useState(false);
  const [phone, setPhone] = useState(false);
  const [active, setActive] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const view = views[index];
  const clip = index === 0 && !flight ? "water" : scrollScenes ? null : (flight ?? "mist");

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setPaused(reduced.matches);
      if (reduced.matches) setFlight(undefined);
    };
    updateMotion();
    reduced.addEventListener("change", updateMotion);

    const portrait = matchMedia(portraitQuery);
    const updateLayout = () => {
      setPhone(!scrollScenes && portrait.matches);
      setFlight(undefined);
    };
    updateLayout();
    portrait.addEventListener("change", updateLayout);

    let inView = scrollScenes;
    const updateVisibility = () => {
      const available = !document.hidden && !document.documentElement.matches(".christmas, .greeting");
      setActive(available);
      setVisible(inView && available);
    };
    window.addEventListener("christmaschange", updateVisibility);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0;
      updateVisibility();
    }, { rootMargin: "-82px 0px 0px" });
    if (!scrollScenes) observer.observe(hero.current!);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      portrait.removeEventListener("change", updateLayout);
      reduced.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
      window.removeEventListener("christmaschange", updateVisibility);
      observer.disconnect();
    };
  }, [scrollScenes]);

  useEffect(() => {
    if (!immersive) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") leaveLandscape();
    };
    const onScroll = () => {
      if (!scrollScenes && window.scrollY > 32) leaveLandscape();
    };
    document.addEventListener("keydown", exit);
    window.addEventListener("scroll", onScroll);
    return () => {
      document.removeEventListener("keydown", exit);
      window.removeEventListener("scroll", onScroll);
    };
  }, [immersive, scrollScenes]);

  useEffect(() => {
    const player = video.current;
    if (!player || !clip || !visible || paused) return;
    // Only request one source, and only once the landscape is in view.
    if (!player.hasAttribute("src")) {
      const small = clip === "water" && matchMedia("(max-width: 700px)").matches;
      player.src = media + (small ? "small-water" : clip) + ".mp4";
    }
    let cancelled = false;
    player.play().catch(() => {
      if (cancelled) return;
      setFlight(undefined);
      setPaused(true);
    });
    return () => {
      cancelled = true;
      player.pause();
    };
  }, [clip, paused, visible, phone]);

  function leaveLandscape() {
    setFlight(undefined);
    setImmersive(false);
  }

  function changeView(step: number) {
    const next = (index + step + views.length) % views.length;
    if (scrollScenes) {
      const target = document.getElementById(sections[next].id);
      target?.scrollIntoView({ behavior: paused ? "instant" : "smooth" });
      return;
    }
    setBackdrop(index);
    setFlight(!phone && immersive && !paused && !flight ? flights[`${index}-${next}`] : undefined);
    setIndex(next);
  }

  return (
    <section id={scrollScenes ? "home" : undefined} ref={hero} aria-label="Tax and accounting" className="valley" data-immersive={immersive} data-paused={paused || !visible}>
      {phone ? (
        <PhoneRiver index={index} active={active} paused={paused} />
      ) : scrollScenes ? (
        <ScrollLandscape index={index} onChange={setIndex} video={video} onError={() => setPaused(true)} />
      ) : (
        <div className="valley-landscape" data-view={view.still} aria-hidden="true">
          {views.map(({ still }, i) => (
            <picture key={still}>
              <source media={portraitQuery} srcSet={media + "phone-0.webp"} />
              <img
                src={media + still + "-hd.webp"}
                alt=""
                fetchPriority={i === 0 ? "high" : "low"}
                data-scene={still}
                className={i === (flight ? backdrop : index) ? "current" : ""}
              />
            </picture>
          ))}
          <div className={clip === "water" ? "water-frame" : "sky-frame"}>
            <video
              key={clip}
              ref={video}
              data-scene={clip}
              muted playsInline
              preload="none"
              loop={!flight}
              onPlaying={({ currentTarget }) => {
                currentTarget.classList.add("playing");
                // Keep the departure frame in place while the flight buffers.
                if (flight) setBackdrop(index);
              }}
              onTimeUpdate={flight ? ({ currentTarget }) => {
                if (currentTarget.duration - currentTarget.currentTime < 0.7) {
                  currentTarget.classList.remove("playing");
                }
              } : undefined}
              onEnded={() => setFlight(undefined)}
              onError={() => { setFlight(undefined); setPaused(true); }}
            />
          </div>
        </div>
      )}
      <div className="valley-shade" />
      <div className="valley-intro">
        <svg className="winter-crown" viewBox="-88 -33 176 66" aria-hidden="true">
          <use href="#winter-crown" />
        </svg>
        <p className="valley-eyebrow">
          <span aria-hidden="true" />
          Certified Public Accountant
        </p>
        <h1>Tax <em>&amp;</em><br />Accounting</h1>
        <svg className="winter-flourish" viewBox="-118 -12 236 24" aria-hidden="true">
          <use href="#winter-flourish" />
        </svg>
        <p className="valley-copy">
          Mike Campbell, CPA, has helped individuals and businesses with tax preparation and planning since 1980.
        </p>
        <div className="valley-actions">
          <a href={scrollScenes ? "#contact" : "/contact"}>Get in Touch <ArrowRight size={20} /></a>
          <a href={scrollScenes ? "#services" : "/services"}>View Services</a>
        </div>
      </div>

      <div className="valley-tools">
        <div className="valley-media">
          <AmbientAudio volume={view.volume} visible={visible} />
          <button
            type="button"
            aria-label={paused ? "Play landscape motion" : "Pause landscape motion"}
            title={paused ? "Play motion" : "Pause motion"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
          <button
            type="button"
            aria-label={immersive ? "Show website" : "View landscape only"}
            title={immersive ? "Show website" : "View landscape only"}
            onClick={() => {
              if (immersive) return leaveLandscape();
              if (!scrollScenes) window.scrollTo({ top: 0, behavior: "instant" });
              setImmersive(true);
            }}
          >
            {immersive ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
        <a href="#services" className="valley-scroll" aria-label="Scroll to services">
          <ArrowDown strokeWidth={1.4} />
        </a>
        <div className="valley-views" role="group" aria-label="Landscape views">
          <span className="view-label" aria-live={scrollScenes ? "off" : "polite"} aria-atomic="true">
            <span aria-hidden="true" className="view-number">0{index + 1}</span>
            {view.name}
            <span className="sr-only">, view {index + 1} of {views.length}</span>
          </span>
          <button type="button" title="Previous view" aria-label="Previous view" onClick={() => changeView(-1)}><ArrowLeft /></button>
          <button type="button" title="Next view" aria-label="Next view" onClick={() => changeView(1)}><ArrowRight /></button>
        </div>
      </div>
    </section>
  );
}
