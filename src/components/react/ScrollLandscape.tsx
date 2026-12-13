import { useEffect, useRef, type RefObject } from "react";

export const sections = [
  { id: "home", name: "Creekside", still: "creek", asset: "creek-october", volume: 0.56 },
  { id: "services", name: "Rapids", still: "rapids", asset: "rapids-october", volume: 0.44 },
  { id: "about", name: "River Bend", still: "bend", volume: 0.34 },
  { id: "resources", name: "Canopy", still: "canopy", volume: 0.24 },
  { id: "contact", name: "Ridgeline", still: "ridge", volume: 0.16 },
];

interface Props {
  index: number;
  onChange: (index: number) => void;
  video: RefObject<HTMLVideoElement | null>;
  onError: () => void;
}

export default function ScrollLandscape({ index, onChange, video, onError }: Props) {
  const stack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stops = sections.map(({ id }) => document.getElementById(id)!);
    const frames = stack.current!.querySelectorAll<HTMLElement>(".valley-frame");
    let pending = 0;
    function paint() {
      pending = 0;
      const height = window.innerHeight;
      const tops = stops.map(stop => stop.getBoundingClientRect().top);
      // Use the same reading line as the navigation. A long, expanded panel
      // keeps its own view until the following section actually arrives.
      const active = tops.findLastIndex(top => top <= height * 0.45);
      onChange(Math.max(0, active));
      frames.forEach((frame, i) => {
        // Use the full image at rest. Add only enough overscan for the lift.
        const distance = Math.max(-1, Math.min(1, tops[i] / height));
        frame.style.setProperty("--lift", (distance * 4).toFixed(3) + "%");
        frame.style.setProperty("--scale", (1 + Math.abs(distance) * 0.081).toFixed(5));
      });
    }
    function schedule() {
      if (!pending) pending = requestAnimationFrame(paint);
    }
    const observer = new ResizeObserver(schedule);
    stops.forEach(stop => observer.observe(stop));
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(pending);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [onChange]);

  return (
    <div ref={stack} className="valley-landscape" data-view={sections[index].still} aria-hidden="true">
      {sections.map(({ still, asset = still }, i) => (
        <div key={still} className="valley-frame" data-revealed={i <= index}>
          <img
            src={`/videos/valley/${asset}-hd.webp`}
            alt=""
            data-scene={still}
            fetchPriority={i === 0 ? "high" : "low"}
          />
          {i === 0 && (
            <div className="water-frame">
              <video
                ref={video}
                data-scene="water"
                muted playsInline loop preload="none"
                onPlaying={({ currentTarget }) => currentTarget.classList.add("playing")}
                onError={onError}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
