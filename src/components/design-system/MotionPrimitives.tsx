import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  revealUpVariants,
  staggerContainerVariants,
  staggerItemVariants,
  VIEWPORT_ONCE,
} from "@/lib/motion";

export interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const Reveal: React.FC<RevealProps> = ({ children, delay = 0, className }) => (
  <motion.div
    variants={revealUpVariants}
    initial="hidden"
    whileInView="visible"
    viewport={VIEWPORT_ONCE}
    transition={{ delay }}
    className={cn(className)}
  >
    {children}
  </motion.div>
);

export interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({ children, className }) => (
  <motion.div
    variants={staggerContainerVariants}
    initial="hidden"
    whileInView="visible"
    viewport={VIEWPORT_ONCE}
    className={cn(className)}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <motion.div variants={staggerItemVariants} className={cn("h-full", className)}>
    {children}
  </motion.div>
);
