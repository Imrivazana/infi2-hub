import { CalendarRange, FileCheck2, Grid3x3, LayoutDashboard, Library, Repeat2, Timer, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: "/" | "/session" | "/units" | "/review" | "/exams" | "/plan" | "/resources";
  label: string;
  icon: LucideIcon;
  /** shown in the phone's bottom bar */
  primary?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/", label: "היום", icon: LayoutDashboard, primary: true },
  { href: "/session", label: "סשן לימוד", icon: Timer, primary: true },
  { href: "/units", label: "יחידות", icon: Grid3x3, primary: true },
  { href: "/review", label: "חזרה", icon: Repeat2, primary: true },
  { href: "/exams", label: "בחינות", icon: FileCheck2 },
  { href: "/plan", label: "תוכנית", icon: CalendarRange },
  { href: "/resources", label: "משאבים", icon: Library },
];

export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
