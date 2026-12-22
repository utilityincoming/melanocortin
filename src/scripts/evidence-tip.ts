// The accessible name also carries the explanation without scripting.
const tip = document.getElementById('grade-tip')!;
let active: HTMLElement | undefined;
function close() {
  active = undefined;
  tip.hidden = true;
}
function show(event: Event) {
  const badge = (event.target as Element).closest<HTMLElement>('.evidence-grade');
  if (!badge || badge === active) return;
  active = badge;
  tip.textContent = badge.dataset.tip!;
  tip.hidden = false;
  const box = badge.getBoundingClientRect();
  const { width, height } = tip.getBoundingClientRect();
  tip.style.left = Math.max(4, Math.min(box.left, innerWidth - width - 8)) + 'px';
  tip.style.top = (box.top > height + 8 ? box.top - height : box.bottom) + 'px';
}
document.addEventListener('focusin', show);
document.addEventListener('pointerover', show);
document.addEventListener('focusout', close);
document.addEventListener('pointerout', event => {
  if (active && event.relatedTarget !== tip && event.relatedTarget !== active) close();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
document.addEventListener('scroll', close, true);

export {};
