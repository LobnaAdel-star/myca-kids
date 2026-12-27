"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { relayDrawnSide, sendToRelay, type RelayLauncherConfig } from "@/lib/relay/identity";
import { whatsappSourceText, withWhatsappText } from "@/lib/landing/whatsappSource";

/** Share of the page a visitor has to scroll before the button appears. */
const REVEAL_AFTER = 0.3;

/**
 * Bootcamp landings lay the floats out like the static bootcamp pages: WhatsApp in the
 * bottom-right corner 20px from the edges (44px on phones, 56px from sm up), shown from the
 * first screen, and the assistant launcher in the bottom-left corner on the same baseline
 * (see useRelayOnLeft).
 */
const BOOTCAMP_PREFIX = "/bootcamps/";

const RELAY_ORIGIN = "https://api.agentic-bot.tech";

/**
 * Puts the assistant launcher in the bottom-left corner without it ever showing on the right.
 * The widget's frame tells the page about itself with postMessage: `ready`, then a `config`
 * carrying launcher.position and dir every time it (re)draws. On `ready` (and at once if the
 * widget is already up) the page asks for `position: right`, which these Arabic pages mirror
 * to the left, so the first draw is already on the left. Each `config` is checked with the
 * widget's own rule; one that still lands on the right gets the other value. globals.css keeps
 * the launcher transparent until a config puts it on the left (html[data-relay-placed]), with
 * a time limit so it can never stay hidden. Leaving the route gives the widget its own
 * appearance back.
 */
function useRelayOnLeft(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    let asked = false;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    const placed = () => {
      clearTimeout(fallback);
      root.dataset.relayPlaced = "";
    };
    const ask = (position: "right" | "left") => {
      asked = true;
      sendToRelay("setAppearance", { position });
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== RELAY_ORIGIN) return;
      const data = event.data as { source?: unknown; type?: unknown; config?: RelayLauncherConfig } | null;
      if (!data || data.source !== "relay-frame") return;
      if (data.type === "ready") {
        ask("right");
        // Never leave the launcher hidden if the widget does not answer as expected.
        fallback ??= setTimeout(placed, 4000);
        return;
      }
      if (data.type !== "config" || !data.config) return;
      const side = relayDrawnSide(data.config);
      if (side === "left") placed();
      else if (side === "right") ask(data.config.launcher?.position === "right" ? "left" : "right");
    };
    window.addEventListener("message", onMessage);
    // Client-side navigation can land here with the widget already running.
    if (window.Relay?.loaded) {
      ask("right");
      fallback = setTimeout(placed, 4000);
    }
    root.dataset.bootcampFloats = "";
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(fallback);
      delete root.dataset.bootcampFloats;
      delete root.dataset.relayPlaced;
      if (asked) sendToRelay("setAppearance", {});
    };
  }, [enabled]);
}

/**
 * The site's assistant launcher is a third-party element with a closed shadow root,
 * so nothing inside it can be reached. It does position itself from its own
 * --x / --y / --size variables, which can be read and which give us its box.
 * While an in-page WhatsApp button would sit under the launcher we fade the
 * launcher out and back, the same courtesy the float gives.
 */
function useLauncherYield() {
  useEffect(() => {
    if (document.querySelectorAll("[data-float-yield]").length === 0) return;
    let host: HTMLElement | null = null;
    let faded = false;
    let frame = 0;

    const read = (el: HTMLElement, name: string, fallback: number) => {
      const value = parseFloat(getComputedStyle(el).getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    const launcherBox = (el: HTMLElement) => {
      const size = read(el, "--size", 56);
      const offsetX = read(el, "--x", 20);
      const offsetY = read(el, "--y", 20);
      // The labelled launcher is wider than --size; 220px covers the label and the
      // widget keeps its right edge at --x from the viewport edge.
      const width = Math.min(220, window.innerWidth - offsetX);
      return {
        left: window.innerWidth - offsetX - width,
        right: window.innerWidth - offsetX,
        top: window.innerHeight - offsetY - size,
        bottom: window.innerHeight - offsetY,
      };
    };
    const overlaps = (a: DOMRect, b: ReturnType<typeof launcherBox>) =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    const fade = (next: boolean) => {
      if (!host || next === faded) return;
      faded = next;
      if (next) {
        host.style.setProperty("transition", "opacity 180ms ease");
        host.style.setProperty("opacity", "0");
        host.style.setProperty("pointer-events", "none");
      } else {
        host.style.removeProperty("opacity");
        host.style.removeProperty("pointer-events");
        host.style.removeProperty("transition");
      }
    };

    // The widget has no open/closed API, and its chat window is painted by the same
    // element we would fade. A column of probes above the launcher hits the element
    // only while a window (or a nudge bubble) is drawn there, so a hit means hands off.
    const windowOpen = (box: ReturnType<typeof launcherBox>) => {
      const x = (box.left + box.right) / 2;
      for (const rise of [60, 140, 240, 360]) {
        const y = box.top - rise;
        if (y < 0) break;
        if (document.elementFromPoint(x, y) === host) return true;
      }
      return false;
    };

    const measure = () => {
      frame = 0;
      host = host ?? document.querySelector<HTMLElement>("relay-widget");
      if (!host) return;
      const box = launcherBox(host);
      const hit = Array.from(document.querySelectorAll("[data-float-yield]")).some((marker) =>
        overlaps(marker.getBoundingClientRect(), box),
      );
      if (!hit || windowOpen(box)) {
        fade(false);
        return;
      }
      if (faded) return;
      // Only step in when the launcher itself is what is on screen.
      const onTop = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
      if (onTop !== host) return;
      fade(true);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };

    schedule();
    // The widget loads async and may not be in the DOM yet.
    const watcher = new MutationObserver(() => {
      if (document.querySelector("relay-widget")) {
        watcher.disconnect();
        schedule();
      }
    });
    watcher.observe(document.body, { childList: true });
    // The widget opens and closes without telling the page, so a slow tick keeps the
    // launcher in step when nothing else moves.
    const ticker = window.setInterval(schedule, 1000);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      watcher.disconnect();
      window.clearInterval(ticker);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      fade(false);
    };
  }, []);
}

/**
 * Every wa.me link on the page opens the chat with a message naming the page it came from. The
 * message is written at the moment of the click, from the page's current title and path, since the
 * float stays mounted across client navigations; the link's own address is kept in data-wa-base.
 */
function useWhatsappSourceText() {
  useEffect(() => {
    const stamp = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href*="wa.me/"]');
      if (!link) return;
      const base = link.dataset.waBase ?? link.href;
      const href = withWhatsappText(base, whatsappSourceText(document.title, window.location.pathname));
      if (href === base) return;
      link.dataset.waBase = base;
      link.href = href;
    };
    document.addEventListener("click", stamp, true);
    document.addEventListener("auxclick", stamp, true);
    return () => {
      document.removeEventListener("click", stamp, true);
      document.removeEventListener("auxclick", stamp, true);
    };
  }, []);
}

