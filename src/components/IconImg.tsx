import dashboardIcon from "@/assets/icons/dashboard.png";
import clientIcon from "@/assets/icons/client.png";
import advocateIcon from "@/assets/icons/advocate.png";
import casesIcon from "@/assets/icons/cases.png";
import hearingIcon from "@/assets/icons/hearing.png";
import invoiceIcon from "@/assets/icons/invoice.png";
import documentIcon from "@/assets/icons/document.png";
import expenseIcon from "@/assets/icons/expense.png";
import contactsIcon from "@/assets/icons/contacts.png";
import notesIcon from "@/assets/icons/notes.png";
import evidenceIcon from "@/assets/icons/evidence.png";
import adviceIcon from "@/assets/icons/advice.png";
import reportsIcon from "@/assets/icons/reports.png";
import settingsIcon from "@/assets/icons/settings.png";
import profileIcon from "@/assets/icons/profile.png";
import usersIcon from "@/assets/icons/users.png";
import tagIcon from "@/assets/icons/tag.png";
import matterIcon from "@/assets/icons/matter.png";

export const iconMap: Record<string, string> = {
  dashboard: dashboardIcon,
  client: clientIcon,
  advocate: advocateIcon,
  cases: casesIcon,
  hearing: hearingIcon,
  invoice: invoiceIcon,
  document: documentIcon,
  expense: expenseIcon,
  contacts: contactsIcon,
  notes: notesIcon,
  evidence: evidenceIcon,
  advice: adviceIcon,
  reports: reportsIcon,
  settings: settingsIcon,
  profile: profileIcon,
  users: usersIcon,
  tag: tagIcon,
  matter: matterIcon,
  "expense-type": invoiceIcon,
};

interface IconImgProps {
  name: string;
  className?: string;
  size?: number;
}

export function IconImg({ name, className = "w-4 h-4", size }: IconImgProps) {
  const src = iconMap[name];
  if (!src) return null;
  return (
    <img
      src={src}
      alt={name}
      className={`${className} object-contain dark:invert`}
      width={size || 16}
      height={size || 16}
      loading="lazy"
    />
  );
}
