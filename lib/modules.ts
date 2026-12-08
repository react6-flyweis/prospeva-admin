import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BriefcaseBusiness,
  Banknote,
  Bot,
  Building2,
  CircleDollarSign,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Gauge,
  HandCoins,
  Headphones,
  Inbox,
  Landmark,
  LayoutDashboard,
  Link2,
  Network,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * A screen in the admin app. `key` is its Admin Control API slug (`/adminControl/<key>`), which is also
 * its URL path (except Overview, served at "/").
 */
export type PageDef = {
  slug: string;
  name: string;
  key: string;
  icon: LucideIcon;
  /** Linked pages: signed in, but full-width outside the dashboard (no sidebar). */
  standalone?: boolean;
};

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A page backed by the API; its slug comes from the name unless given. */
const p = (name: string, icon: LucideIcon, slug = slugify(name)): PageDef => ({ name, icon, slug, key: slug || "overview" });

export const NAV: { group: string; items: PageDef[] }[] = [
  {
    group: "Command",
    items: [
      p("Overview", LayoutDashboard, ""),
      p("Exception Center", AlertTriangle),
      p("Customers", Users),
      p("Organizations", Building2),
      p("Employers", Landmark),
      p("Employer 360", Gauge),
      p("Employer Reliability", Activity),
      p("View as User", Search),
      p("Onboarding & KYC", BadgeCheck),
    ],
  },
  {
    group: "Money movement",
    items: [
      p("Payroll Operations", Banknote),
      p("Transactions", ReceiptText),
      p("Ledger Explorer", FileText),
      p("Payment Rails", Network),
      p("Connectivity Operations", RefreshCw),
      p("Agents", Store),
      p("Lenders", HandCoins),
      p("Loan Eligibility", ShieldCheck),
      p("Bills & Vendors", Zap),
    ],
  },
  {
    group: "Control",
    items: [
      p("Operations Center", Inbox, "operations"),
      p("Risk & Fraud", ShieldAlert),
      p("Account Restrictions", ShieldCheck),
      p("Reconciliation", RefreshCw),
      p("Incident Command", Activity),
      p("Support Cases", Headphones),
      p("Partner Management", Building2),
      p("Fees & FX", SlidersHorizontal),
      p("Revenue & Settlements", CircleDollarSign),
      p("Compliance", ShieldCheck),
      p("Approvals", ClipboardCheck),
    ],
  },
  {
    group: "Platform",
    items: [
      p("Privacy & Consent", ShieldCheck),
      p("Feature Controls", SlidersHorizontal),
      p("Launch Readiness", ClipboardCheck),
      p("ProspevaAI", Bot, "prospeva-ai"),
      p("Reports", FileText),
      p("Audit Log", FileCheck2),
      p("Roles & Access", Users),
      p("Settings", Settings),
    ],
  },
  {
    group: "Linked",
    items: [
      { ...p("Employer & business approvals", BriefcaseBusiness, "applications"), standalone: true },
      { ...p("Portal connections", Link2, "connections"), standalone: true },
    ],
  },
];

export const PAGES = NAV.flatMap((g) => g.items);

/** Old or alternate paths that should land on a page. */
const ALIASES: Record<string, string> = { dashboard: "", overview: "", prospevaai: "prospeva-ai" };

export function pageFromPath(pathname: string): PageDef | undefined {
  const raw = decodeURIComponent(pathname.replace(/^\/+|\/+$/g, "").split("/")[0] || "");
  const slug = raw in ALIASES ? ALIASES[raw] : raw;
  return PAGES.find((x) => x.slug === slug);
}

/** Finds a page by API slug or URL slug (search results, notifications and links use API slugs). */
export const pageByKey = (key: string) => PAGES.find((x) => x.key === key || x.slug === key);
export const hrefFor = (page: PageDef) => "/" + page.slug;

/** "affectedParty" -> "Affected party", "payeInLrd" -> "Paye in lrd" */
export function humanize(key: string) {
  const s = key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