export function WhatsappButton({ number, revealOnScroll = false }: { number: string; revealOnScroll?: boolean }) {
  const pathname = usePathname() ?? "";
  const bootcamp = pathname.startsWith(BOOTCAMP_PREFIX);
  // Bootcamp landings show the float from the first screen, like the static bootcamp pages.
  const gated = revealOnScroll && !bootcamp;
  const [scrolledPast, setScrolledPast] = useState(false);
  const revealed = !gated || scrolledPast;
  // Set while an in-page WhatsApp button (the register card's own) is on screen,
  // so the float steps aside instead of covering it.
  const [yielded, setYielded] = useState(false);
  const floatRef = useRef<HTMLAnchorElement | null>(null);
  useLauncherYield();
  useRelayOnLeft(bootcamp);
  useWhatsappSourceText();

  useEffect(() => {
    if (!gated) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
      // One-way latch: once someone is 30% down the page the button stays, so it
      // never flickers in and out when they scroll back up.
      if (progress >= REVEAL_AFTER) setScrolledPast(true);
    };
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [gated]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    let observer: IntersectionObserver | null = null;
    const onScreen = new Set<Element>();
    let frame = 0;

    // Step aside only when the float's own box actually overlaps the in-page
    // button. On a wide screen they sit in different columns, so the float stays.
    const overlaps = () => {
      const self = floatRef.current;
      if (!self || onScreen.size === 0) return false;
      const a = self.getBoundingClientRect();
      for (const target of onScreen) {
        const b = target.getBoundingClientRect();
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) return true;
      }
      return false;
    };
    const evaluate = () => {
      frame = 0;
      setYielded(overlaps());
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(evaluate);
    };
    const connect = () => {
      const targets = Array.from(document.querySelectorAll("[data-float-yield]"));
      if (targets.length === 0) return;
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        schedule();
      });
      targets.forEach((target) => observer?.observe(target));
    };
    // One frame of grace so the page's own markup is in the DOM.
    const start = requestAnimationFrame(connect);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(start);
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      onScreen.clear();
    };
  }, [pathname]);

  const shown = revealed && !yielded;

  return (
    <a
      ref={floatRef}
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      data-float={bootcamp ? "bootcamp" : undefined}
      aria-hidden={shown ? undefined : true}
      tabIndex={shown ? undefined : -1}
      className={`group fixed ${bootcamp ? "bottom-5 right-5 size-11 sm:size-14" : "bottom-20 right-5 size-14 sm:bottom-6 sm:right-6"} z-[var(--z-float)] flex items-center justify-center rounded-full bg-[var(--whatsapp)] text-white shadow-lg motion-safe:transition motion-safe:duration-300 motion-safe:hover:scale-110 motion-safe:focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        shown ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={bootcamp ? "size-5 sm:size-7" : "size-7"}>
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.89 3.515" />
      </svg>
      <span
        aria-hidden
        className="pointer-events-none invisible absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-foreground px-3 py-2 text-sm leading-tight text-background opacity-0 shadow-lg motion-safe:transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 sm:block"
      >
        <span className="block font-semibold">👋 مرحباً!</span>
        <span className="block">تواصل معنا الآن</span>
      </span>
    </a>
  );
}
