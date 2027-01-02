const COPIED_MESSAGE = 'Email copied';

export function initCopyEmail(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-copy-email]');
  const status = document.querySelector<HTMLElement>('[data-copy-email-status]');

  if (!button || !status) {
    return;
  }

  button.addEventListener('click', async () => {
    const value = button.dataset.copyEmail;

    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      status.textContent = COPIED_MESSAGE;
    } catch {
      status.textContent = '';
    }
  });
}
