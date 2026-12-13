import { createPortal } from "react-dom";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
/** @import { ReactNode } from "react" */

/**
 * @typedef {object} TooltipState
 * @property {boolean} visible
 * @property {ReactNode} content
 * @property {DOMRect | null} targetRect
 * @property {boolean} isExiting
 */

export const TooltipManager = {
  // Phase 1: Grace period before closing starts (allows moving mouse to tooltip)
  HIDE_DELAY_MS: 150,
  // Phase 2: Duration of the fade-out animation (Must match CSS)
  ANIMATION_MS: 150,

  /** @type {TooltipState} */
  state: {
    visible: false,
    content: null,
    targetRect: null,
    isExiting: false, // Tracks if we are currently animating out
  },
  /** @type {((state: TooltipState) => void)[]} */
  listeners: [],

  /** @type {Timer | null} */
  timer: null, // Timer for the HIDE_DELAY
  /** @type {Timer | null} */
  exitTimer: null, // Timer for the ANIMATION

  /** @param {(state: TooltipState) => void} listener */
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  },

  notify() {
    this.listeners.forEach((l) => l(this.state));
  },

  /**
   * @param {ReactNode} content
   * @param {DOMRect} targetRect
   */
  show(content, targetRect) {
    // Cancel any pending hide or exit timers
    this.cancelHide();

    this.state = {
      visible: true,
      isExiting: false, // Ensure we aren't fading out
      content,
      targetRect,
    };
    this.notify();
  },

  startHide() {
    // Prevent stacking timers
    if (this.timer) {
      clearTimeout(this.timer);
    }

    // 1. Wait the Buffer Time
    this.timer = setTimeout(() => {
      // 2. Start Exiting (Trigger CSS Animation)
      this.state = { ...this.state, isExiting: true };
      this.notify();

      // 3. Wait for Animation to finish, then unmount
      this.exitTimer = setTimeout(() => {
        this.state = { ...this.state, visible: false, isExiting: false };
        this.notify();
        this.exitTimer = null;
      }, this.ANIMATION_MS);

      this.timer = null;
    }, this.HIDE_DELAY_MS);
  },

  cancelHide() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.exitTimer) {
      clearTimeout(this.exitTimer);
      this.exitTimer = null;
    }
    // If we catch it while exiting, snap back to fully visible
    if (this.state.isExiting) {
      this.state = { ...this.state, isExiting: false };
      this.notify();
    }
  },
};

export function GlobalTooltip() {
  const [state, setState] = useState(TooltipManager.state);

  // Default to hidden so it measures before showing
  const [layout, setLayout] = useState({
    top: 0,
    left: 0,
    transform: "",
    opacity: 0,
    placement: "left",
    arrowOffset: 0,
  });

  const tooltipRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    return TooltipManager.subscribe(setState);
  }, []);

  // Perform measurement and positioning whenever content or target changes
  useLayoutEffect(() => {
    if (!state.visible || !state.targetRect || !tooltipRef.current) {
      return;
    }

    const target = state.targetRect;
    const tooltip = tooltipRef.current.getBoundingClientRect();

    // Use Actual Dimensions from the DOM
    const actualWidth = tooltip.width;
    const actualHeight = tooltip.height;

    const GAP = 10;
    // oxlint-disable-next-line no-unused-vars
    const VIEWPORT_WIDTH = window.innerWidth;
    const VIEWPORT_HEIGHT = window.innerHeight;

    let leftPos = 0;
    let topPos = target.top;
    let placement = "left";
    let transform = "";

    // --- Horizontal Logic ---
    // Try Left first
    if (target.left - GAP - actualWidth > 0) {
      leftPos = target.left - GAP;
      placement = "left";
      transform = "translateX(-100%)";
    }
    // Fallback to Right
    else {
      leftPos = target.right + GAP;
      placement = "right";
      transform = "none";
    }

    // --- Vertical Logic ---
    const targetCenterY = target.top + target.height / 2;
    topPos = target.top;

    const bottomPadding = 20;
    if (topPos + actualHeight > VIEWPORT_HEIGHT - bottomPadding) {
      const overflow = topPos + actualHeight - (VIEWPORT_HEIGHT - bottomPadding);
      topPos -= overflow;
    }

    if (topPos < 10) {
      topPos = 10;
    }

    // --- Arrow Logic ---
    let arrowOffset = targetCenterY - topPos;
    const maxArrow = actualHeight - 12;
    const minArrow = 12;

    if (arrowOffset < minArrow) {
      arrowOffset = minArrow;
    }
    if (arrowOffset > maxArrow) {
      arrowOffset = maxArrow;
    }

    setLayout({
      top: topPos,
      left: leftPos,
      transform,
      placement,
      arrowOffset,
      opacity: 1,
    });
  }, [state.visible, state.content, state.targetRect]);

  if (!state.visible || !state.content) {
    return null;
  }

  return createPortal(
    <div
      id="global-tooltip-container"
      onMouseEnter={() => TooltipManager.cancelHide()}
      onMouseLeave={() => TooltipManager.startHide()}
      ref={tooltipRef}
      style={{
        top: layout.top,
        left: layout.left,
        transform: layout.transform,
        opacity: layout.opacity,
        pointerEvents: "auto",
      }}
    >
      <div
        className={`tooltip-arrow ${layout.placement}`}
        style={{ top: layout.arrowOffset + "px" }}
      ></div>
      <div className={`tooltip-content ${state.isExiting ? "exiting" : ""}`}>{state.content}</div>
    </div>,
    document.body,
  );
}
