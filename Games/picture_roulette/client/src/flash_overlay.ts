import { t } from "./i18n";
import type { Language } from "./types";

export const MIN_FLASH_SECONDS = 1;
export const MAX_FLASH_SECONDS = 10;

interface NavigatorKeyboardLock {
  lock?: (keyCodes?: string[]) => Promise<void>;
  unlock?: () => void;
}

export function clampDurationSec(raw: number): number {
  if (!Number.isFinite(raw)) return 5;
  return Math.max(MIN_FLASH_SECONDS, Math.min(MAX_FLASH_SECONDS, Math.round(raw)));
}

export class PunishmentFlashOverlay {
  private readonly root: HTMLDivElement;
  private readonly imgEl: HTMLImageElement;
  private readonly badgeEl: HTMLDivElement;
  private readonly subEl: HTMLDivElement;
  private readonly barFillEl: HTMLDivElement;

  private active = false;
  private rafId: number | null = null;
  private failSafeTimer: number | null = null;
  private enteredFullscreen = false;
  private lastTriggeredKey = "";

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "punishment-overlay hidden";
    this.root.innerHTML = `
      <img class="punishment-img" alt="Punishment Picture" draggable="false" />
      <div class="punishment-hud">
        <div class="punishment-badge"></div>
        <div class="punishment-sub"></div>
      </div>
      <div class="punishment-bar"><div class="punishment-bar-fill"></div></div>
    `;
    parent.appendChild(this.root);

    this.imgEl = this.root.querySelector<HTMLImageElement>(".punishment-img")!;
    this.badgeEl = this.root.querySelector<HTMLDivElement>(".punishment-badge")!;
    this.subEl = this.root.querySelector<HTMLDivElement>(".punishment-sub")!;
    this.barFillEl = this.root.querySelector<HTMLDivElement>(".punishment-bar-fill")!;

    this.root.addEventListener("contextmenu", (e) => {
      if (this.active) e.preventDefault();
    });
    this.root.addEventListener("dragstart", (e) => {
      if (this.active) e.preventDefault();
    });
  }

  isActive(): boolean {
    return this.active;
  }

  triggerOnce(key: string, imageUrl: string, durationSec: number, lang: Language): boolean {
    if (this.lastTriggeredKey === key) return false;
    this.lastTriggeredKey = key;
    this.trigger(imageUrl, durationSec, lang);
    return true;
  }

  trigger(imageUrl: string, durationSec: number, lang: Language): void {
    this.stop();
    const clampedSec = clampDurationSec(durationSec);
    const totalMs = clampedSec * 1000;
    const startMs = performance.now();
    const endMs = startMs + totalMs;

    this.active = true;
    this.imgEl.src = imageUrl;
    this.subEl.textContent = t(lang, "lockedOverlaySub");
    this.root.classList.remove("hidden");

    this.tryEnterFullscreenAndLockKeys();

    const step = (): void => {
      if (!this.active) return;
      const now = performance.now();
      const remainingMs = Math.max(0, endMs - now);
      const remainingSec = (remainingMs / 1000).toFixed(1);
      const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

      this.badgeEl.textContent = t(lang, "lockedOverlayBadge", { sec: remainingSec });
      this.barFillEl.style.width = `${pct}%`;

      if (remainingMs <= 0) {
        this.stop();
        return;
      }
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
    this.failSafeTimer = window.setTimeout(() => this.stop(), totalMs + 250);
  }

  stop(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.failSafeTimer !== null) {
      window.clearTimeout(this.failSafeTimer);
      this.failSafeTimer = null;
    }
    this.root.classList.add("hidden");

    const kb = (navigator as unknown as { keyboard?: NavigatorKeyboardLock }).keyboard;
    try {
      kb?.unlock?.();
    } catch {
      // Ignore
    }
    if (this.enteredFullscreen && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    this.enteredFullscreen = false;
  }

  destroy(): void {
    this.stop();
    this.root.remove();
  }

  private tryEnterFullscreenAndLockKeys(): void {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement
        .requestFullscreen()
        .then(() => {
          this.enteredFullscreen = true;
          const kb = (navigator as unknown as { keyboard?: NavigatorKeyboardLock }).keyboard;
          return kb?.lock?.(["Escape", "Tab", "AltLeft", "AltRight", "F4"]);
        })
        .catch(() => {
          this.enteredFullscreen = false;
        });
    }
  }
}
