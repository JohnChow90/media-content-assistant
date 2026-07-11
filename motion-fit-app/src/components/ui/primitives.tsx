import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";

/* ── Button ──────────────────────────────────────────── */
type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-8 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  style,
  ...rest
}: ButtonProps) {
  const base: React.CSSProperties =
    variant === "primary"
      ? {
          background: "var(--primary)",
          color: "var(--primary-foreground)",
          border: "1px solid var(--primary)",
          boxShadow: "var(--shadow-sm)",
        }
      : variant === "secondary"
      ? {
          background: "var(--secondary)",
          color: "var(--secondary-foreground)",
          border: "1px solid var(--border)",
        }
      : variant === "outline"
      ? {
          background: "transparent",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
        }
      : variant === "ghost"
      ? {
          background: "transparent",
          color: "var(--foreground)",
          border: "1px solid transparent",
        }
      : {
          background: "var(--destructive)",
          color: "var(--destructive-foreground)",
          border: "1px solid var(--destructive)",
        };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium btn-press disabled:opacity-50 disabled:cursor-not-allowed ${buttonSizes[size]} ${className}`}
      style={{ fontFamily: "var(--font-sans)", ...base, ...style }}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ── LinkButton (路由跳转按钮) ───────────────────────── */
interface LinkButtonProps {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}
export function LinkButton({ to, variant, size, className, children }: LinkButtonProps) {
  return (
    <Link to={to} className="inline-block">
      <Button variant={variant} size={size} className={className} type="button">
        {children}
      </Button>
    </Link>
  );
}

/* ── Card ────────────────────────────────────────────── */
interface CardProps {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}
export function Card({ children, className = "", style }: CardProps) {
  return (
    <div
      className={className}
      style={{
        background: "var(--card)",
        borderRadius: 16,
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-xs)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ── Badge ───────────────────────────────────────────── */
type BadgeTone = "brand" | "neutral" | "success" | "error" | "info";
interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}
export function Badge({ children, tone = "neutral", className = "" }: BadgeProps) {
  const tones: Record<BadgeTone, React.CSSProperties> = {
    brand: { background: "var(--brand-50)", color: "var(--primary)" },
    neutral: { background: "var(--muted)", color: "var(--muted-foreground)" },
    success: { background: "var(--success-50)", color: "var(--success)" },
    error: { background: "var(--error-50)", color: "var(--error)" },
    info: { background: "#eef0fb", color: "#5b61c9" },
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg whitespace-nowrap ${className}`}
      style={{
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: 12,
        ...tones[tone],
      }}
    >
      {children}
    </span>
  );
}

/* ── PageHeader (页面标题) ───────────────────────────── */
interface PageHeaderProps {
  title: string;
  description?: string;
  children?: ReactNode;
}
export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1
          style={{
            margin: 0,
            fontFamily: "var(--font-display)",
            fontSize: "clamp(24px, 2.5vw, 32px)",
            fontWeight: 400,
            color: "var(--foreground)",
            lineHeight: 1.2,
            textWrap: "balance",
          }}
        >
          {title}
        </h1>
        {description && (
          <p
            className="mt-2"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              color: "var(--muted-foreground)",
            }}
          >
            {description}
          </p>
        )}
      </div>
      {children && <div className="flex items-center gap-2 shrink-0">{children}</div>}
    </div>
  );
}

/* ── EmptyState ──────────────────────────────────────── */
interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
}
export function EmptyState({ icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {icon && (
        <div
          className="mb-4 inline-flex items-center justify-center"
          style={{
            width: 48,
            height: 48,
            borderRadius: "var(--radius)",
            background: "var(--brand-50)",
            color: "var(--primary)",
          }}
        >
          {icon}
        </div>
      )}
      <h3
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 16,
          fontWeight: 600,
          color: "var(--foreground)",
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          className="mt-2 max-w-sm"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            color: "var(--muted-foreground)",
          }}
        >
          {description}
        </p>
      )}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
