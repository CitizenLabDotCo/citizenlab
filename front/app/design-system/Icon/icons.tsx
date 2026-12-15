import React from 'react';

// Generated from the Icons page of the Go Vocal Design System Figma file,
// keeping only the icons the app uses. The one exception, map-pin-16, is
// map-pin-14 scaled up by hand; its entry says so.
// Names are <icon>-<size in px>; components pick the size the design draws.
type IconDefinition = {
  size: number;
  height: number;
  viewBox: string;
  paths: React.ReactNode;
};

// Keeps the literal names, so IconName lists every icon.
const defineIcons = <T extends Record<string, IconDefinition>>(icons: T) =>
  icons;

export const icons = defineIcons({
  'arrow-down-12': {
    size: 12,
    height: 12,
    viewBox: '0 0 12 12',
    paths: (
      <>
        <path
          d="M6 2.5V9.5M9 6.5L6 9.5L3 6.5"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'arrow-down-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M7.99999 3.33334V12.6667M3.33333 8.00001L7.99999 12.6667L12.6667 8.00001"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'arrow-left-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8.00001 3.33334L3.33334 8.00001L8.00001 12.6667M3.33334 8.00001L12.6667 8.00001"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'arrow-right-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M3.33334 8.00001H12.6667M8.00001 12.6667L12.6667 8.00001L8.00001 3.33334"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'arrow-up-12': {
    size: 12,
    height: 12,
    viewBox: '0 0 12 12',
    paths: (
      <>
        <path
          d="M6 9.5V2.5M9 5.5L6 2.5L3 5.5"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'arrow-up-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M12.6666 8.00001L7.99998 3.33334L3.33331 8.00001M7.99998 3.33334V12.6667"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'bold-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M3.5 7.00001H8.16667M3.5 7.00001V11.0833C3.5 11.2381 3.56146 11.3864 3.67085 11.4958C3.78025 11.6052 3.92862 11.6667 4.08333 11.6667H8.75C9.36884 11.6667 9.96233 11.4208 10.3999 10.9833C10.8375 10.5457 11.0833 9.95218 11.0833 9.33334C11.0833 8.7145 10.8375 8.12101 10.3999 7.68343C9.96233 7.24584 9.36884 7.00001 8.75 7.00001H8.16667M3.5 7.00001V2.91668C3.5 2.76197 3.56146 2.61359 3.67085 2.5042C3.78025 2.3948 3.92862 2.33334 4.08333 2.33334H8.16667C8.78551 2.33334 9.379 2.57918 9.81658 3.01676C10.2542 3.45435 10.5 4.04784 10.5 4.66668C10.5 5.28552 10.2542 5.87901 9.81658 6.31659C9.379 6.75418 8.78551 7.00001 8.16667 7.00001"
          strokeWidth="1.02083"
          strokeLinecap="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'calendar-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M4.66664 2.33332H2.91664C2.27229 2.33332 1.75 2.8557 1.75 3.50005V5.83332M4.66664 2.33332H9.33336M4.66664 2.33332V1.16669M4.66664 2.33332V3.50005M9.33336 2.33332H11.0834C11.7277 2.33332 12.25 2.8557 12.25 3.50005V5.83332M9.33336 2.33332V1.16669M9.33336 2.33332V3.50005M12.25 5.83332V11.6667C12.25 12.311 11.7277 12.8333 11.0834 12.8333H2.91664C2.27229 12.8333 1.75 12.311 1.75 11.6667V5.83332M12.25 5.83332H1.75"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'calendar-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M5.3333 2.66664H3.3333C2.5969 2.66664 2 3.26364 2 4.00004V6.66664M5.3333 2.66664H10.6667M5.3333 2.66664V1.33334M5.3333 2.66664V4.00004M10.6667 2.66664H12.6667C13.4031 2.66664 14 3.26364 14 4.00004V6.66664M10.6667 2.66664V1.33334M10.6667 2.66664V4.00004M14 6.66664V13.3333C14 14.0697 13.4031 14.6666 12.6667 14.6666H3.3333C2.5969 14.6666 2 14.0697 2 13.3333V6.66664M14 6.66664H2"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'card-text-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="3"
          y="4"
          width="18"
          height="16"
          rx="2"
          strokeWidth="1.75"
          stroke="currentColor"
        />
        <path
          d="M7 9h10M7 13h6"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'check-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M11.6667 3.5L5.25004 9.91667L2.33337 7"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'chevron-down-12': {
    size: 12,
    height: 12,
    viewBox: '0 0 12 12',
    paths: (
      <>
        <path
          d="M3 4.5L6 7.5L9 4.5"
          strokeWidth="0.875"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'chevron-down-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M4 6L8 10L12 6"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'chevron-left-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M10 12L6 8L10 4"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'chevron-right-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6 12L10 8L6 4"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'circle-check-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <circle
          cx="12"
          cy="12"
          r="10"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="m16 9-5.5 5.5L8 12"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'circle-check-filled-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <circle cx="8" cy="8" r="7.5" fill="#04884C" />{' '}
        <path
          d="M4.90002 8.2L7.00002 10.2L11.1 6"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="white"
        />
      </>
    ),
  },
  'circle-dashed-1-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M15.1771 6.96773C15.2251 7.3049 15.25 7.64955 15.25 8C15.25 8.35045 15.2251 8.6951 15.1771 9.03227M14.7324 5.3046C14.4733 4.6579 14.1236 4.05721 13.6992 3.5182M12.4818 2.30084C11.9428 1.87638 11.3421 1.52675 10.6954 1.26759M9.03227 0.822929C8.6951 0.774866 8.35045 0.75 8 0.75C7.64955 0.75 7.3049 0.774866 6.96773 0.822929M5.3046 1.26759C4.6579 1.52675 4.05721 1.87638 3.5182 2.30084M2.30084 3.5182C1.87638 4.05721 1.52675 4.6579 1.26759 5.3046M0.822929 6.96773C0.774866 7.3049 0.75 7.64955 0.75 8C0.75 8.35045 0.774866 8.6951 0.822929 9.03227M1.26759 10.6954C1.52675 11.3421 1.87638 11.9428 2.30084 12.4818M3.5182 13.6992C4.05721 14.1236 4.6579 14.4733 5.3046 14.7324M6.96773 15.1771C7.3049 15.2251 7.64955 15.25 8 15.25C8.35045 15.25 8.6951 15.2251 9.03227 15.1771M10.6954 14.7324C11.3421 14.4733 11.9428 14.1236 12.4818 13.6992M13.6992 12.4818C14.1236 11.9428 14.4733 11.3421 14.7324 10.6954"
          strokeLinecap="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'circle-dashed-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M12.3466 5.84503C12.4266 6.21735 12.4688 6.60375 12.4688 7C12.4688 7.39625 12.4266 7.78265 12.3466 8.15497M11.5968 4.03621C11.1747 3.3829 10.6171 2.82532 9.96379 2.40322M8.15497 1.65344C7.78265 1.57339 7.39625 1.53125 7 1.53125C6.60375 1.53125 6.21735 1.57339 5.84503 1.65344M4.03621 2.40322C3.3829 2.82532 2.82532 3.3829 2.40322 4.03621M1.65344 5.84503C1.57339 6.21735 1.53125 6.60375 1.53125 7C1.53125 7.39625 1.57339 7.78265 1.65344 8.15497M2.40322 9.96379C2.82532 10.6171 3.3829 11.1747 4.03621 11.5968M5.84503 12.3466C6.21735 12.4266 6.60375 12.4688 7 12.4688C7.39625 12.4688 7.78265 12.4266 8.15497 12.3466M9.96379 11.5968C10.6171 11.1747 11.1747 10.6171 11.5968 9.96379"
          strokeWidth="1.3125"
          strokeLinecap="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'clock-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14ZM8 5.33333V8L9.66667 9"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'corner-down-right-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M5 4v7a4 4 0 0 0 4 4h11"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="m15 10 5 5-5 5"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'copy-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M2.66665 10.6666C1.93331 10.6666 1.33331 10.0666 1.33331 9.33331V2.66665C1.33331 1.93331 1.93331 1.33331 2.66665 1.33331H9.33331C10.0666 1.33331 10.6666 1.93331 10.6666 2.66665M6.66665 5.33331H13.3333C14.0697 5.33331 14.6666 5.93027 14.6666 6.66665V13.3333C14.6666 14.0697 14.0697 14.6666 13.3333 14.6666H6.66665C5.93027 14.6666 5.33331 14.0697 5.33331 13.3333V6.66665C5.33331 5.93027 5.93027 5.33331 6.66665 5.33331Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'download-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8 10V2M11.3333 6.66667L8 10L4.66667 6.66667M14 10V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V10"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'external-link-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'eye-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M1.37468 8.232C1.31912 8.08232 1.31912 7.91767 1.37468 7.768C1.91581 6.4559 2.83435 5.33402 4.01386 4.5446C5.19336 3.75517 6.58071 3.33374 8.00001 3.33374C9.41932 3.33374 10.8067 3.75517 11.9862 4.5446C13.1657 5.33402 14.0842 6.4559 14.6253 7.768C14.6809 7.91767 14.6809 8.08232 14.6253 8.232C14.0842 9.54409 13.1657 10.666 11.9862 11.4554C10.8067 12.2448 9.41932 12.6663 8.00001 12.6663C6.58071 12.6663 5.19336 12.2448 4.01386 11.4554C2.83435 10.666 1.91581 9.54409 1.37468 8.232ZM10 8C10 9.10457 9.10458 10 8.00001 10C6.89544 10 6.00001 9.10457 6.00001 8C6.00001 6.89543 6.89544 6 8.00001 6C9.10458 6 10 6.89543 10 8Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'eye-off-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6.60004 2.80004C7.0607 2.70636 7.52998 2.66167 8.00004 2.66671C12.3334 2.66671 14.6667 8.00004 14.6667 8.00004C14.2609 8.76484 13.7688 9.48062 13.2 10.1334M4.40004 4.40004C3.13604 5.37104 2.09107 6.59775 1.33337 8.00004C1.33337 8.00004 3.66671 13.3334 8.00004 13.3334C9.27745 13.3301 10.527 12.9598 11.6 12.2667M9.40004 9.40004L6.60004 6.60004L4.40004 4.40004L1.33337 1.33337M9.40004 9.40004C9.22811 9.62928 9.00894 9.81889 8.75735 9.95605C8.50576 10.0932 8.22764 10.1747 7.94182 10.195C7.65599 10.2153 7.36914 10.174 7.10069 10.0738C6.83223 9.97358 6.58844 9.81687 6.38583 9.61425C6.18321 9.41164 6.0265 9.16785 5.9263 8.89939C5.8261 8.63094 5.78476 8.34409 5.80507 8.05826C5.82538 7.77244 5.90688 7.49432 6.04403 7.24273C6.18119 6.99114 6.3708 6.77197 6.60004 6.60004M9.40004 9.40004L14.6667 14.6667"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'file-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M12.6667 5.33333L9.33337 2H4.66671C4.31309 2 3.97395 2.14048 3.7239 2.39052C3.47385 2.64057 3.33337 2.97971 3.33337 3.33333V12.6667C3.33337 13.0203 3.47385 13.3594 3.7239 13.6095C3.97395 13.8595 4.31309 14 4.66671 14H11.3334C11.687 14 12.0261 13.8595 12.2762 13.6095C12.5262 13.3594 12.6667 13.0203 12.6667 12.6667V5.33333ZM9.33337 2L9.33337 5.33333L12.6667 5.33333"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'file-chart-column-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M9.33329 1.33332H3.99996C3.64634 1.33332 3.3072 1.47379 3.05715 1.72384C2.8071 1.97389 2.66663 2.31303 2.66663 2.66665V13.3333C2.66663 13.6869 2.8071 14.0261 3.05715 14.2761C3.3072 14.5262 3.64634 14.6666 3.99996 14.6666H12C12.3536 14.6666 12.6927 14.5262 12.9428 14.2761C13.1928 14.0261 13.3333 13.6869 13.3333 13.3333V5.33332M9.33329 1.33332C9.54433 1.33297 9.75335 1.37438 9.94831 1.45516C10.1433 1.53594 10.3203 1.65449 10.4693 1.80398L12.8613 4.19598C13.0112 4.34499 13.1301 4.52221 13.2111 4.71742C13.2921 4.91263 13.3336 5.12196 13.3333 5.33332M9.33329 1.33332V4.66665C9.33329 4.84346 9.40353 5.01303 9.52855 5.13805C9.65358 5.26308 9.82315 5.33332 9.99996 5.33332L13.3333 5.33332M5.33329 12V11.3333M7.99996 12V7.99998M10.6666 12V9.99998"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'file-text-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M14 3v6h6M8 13h8M8 17h5"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'flag-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M5 21V4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M5 4h11l-2 4 2 4H5"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'folder-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M2 4.66671C2 4.31309 2.14048 3.97395 2.39052 3.7239C2.64057 3.47385 2.97971 3.33337 3.33333 3.33337H6L7.33333 4.66671H12.6667C13.0203 4.66671 13.3594 4.80718 13.6095 5.05723C13.8595 5.30728 14 5.64642 14 6.00004V11.3334C14 11.687 13.8595 12.0261 13.6095 12.2762C13.3594 12.5262 13.0203 12.6667 12.6667 12.6667H3.33333C2.97971 12.6667 2.64057 12.5262 2.39052 12.2762C2.14048 12.0261 2 11.687 2 11.3334V4.66671Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'funnel-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6.66667 13.3333C6.66661 13.4572 6.70107 13.5787 6.76619 13.6841C6.83131 13.7895 6.92451 13.8746 7.03533 13.93L8.36867 14.5967C8.47033 14.6475 8.58329 14.6714 8.69683 14.6663C8.81036 14.6612 8.9207 14.6271 9.01735 14.5673C9.11401 14.5075 9.19378 14.424 9.24908 14.3247C9.30438 14.2254 9.33339 14.1137 9.33333 14V9.33333C9.33348 9.00292 9.45631 8.68433 9.678 8.43933L14.4933 3.11333C14.5796 3.01771 14.6364 2.89912 14.6567 2.77192C14.6771 2.64472 14.6601 2.51435 14.6079 2.39658C14.5557 2.27881 14.4706 2.17868 14.3627 2.1083C14.2548 2.03792 14.1288 2.0003 14 2H2C1.87107 2.00005 1.74492 2.03748 1.63683 2.10776C1.52874 2.17804 1.44335 2.27815 1.391 2.39598C1.33865 2.5138 1.32159 2.64427 1.34188 2.77159C1.36217 2.89892 1.41895 3.01762 1.50533 3.11333L6.322 8.43933C6.54369 8.68433 6.66652 9.00292 6.66667 9.33333V13.3333Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'grip-vertical-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6 5C6.55228 5 7 4.55228 7 4C7 3.44772 6.55228 3 6 3C5.44772 3 5 3.44772 5 4C5 4.55228 5.44772 5 6 5Z"
          fill="currentColor"
        />{' '}
        <path
          d="M10 5C10.5523 5 11 4.55228 11 4C11 3.44772 10.5523 3 10 3C9.44772 3 9 3.44772 9 4C9 4.55228 9.44772 5 10 5Z"
          fill="currentColor"
        />{' '}
        <path
          d="M6 9C6.55228 9 7 8.55228 7 8C7 7.44772 6.55228 7 6 7C5.44772 7 5 7.44772 5 8C5 8.55228 5.44772 9 6 9Z"
          fill="currentColor"
        />{' '}
        <path
          d="M10 9C10.5523 9 11 8.55228 11 8C11 7.44772 10.5523 7 10 7C9.44772 7 9 7.44772 9 8C9 8.55228 9.44772 9 10 9Z"
          fill="currentColor"
        />{' '}
        <path
          d="M6 13C6.55228 13 7 12.5523 7 12C7 11.4477 6.55228 11 6 11C5.44772 11 5 11.4477 5 12C5 12.5523 5.44772 13 6 13Z"
          fill="currentColor"
        />{' '}
        <path
          d="M10 13C10.5523 13 11 12.5523 11 12C11 11.4477 10.5523 11 10 11C9.44772 11 9 11.4477 9 12C9 12.5523 9.44772 13 10 13Z"
          fill="currentColor"
        />
      </>
    ),
  },
  'history-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'image-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M12.25 8.75L10.4498 6.94983C10.2311 6.73112 9.93436 6.60825 9.625 6.60825C9.31564 6.60825 9.01895 6.73112 8.80017 6.94983L3.5 12.25M2.91667 1.75H11.0833C11.7277 1.75 12.25 2.27233 12.25 2.91667V11.0833C12.25 11.7277 11.7277 12.25 11.0833 12.25H2.91667C2.27233 12.25 1.75 11.7277 1.75 11.0833V2.91667C1.75 2.27233 2.27233 1.75 2.91667 1.75ZM6.41667 5.25C6.41667 5.89433 5.89433 6.41667 5.25 6.41667C4.60567 6.41667 4.08333 5.89433 4.08333 5.25C4.08333 4.60567 4.60567 4.08333 5.25 4.08333C5.89433 4.08333 6.41667 4.60567 6.41667 5.25Z"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'inbox-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <polyline
          points="22 12 16 12 14 15 10 15 8 12 2 12"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'info-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8.00001 10.6666V7.99998M8.00001 5.33331H8.00668M14.6667 7.99998C14.6667 11.6819 11.6819 14.6666 8.00001 14.6666C4.31811 14.6666 1.33334 11.6819 1.33334 7.99998C1.33334 4.31808 4.31811 1.33331 8.00001 1.33331C11.6819 1.33331 14.6667 4.31808 14.6667 7.99998Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'italic-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M11.0834 2.33331H8.75002M8.75002 2.33331H5.83335M8.75002 2.33331L5.25002 11.6666M8.16669 11.6666L5.25002 11.6666M5.25002 11.6666L2.91669 11.6666"
          strokeWidth="1.02083"
          strokeLinecap="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'lightbulb-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M10 9.333C10.133 8.667 10.467 8.2 11 7.667C11.667 7.067 12 6.2 12 5.333A4 4 0 0 0 4 5.333C4 6 4.133 6.8 5 7.667C5.467 8.133 5.867 8.667 6 9.333M6 12H10M6.667 14.667H9.333"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'link-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M5.83333 7.58335C6.08384 7.91826 6.40345 8.19538 6.77048 8.3959C7.13751 8.59643 7.54337 8.71567 7.96054 8.74555C8.37771 8.77542 8.79642 8.71523 9.18828 8.56906C9.58014 8.42288 9.93598 8.19414 10.2317 7.89835L11.9817 6.14835C12.513 5.59826 12.8069 4.86151 12.8003 4.09677C12.7936 3.33203 12.4869 2.60049 11.9461 2.05972C11.4054 1.51894 10.6738 1.2122 9.90908 1.20555C9.14434 1.19891 8.40758 1.49289 7.85749 2.02419L6.85416 3.02169M8.16666 6.41669C7.91615 6.08178 7.59654 5.80466 7.22951 5.60414C6.86248 5.40361 6.45661 5.28437 6.03945 5.25449C5.62228 5.22462 5.20357 5.28481 4.81171 5.43098C4.41985 5.57716 4.06401 5.8059 3.76833 6.10169L2.01833 7.85169C1.48703 8.40178 1.19305 9.13853 1.1997 9.90327C1.20634 10.668 1.51308 11.3996 2.05386 11.9403C2.59463 12.4811 3.32617 12.7878 4.09091 12.7945C4.85565 12.8011 5.5924 12.5071 6.14249 11.9759L7.13999 10.9784"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'link-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6.66668 8.66666C6.95298 9.04942 7.31825 9.36612 7.73771 9.59529C8.15717 9.82446 8.62102 9.96074 9.09778 9.99489C9.57454 10.029 10.0531 9.96024 10.5009 9.79319C10.9487 9.62613 11.3554 9.36471 11.6933 9.02666L13.6933 7.02666C14.3005 6.39799 14.6365 5.55598 14.6289 4.68199C14.6213 3.808 14.2708 2.97196 13.6527 2.35394C13.0347 1.73591 12.1987 1.38535 11.3247 1.37775C10.4507 1.37016 9.60869 1.70614 8.98001 2.31333L7.83334 3.45333M9.33334 7.33333C9.04704 6.95058 8.68177 6.63388 8.26231 6.4047C7.84285 6.17553 7.37901 6.03925 6.90224 6.00511C6.42548 5.97096 5.94695 6.03975 5.49911 6.20681C5.05128 6.37387 4.6446 6.63528 4.30668 6.97333L2.30668 8.97333C1.69948 9.60201 1.3635 10.444 1.3711 11.318C1.37869 12.192 1.72926 13.028 2.34728 13.6461C2.96531 14.2641 3.80135 14.6147 4.67534 14.6222C5.54933 14.6298 6.39134 14.2939 7.02001 13.6867L8.16001 12.5467"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'list-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M1.75 2.91669H1.75583M1.75 7.00002H1.75583M1.75 11.0834H1.75583M4.66667 2.91669H12.25M4.66667 7.00002H12.25M4.66667 11.0834H12.25"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'list-filter-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M3 6h18"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M7 12h10"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M10 18h4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'lock-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="3"
          y="11"
          width="18"
          height="11"
          rx="2"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M7 11V7a5 5 0 0 1 10 0v4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'mail-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="m3 7 9 6 9-6"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'mail-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="2"
          y="4"
          width="20"
          height="16"
          rx="2"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'map-pin-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M11.6666 5.83329C11.6666 8.74588 8.43556 11.7792 7.35056 12.716C7.24949 12.792 7.12644 12.8331 6.99998 12.8331C6.87351 12.8331 6.75047 12.792 6.6494 12.716C5.5644 11.7792 2.33331 8.74588 2.33331 5.83329C2.33331 4.59562 2.82498 3.40863 3.70015 2.53346C4.57532 1.65829 5.7623 1.16663 6.99998 1.16663C8.23766 1.16663 9.42464 1.65829 10.2998 2.53346C11.175 3.40863 11.6666 4.59562 11.6666 5.83329ZM8.74998 5.83329C8.74998 6.29742 8.56561 6.74254 8.23742 7.07073C7.90923 7.39892 7.46411 7.58329 6.99998 7.58329C6.53585 7.58329 6.09073 7.39892 5.76254 7.07073C5.43435 6.74254 5.24998 6.29742 5.24998 5.83329C5.24998 5.36916 5.43435 4.92404 5.76254 4.59586C6.09073 4.26767 6.53585 4.08329 6.99998 4.08329C7.46411 4.08329 7.90923 4.26767 8.23742 4.59586C8.56561 4.92404 8.74998 5.36916 8.74998 5.83329Z"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  // Not in Figma: map-pin-14's path drawn at 16 px. Its stroke renders at
  // 1.33 px, as user-16's does.
  'map-pin-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M11.6666 5.83329C11.6666 8.74588 8.43556 11.7792 7.35056 12.716C7.24949 12.792 7.12644 12.8331 6.99998 12.8331C6.87351 12.8331 6.75047 12.792 6.6494 12.716C5.5644 11.7792 2.33331 8.74588 2.33331 5.83329C2.33331 4.59562 2.82498 3.40863 3.70015 2.53346C4.57532 1.65829 5.7623 1.16663 6.99998 1.16663C8.23766 1.16663 9.42464 1.65829 10.2998 2.53346C11.175 3.40863 11.6666 4.59562 11.6666 5.83329ZM8.74998 5.83329C8.74998 6.29742 8.56561 6.74254 8.23742 7.07073C7.90923 7.39892 7.46411 7.58329 6.99998 7.58329C6.53585 7.58329 6.09073 7.39892 5.76254 7.07073C5.43435 6.74254 5.24998 6.29742 5.24998 5.83329C5.24998 5.36916 5.43435 4.92404 5.76254 4.59586C6.09073 4.26767 6.53585 4.08329 6.99998 4.08329C7.46411 4.08329 7.90923 4.26767 8.23742 4.59586C8.56561 4.92404 8.74998 5.36916 8.74998 5.83329Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'maximize-2-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M10 2H14V6"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M6 14H2V10"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M14 2L9.33333 6.66667"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M2 14L6.66667 9.33333"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'message-circle-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-5.1A8.5 8.5 0 1 1 21 11.5z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'message-square-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M14 10C14 10.3536 13.8595 10.6928 13.6095 10.9428C13.3594 11.1929 13.0203 11.3333 12.6667 11.3333H4.66667L2 14V3.33333C2 2.97971 2.14048 2.64057 2.39052 2.39052C2.64057 2.14048 2.97971 2 3.33333 2H12.6667C13.0203 2 13.3594 2.14048 13.6095 2.39052C13.8595 2.64057 14 2.97971 14 3.33333V10Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'message-square-text-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M7 11h10"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M7 15h6"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M7 7h8"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'mic-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="9"
          y="3"
          width="6"
          height="11"
          rx="3"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M5 11a7 7 0 0 0 14 0M12 18v3"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'minimize-2-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M2.66667 9.33333H6.66667V13.3333"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M13.3333 6.66667H9.33333V2.66667"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M9.33333 6.66667L14 2"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M2 14L6.66667 9.33333"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'minus-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M3.33337 8H12.6667"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'monitor-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="3"
          y="4"
          width="18"
          height="12"
          rx="2"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M8 20h8M12 16v4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'more-horizontal-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M3.99999 8.00004C3.99999 8.36823 3.70151 8.66671 3.33332 8.66671C2.96513 8.66671 2.66666 8.36823 2.66666 8.00004C2.66666 7.63185 2.96513 7.33337 3.33332 7.33337C3.70151 7.33337 3.99999 7.63185 3.99999 8.00004ZM8.66666 8.00004C8.66666 8.36823 8.36818 8.66671 7.99999 8.66671C7.6318 8.66671 7.33332 8.36823 7.33332 8.00004C7.33332 7.63185 7.6318 7.33337 7.99999 7.33337C8.36818 7.33337 8.66666 7.63185 8.66666 8.00004ZM13.3333 8.00004C13.3333 8.36823 13.0348 8.66671 12.6667 8.66671C12.2985 8.66671 12 8.36823 12 8.00004C12 7.63185 12.2985 7.33337 12.6667 7.33337C13.0348 7.33337 13.3333 7.63185 13.3333 8.00004Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'nav-messaging-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M3.33337 3.99996C3.15656 3.99996 2.98699 4.0702 2.86197 4.19522C2.81318 4.24401 2.77273 4.29959 2.74155 4.35973L8.00004 7.86536L13.2585 4.35973C13.2274 4.29959 13.1869 4.24401 13.1381 4.19522C13.0131 4.0702 12.8435 3.99996 12.6667 3.99996H3.33337ZM13.3334 5.91231L8.36984 9.22129C8.14591 9.37063 7.85417 9.37063 7.63024 9.22129L2.66671 5.91231V11.3333C2.66671 11.5101 2.73695 11.6797 2.86197 11.8047C2.98699 11.9297 3.15656 12 3.33337 12H12.6667C12.8435 12 13.0131 11.9297 13.1381 11.8047C13.2631 11.6797 13.3334 11.5101 13.3334 11.3333V5.91231ZM1.91916 3.25241C2.29423 2.87734 2.80294 2.66663 3.33337 2.66663H12.6667C13.1971 2.66663 13.7058 2.87734 14.0809 3.25241C14.456 3.62749 14.6667 4.13619 14.6667 4.66663V11.3333C14.6667 11.8638 14.456 12.3724 14.0809 12.7475C13.7058 13.1226 13.1971 13.3333 12.6667 13.3333H3.33337C2.80294 13.3333 2.29423 13.1226 1.91916 12.7475C1.54409 12.3724 1.33337 11.8637 1.33337 11.3333V4.66663C1.33337 4.13619 1.54409 3.62749 1.91916 3.25241Z"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="currentColor"
        />
      </>
    ),
  },
  'panel-left-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6 2.66669V13.3334M3.33333 2.66669H12.6667C13.403 2.66669 14 3.26364 14 4.00002V12C14 12.7364 13.403 13.3334 12.6667 13.3334H3.33333C2.59695 13.3334 2 12.7364 2 12V4.00002C2 3.26364 2.59695 2.66669 3.33333 2.66669Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'paperclip-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8.82267 13.5014L8.82316 13.5009M8.82316 13.5009L14 8.20002M8.82316 13.5009C8.07348 14.2476 7.05836 14.667 6 14.667C4.93905 14.667 3.92155 14.2456 3.17134 13.4954C2.42113 12.7451 1.99966 11.7276 1.99966 10.6667C1.99966 9.60573 2.42113 8.58823 3.17134 7.83802L8.78134 2.11469C9.28141 1.61476 9.95957 1.33392 10.6667 1.33392C11.3738 1.33392 12.0519 1.61476 12.552 2.11469C13.0519 2.61476 13.3328 3.29292 13.3328 4.00002C13.3328 4.70712 13.0519 5.38528 12.552 5.88535L6.94267 11.6094C6.69263 11.8593 6.35356 11.9997 6 11.9997C5.64645 11.9997 5.30737 11.8593 5.05734 11.6094C4.80737 11.3593 4.66695 11.0202 4.66695 10.6667C4.66695 10.3131 4.80737 9.97406 5.05734 9.72402L10.6667 4.00002M8.82316 13.5009C8.825 13.499 8.82683 13.4972 8.82867 13.4954"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'pencil-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M8.75001 2.91673L11.0833 5.25006M12.3515 3.97373C12.6599 3.66539 12.8332 3.24717 12.8333 2.81106C12.8333 2.37495 12.6601 1.95668 12.3518 1.64827C12.0435 1.33985 11.6252 1.16656 11.1891 1.1665C10.753 1.16645 10.3348 1.33964 10.0263 1.64798L2.24118 9.43489C2.10574 9.56993 2.00558 9.7362 1.94951 9.91906L1.17893 12.4577C1.16385 12.5082 1.16271 12.5618 1.17563 12.6128C1.18855 12.6638 1.21505 12.7104 1.25231 12.7476C1.28957 12.7848 1.33621 12.8113 1.38727 12.8241C1.43834 12.8369 1.49192 12.8357 1.54235 12.8206L4.0816 12.0506C4.26428 11.995 4.43053 11.8954 4.56576 11.7606L12.3515 3.97373Z"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'pencil-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'phone-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'plus-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M7 2.91663V6.99996M7 6.99996V11.0833M7 6.99996H2.91667M7 6.99996H11.0833"
          strokeWidth="1.10833"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'plus-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M3.33334 7.99998H8.00001M8.00001 7.99998H12.6667M8.00001 7.99998V3.33331M8.00001 7.99998V12.6666"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'rotate-ccw-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'rows-expand-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M1.5 3.5H8M1.5 8H8M1.5 12.5H8M10 6L12 4L14 6M10 10L12 12L14 10"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'search-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M14 14L11.1067 11.1067M12.6667 7.33333C12.6667 10.2789 10.2789 12.6667 7.33333 12.6667C4.38781 12.6667 2 10.2789 2 7.33333C2 4.38781 4.38781 2 7.33333 2C10.2789 2 12.6667 4.38781 12.6667 7.33333Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'settings-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6.44735 2.75735C6.48409 2.37091 6.66358 2.01205 6.95075 1.75087C7.23793 1.4897 7.61217 1.34497 8.00035 1.34497C8.38854 1.34497 8.76277 1.4897 9.04995 1.75087C9.33713 2.01205 9.51662 2.37091 9.55335 2.75735C9.57543 3.00699 9.65733 3.24763 9.79211 3.45891C9.92689 3.67019 10.1106 3.84589 10.3277 3.97114C10.5447 4.09638 10.7888 4.16749 11.0392 4.17843C11.2895 4.18938 11.5388 4.13984 11.766 4.03402C12.1188 3.87387 12.5185 3.8507 12.8874 3.96901C13.2562 4.08732 13.5679 4.33865 13.7617 4.67409C13.9555 5.00953 14.0175 5.40507 13.9358 5.78373C13.854 6.1624 13.6343 6.4971 13.3194 6.72269C13.1143 6.86658 12.9469 7.05776 12.8313 7.28004C12.7157 7.50231 12.6554 7.74916 12.6554 7.99969C12.6554 8.25021 12.7157 8.49706 12.8313 8.71934C12.9469 8.94161 13.1143 9.13279 13.3194 9.27669C13.6343 9.50228 13.854 9.83697 13.9358 10.2156C14.0175 10.5943 13.9555 10.9898 13.7617 11.3253C13.5679 11.6607 13.2562 11.9121 12.8874 12.0304C12.5185 12.1487 12.1188 12.1255 11.766 11.9654C11.5388 11.8595 11.2895 11.81 11.0392 11.8209C10.7888 11.8319 10.5447 11.903 10.3277 12.0282C10.1106 12.1535 9.92689 12.3292 9.79211 12.5405C9.65733 12.7517 9.57543 12.9924 9.55335 13.242C9.51662 13.6285 9.33713 13.9873 9.04995 14.2485C8.76277 14.5097 8.38854 14.6544 8.00035 14.6544C7.61217 14.6544 7.23793 14.5097 6.95075 14.2485C6.66358 13.9873 6.48409 13.6285 6.44735 13.242C6.42532 12.9923 6.34342 12.7516 6.2086 12.5402C6.07378 12.3288 5.89 12.1531 5.67284 12.0278C5.45568 11.9026 5.21153 11.8315 4.96107 11.8206C4.71061 11.8097 4.46122 11.8594 4.23402 11.9654C3.88128 12.1255 3.48157 12.1487 3.11269 12.0304C2.7438 11.9121 2.43213 11.6607 2.23834 11.3253C2.04455 10.9898 1.9825 10.5943 2.06426 10.2156C2.14602 9.83697 2.36575 9.50228 2.68069 9.27669C2.88577 9.13279 3.05317 8.94161 3.16875 8.71934C3.28432 8.49706 3.34466 8.25021 3.34466 7.99969C3.34466 7.74916 3.28432 7.50231 3.16875 7.28004C3.05317 7.05776 2.88577 6.86658 2.68069 6.72269C2.3662 6.49698 2.14685 6.16242 2.06529 5.78401C1.98372 5.4056 2.04576 5.01038 2.23934 4.67516C2.43293 4.33994 2.74423 4.08867 3.11275 3.97018C3.48127 3.85169 3.88068 3.87444 4.23335 4.03402C4.46053 4.13984 4.70985 4.18938 4.96022 4.17843C5.21059 4.16749 5.45464 4.09638 5.67171 3.97114C5.88878 3.84589 6.07248 3.67019 6.20726 3.45891C6.34205 3.24763 6.42394 3.00699 6.44602 2.75735M10 8.00002C10 9.10459 9.10459 10 8.00002 10C6.89545 10 6.00002 9.10459 6.00002 8.00002C6.00002 6.89545 6.89545 6.00002 8.00002 6.00002C9.10459 6.00002 10 6.89545 10 8.00002Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'sheet-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="3"
          y="4"
          width="18"
          height="16"
          rx="2"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M3 10h18M3 15h18M10 4v16"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'shield-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'smartphone-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <rect
          x="5"
          y="2"
          width="14"
          height="20"
          rx="2"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <path
          d="M12 18h.01"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'space-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8.00003 6.46664C7.15319 6.46664 6.46669 7.15314 6.46669 7.99998C6.46669 8.84681 7.15319 9.53331 8.00003 9.53331C8.84686 9.53331 9.53336 8.84681 9.53336 7.99998C9.53336 7.15314 8.84686 6.46664 8.00003 6.46664ZM8.00003 6.46664V3.73331M8.00003 3.73331C8.58913 3.73331 9.0667 3.25575 9.0667 2.66664C9.0667 2.07754 8.58913 1.59998 8.00003 1.59998C7.41092 1.59998 6.93336 2.07754 6.93336 2.66664C6.93336 3.25575 7.41092 3.73331 8.00003 3.73331ZM9.2667 7.13331L11.6667 6.26664M8.80003 9.26664L10.2 11.7333M7.20003 9.26664L5.80003 11.7333M6.73336 7.13331L4.33336 6.26664M13.8667 5.73331C13.8667 6.32241 13.3891 6.79998 12.8 6.79998C12.2109 6.79998 11.7334 6.32241 11.7334 5.73331C11.7334 5.14421 12.2109 4.66664 12.8 4.66664C13.3891 4.66664 13.8667 5.14421 13.8667 5.73331ZM11.9334 12.8C11.9334 13.3891 11.4558 13.8666 10.8667 13.8666C10.2776 13.8666 9.80003 13.3891 9.80003 12.8C9.80003 12.2109 10.2776 11.7333 10.8667 11.7333C11.4558 11.7333 11.9334 12.2109 11.9334 12.8ZM6.20003 12.8C6.20003 13.3891 5.72247 13.8666 5.13336 13.8666C4.54426 13.8666 4.06669 13.3891 4.06669 12.8C4.06669 12.2109 4.54426 11.7333 5.13336 11.7333C5.72247 11.7333 6.20003 12.2109 6.20003 12.8ZM4.2667 5.73331C4.2667 6.32241 3.78913 6.79998 3.20003 6.79998C2.61092 6.79998 2.13336 6.32241 2.13336 5.73331C2.13336 5.14421 2.61092 4.66664 3.20003 4.66664C3.78913 4.66664 4.2667 5.14421 4.2667 5.73331Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'sparkle-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'square-pen-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8 2.00003H3.33333C2.97971 2.00003 2.64057 2.1405 2.39052 2.39055C2.14048 2.6406 2 2.97974 2 3.33336V12.6667C2 13.0203 2.14048 13.3595 2.39052 13.6095C2.64057 13.8596 2.97971 14 3.33333 14H12.6667C13.0203 14 13.3594 13.8596 13.6095 13.6095C13.8595 13.3595 14 13.0203 14 12.6667V8.00003M12.25 1.75003C12.5152 1.48481 12.8749 1.33582 13.25 1.33582C13.6251 1.33582 13.9848 1.48481 14.25 1.75003C14.5152 2.01525 14.6642 2.37496 14.6642 2.75003C14.6642 3.1251 14.5152 3.48481 14.25 3.75003L8.24133 9.75936C8.08303 9.91753 7.88747 10.0333 7.67267 10.096L5.75733 10.656C5.69997 10.6728 5.63916 10.6738 5.58127 10.6589C5.52339 10.6441 5.47055 10.614 5.4283 10.5717C5.38604 10.5295 5.35593 10.4766 5.3411 10.4188C5.32627 10.3609 5.32727 10.3001 5.344 10.2427L5.904 8.32736C5.96702 8.11273 6.08302 7.9174 6.24133 7.75936L12.25 1.75003Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'square-play-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M2.91667 1.75H11.0833C11.7277 1.75 12.25 2.27233 12.25 2.91667V11.0833C12.25 11.7277 11.7277 12.25 11.0833 12.25H2.91667C2.27233 12.25 1.75 11.7277 1.75 11.0833V2.91667C1.75 2.27233 2.27233 1.75 2.91667 1.75ZM5.25 5.25175C5.24969 5.14823 5.27693 5.04649 5.32893 4.95697C5.38093 4.86746 5.45582 4.7934 5.5459 4.74239C5.63598 4.69138 5.73802 4.66526 5.84153 4.66671C5.94504 4.66817 6.0463 4.69715 6.13492 4.75067L9.04983 6.49892C9.13661 6.55064 9.20847 6.62401 9.25838 6.71185C9.30828 6.79969 9.33451 6.89898 9.33451 7C9.33451 7.10102 9.30828 7.20032 9.25838 7.28815C9.20847 7.37599 9.13661 7.44936 9.04983 7.50108L6.13492 9.24933C6.04626 9.30288 5.94495 9.33186 5.84138 9.33329C5.73782 9.33472 5.63575 9.30855 5.54565 9.25747C5.45554 9.20639 5.38067 9.13225 5.32871 9.04265C5.27675 8.95305 5.24958 8.85124 5.25 8.74767V5.25175Z"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'status-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6 8L7.33333 9.33333L10 6.66667M14 8C14 11.3137 11.3137 14 8 14C4.68629 14 2 11.3137 2 8C2 4.68629 4.68629 2 8 2C11.3137 2 14 4.68629 14 8Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'tag-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M13.7333 8.93335L7.99999 14.6667L2.66666 9.33335V2.66669H9.33332L13.7333 8.93335Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'thumbs-down-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'thumbs-up-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'trash-2-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M6.66667 7.33337V11.3334M9.33333 7.33337V11.3334M12.6667 4.00004V13.3334C12.6667 13.687 12.5262 14.0261 12.2761 14.2762C12.0261 14.5262 11.687 14.6667 11.3333 14.6667H4.66667C4.31305 14.6667 3.97391 14.5262 3.72386 14.2762C3.47381 14.0261 3.33333 13.687 3.33333 13.3334V4.00004M12.6667 4.00004L10.6667 4.00004M12.6667 4.00004H14M3.33333 4.00004H2M3.33333 4.00004L5.33333 4.00004M5.33333 4.00004H10.6667M5.33333 4.00004V2.66671C5.33333 2.31309 5.47381 1.97395 5.72386 1.7239C5.97391 1.47385 6.31304 1.33337 6.66667 1.33337H9.33333C9.68695 1.33337 10.0261 1.47385 10.2761 1.7239C10.5262 1.97395 10.6667 2.31309 10.6667 2.66671V4.00004"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'triangle-alert-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8.00001 5.99999V8.66665M8.00001 11.3333H8.00668M14.4867 12L9.15335 2.66665C9.03706 2.46146 8.86842 2.29078 8.66463 2.17203C8.46084 2.05329 8.22921 1.99072 7.99335 1.99072C7.75749 1.99072 7.52585 2.05329 7.32206 2.17203C7.11828 2.29078 6.94964 2.46146 6.83335 2.66665L1.50001 12C1.38247 12.2036 1.32083 12.4346 1.32135 12.6697C1.32187 12.9047 1.38453 13.1355 1.50298 13.3385C1.62142 13.5416 1.79145 13.7097 1.99581 13.8259C2.20018 13.942 2.43162 14.0021 2.66668 14H13.3333C13.5673 13.9997 13.797 13.938 13.9995 13.8208C14.202 13.7037 14.3702 13.5354 14.487 13.3327C14.6039 13.1301 14.6654 12.9002 14.6653 12.6663C14.6653 12.4324 14.6036 12.2026 14.4867 12Z"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'upload-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M8 2V10M4.66667 5.33333L8 2L11.3333 5.33333M14 10V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V10"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'upload-20': {
    size: 20,
    height: 20,
    viewBox: '0 0 20 20',
    paths: (
      <>
        <path
          d="M10 2.5V12.5M5.83333 6.66667L10 2.5L14.1667 6.66667M17.5 12.5V15.8333C17.5 16.2754 17.3244 16.6993 17.0118 17.0118C16.6993 17.3244 16.2754 17.5 15.8333 17.5H4.16667C3.72464 17.5 3.30072 17.3244 2.98816 17.0118C2.67559 16.6993 2.5 16.2754 2.5 15.8333V12.5"
          strokeWidth="1.45833"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'user-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M13.3334 14C13.3334 12.5855 12.7715 11.229 11.7713 10.2288C10.7711 9.22857 9.41451 8.66667 8.00002 8.66667C6.58553 8.66667 5.22898 9.22857 4.22878 10.2288C3.22859 11.229 2.66669 12.5855 2.66669 14M10.6667 4.66667C10.6667 6.13943 9.47278 7.33333 8.00002 7.33333C6.52726 7.33333 5.33335 6.13943 5.33335 4.66667C5.33335 3.19391 6.52726 2 8.00002 2C9.47278 2 10.6667 3.19391 10.6667 4.66667Z"
          strokeWidth="1.33333"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'users-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
        <circle
          cx="9"
          cy="7"
          r="4"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'x-14': {
    size: 14,
    height: 14,
    viewBox: '0 0 14 14',
    paths: (
      <>
        <path
          d="M10.5 3.5L7 7M7 7L3.5 10.5M7 7L3.5 3.5M7 7L10.5 10.5"
          strokeWidth="1.02083"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'x-16': {
    size: 16,
    height: 16,
    viewBox: '0 0 16 16',
    paths: (
      <>
        <path
          d="M12 4L8 8M8 8L4 12M8 8L4 4M8 8L12 12"
          strokeWidth="1.16667"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
  'x-20': {
    size: 20,
    height: 20,
    viewBox: '0 0 24 24',
    paths: (
      <>
        <path
          d="M18 6 6 18M6 6l12 12"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
        />
      </>
    ),
  },
});

export type IconName = keyof typeof icons;
