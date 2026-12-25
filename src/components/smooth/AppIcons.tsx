import React from 'react';
import { SmoothAppId } from '../../types/smooth';

export const SmoothLogoMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="8.5" height="8.5" rx="3" fill="var(--smooth-accent)" />
    <rect x="13" y="2.5" width="8.5" height="8.5" rx="4.25" fill="var(--smooth-accent)" opacity="0.82" />
    <rect x="2.5" y="13" width="8.5" height="8.5" rx="4.25" fill="var(--smooth-accent)" opacity="0.7" />
    <rect x="13" y="13" width="8.5" height="8.5" rx="3" fill="var(--smooth-accent)" />
  </svg>
);

export const SmoothAppIcon: React.FC<{ id: SmoothAppId | 'file'; className?: string }> = ({
  id,
  className = 'w-9 h-9',
}) => {
  switch (id) {
    case 'explorer':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path
            d="M4 11.5C4 9.57 5.57 8 7.5 8h8.1l3.1 3.4H32.5c1.93 0 3.5 1.57 3.5 3.5v13.6c0 1.93-1.57 3.5-3.5 3.5h-25C5.57 32 4 30.43 4 28.5v-17Z"
            fill="#F6C945"
          />
          <path
            d="M4 15.5h32v13c0 1.93-1.57 3.5-3.5 3.5h-25C5.57 32 4 30.43 4 28.5v-13Z"
            fill="#FBD865"
          />
          <rect x="13" y="23" width="14" height="5" rx="1.6" fill="#2D8CFF" />
          <path d="M13 23h14v1.8H13z" fill="#1B6FD8" opacity="0.45" />
        </svg>
      );

    case 'notepad':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="8" y="6" width="24" height="28" rx="4" fill="#3299CF" />
          <rect x="11" y="5" width="3" height="5" rx="1.5" fill="#175D87" />
          <rect x="18.5" y="5" width="3" height="5" rx="1.5" fill="#175D87" />
          <rect x="26" y="5" width="3" height="5" rx="1.5" fill="#175D87" />
          <rect x="12" y="14" width="16" height="2.4" rx="1.2" fill="#DDF3FC" />
          <rect x="12" y="20" width="16" height="2.4" rx="1.2" fill="#DDF3FC" />
          <rect x="12" y="26" width="10" height="2.4" rx="1.2" fill="#DDF3FC" />
        </svg>
      );

    case 'calculator':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="8" y="5" width="24" height="30" rx="4" fill="#5D6B7C" />
          <rect x="11.5" y="9" width="17" height="6.5" rx="2" fill="#DCE6EF" />
          <rect x="11.5" y="19" width="4.5" height="3.8" rx="1" fill="#E8EEF3" />
          <rect x="17.7" y="19" width="4.5" height="3.8" rx="1" fill="#E8EEF3" />
          <rect x="24" y="19" width="4.5" height="3.8" rx="1" fill="#E8EEF3" />
          <rect x="11.5" y="24.5" width="4.5" height="3.8" rx="1" fill="#E8EEF3" />
          <rect x="17.7" y="24.5" width="4.5" height="3.8" rx="1" fill="#E8EEF3" />
          <rect x="24" y="24.5" width="4.5" height="8" rx="1" fill="#3B82F6" />
          <rect x="11.5" y="29.5" width="10.7" height="3" rx="1" fill="#E8EEF3" />
        </svg>
      );

    case 'paint':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path
            d="M20 6C12 6 6 12.1 6 19.6 6 27.2 12.2 33 20 33c2.4 0 4-1.5 4-3.3 0-.8-.3-1.5-.8-2.1-.5-.6-.8-1.2-.8-1.9 0-1.6 1.3-2.9 3-2.9h2.8c3.2 0 5.8-2.4 5.8-5.7C34 10.6 27.7 6 20 6Z"
            fill="#60B5F5"
          />
          <circle cx="14.5" cy="14" r="2.6" fill="#EF4444" />
          <circle cx="21.5" cy="11.8" r="2.6" fill="#FACC15" />
          <circle cx="27.2" cy="16" r="2.5" fill="#22C55E" />
          <circle cx="12.5" cy="21" r="2.5" fill="#A855F7" />
        </svg>
      );

    case 'terminal':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="5" y="7" width="30" height="26" rx="4.5" fill="#2B2D33" />
          <rect x="5" y="7" width="30" height="7" rx="4" fill="#464952" />
          <path
            d="M12.5 20.2L17 23.6l-4.5 3.4"
            fill="none"
            stroke="#F4F5F7"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="20" y1="27" x2="27.5" y2="27" stroke="#E5E7EB" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'edge':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="edgeG1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1DB5E4" />
              <stop offset="100%" stopColor="#0C68C6" />
            </linearGradient>
            <linearGradient id="edgeG2" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3EE08F" />
              <stop offset="100%" stopColor="#1EAAD4" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="14" fill="url(#edgeG1)" />
          <path
            d="M6.6 18.2C9.2 10.6 17.5 6 25.4 7.8c6 1.4 9.2 6.8 8.2 11.4-.9 4-4.7 6.5-8.9 5.5-2.6-.6-4-2.8-3.6-4.7.3-1.4 1.6-2.4 3.4-2.1-1.3-3.5-5.6-5.2-9.5-3.4-3.7 1.7-5.6 5.6-4.9 9.7-2.2-1.8-3.6-3.8-3.5-6Z"
            fill="url(#edgeG2)"
          />
          <circle cx="21" cy="22.8" r="5.6" fill="#0B509E" opacity="0.22" />
        </svg>
      );

    case 'notes':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="6" width="28" height="28" rx="8" fill="currentColor" opacity="0.12" />
          <text
            x="20"
            y="25.5"
            textAnchor="middle"
            fontSize="16"
            fontWeight="700"
            fontFamily="Instrument Sans, sans-serif"
            fill="currentColor"
          >
            N
          </text>
        </svg>
      );

    case 'settings':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path
            d="M20 7l2.5 3.1 4-.5 1.3 3.8 3.6 1.8-.9 3.9 2.3 3.3-2.9 2.8.5 4-3.9 1.2-1.8 3.6-3.9-.9-3.2 2.4-2.9-2.8-4 .4-1.2-3.9-3.6-1.8.9-3.9-2.4-3.3 2.9-2.8-.4-4 3.9-1.2 1.8-3.6 3.9.9L20 7Z"
            fill="#5E7389"
          />
          <circle cx="20" cy="20.5" r="7.2" fill="#DCE4EC" />
          <circle cx="20" cy="20.5" r="3.8" fill="#5E7389" />
        </svg>
      );

    case 'file':
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M10 6h13l7 7v21H10V6Z" fill="#E6E9EF" stroke="#B6BDC9" strokeWidth="1.2" />
          <path d="M23 6v7h7" fill="#CBD2DE" />
          <circle cx="20" cy="22" r="4" fill="#64748B" />
        </svg>
      );
  }
};
