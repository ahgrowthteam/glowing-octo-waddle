import React from 'react';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';

export default function AuthShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <Navbar />
            <main id="main-content" className="flex-1 grid place-items-center px-4 py-12 sm:py-20">
                <div className="w-full max-w-md rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-card">
                    {children}
                </div>
            </main>
            <Footer />
        </div>
    );
}
