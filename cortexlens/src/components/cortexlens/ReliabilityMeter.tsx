"use client";

import { motion } from "framer-motion";

interface ReliabilityMeterProps {
  value: number;
  failureThreshold: number;
}

export function ReliabilityMeter({ value, failureThreshold }: ReliabilityMeterProps) {
  const color =
    value >= 80 ? "#22C55E" : value >= 60 ? "#EAB308" : value >= 40 ? "#F97316" : "#EF4444";

  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center py-4">
      <div className="relative h-36 w-36">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#1f2937" strokeWidth="8" />
          <motion.circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={value}
            initial={{ scale: 0.9, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            className="font-mono text-3xl font-bold text-zinc-50"
          >
            {value}
          </motion.span>
          <span className="text-xs text-zinc-500">reliability</span>
        </div>
      </div>
      <p className="mt-2 font-mono text-xs text-zinc-500">
        Failure Threshold: {failureThreshold.toLocaleString()} tokens
      </p>
    </div>
  );
}
