import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

const tones = {
  success: "border-success/40 bg-success/10 text-success",
  warning: "border-warning/40 bg-warning/10 text-warning",
  info: "border-info/40 bg-info/10 text-info",
  danger: "border-destructive/50 bg-destructive/10 text-destructive",
  muted: "border-border bg-muted text-muted-foreground",
} as const;

export function Pill({ tone, children, className }: { tone: keyof typeof tones; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("label-mono inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5", tones[tone], className)}>
      {children}
    </span>
  );
}

type Tone = keyof typeof tones;
const pick = (map: Record<string, readonly [Tone, string]>, key: string) => map[key] ?? (["muted", key] as const);

export function CaseStatusPill({ status }: { status: string }) {
  const [tone, label] = pick({ open: ["warning", "Open"], pending: ["info", "Pending"], solved: ["success", "Solved"] }, status);
  return <Pill tone={tone}>{label}</Pill>;
}

export function ReliabilityPill({ value }: { value: string }) {
  const [tone, label] = pick(
    {
      verified: ["success", "Verified source"],
      unverified: ["warning", "Not yet verified"],
      reported: ["info", "Reported, unconfirmed"],
    },
    value,
  );
  return <Pill tone={tone}>{label}</Pill>;
}

export function FlagStatusPill({ status }: { status: string }) {
  const [tone, label] = pick(
    {
      "needs-review": ["warning", "Needs review"],
      confirmed: ["success", "Confirmed by investigator"],
      dismissed: ["muted", "Dismissed"],
    },
    status,
  );
  return <Pill tone={tone}>{label}</Pill>;
}

export function FootageStatusPill({ status }: { status: string }) {
  const [tone, label] = pick(
    { pending: ["warning", "Awaiting approval"], approved: ["success", "Approved"], denied: ["danger", "Denied"] },
    status,
  );
  return <Pill tone={tone}>{label}</Pill>;
}

export function AiPill({ children = "AI suggestion — not proof" }: { children?: React.ReactNode }) {
  return (
    <Pill tone="info">
      <Sparkles className="size-3" aria-hidden />
      {children}
    </Pill>
  );
}
