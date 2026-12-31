import React, { useEffect, useRef } from 'react';

interface AutoTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
}

export function AutoTextarea({
  minRows = 2,
  className = '',
  value,
  onChange,
  ...rest
}: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, minRows * 24 + 16)}px`;
  }, [value, minRows]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={onChange}
      className={`w-full resize-none overflow-hidden rounded-lg bg-[#0e1118] border border-stone-700/80 px-3 py-2 text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/40 transition-colors leading-relaxed ${className}`}
      {...rest}
    />
  );
}
