import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, children, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6',
        className
      )}
    >
      <div className="min-w-0">
        <h1
          className="font-display font-normal leading-tight text-foreground"
          style={{
            fontSize: 'clamp(24px, 2.5vw, 32px)',
            textWrap: 'balance' as React.CSSProperties['textWrap'],
          }}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex items-center gap-2 shrink-0">{children}</div>
      )}
    </div>
  );
}
