import React from 'react';

interface ModuleHeaderProps {
  title: string;
  /** Só quando acrescenta algo que o título não diz. */
  description?: string;
  actions?: React.ReactNode;
}

/** Único dono do <h1> de cada página. */
export function ModuleHeader({ title, description, actions }: ModuleHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-3xl leading-[1.1] font-bold tracking-[-0.02em] text-ink 2xl:text-4xl">
          {title}
        </h1>
        {description && <p className="mt-2 leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
          {actions}
        </div>
      )}
    </header>
  );
}
