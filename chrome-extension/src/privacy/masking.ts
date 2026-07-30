const PASSWORD_SELECTOR = 'input[type="password"], input[autocomplete*="password" i]';
const OTP_SELECTOR =
  'input[autocomplete="one-time-code"], input[inputmode="numeric"][maxlength="6"], input[inputmode="numeric"][maxlength="8"]';
const PAYMENT_SELECTOR =
  'input[autocomplete^="cc-"], input[name*="card" i], input[name*="cvv" i], input[name*="cvc" i]';

/**
 * Applies ephemeral CSS masking overlays for sensitive fields before screenshot capture.
 * Returns a disposer that removes overlays.
 */
export function applySensitiveFieldMasks(root: ParentNode = document): () => void {
  const style = document.createElement('style');
  style.setAttribute('data-visual-agent-mask', 'true');
  style.textContent = `
    ${PASSWORD_SELECTOR},
    ${OTP_SELECTOR},
    ${PAYMENT_SELECTOR} {
      -webkit-text-security: disc !important;
      color: transparent !important;
      text-shadow: none !important;
      caret-color: transparent !important;
    }
  `;
  const host = root instanceof Document ? root.documentElement : (root as Element);
  host.appendChild(style);
  return () => {
    style.remove();
  };
}

/**
 * Returns true when the active element looks like a sensitive input.
 */
export function isSensitiveActiveElement(el: Element | null = document.activeElement): boolean {
  if (!(el instanceof HTMLInputElement)) {
    return false;
  }
  if (el.type === 'password') {
    return true;
  }
  const ac = (el.autocomplete || '').toLowerCase();
  if (ac.includes('password') || ac === 'one-time-code' || ac.startsWith('cc-')) {
    return true;
  }
  const name = (el.name || '').toLowerCase();
  return ['card', 'cvv', 'cvc', 'otp', 'password'].some((token) => name.includes(token));
}
