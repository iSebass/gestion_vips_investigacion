"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Building2, FileText, Settings, BarChart2, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Investigadores', href: '/investigadores', icon: Users },
  { name: 'Grupos', href: '/grupos', icon: Building2 },
  { name: 'Productos', href: '/productos', icon: FileText },
  { name: 'Convocatorias Internas', href: '/convocatorias', icon: FolderOpen },
  { name: 'Reportes', href: '/reportes', icon: BarChart2 },
  { name: 'Configuración', href: '/configuracion', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col bg-[var(--color-card)] border-r border-[var(--color-border)] transition-colors">
      <div className="flex h-16 items-center px-6 border-b border-[var(--color-border)]">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <span className="text-white font-bold text-lg">V</span>
          </div>
          <span className="text-xl font-bold text-[var(--color-foreground)] tracking-tight">VIPS <span className="text-primary text-sm">UCEVA</span></span>
        </Link>
      </div>
      
      <div className="flex-1 overflow-y-auto py-6 px-4">
        <nav className="flex flex-col space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[var(--color-foreground)]"
                )}
              >
                <item.icon
                  className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0 transition-colors duration-200",
                    isActive ? "text-primary" : "text-slate-500 group-hover:text-slate-300"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-[var(--color-border)]">
        <div className="rounded-xl bg-slate-100 dark:bg-slate-800/50 p-4 border border-[var(--color-border)]">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">Sistema de Gestión</p>
          <p className="text-sm font-bold text-[var(--color-foreground)]">Investigativa VIPS</p>
          <p className="text-xs text-slate-500 mt-2">v2.0.0 (Next.js)</p>
        </div>
      </div>
    </div>
  );
}
