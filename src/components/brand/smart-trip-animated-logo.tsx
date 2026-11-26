"use client";

import * as React from "react";
import { motion, type Variants } from "motion/react";
import { ReducedMotionConfig, useShouldReduceMotion } from "@animate-ui/react/utils/motion";

export interface SmartTripAnimatedLogoProps {
  className?: string;
  variant?: "horizontal" | "mark";
  theme?: "auto" | "light" | "reversed";
  size?: number | string;
  interactive?: boolean;
  priority?: boolean;
}

// Bouncy Spring Tokens conforming to Animate UI "More / Bouncy" level
const BOUNCY_SPRING = {
  type: "spring",
  stiffness: 360,
  damping: 14,
} as const;

const ARROW_HOVER_SPRING = {
  type: "spring",
  stiffness: 480,
  damping: 12,
} as const;

export function SmartTripAnimatedLogo({
  className = "",
  variant = "horizontal",
  theme = "auto",
  size,
  interactive = true,
}: SmartTripAnimatedLogoProps) {
  const shouldReduceMotion = useShouldReduceMotion();
  const [isHovered, setIsHovered] = React.useState(false);

  // Theme color resolutions
  const isReversed = theme === "reversed";
  const trackStroke = isReversed ? "#FFFFFF" : "#1E6091";
  const arrowStroke = isReversed ? "#FFFFFF" : "#184E77";
  const node1Fill = isReversed ? "#FFFFFF" : "#D9ED92";
  const node2Fill = isReversed ? "#FFFFFF" : "#52B69A";
  const textPrimary = isReversed ? "#FFFFFF" : "#184E77";
  const textSecondary = isReversed ? "#38BDF8" : "#1E6091";
  const subtitleColor = isReversed ? "#FFFFFF" : "#1A759F";

  // Motion Variants
  const trackVariants: Variants = {
    initial: { pathLength: shouldReduceMotion ? 1 : 0, opacity: shouldReduceMotion ? 1 : 0 },
    animate: {
      pathLength: 1,
      opacity: 1,
      transition: {
        pathLength: { duration: 0.75, ease: [0.16, 1, 0.3, 1] },
        opacity: { duration: 0.2 },
      },
    },
    hover: {
      rotate: shouldReduceMotion ? 0 : [0, 4, -2, 0],
      transition: { duration: 0.6, ease: "easeInOut" },
    },
  };

  const node1Variants: Variants = {
    initial: { scale: shouldReduceMotion ? 1 : 0, opacity: shouldReduceMotion ? 1 : 0 },
    animate: {
      scale: 1,
      opacity: 1,
      transition: { ...BOUNCY_SPRING, delay: 0.25 },
    },
    hover: {
      scale: shouldReduceMotion ? 1 : 1.25,
      y: shouldReduceMotion ? 0 : -3,
      transition: BOUNCY_SPRING,
    },
  };

  const node2Variants: Variants = {
    initial: { scale: shouldReduceMotion ? 1 : 0, opacity: shouldReduceMotion ? 1 : 0 },
    animate: {
      scale: 1,
      opacity: 1,
      transition: { ...BOUNCY_SPRING, delay: 0.38 },
    },
    hover: {
      scale: shouldReduceMotion ? 1 : 1.25,
      y: shouldReduceMotion ? 0 : 3,
      transition: { ...BOUNCY_SPRING, delay: 0.04 },
    },
  };

  const arrowVariants: Variants = {
    initial: {
      x: shouldReduceMotion ? 0 : -14,
      opacity: shouldReduceMotion ? 1 : 0,
      scale: shouldReduceMotion ? 1 : 0.6,
    },
    animate: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: { ...BOUNCY_SPRING, delay: 0.48 },
    },
    hover: {
      x: shouldReduceMotion ? 0 : 4,
      scale: shouldReduceMotion ? 1 : 1.08,
      transition: ARROW_HOVER_SPRING,
    },
  };

  const textVariants: Variants = {
    initial: { opacity: shouldReduceMotion ? 1 : 0, x: shouldReduceMotion ? 0 : -8 },
    animate: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.45, delay: 0.35, ease: [0.16, 1, 0.3, 1] },
    },
    hover: {
      x: shouldReduceMotion ? 0 : 2,
      transition: { duration: 0.2 },
    },
  };

  if (variant === "mark") {
    return (
      <ReducedMotionConfig>
        <motion.div
          className={`inline-flex items-center justify-center select-none ${className}`}
          onMouseEnter={() => interactive && setIsHovered(true)}
          onMouseLeave={() => interactive && setIsHovered(false)}
          whileHover={interactive && !shouldReduceMotion ? { scale: 1.04 } : undefined}
          whileTap={interactive && !shouldReduceMotion ? { scale: 0.96 } : undefined}
          style={{ width: size ?? 48, height: size ?? 48 }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            width="100%"
            height="100%"
            role="img"
            aria-label="Smart Trip Logo Mark"
            className="overflow-visible"
          >
            {/* Circular Arc Track */}
            <motion.g
              transform="translate(16 16) scale(0.875)"
              fill="none"
              stroke={theme === "auto" ? undefined : trackStroke}
              strokeWidth={24}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={theme === "auto" ? "stroke-[#1E6091] dark:stroke-[#38BDF8]" : undefined}
              variants={trackVariants}
              initial="initial"
              animate="animate"
              custom={isHovered}
            >
              <motion.path d="M64 64C109 23 149 23 192 64" />
              <motion.path d="M64 64C26 103 26 153 64 192c38 39 88 39 128 0" />
            </motion.g>

            {/* Waypoint Nodes */}
            <motion.g transform="translate(16 16) scale(0.875)">
              <motion.circle
                cx={64}
                cy={64}
                r={22}
                fill={node1Fill}
                variants={node1Variants}
                initial="initial"
                animate={isHovered ? "hover" : "animate"}
              />
              <motion.circle
                cx={192}
                cy={64}
                r={22}
                fill={node2Fill}
                variants={node2Variants}
                initial="initial"
                animate={isHovered ? "hover" : "animate"}
              />
            </motion.g>

            {/* Transfer / Travel Arrow */}
            <motion.g transform="translate(16 16) scale(0.875)">
              <motion.path
                d="M114 140h49l-17-17M163 140l-17 17"
                fill="none"
                stroke={theme === "auto" ? undefined : arrowStroke}
                strokeWidth={20}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={theme === "auto" ? "stroke-[#184E77] dark:stroke-white" : undefined}
                variants={arrowVariants}
                initial="initial"
                animate={isHovered ? "hover" : "animate"}
              />
            </motion.g>
          </svg>
        </motion.div>
      </ReducedMotionConfig>
    );
  }

  // Full Horizontal Lockup (ViewBox 360 x 96)
  return (
    <ReducedMotionConfig>
      <motion.div
        className={`inline-flex items-center select-none ${className}`}
        onMouseEnter={() => interactive && setIsHovered(true)}
        onMouseLeave={() => interactive && setIsHovered(false)}
        whileHover={interactive && !shouldReduceMotion ? { scale: 1.02 } : undefined}
        whileTap={interactive && !shouldReduceMotion ? { scale: 0.98 } : undefined}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 360 96"
          width="100%"
          height="100%"
          role="img"
          aria-label="Smart Trip Logo"
          className="overflow-visible"
        >
          {/* Symbol Container */}
          <g>
            {/* Outer Circular Track */}
            <motion.g
              transform="translate(8 8) scale(.3125)"
              fill="none"
              stroke={theme === "auto" ? undefined : trackStroke}
              strokeWidth={24}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={theme === "auto" ? "stroke-[#1E6091] dark:stroke-[#38BDF8]" : undefined}
              variants={trackVariants}
              initial="initial"
              animate="animate"
              custom={isHovered}
            >
              <motion.path d="M64 64C109 23 149 23 192 64" />
              <motion.path d="M64 64C26 103 26 153 64 192c38 39 88 39 128 0" />
            </motion.g>

            {/* Waypoint Nodes */}
            <motion.g transform="translate(8 8) scale(.3125)">
              <motion.circle
                cx={64}
                cy={64}
                r={22}
                fill={node1Fill}
                variants={node1Variants}
                initial="initial"
                animate={isHovered ? "hover" : "animate"}
              />
              <motion.circle
                cx={192}
                cy={64}
                r={22}
                fill={node2Fill}
                variants={node2Variants}
                initial="initial"
                animate={isHovered ? "hover" : "animate"}
              />
            </motion.g>

            {/* Bouncy Forward Arrow */}
            <motion.path
              d="M43.6 51.8h15.3l-5.3-5.3m5.3 5.3-5.3 5.3"
              fill="none"
              stroke={theme === "auto" ? undefined : arrowStroke}
              strokeWidth={6.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={theme === "auto" ? "stroke-[#184E77] dark:stroke-white" : undefined}
              variants={arrowVariants}
              initial="initial"
              animate={isHovered ? "hover" : "animate"}
            />
          </g>

          {/* Typography */}
          <motion.g variants={textVariants} initial="initial" animate={isHovered ? "hover" : "animate"}>
            <text
              x={96}
              y={49}
              fontFamily="'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, sans-serif"
              fontSize={32}
              fontWeight={800}
              letterSpacing="-1.2"
              fill={textPrimary}
              className={theme === "auto" ? "fill-yale-blue dark:fill-white" : undefined}
            >
              Smart
              <tspan
                fill={textSecondary}
                className={theme === "auto" ? "fill-[#0284C7] dark:fill-[#38BDF8]" : undefined}
              >
                Trip
              </tspan>
            </text>
            <text
              x={98}
              y={70}
              fontFamily="'Be Vietnam Pro', system-ui, sans-serif"
              fontSize={10}
              fontWeight={700}
              letterSpacing="2.2"
              fill={subtitleColor}
              className={theme === "auto" ? "fill-cerulean dark:fill-[#38BDF8]" : undefined}
            >
              ĐI CHUNG • CHIA GỌN
            </text>
          </motion.g>
        </svg>
      </motion.div>
    </ReducedMotionConfig>
  );
}
