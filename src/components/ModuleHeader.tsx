import React from 'react';

interface ModuleHeaderProps {
  title: string;
  description: string;
  /** Small editorial kicker above the title (e.g. section of the notebook). */
  eyebrow?: string;
  actions?: React.ReactNode;
}

/** Single <h1> owner for every page; Layout's top bar only shows a breadcrumb. */
export function ModuleHeader({ title, description, eyebrow, actions }: ModuleHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-serif text-3xl font-semibold leading-[1.1] tracking-[-0.015em] text-ink sm:text-[2.125rem]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
          {description}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 lg:max-w-[30rem] lg:shrink-0 lg:justify-end xl:max-w-[42rem]">
          {actions}
        </div>
      )}
    </header>
  );
}
