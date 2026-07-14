"use client"

import React from 'react';
import { Bell, Menu } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-background)]/80 px-6 backdrop-blur-md transition-colors">
      <div className="flex items-center gap-4 lg:hidden">
        <Button variant="ghost" size="icon" className="text-slate-500 hover:text-[var(--color-foreground)]">
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex flex-1 items-center justify-end gap-4 lg:gap-8">
        {/* Right side actions */}
        <div className="flex items-center gap-3">
          <ThemeToggle />
          
          <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-[var(--color-foreground)]">
            <Bell className="h-5 w-5" />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary ring-2 ring-[var(--color-background)]"></span>
          </Button>
          
          <div className="h-8 w-8 ml-2 rounded-full bg-gradient-to-tr from-primary to-rose-400 flex items-center justify-center border border-white/20 shadow-md cursor-pointer hover:opacity-90 transition-opacity">
            <span className="text-sm font-bold text-white">AD</span>
          </div>
        </div>
      </div>
    </header>
  );
}
