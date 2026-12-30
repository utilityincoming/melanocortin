const picker = document.querySelector<HTMLFieldSetElement>('.theme-picker')!;
const theme = document.documentElement.dataset.theme || 'system';
for (const option of picker.querySelectorAll<HTMLInputElement>('input')) {
  option.checked = option.value === theme;
  option.addEventListener('change', () => {
    if (option.value === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = option.value;
    try { localStorage.setItem('reading-theme', option.value); } catch {}
  });
}
picker.hidden = false;

export {};
