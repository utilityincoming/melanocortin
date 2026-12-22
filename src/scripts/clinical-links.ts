import { track } from '@vercel/analytics';

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[data-clinical-link]');
  if (!link || event.defaultPrevented) return;

  const destination = new URL(link.href);
  track('Clinical guide onward click', {
    source: window.location.pathname.replace(/\/$/, ''),
    destination: destination.pathname + destination.hash,
    kind: link.dataset.clinicalLink ?? 'guide',
  });
});
