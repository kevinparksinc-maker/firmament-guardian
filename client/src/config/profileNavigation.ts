/** One canonical route map for the primary navigation destinations. */
export const PROFILE_TABS = [
  { href: "/", label: "Home", section: "home", icon: "House" },
  { href: "/chart", label: "Chart", section: "chart", icon: "Orbit" },
  { href: "/energy", label: "Energy", section: "energy", icon: "Zap" },
  { href: "/reading", label: "Reading", section: "reading", icon: "BookOpen" },
  { href: "/horary", label: "Horary", section: "horary", icon: "MessageCircleQuestion" },
] as const;

export type ProfileSection =
  | (typeof PROFILE_TABS)[number]["section"]
  | "explore"
  | "guide"
  | "profile";

export function isProfileRoute(path: string): boolean {
  return (
    PROFILE_TABS.some(tab => tab.href === path) ||
    path === "/explore" ||
    path === "/guide" ||
    path === "/profile"
  );
}
