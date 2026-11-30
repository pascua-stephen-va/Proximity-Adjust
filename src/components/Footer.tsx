import React from 'react';
import { motion } from 'motion/react';
import { ProximityLogoIcon } from './ProximityLogo';

export function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
      className="mt-12 bg-[#001736] dark:bg-[#040D1E] text-white border-t border-white/10 print:hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <ProximityLogoIcon className="w-9 h-5 shrink-0" />
            <div className="text-xs text-sky-100/80">
              <span className="font-bold text-white">Proximity Outsourcing LLC</span>
              <span className="mx-2 text-white/25" aria-hidden="true">·</span>
              <span>Austin, TX 78702</span>
            </div>
          </div>

          {/* Direct Operations Contact */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-200/80">
            <a
              href="mailto:karla@proximityoutsourcing.com"
              className="hover:text-[#00B2FF] transition-colors"
            >
              karla@proximityoutsourcing.com
            </a>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="tabular-nums">+1 765 640 9840</span>
            <span className="text-white/25 hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-sky-300/70">NDA Protected · &copy; 2026</span>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
