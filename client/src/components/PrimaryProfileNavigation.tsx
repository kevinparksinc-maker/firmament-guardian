import { Link, useLocation } from "wouter";
import { BookOpen, Diamond, House, MessageCircleQuestion, Zap } from "lucide-react";
import { useProfileSession } from "@/contexts/ProfileSessionContext";

export function PrimaryProfileNavigation() {
  const { profile } = useProfileSession();
  const [path] = useLocation();
  if (!profile) return null;

  const navItems = [
    { href: "/", label: "Home", Icon: House, active: path === "/" },
    { href: "/chart", label: "Chart", Icon: Diamond, active: path === "/chart" },
    {
      href: "/energy",
      label: "Energy",
      Icon: Zap,
      active:
        path.startsWith("/energy") ||
        path === "/forecast" ||
        path === "/transit-sky",
    },
    {
      href: "/reading",
      label: "Reading",
      Icon: BookOpen,
      active:
        path.startsWith("/reading") ||
        path === "/life-story" ||
        path === "/guide",
    },
    {
      href: "/horary",
      label: "Horary",
      Icon: MessageCircleQuestion,
      active: path === "/horary",
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation dock"
      className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t border-white/10 bg-[#070A12]/95 px-2 py-1 pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(0,0,0,0.6)] backdrop-blur-xl md:hidden"
    >
      {navItems.map(item => {
        const Icon = item.Icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center text-[11px] font-medium transition-colors duration-150 active:scale-95 ${
              item.active
                ? "bg-[#D9B66F]/12 font-semibold text-[#FDE68A]"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon size={18} strokeWidth={item.active ? 2.2 : 1.75} aria-hidden="true" />
            <span className="tracking-tight">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
