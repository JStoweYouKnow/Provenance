"use client";

import { motion } from "framer-motion";
import { Search } from "lucide-react";

export function ScanningView({ filename }: { filename: string }) {
  return (
    <div className="animate-fade flex flex-col items-center justify-center p-12 text-center" style={{ minHeight: "260px" }}>
      <div className="relative mb-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="rounded-full flex items-center justify-center p-4 border border-dashed"
          style={{ borderColor: "var(--color-accent)", color: "var(--color-accent)" }}
        >
          <Search size={24} />
        </motion.div>
      </div>
      
      <p className="text-[15px] font-medium mb-1" style={{ color: "var(--color-text)" }}>
        Analyzing video provenance...
      </p>
      <p className="text-[13px] break-all max-w-sm" style={{ color: "var(--color-muted)" }}>
        {filename}
      </p>

      <div className="mt-8 w-48 h-1 rounded-full overflow-hidden" style={{ background: "var(--color-border)" }}>
        <motion.div
          animate={{ x: ["-100%", "100%"] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          className="h-full w-1/2 rounded-full"
          style={{ background: "var(--color-accent)" }}
        />
      </div>
    </div>
  );
}
