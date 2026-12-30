const buttons = document.querySelectorAll('[data-copy]');

for (const button of buttons) {
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.value);
    } catch {
      code.focus();
      code.select();
      document.execCommand('copy');
    }
    for (const other of buttons) other.textContent = other === button ? 'Copied' : 'Copy code';
  });
}
