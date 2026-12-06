import React, { useId } from 'react';
import { adjustBrightness } from '../utils/color';

export interface AppLogoProps {
  accentColor?: string;
  className?: string;
  size?: number;
}

/**
 * Generates a standalone SVG string for the default Config Studio logo,
 * adapting the accent gradient to the user's active accentColor.
 */
export function buildDefaultLogoSvg(accentColor: string = '#00d2b4', idPrefix: string = 'cs-logo'): string {
  const safeAccent = /^#[0-9a-fA-F]{3,6}$/.test((accentColor || '').trim())
    ? accentColor.trim()
    : '#00d2b4';
  const gradStart = adjustBrightness(safeAccent, 14);
  const gradEnd = adjustBrightness(safeAccent, -10);
  const gradId = `${idPrefix}-grad`;
  const filterId = `${idPrefix}-glow`;

  return `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${gradStart}" />
      <stop offset="100%" stop-color="${gradEnd}" />
    </linearGradient>
    <filter id="${filterId}" filterUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
      <feComponentTransfer in="blur" result="softBlur">
        <feFuncA type="linear" slope="0.65" />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode in="softBlur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <rect x="16" y="16" width="480" height="480" rx="116" fill="#15181f" stroke="#2d3440" stroke-width="10" />
  <line x1="198" y1="150" x2="404" y2="150" stroke="#565f6e" stroke-width="24" stroke-linecap="round" />
  <path d="M106 110 L164 150 L106 190" stroke="url(#${gradId})" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" filter="url(#${filterId})" />
  <path d="M160 228 V376 H244" stroke="#565f6e" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />
  <line x1="160" y1="278" x2="244" y2="278" stroke="#565f6e" stroke-width="24" stroke-linecap="round" />
  <path d="M226 252 L264 278 L226 304" stroke="url(#${gradId})" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M226 350 L264 376 L226 402" stroke="url(#${gradId})" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" />
  <line x1="306" y1="278" x2="404" y2="278" stroke="#f2f6fa" stroke-width="24" stroke-linecap="round" />
  <line x1="306" y1="376" x2="366" y2="376" stroke="#f2f6fa" stroke-width="24" stroke-linecap="round" />
</svg>`;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  accentColor = '#00d2b4',
  className = 'w-7 h-7',
  size,
}) => {
  const reactId = useId().replace(/:/g, '');
  const gradId = `cs-accent-grad-${reactId}`;
  const filterId = `cs-top-glow-${reactId}`;

  const safeAccent = /^#[0-9a-fA-F]{3,6}$/.test((accentColor || '').trim())
    ? accentColor.trim()
    : '#00d2b4';
  const gradStart = adjustBrightness(safeAccent, 14);
  const gradEnd = adjustBrightness(safeAccent, -10);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Config Studio Logo"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={gradStart} />
          <stop offset="100%" stopColor={gradEnd} />
        </linearGradient>
        <filter id={filterId} filterUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
          <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
          <feComponentTransfer in="blur" result="softBlur">
            <feFuncA type="linear" slope="0.65" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="softBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="16" y="16" width="480" height="480" rx="116" fill="#15181f" stroke="#2d3440" strokeWidth="10" />
      <line x1="198" y1="150" x2="404" y2="150" stroke="#565f6e" strokeWidth="24" strokeLinecap="round" />
      <path
        d="M106 110 L164 150 L106 190"
        stroke={`url(#${gradId})`}
        strokeWidth="28"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${filterId})`}
      />
      <path d="M160 228 V376 H244" stroke="#565f6e" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="160" y1="278" x2="244" y2="278" stroke="#565f6e" strokeWidth="24" strokeLinecap="round" />
      <path
        d="M226 252 L264 278 L226 304"
        stroke={`url(#${gradId})`}
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M226 350 L264 376 L226 402"
        stroke={`url(#${gradId})`}
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="306" y1="278" x2="404" y2="278" stroke="#f2f6fa" strokeWidth="24" strokeLinecap="round" />
      <line x1="306" y1="376" x2="366" y2="376" stroke="#f2f6fa" strokeWidth="24" strokeLinecap="round" />
    </svg>
  );
};
