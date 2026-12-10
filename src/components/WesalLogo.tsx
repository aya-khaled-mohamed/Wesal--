"use client";

import React from "react";

interface WesalLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  locale?: "ar" | "en";
  showTagline?: boolean;
}

/**
 * Official WESAL | وِصال Brand Mark
 * Faithfully modeled on the new Qena Governorate arched emblem:
 * Petrol Teal arch (#087681), Palm Green fronds (#168B54), Sandy Gold Dendera
 * temple facade (#C9A66B), Warm Orange radiant sun (#F5A23A), and flowing Nile waves.
 */
export function WesalLogo({
  variant = "light",
  size = "md",
  locale = "ar",
  showTagline = false,
}: WesalLogoProps) {
  const iconDims =
    size === "sm" ? "h-10 w-10" : size === "lg" ? "h-16 w-16" : "h-12 w-12";
  const archColor = variant === "dark" ? "#F8F5ED" : "#087681";
  const titleColor = variant === "dark" ? "text-wesal-ivory" : "text-wesal-petrol";
  const subColor = variant === "dark" ? "text-wesal-gold-light" : "text-wesal-charcoal-muted";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 110 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        {/* Qena Heritage Arch */}
        <path
          d="M19 88V48C19 28.67 34.67 13 54 13C73.33 13 89 28.67 89 48V88"
          stroke={archColor}
          strokeWidth="4.8"
          strokeLinecap="round"
        />

        {/* Radiant Upper Egypt Sun */}
        <circle cx="65" cy="36" r="7.5" fill="#F5A23A" />
        <g stroke="#C9A66B" strokeWidth="1.8" strokeLinecap="round">
          <line x1="65" y1="22.5" x2="65" y2="26" />
          <line x1="65" y1="46" x2="65" y2="49.5" />
          <line x1="51.5" y1="36" x2="55" y2="36" />
          <line x1="75" y1="36" x2="78.5" y2="36" />
          <line x1="55.5" y1="26.5" x2="58" y2="29" />
          <line x1="72" y1="43" x2="74.5" y2="45.5" />
          <line x1="74.5" y1="26.5" x2="72" y2="29" />
          <line x1="58" y1="43" x2="55.5" y2="45.5" />
        </g>

        {/* Palm Tree (Left inside Arch) */}
        <path
          d="M39 55L42 55L42.5 82L38.5 82L39 55Z"
          fill="#C9A66B"
        />
        <path d="M40.5 55C32 50 25 53.5 23 58C29.5 56 34.5 57.2 40.5 59.5Z" fill="#168B54" />
        <path d="M40.5 54C32 44.5 25.5 44.5 24 47.5C29.5 48.5 34.5 51.5 40.5 56.5Z" fill="#168B54" />
        <path d="M40.5 54C40.5 44 47.5 42.5 53 46.5C47.5 47.5 44 51.5 40.5 56.5Z" fill="#168B54" />
        <path d="M41.5 56C49 52 55.5 55 57.5 59C51.5 57 46.5 58 41.5 59.5Z" fill="#168B54" />

        {/* Ancient Dendera Temple Pylon & Columns (Right inside Arch) */}
        <rect x="57" y="52.5" width="24" height="3.8" rx="0.8" fill="#C9A66B" />
        <path d="M59 58H79L82 82.5H56L59 58Z" fill="#C9A66B" />
        <rect
          x="62"
          y="60.5"
          width="2.8"
          height="11.5"
          fill={variant === "dark" ? "#04424A" : "#F8F5ED"}
        />
        <rect
          x="67.5"
          y="60.5"
          width="2.8"
          height="11.5"
          fill={variant === "dark" ? "#04424A" : "#F8F5ED"}
        />
        <rect
          x="73"
          y="60.5"
          width="2.8"
          height="11.5"
          fill={variant === "dark" ? "#04424A" : "#F8F5ED"}
        />
        <rect
          x="65.5"
          y="75"
          width="7"
          height="8"
          fill={variant === "dark" ? "#04424A" : "#F8F5ED"}
        />

        {/* Flowing Nile River Curves */}
        <path
          d="M21 84C35 78 48 82 58 88C46 89 34 87 21 84Z"
          fill="#168B54"
        />
        <path
          d="M12 91C29 82 45 96 63 89C78 83 90 81 101 87C90 90 77 92 64 97C47 103 29 99 12 91Z"
          fill={variant === "dark" ? "#129B9D" : "#087681"}
        />
        <path
          d="M49 102C66 96 82 91 98 95C84 99 69 105 49 102Z"
          fill="#087F83"
        />
      </svg>

      <div className="flex flex-col leading-tight">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`font-display font-extrabold tracking-tight ${titleColor} ${
              size === "sm" ? "text-xl" : size === "lg" ? "text-3xl" : "text-2xl"
            }`}
          >
            {locale === "ar" ? "وِصال" : "WESAL"}
          </span>
          <span
            className={`text-[11px] font-bold uppercase tracking-wider ${
              variant === "dark" ? "text-wesal-gold" : "text-wesal-gold-dark"
            }`}
          >
            {locale === "ar" ? "WESAL" : "وِصال"}
          </span>
        </div>
        <span className={`text-[11px] font-medium ${subColor}`}>
          {showTagline
            ? locale === "ar"
              ? "من الحكاية إلى الخبر • محافظة قنا"
              : "From Story to Journalism • Qena"
            : locale === "ar"
              ? "محافظة قنا"
              : "Qena Governorate"}
        </span>
      </div>
    </div>
  );
}
