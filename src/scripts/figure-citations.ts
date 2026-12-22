for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-citation]')) {
  button.hidden = false;
  const figure = button.closest('figcaption')!;
  const status = figure.querySelector('[role="status"]')!;
  const text = figure.querySelector('textarea')!;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copyCitation ?? '');
      text.hidden = true;
      button.textContent = 'Citation copied';
      status.textContent = 'Figure citation copied to clipboard.';
    } catch {
      text.hidden = false;
      text.focus();
      text.select();
      status.textContent = 'Citation selected. Use your device’s copy command.';
    }
  });
}

export {};
