import React from 'react';

/**
 * Triggers a Smooth-inspired radial light ripple from the exact click coordinate,
 * clipped cleanly inside the clicked button or surface.
 */
export function triggerRipple(event: React.MouseEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.9;
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;

  const span = document.createElement('span');
  span.className = 'smooth-ripple-dot';
  span.style.width = `${size}px`;
  span.style.height = `${size}px`;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;

  if (getComputedStyle(el).position === 'static') {
    el.style.position = 'relative';
  }
  const prevOverflow = el.style.overflow;
  el.style.overflow = 'hidden';

  el.appendChild(span);
  window.setTimeout(() => {
    span.remove();
    if (!el.querySelector('.smooth-ripple-dot')) {
      el.style.overflow = prevOverflow;
    }
  }, 520);
}
