// `client:interact`: hydrate an island on the reader's first interaction with it
// instead of when it scrolls into view. The server-rendered markup is
// pixel-identical to the hydrated result, so nothing changes visually: React
// and the component chunk are only downloaded once someone reaches for a
// control. Hover and focus usually arrive before a click, so most clicks land
// on a live island.
//
// Anything that lands while hydration is still in flight is not lost: clicks,
// key presses and range-input changes are held and replayed on the same
// element once React owns it, and a hover or focus that is still in place is
// announced again so hover/focus readouts appear.
import type { ClientDirective } from 'astro';

type Pending =
  | { kind: 'click'; el: Element }
  | { kind: 'key'; el: HTMLElement; init: KeyboardEventInit }
  | { kind: 'input'; el: HTMLInputElement; value: string };

const TRIGGERS = ['pointerover', 'pointerdown', 'touchstart', 'focusin', 'keydown'] as const;
const HELD = ['click', 'keydown', 'input'] as const;

// React stamps hydrated DOM nodes with an own `__reactProps$<id>` key. Only a
// readiness probe: if it ever changes, replay falls back after a short wait.
const live = (el: Element) => Object.keys(el).some((k) => k.startsWith('__reactProps'));

const directive: ClientDirective = (load, options, island) => {
  let started = false;
  let done = false;
  let lastHover: Element | null = null;
  let touch = false;
  const pending: Pending[] = [];

  const hold = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (done || !target || live(target)) return;
    if (event.type === 'click') {
      // Links keep their native navigation.
      if (!target.closest('a[href]')) pending.push({ kind: 'click', el: target });
    } else if (event.type === 'input' && target instanceof HTMLInputElement) {
      const last = pending.findLast((p) => p.kind === 'input' && p.el === target);
      if (last && last.kind === 'input') last.value = target.value;
      else pending.push({ kind: 'input', el: target, value: target.value });
    } else if (event.type === 'keydown') {
      const e = event as KeyboardEvent;
      // Enter/Space on a button already arrive as a click, and range inputs
      // already arrive as input events.
      const activates = (e.key === 'Enter' || e.key === ' ') && target.closest('button');
      if (!activates && !(target instanceof HTMLInputElement)) {
        pending.push({
          kind: 'key',
          el: target,
          init: { key: e.key, code: e.code, shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, bubbles: true, cancelable: true },
        });
      }
    }
  };

  const ready = async (el: Element) => {
    for (let i = 0; i < 120 && !live(el); i++) await new Promise((r) => requestAnimationFrame(r));
  };

  const start = async (event?: Event) => {
    if (event?.type === 'pointerover') {
      lastHover = event.target as Element;
      touch = (event as PointerEvent).pointerType === 'touch';
    }
    if (started) return;
    started = true;
    clearTimeout(timer);
    io?.disconnect();
    for (const type of TRIGGERS) island.removeEventListener(type, start, true);
    try {
      const hydrate = await load();
      await hydrate();
    } catch {
      /* handled below */
    }
    // Astro reports a failed download (after its own one retry) by logging it
    // and leaving `ssr` in place rather than by throwing. That must not leave
    // the island inert for the rest of the visit: the next interaction tries
    // again, and Astro's retry import uses a fresh URL.
    if (island.hasAttribute('ssr')) {
      started = false;
      pending.length = 0;
      for (const type of TRIGGERS) island.addEventListener(type, start, { capture: true, passive: true });
      return;
    }
    const first = island.firstElementChild;
    if (first) await ready(first);

    if (lastHover && !touch && lastHover.matches(':hover')) {
      lastHover.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    }
    const focused = document.activeElement;
    if (focused && island.contains(focused)) focused.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    for (const p of pending.splice(0)) {
      await ready(p.el);
      if (p.kind === 'click') p.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      else if (p.kind === 'key') p.el.dispatchEvent(new KeyboardEvent('keydown', p.init));
      else {
        // React compares against the value it last saw. Hand it the rendered
        // value through the element's own setter (which React watches), then
        // set the reader's value natively so the input event is a change.
        p.el.value = p.el.defaultValue;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(p.el, p.value);
        p.el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    done = true;
    for (const type of HELD) island.removeEventListener(type, hold, true);
  };

  // Optional dwell: hydrate once the island has stayed on screen for `dwell`
  // ms, so a reader who stops to look gets a live widget before reaching for
  // it, while scrolling past downloads nothing. "On screen" means half the
  // island, or half the viewport for islands taller than that.
  const dwell = typeof options.value === 'object' ? Number((options.value as { dwell?: number }).dwell) || 0 : 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let io: IntersectionObserver | undefined;
  if (dwell > 0) {
    const seen = new Set<Element>();
    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const half = Math.min(entry.boundingClientRect.height, innerHeight) / 2;
          if (entry.isIntersecting && entry.intersectionRect.height >= half) seen.add(entry.target);
          else seen.delete(entry.target);
        }
        clearTimeout(timer);
        if (seen.size) timer = setTimeout(() => start(), dwell);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    // astro-island is display: contents, so observe its children.
    for (const child of island.children) io.observe(child);
  }

  for (const type of HELD) island.addEventListener(type, hold, true);
  for (const type of TRIGGERS) island.addEventListener(type, start, { capture: true, passive: true });
};

export default directive;
