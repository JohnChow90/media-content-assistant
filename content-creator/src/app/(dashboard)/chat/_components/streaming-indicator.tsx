"use client";

export function StreamingIndicator() {
  return (
    <div className="flex items-center gap-2 pl-9">
      <div className="flex gap-1">
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:0ms]" />
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:150ms]" />
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}
