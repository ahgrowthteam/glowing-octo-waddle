import React from "react";

export default function Ghost({ size = 20, className = "" }: { size?: number; className?: string }) {
    return (
        <span
            className={`inline-flex items-center justify-center rounded-full overflow-hidden bg-[#0B1312] ring-1 ring-white/15 shrink-0 p-[2px] ${className}`}
            style={{ width: size, height: size }}
        >
            <img src="/images/logo.webp" alt="" width={size} height={size} className="w-full h-full object-contain" />
        </span>
    );
}
