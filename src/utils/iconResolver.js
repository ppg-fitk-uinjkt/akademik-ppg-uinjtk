import {
  LayoutDashboard,
  FileCheck2,
  BookOpenCheck,
  Video,
  CalendarDays,
  GraduationCap,
  Users,
  ShieldCheck,
  History,
  Settings,
  Sliders,
  Link2,
  FolderOpen,
  ClipboardCheck,
  UserCheck,
  Eye,
  BadgeCheck,
  UsersRound,
  FileSpreadsheet,
} from 'lucide-react';

const ICON_MAP = {
  LayoutDashboard,
  FileCheck2,
  BookOpenCheck,
  Video,
  CalendarDays,
  GraduationCap,
  Users,
  ShieldCheck,
  History,
  Settings,
  Sliders,
  Link2,
  FolderOpen,
  ClipboardCheck,
  UserCheck,
  Eye,
  BadgeCheck,
  UsersRound,
  FileSpreadsheet,
};

export function resolveIcon(name) {
  return ICON_MAP[name] || Link2;
}

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);
