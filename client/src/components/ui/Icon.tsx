interface IconProps { size?: number }

export const Icon = {
  X: ({ size = 20 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M6 6 L18 18 M18 6 L6 18" />
    </svg>
  ),
  XCircle: ({ size = 22 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9 L15 15 M15 9 L9 15" strokeLinecap="round" />
    </svg>
  ),
  Plus: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 8 V16 M8 12 H16" />
    </svg>
  ),
  Minus: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 12 H16" />
    </svg>
  ),
  Search: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20 L16 16" />
    </svg>
  ),
  ChevronDown: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9 L12 15 L18 9" />
    </svg>
  ),
  ChevronLeft: ({ size = 22 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 6 L9 12 L15 18" />
    </svg>
  ),
  ChevronRight: ({ size = 22 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6 L15 12 L9 18" />
    </svg>
  ),
  ArrowLeft: ({ size = 22 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12 H5 M11 6 L5 12 L11 18" />
    </svg>
  ),
  Telegram: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M21.5 4.5 L2.5 11.8 c-.7.3-.7 1.3 0 1.6 l4.7 1.6 1.8 5.6 c.2.7 1 .9 1.5.4 l2.8-2.8 4.6 3.4 c.6.4 1.4.1 1.6-.6 l3.2-15 c.2-.9-.7-1.7-1.5-1.4 z M9.6 14.5 l-.5 4 -1.5-4.7 11-7-9 7.7 z" />
    </svg>
  ),
  Vk: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 7 h2.5 c.4 0 .6.2.7.5 .5 1.7 1.5 3.4 2.3 4 .2.2.4 0 .4-.3 V7.5 c0-.3.2-.5.5-.5 H11 c.3 0 .5.2.5.5 v5 c0 .4.5.6.7.3 .9-1 2-3.2 2.4-4.5 .1-.2.3-.3.5-.3 H17 c.4 0 .6.4.4.7 -.6 1.5-1.7 3.4-2.5 4.4 -.2.2-.2.5 0 .7 .9.9 2.2 2.6 2.7 3.7 .2.4-.1.8-.5.8 H15 c-.3 0-.6-.2-.7-.5 -.4-1-1.4-2.4-2-2.7 -.2-.1-.4 0-.4.3 v2.4 c0 .3-.2.5-.5.5 H9.5 C6 18 3.5 14 3.2 7.6 3.2 7.3 3.4 7 3.7 7 z" />
    </svg>
  ),
  TikTok: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 3 v3.2 c1.3 1 2.8 1.5 4.5 1.6 v3.2 c-1.6 0-3.2-.4-4.5-1.2 v6.5 c0 3.3-2.7 6-6 6 s-6-2.7-6-6 2.7-6 6-6 c.5 0 1 .1 1.5.2 v3.3 c-.5-.2-1-.3-1.5-.3 -1.5 0-2.7 1.2-2.7 2.7 s1.2 2.7 2.7 2.7 2.7-1.2 2.7-2.7 V3 H16 z" />
    </svg>
  ),
  Mail: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7 L12 13 L21 7" />
    </svg>
  ),
  Check: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12 L10 17 L19 7" />
    </svg>
  ),
  Bag: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8 H19 L17.5 20 H6.5 Z" />
      <path d="M9 8 V6 a3 3 0 0 1 6 0 V8" />
    </svg>
  ),
  Grid: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  ),
  Palette: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c5.5 0 10 4 10 9 0 4-3 6-7 6-1 0-1.5 .5-1.5 1.5 0 .5 .5 1 .5 1.5 0 1-1 2-2 2C6.5 22 2 17.5 2 12 2 6.5 6.5 2 12 2z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" />
      <circle cx="11" cy="6.5" r="1" fill="currentColor" />
      <circle cx="16.5" cy="8" r="1" fill="currentColor" />
      <circle cx="17.5" cy="13" r="1" fill="currentColor" />
    </svg>
  ),
  Star: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2 L15 9 L22 9.5 L17 14.5 L18.5 22 L12 18 L5.5 22 L7 14.5 L2 9.5 L9 9 Z" />
    </svg>
  ),
  Sparkle: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 L13.5 9.5 L20 11 L13.5 12.5 L12 19 L10.5 12.5 L4 11 L10.5 9.5 Z" />
      <path d="M19 3 L19.6 5 L21.5 5.5 L19.6 6 L19 8 L18.4 6 L16.5 5.5 L18.4 5 Z" />
    </svg>
  ),
  Box: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7.5 L12 3 L21 7.5 L21 16.5 L12 21 L3 16.5 Z" />
      <path d="M3 7.5 L12 12 L21 7.5" />
      <path d="M12 12 V21" />
    </svg>
  ),
  Tag: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3 L11 3 L21 13 L13 21 L3 11 Z" />
      <circle cx="7.5" cy="7.5" r="1.4" fill="currentColor" />
    </svg>
  ),
  SortDesc: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6 H20" />
      <path d="M6 12 H18" />
      <path d="M9 18 H15" />
    </svg>
  ),
  Share: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 11 L15.8 7" />
      <path d="M8.2 13 L15.8 17" />
    </svg>
  ),
  Copy: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="11" height="11" rx="1" />
      <path d="M5 15 H4 a1 1 0 0 1 -1 -1 V4 a1 1 0 0 1 1 -1 h10 a1 1 0 0 1 1 1 v1" />
    </svg>
  ),
  Whatsapp: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.93.55 3.74 1.5 5.27L2 22l5-1.6a9.8 9.8 0 0 0 5.04 1.36h.01c5.43 0 9.83-4.4 9.83-9.83 0-2.63-1.02-5.1-2.88-6.97A9.78 9.78 0 0 0 12.04 2zm0 17.94c-1.51 0-3-.4-4.28-1.16l-.31-.18-3.18 1.01 1.04-3.1-.2-.32a8.09 8.09 0 1 1 6.93 3.75zm4.45-6.07c-.24-.12-1.43-.7-1.65-.78-.22-.08-.39-.12-.55.12-.16.24-.63.78-.78.94-.14.16-.29.18-.53.06-.24-.12-1-.37-1.92-1.18-.71-.62-1.18-1.39-1.33-1.63-.14-.24-.01-.36.1-.49.1-.1.24-.27.36-.4.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42-.14-.01-.31-.01-.47-.01-.16 0-.42.06-.64.3-.22.24-.85.83-.85 2.03 0 1.2.87 2.36.99 2.52.12.16 1.7 2.6 4.13 3.64.58.25 1.03.4 1.38.51.58.18 1.1.16 1.52.1.46-.07 1.43-.58 1.63-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28z" />
    </svg>
  ),
  Link: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 14 a4 4 0 0 0 5.66 0 l3-3 a4 4 0 0 0 -5.66 -5.66 l-1.5 1.5" />
      <path d="M14 10 a4 4 0 0 0 -5.66 0 l-3 3 a4 4 0 0 0 5.66 5.66 l1.5 -1.5" />
    </svg>
  ),
};
