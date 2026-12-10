import React from "react";

interface NileWaveDividerProps {
  className?: string;
  flip?: boolean;
  bottomFill?: string;
}

export function NileWaveDivider({
  className = "",
  flip = false,
  bottomFill = "#F8F5ED",
}: NileWaveDividerProps) {
  return (
    <div
      className={`pointer-events-none w-full overflow-hidden leading-none ${
        flip ? "rotate-180" : ""
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-12 w-full sm:h-16 md:h-20"
        preserveAspectRatio="none"
      >
        {/* Golden Sand Horizon Ribbon */}
        <path
          d="M0 54C240 14 480 98 760 52C1020 10 1240 42 1440 24V110H0V54Z"
          fill="#C9A66B"
          fillOpacity="0.45"
        />
        {/* Palm Green Nile Bank Ribbon */}
        <path
          d="M0 64C280 28 530 104 820 58C1080 18 1270 52 1440 38V110H0V64Z"
          fill="#168B54"
          fillOpacity="0.82"
        />
        {/* Petrol Teal Main Nile Current */}
        <path
          d="M0 76C310 40 570 110 890 66C1130 32 1300 66 1440 54V110H0V76Z"
          fill="#087681"
        />
        {/* Seamless Transition into Next Section */}
        <path
          d="M0 92C340 62 610 116 930 82C1160 58 1310 82 1440 74V110H0V92Z"
          fill={bottomFill}
        />
      </svg>
    </div>
  );
}
