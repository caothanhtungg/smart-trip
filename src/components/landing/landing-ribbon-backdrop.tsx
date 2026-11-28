"use client";

import * as React from "react";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { useTheme } from "@/lib/theme/theme-context";
import { RibbonGlow } from "@/components/ui/ribbon-glow";

const emptySubscribe = () => () => {};

/**
 * Full-viewport ambient WebGL Ribbon Glow layer adapted for Smart Trip Light/Dark themes.
 * Sits cleanly behind `<main>` so translucent page sections pick up gentle silk light ribbons
 * without obscuring hero video or reducing card/text readability.
 */
export function LandingRibbonBackdrop() {
  const { resolvedTheme } = useTheme();
  const reduceMotion = useShouldReduceMotion();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [domDark, setDomDark] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const root = document.documentElement;
    const syncFromDom = () => {
      setDomDark(root.classList.contains("dark"));
    };
    syncFromDom();

    const observer = new MutationObserver(syncFromDom);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const isDark = mounted ? (domDark ?? resolvedTheme === "dark") : false;

  // Smart Trip palette calibration:
  // Light: tranquil Ocean Mist & soft coastal Sky pigment over canvas #F4F9EC.
  // Dark: luminous Cerulean & Emerald silk glow screened over midnight #0A0F1D.
  const background = isDark ? "#0A0F1D" : "#F4F9EC";
  const color1 = isDark ? "#38BDF8" : "#2AA7D6";
  const color2 = isDark ? "#52B69A" : "#52B69A";

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none transition-opacity duration-500 ${
        isDark ? "opacity-60" : "opacity-45"
      }`}
    >
      <RibbonGlow
        background={background}
        color1={color1}
        color2={color2}
        speed={reduceMotion ? 0 : 34}
        hover={reduceMotion ? 0 : 65}
        size={115}
        angle={-155}
        reach={280}
        stillTime={4.8}
      />
    </div>
  );
}
