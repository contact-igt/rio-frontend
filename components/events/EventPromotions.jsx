"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { EVENTS } from "@/data/events";
import { getPromotedEvents, pickAutoPopupEvent, popupSettings } from "@/lib/events.mjs";
import EventTicker from "./EventTicker";
import EventModal from "./EventModal";

const TICK_MS = 60_000; // re-evaluates schedules so an expired event disappears without a reload

/**
 * Single mount point (root layout): the ticker above every page header + the one shared pop-up.
 * One modal instance means pop-ups can never overlap. The ticker can always (re)open it manually on any route.
 */
export default function EventPromotions({ reserveTicker = false }) {
  const pathname = usePathname();
  const [now, setNow] = useState(null);
  const [openId, setOpenId] = useState(null);
  const autoTimer = useRef(null);
  const openRef = useRef(null);
  openRef.current = openId;

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  // Leaving or entering a page always starts from a closed modal (a pop-up never follows the visitor to another route).
  useEffect(() => { setOpenId(null); }, [pathname]);

  // Automatic pop-up: one timer per homepage visit (fresh load, refresh, or internal navigation to "/").
  // Deps are only [isHome, ready], so closing the modal or the minute tick never re-arms it; leaving "/" cancels it.
  const isHome = pathname === "/";
  const ready = now !== null;
  useEffect(() => {
    if (!isHome || !ready) return undefined;
    const candidate = pickAutoPopupEvent(EVENTS, Date.now());
    if (!candidate) return undefined;
    const timer = setTimeout(() => {
      autoTimer.current = null;
      const fresh = pickAutoPopupEvent(EVENTS, Date.now()); // schedule re-checked at the moment of opening
      if (fresh && !openRef.current) setOpenId(fresh.id);
    }, popupSettings(candidate).delayMs);
    autoTimer.current = timer;
    return () => { clearTimeout(timer); if (autoTimer.current === timer) autoTimer.current = null; };
  }, [isHome, ready]);

  const open = useCallback((id) => {
    clearTimeout(autoTimer.current); // a manual open replaces the pending automatic one
    autoTimer.current = null;
    setOpenId(id);
  }, []);
  const close = useCallback(() => setOpenId(null), []);

  const tickerEvents = now === null ? [] : getPromotedEvents(EVENTS, now, "ticker");
  const modalEvent = openId && now !== null ? getPromotedEvents(EVENTS, now, "popup").find((e) => e.id === openId) ?? null : null;

  return (
    <div className="rio" style={{ display: "contents" }}>
      <EventTicker events={tickerEvents} ready={ready} reserve={reserveTicker} onOpen={open} />
      {modalEvent ? <EventModal event={modalEvent} now={now} onClose={close} /> : null}
    </div>
  );
}
