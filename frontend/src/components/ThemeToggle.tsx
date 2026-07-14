"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/Button";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // useEffect solo corre en el cliente, evitando hidratación errónea
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="w-9 h-9 text-slate-500 opacity-50 cursor-default">
        <Sun className="h-[1.2rem] w-[1.2rem] hidden dark:block" />
        <Moon className="h-[1.2rem] w-[1.2rem] block dark:hidden" />
        <span className="sr-only">Cargando tema</span>
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="w-9 h-9 text-slate-500 hover:text-[var(--color-foreground)] hover:bg-[var(--color-border)] transition-colors"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] hidden dark:block text-amber-500" />
      <Moon className="h-[1.2rem] w-[1.2rem] block dark:hidden text-slate-700" />
      <span className="sr-only">Cambiar tema</span>
    </Button>
  );
}
