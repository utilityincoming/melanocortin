const picker = document.querySelector<HTMLLabelElement>('.theme-picker')!;
const select = picker.querySelector('select')!;
select.value = document.documentElement.dataset.theme || 'system';
picker.hidden = false;
select.addEventListener('change', () => {
  if (select.value === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = select.value;
  try { localStorage.setItem('reading-theme', select.value); } catch {}
});

export {};
