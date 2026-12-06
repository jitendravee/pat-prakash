import React from "react";

interface BrandEmblemProps {
  size?: number;
  className?: string;
}

export function BrandEmblem({ size = 44, className = "" }: BrandEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Radiant Saffron-Gold Chakra Halo */}
      <circle cx="32" cy="32" r="30" fill="#6B1616" stroke="#D49B2A" strokeWidth="2.5" />
      <circle
        cx="32"
        cy="32"
        r="24"
        stroke="#F59E0B"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {/* Lotus Petals */}
      <path
        d="M32 10C35.5 16 37 21 32 26C27 21 28.5 16 32 10Z"
        fill="#F59E0B"
      />
      <path
        d="M21 15C26 18 28.5 22 27.5 27C22.5 25 19.5 20.5 21 15Z"
        fill="#D95F02"
      />
      <path
        d="M43 15C44.5 20.5 41.5 25 36.5 27C35.5 22 38 18 43 15Z"
        fill="#D95F02"
      />

      {/* Open Sacred Granth (Scripture) */}
      <path
        d="M15 31C20.5 29 27 30 32 33C37 30 43.5 29 49 31V47C43.5 45 37 46 32 49C27 46 20.5 45 15 47V31Z"
        fill="#FFFDF7"
        stroke="#D49B2A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 33V49" stroke="#D95F02" strokeWidth="1.8" />
      <path d="M19 35.5H28" stroke="#841B1B" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19 39.5H27" stroke="#841B1B" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M36 35.5H45" stroke="#841B1B" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M37 39.5H45" stroke="#841B1B" strokeWidth="1.4" strokeLinecap="round" />

      {/* Diya Flame Crown */}
      <circle cx="32" cy="23" r="2.2" fill="#FFFDF7" />
    </svg>
  );
}
