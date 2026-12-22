for (const figure of document.querySelectorAll('[data-scaffolds]')) {
  const presets = figure.querySelectorAll<HTMLButtonElement>('[data-preset]');
  const profiles = figure.querySelectorAll<HTMLElement>('[data-profile]');
  for (const preset of presets) {
    preset.addEventListener('click', () => {
      for (const button of presets) button.setAttribute('aria-pressed', String(button === preset));
      for (const profile of profiles) profile.hidden = profile.dataset.profile !== preset.dataset.preset;
    });
  }
}

export {};
