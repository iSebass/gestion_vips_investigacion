'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Sidebar() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/investigadores', label: 'Investigadores', icon: '👥' },
    { href: '/productos', label: 'Producción', icon: '📝' },
    { href: '/convocatorias', label: 'Convocatorias Internas', icon: '🎯' },
    { href: '/reportes', label: 'Reportes y Analítica', icon: '📈' },
  ];

  return (
    <aside className="w-64 min-h-screen bg-slate-900/80 backdrop-blur-xl border-r border-slate-800 flex flex-col fixed left-0 top-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-white bg-clip-text text-transparent bg-gradient-to-r from-primary to-emerald-400">
          VIPS <span className="font-light text-slate-400 text-sm block mt-1">Investigación</span>
        </h1>
      </div>
      
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive 
                  ? 'bg-primary/20 text-primary font-medium border border-primary/30 shadow-[0_0_15px_rgba(59,130,246,0.15)]' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 m-4 glass-panel bg-slate-800/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-emerald-500 flex items-center justify-center text-white font-bold">
            G
          </div>
          <div>
            <p className="text-sm font-medium text-white">Gestor VIPS</p>
            <p className="text-xs text-slate-400">Admin</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
