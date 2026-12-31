export const $ = (selector) => document.querySelector(selector);

export function setPressed(selector, pressed, text) {
  const button = $(selector);
  if (text != null) button.textContent = text;
  button.setAttribute("aria-pressed", String(pressed));
}
