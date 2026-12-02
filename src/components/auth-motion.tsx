"use client";

import type { ReactNode } from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

export function AuthMotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion={process.env.NODE_ENV === "production" ? "user" : "never"}
    >
      {children}
    </MotionConfig>
  );
}

export function AuthAmbientBackground() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.div
        className="absolute -top-56 left-[8%] size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(17,105,145,0.2)_0%,rgba(17,105,145,0.08)_40%,transparent_72%)] blur-3xl"
        animate={
          shouldReduceMotion
            ? undefined
            : { x: ["-3%", "4%", "-3%"], y: ["0%", "4%", "0%"] }
        }
        transition={{ duration: 22, ease: "easeInOut", repeat: Infinity }}
      />
      <motion.div
        className="absolute -top-44 right-[4%] size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(39,199,240,0.12)_0%,rgba(39,199,240,0.04)_45%,transparent_72%)] blur-3xl"
        animate={
          shouldReduceMotion
            ? undefined
            : { x: ["3%", "-4%", "3%"], y: ["0%", "5%", "0%"] }
        }
        transition={{ duration: 19, ease: "easeInOut", repeat: Infinity }}
      />
    </div>
  );
}

export function AuthEnter({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.62,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

export function AuthListItem({
  children,
  className,
  index,
}: {
  children: ReactNode;
  className?: string;
  index: number;
}) {
  return (
    <motion.div
      className={`auth-list-item ${className ?? ""}`}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ x: 2 }}
      transition={{
        opacity: { duration: 0.42, delay: 0.18 + index * 0.075 },
        x: { duration: 0.22, delay: 0.18 + index * 0.075, ease: "easeOut" },
      }}
    >
      {children}
    </motion.div>
  );
}

export function AuthBadgeHover({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="auth-badge-hover rounded-full"
      whileHover={{ scale: 1.035 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
