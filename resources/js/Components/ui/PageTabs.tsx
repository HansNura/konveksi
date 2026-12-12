import { Link } from '@inertiajs/react';

export type PageTab = {
    label: string;
    shortLabel?: string;
    href: string;
    active: boolean;
};

export default function PageTabs({
    tabs,
    ariaLabel,
}: {
    tabs: PageTab[];
    ariaLabel: string;
}) {
    return (
        <div
            className="pill no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto p-1.5"
            role="tablist"
            aria-label={ariaLabel}
        >
            {tabs.map((tab) => (
                <Link
                    key={tab.href}
                    href={tab.href}
                    role="tab"
                    aria-selected={tab.active}
                    preserveScroll
                    className={`tab ${tab.active ? 'active' : ''}`}
                >
                    {tab.shortLabel ? (
                        <>
                            <span className="sm:hidden">{tab.shortLabel}</span>
                            <span className="hidden sm:inline">
                                {tab.label}
                            </span>
                        </>
                    ) : (
                        tab.label
                    )}
                </Link>
            ))}
        </div>
    );
}
