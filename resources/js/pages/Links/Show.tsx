import { Head, Link, usePoll } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

import { createQrSvg, generateQrMatrix, qrMatrixToSvgPath } from '../../lib/qr';

interface LinkItem {
    id: number;
    slug: string;
    short_url: string;
    target_url: string;
    title: string | null;
    has_password: boolean;
    is_active: boolean;
    is_expired: boolean;
    expires_at: string | null;
    clicks_count: number;
    last_clicked_at: string | null;
    created_at: string;
}

interface DailyPoint {
    date: string;
    clicks: number;
}

interface BreakdownItem {
    label: string;
    count: number;
}

interface Props {
    link: LinkItem;
    daily: DailyPoint[];
    referrers: BreakdownItem[];
    devices: BreakdownItem[];
    browsers: BreakdownItem[];
    operating_systems: BreakdownItem[];
}

function formatDay(ymd: string): string {
    const date = new Date(`${ymd}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) {
        return ymd;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
    }).format(date);
}

export default function Show({ link, daily, referrers, devices, browsers, operating_systems }: Props) {
    const [copied, setCopied] = useState(false);

    usePoll(4000, {
        only: ['link', 'daily', 'referrers', 'devices', 'browsers', 'operating_systems'],
    });
    const [qrDownloadUrl, setQrDownloadUrl] = useState<string | null>(null);

    const qrData = useMemo(() => {
        try {
            const matrix = generateQrMatrix(link.short_url);
            return {
                size: matrix.size,
                path: qrMatrixToSvgPath(matrix),
            };
        } catch {
            return null;
        }
    }, [link.short_url]);

    useEffect(() => {
        if (!qrData) {
            setQrDownloadUrl(null);
            return;
        }
        const svg = createQrSvg(link.short_url);
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        setQrDownloadUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [link.short_url, qrData]);

    const maxDaily = Math.max(1, ...daily.map((point) => point.clicks));

    function copyShortUrl() {
        if (!navigator.clipboard) {
            return;
        }
        void navigator.clipboard
            .writeText(link.short_url)
            .then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
            })
            .catch(() => undefined);
    }

    return (
        <>
            <Head title={`Statistik /${link.slug} - Shortlink`} />

            <div className="min-h-screen bg-canvas text-ink">
                <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-xs">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-xs font-medium text-ink-muted transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:text-sm"
                        >
                            <BackIcon />
                            <span>Semua tautan</span>
                        </Link>

                        <button
                            type="button"
                            onClick={copyShortUrl}
                            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 ${
                                copied
                                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                                    : 'border-line bg-surface text-ink hover:bg-surface-muted'
                            }`}
                        >
                            <CopyIcon />
                            <span>{copied ? 'Tersalin' : 'Salin tautan'}</span>
                        </button>
                    </div>
                </header>

                <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
                    <section className="rounded-2xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-bold tracking-tight text-ink">
                                        {link.title?.trim() || `/${link.slug}`}
                                    </h1>
                                    {link.is_expired ? (
                                        <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-400">
                                            Kedaluwarsa
                                        </span>
                                    ) : !link.is_active ? (
                                        <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                                            Nonaktif
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                                            Aktif
                                        </span>
                                    )}
                                </div>

                                <a
                                    href={link.short_url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="mt-1 inline-block font-mono text-sm font-semibold text-brand-ink hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
                                >
                                    {link.short_url}
                                </a>

                                <p className="mt-1 truncate text-xs text-ink-muted">{link.target_url}</p>
                            </div>

                            <div className="shrink-0 rounded-xl border border-line bg-canvas px-4 py-3 text-left sm:text-right">
                                <p className="text-xs font-medium text-ink-muted">Total klik</p>
                                <p className="text-3xl font-bold tracking-tight text-brand-ink tabular-nums">
                                    {link.clicks_count}
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs sm:p-6">
                            <h2 className="text-sm font-semibold text-ink">Klik harian</h2>
                            <p className="mt-0.5 text-xs text-ink-muted">Jumlah klik yang tercatat per hari (UTC).</p>

                            {daily.length === 0 ? (
                                <div className="mt-6 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas/60 px-4 text-center">
                                    <p className="text-sm font-medium text-ink">Belum ada klik tercatat.</p>
                                    <p className="mt-1 text-xs text-ink-muted">
                                        Buka tautan pendek di tab baru, lalu refresh halaman ini.
                                    </p>
                                </div>
                            ) : (
                                <div
                                    role="list"
                                    aria-label="Grafik klik harian"
                                    className="mt-6 flex h-52 items-end gap-2 overflow-x-auto pb-1"
                                >
                                    {daily.map((point) => {
                                        const pct = Math.max(8, Math.round((point.clicks / maxDaily) * 100));
                                        const dayLabel = formatDay(point.date);
                                        return (
                                            <div
                                                key={point.date}
                                                role="listitem"
                                                aria-label={`${dayLabel}: ${point.clicks} klik`}
                                                title={`${dayLabel}: ${point.clicks} klik`}
                                                className="flex min-w-12 flex-1 flex-col items-center gap-1.5"
                                            >
                                                <span className="text-xs font-medium text-ink tabular-nums">
                                                    {point.clicks}
                                                </span>
                                                <div className="flex h-36 w-full items-end justify-center">
                                                    <div
                                                        style={{ height: `${pct}%` }}
                                                        className="w-full max-w-10 rounded-t-md bg-brand-ink/85 transition-all hover:bg-brand-ink"
                                                    />
                                                </div>
                                                <span className="text-xs text-ink-subtle">{dayLabel}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 text-center shadow-2xs sm:p-6">
                            <div className="w-full text-left">
                                <h2 className="text-sm font-semibold text-ink">Kode QR</h2>
                                <p className="mt-0.5 text-xs text-ink-muted">Pindai langsung dari kamera HP.</p>
                            </div>

                            <div className="rounded-xl border border-line bg-white p-3">
                                {qrData ? (
                                    <svg
                                        role="img"
                                        aria-label={`Kode QR untuk ${link.short_url}`}
                                        viewBox={`0 0 ${qrData.size + 4} ${qrData.size + 4}`}
                                        width={176}
                                        height={176}
                                        shapeRendering="crispEdges"
                                        className="size-44"
                                    >
                                        <rect width={qrData.size + 4} height={qrData.size + 4} fill="#ffffff" />
                                        <path transform="translate(2,2)" d={qrData.path} fill="#000000" />
                                    </svg>
                                ) : (
                                    <div className="flex size-44 items-center justify-center text-xs text-ink-muted">
                                        URL terlalu panjang untuk QR
                                    </div>
                                )}
                            </div>

                            {qrDownloadUrl && (
                                <a
                                    href={qrDownloadUrl}
                                    download={`qr-${link.slug}.svg`}
                                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                                >
                                    Unduh gambar QR
                                </a>
                            )}
                        </div>
                    </section>

                    <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <BreakdownCard title="Asal kunjungan (Referrer)" items={referrers} />
                        <BreakdownCard title="Perangkat" items={devices} />
                        <BreakdownCard title="Browser" items={browsers} />
                        <BreakdownCard title="Sistem operasi" items={operating_systems} />
                    </section>
                </main>
            </div>
        </>
    );
}

function BreakdownCard({ title, items }: { title: string; items: BreakdownItem[] }) {
    const total = items.reduce((sum, item) => sum + item.count, 0);

    return (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
            <h3 className="text-sm font-semibold text-ink">{title}</h3>

            {items.length === 0 ? (
                <p className="mt-4 text-xs text-ink-subtle">Belum ada data.</p>
            ) : (
                <ul className="mt-4 flex flex-col gap-3">
                    {items.slice(0, 6).map((item) => {
                        const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
                        return (
                            <li key={item.label} className="flex flex-col gap-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="truncate font-medium text-ink">{item.label}</span>
                                    <span className="shrink-0 text-ink-muted tabular-nums">
                                        {item.count} ({percent}%)
                                    </span>
                                </div>
                                <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                                    <div
                                        style={{ width: `${Math.max(3, percent)}%` }}
                                        className="h-full rounded-full bg-brand/80"
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

function BackIcon() {
    return (
        <svg
            className="size-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <path d="M12.5 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function CopyIcon() {
    return (
        <svg
            className="size-3.5"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <rect x="7" y="7" width="9" height="9" rx="1.5" />
            <path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7" />
        </svg>
    );
}
