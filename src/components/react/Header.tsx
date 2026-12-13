import { ArrowUpRight, LockKeyhole, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "../../styles/navigation.css";

const links = [
  ["/", "Home"],
  ["/services", "Services"],
  ["/about", "About"],
  ["/resources", "Resources"],
  ["/contact", "Contact"],
];

export default function Header({ currentPath, onePage = false }: { currentPath: string; onePage?: boolean }) {
  const [active, setActive] = useState("home");
  const path = currentPath.replace(/\/$/, "") || "/";
  const home = path === "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!home) return;
    const sections = onePage ? Array.from(document.querySelectorAll<HTMLElement>("main section[id]")) : [];
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
      const current = sections.find(section => section.getBoundingClientRect().bottom > innerHeight * .45);
      if (current) setActive(current.id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home, onePage]);

  return (
    <header
      className={`site-header ${home ? "over-valley" : ""} ${open || scrolled ? "solid" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="site-bar">
        <a className="campbell-brand" href={onePage ? "#home" : "/"} aria-label="Campbell Tax Services PC home">
          Campbell Tax Services PC
          <span className="brand-underline" aria-hidden="true" />
        </a>
        <button
          type="button"
          ref={menuButton}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-controls="site-navigation"
          aria-expanded={open}
          className="nav-toggle"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="site-navigation" aria-label="Main" className={open ? "is-open" : ""}>
          <div className="site-links">
            {links.map(([href, label]) => {
              const section = label.toLowerCase();
              const current = onePage ? active === section : path === href;
              return (
                <a key={href} href={onePage ? "#" + section : href}
                  onClick={() => setOpen(false)}
                  aria-current={current ? (onePage ? "location" : "page") : undefined}>
                  {label}
                </a>
              );
            })}
          </div>
          <div className="site-actions">
            <a href="/portal" aria-current={path === "/portal" ? "page" : undefined}>
              <LockKeyhole size={16} strokeWidth={1.65} /> Client Portal
            </a>
            <a className="meeting-link" href="https://calendar.app.google/xuwAdBrmyG5rk46x6" target="_blank" rel="noopener noreferrer">
              Schedule a Meeting <ArrowUpRight size={18} strokeWidth={1.75} />
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
