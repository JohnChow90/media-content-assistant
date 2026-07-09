import type { ReactNode } from "react";

/* 小标题标签 */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="eyebrow font-heading">{children}</span>
  );
}

/* 卡片：锐角、边框、暗底 */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={`border bg-card p-4 ${className}`}
      style={{ borderRadius: "var(--radius)" }}
    >
      {children}
    </article>
  );
}

/* 卡片头：标题 + 副标题 + 右侧操作 */
export function CardHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="mt-0.5 text-lg leading-tight font-heading">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* 按钮 */
export function Button({
  children,
  variant = "default",
  size = "md",
  className = "",
  type = "button",
  onClick,
  disabled,
}: {
  children: ReactNode;
  variant?: "primary" | "outline" | "ghost" | "muted";
  size?: "sm" | "md" | "lg";
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const sizes: Record<string, string> = {
    sm: "min-h-8 px-3 text-[11px]",
    md: "min-h-10 px-4 text-xs",
    lg: "min-h-12 px-6 text-sm",
  };
  const variants: Record<string, string> = {
    primary:
      "bg-primary text-primary-foreground border border-primary hover:opacity-90",
    outline:
      "bg-transparent text-foreground border border-border hover:bg-accent",
    ghost:
      "bg-transparent text-foreground border border-transparent hover:bg-accent",
    muted: "bg-muted text-foreground border border-transparent hover:opacity-90",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`btn-press inline-flex items-center justify-center gap-2 uppercase tracking-[0.08em] font-heading ${sizes[size]} ${variants[variant]} ${className} disabled:opacity-50 disabled:cursor-not-allowed`}
      style={{ borderRadius: "var(--radius)" }}
    >
      {children}
    </button>
  );
}

/* 状态徽章 */
export function Badge({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "primary" | "chart1" | "muted" | "destructive";
}) {
  const tones: Record<string, string> = {
    primary: "bg-[rgba(0,255,133,0.1)] border-primary text-primary",
    chart1: "border-chart-1 text-chart-1 bg-[rgba(0,255,133,0.08)]",
    muted: "bg-muted border-border text-muted-foreground",
    destructive: "border-destructive text-destructive bg-[rgba(239,68,68,0.1)]",
  };
  return (
    <span
      className={`inline-flex items-center min-h-6 px-2 border text-[10px] uppercase tracking-wider ${tones[tone]}`}
      style={{ borderRadius: "var(--radius)" }}
    >
      {children}
    </span>
  );
}

/* 输入框（带图标） */
export function Input({
  icon,
  placeholder,
  type = "text",
  ariaLabel,
}: {
  icon?: ReactNode;
  placeholder?: string;
  type?: string;
  ariaLabel?: string;
}) {
  return (
    <span
      className="flex items-center gap-2 px-3 py-2.5 bg-input border border-border focus-within:border-ring focus-within:outline focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-1"
      style={{ borderRadius: "var(--radius)" }}
    >
      {icon}
      <input
        type={type}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
      />
    </span>
  );
}

/* 页面标题块 */
export function PageHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-4 px-6 py-5 border-b border-border bg-[rgba(3,3,3,0.88)] backdrop-blur-md sticky top-0 z-30">
      <div className="grid gap-1">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="text-2xl leading-none font-heading">{title}</h1>
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}

/* 空态 */
export function EmptyState({
  icon,
  title,
  desc,
}: {
  icon?: ReactNode;
  title: string;
  desc?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      {icon && <div className="text-muted-foreground">{icon}</div>}
      <p className="text-sm font-heading uppercase tracking-wider">{title}</p>
      {desc && <p className="text-xs text-muted-foreground max-w-xs">{desc}</p>}
    </div>
  );
}
