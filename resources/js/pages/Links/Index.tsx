import { Head, Link, router, useForm, usePage, usePoll } from '@inertiajs/react';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';

interface AuthUser {
    id: number;
    name: string;
    email: string;
}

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

interface Stats {
    total_links: number;
    total_clicks: number;
    active_links: number;
}

interface PageProps {
    links: LinkItem[];
    stats: Stats;
}

interface LinkFormData {
    target_url: string;
    slug: string;
    title: string;
    password: string;
    remove_password: boolean;
    expires_at: string;
    is_active: boolean;
}

type StatusFilter = 'all' | 'active' | 'inactive' | 'protected';

const EMPTY_FORM: LinkFormData = {
    target_url: '',
    slug: '',
    title: '',
    password: '',
    remove_password: false,
    expires_at: '',
    is_active: true,
};

function toLocalDateTimeInput(iso: string | null): string {
    if (!iso) {
        return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoTimestamp(localValue: string): string {
    if (!localValue.trim()) {
        return '';
    }
    const date = new Date(localValue);
    return Number.isNaN(date.getTime()) ? localValue : date.toISOString();
}

function formatDate(iso: string | null): string {
    if (!iso) {
        return '—';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export default function Index({ links, stats }: PageProps) {
    const page = usePage<{ user?: AuthUser | null }>();
    const currentUser = page.props.user ?? null;
    const toastMessage = typeof page.flash.toast === 'string' ? page.flash.toast : null;

    const [formOpen, setFormOpen] = useState(false);
    const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [visibleToast, setVisibleToast] = useState<string | null>(toastMessage);
    const formSectionRef = useRef<HTMLElement>(null);
    const targetInputRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, put, processing, errors, clearErrors, transform } = useForm<LinkFormData>(EMPTY_FORM);
    const { start: startPolling, stop: stopPolling } = usePoll(4000, {
        only: ['links', 'stats'],
    });

    useEffect(() => {
        if (formOpen || confirmDeleteId !== null) {
            stopPolling();
            return;
        }
        startPolling();
    }, [formOpen, confirmDeleteId, startPolling, stopPolling]);

    useEffect(() => {
        if (!formOpen) {
            return;
        }
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        formSectionRef.current?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'nearest',
        });
        targetInputRef.current?.focus({ preventScroll: true });
    }, [formOpen, editingLink?.id]);

    useEffect(() => {
        if (!toastMessage) {
            return;
        }
        setVisibleToast(toastMessage);
        const timer = window.setTimeout(() => setVisibleToast(null), 3200);
        return () => window.clearTimeout(timer);
    }, [toastMessage]);

    const filteredLinks = useMemo(() => {
        const query = search.trim().toLowerCase();

        return links.filter((link) => {
            if (statusFilter === 'active' && (!link.is_active || link.is_expired)) {
                return false;
            }
            if (statusFilter === 'inactive' && link.is_active && !link.is_expired) {
                return false;
            }
            if (statusFilter === 'protected' && !link.has_password) {
                return false;
            }
            if (!query) {
                return true;
            }
            const haystack = `${link.slug} ${link.title ?? ''} ${link.target_url}`.toLowerCase();
            return haystack.includes(query);
        });
    }, [links, search, statusFilter]);

    function openCreateForm() {
        setEditingLink(null);
        clearErrors();
        setData(EMPTY_FORM);
        setFormOpen(true);
    }

    function openEditForm(link: LinkItem) {
        setEditingLink(link);
        clearErrors();
        setData({
            target_url: link.target_url,
            slug: link.slug,
            title: link.title ?? '',
            password: '',
            remove_password: false,
            expires_at: toLocalDateTimeInput(link.expires_at),
            is_active: link.is_active,
        });
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setEditingLink(null);
        clearErrors();
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        transform((current) => ({
            ...current,
            slug: current.slug.trim(),
            title: current.title.trim(),
            password: current.password,
            expires_at: toIsoTimestamp(current.expires_at),
        }));

        if (editingLink) {
            put(`/links/${editingLink.id}`, {
                preserveScroll: true,
                onSuccess: () => closeForm(),
            });
            return;
        }

        post('/links', {
            preserveScroll: true,
            onSuccess: () => closeForm(),
        });
    }

    function handleCopy(link: LinkItem) {
        if (!navigator.clipboard) {
            return;
        }
        void navigator.clipboard
            .writeText(link.short_url)
            .then(() => {
                setCopiedId(link.id);
                window.setTimeout(() => {
                    setCopiedId((current) => (current === link.id ? null : current));
                }, 1800);
            })
            .catch(() => undefined);
    }

    function handleDelete(linkId: number) {
        if (deletingId !== null) {
            return;
        }
        setDeletingId(linkId);
        router.delete(`/links/${linkId}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeletingId(null);
                setConfirmDeleteId(null);
            },
        });
    }

    return (
        <>
            <Head title="Dashboard - Shortlink" />

            <div className="min-h-screen bg-canvas text-ink">
                <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-xs">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                        <div className="flex items-baseline gap-3">
                            <span className="text-xl font-bold tracking-tight text-ink">Shortlink</span>
                            {currentUser && (
                                <span className="hidden text-xs text-ink-muted sm:inline">{currentUser.name}</span>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5 sm:gap-3">
                            {visibleToast && (
                                <div
                                    role="status"
                                    aria-live="polite"
                                    className="hidden items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink sm:inline-flex"
                                >
                                    <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                                    {visibleToast}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={openCreateForm}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-canvas shadow-2xs transition hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:text-sm"
                            >
                                <PlusIcon />
                                <span>Buat tautan</span>
                            </button>

                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink-muted transition hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                            >
                                Keluar
                            </Link>
                        </div>
                    </div>
                </header>

                {visibleToast && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-medium text-ink shadow-md sm:hidden"
                    >
                        <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                        {visibleToast}
                    </div>
                )}

                <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
                    <section aria-label="Ringkasan" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
                            <p className="text-xs font-medium text-ink-muted">Total tautan</p>
                            <p className="mt-2 text-3xl font-bold tracking-tight text-ink tabular-nums">
                                {stats.total_links}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
                            <p className="text-xs font-medium text-ink-muted">Tautan aktif</p>
                            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-400 tabular-nums">
                                {stats.active_links}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
                            <p className="text-xs font-medium text-ink-muted">Total klik</p>
                            <p className="mt-2 text-3xl font-bold tracking-tight text-brand-ink tabular-nums">
                                {stats.total_clicks}
                            </p>
                        </div>
                    </section>

                    {formOpen && (
                        <section
                            ref={formSectionRef}
                            aria-label={editingLink ? 'Ubah tautan' : 'Buat tautan baru'}
                            className="scroll-mt-20 rounded-2xl border border-brand/30 bg-surface p-5 shadow-sm sm:p-6"
                        >
                            <div className="mb-5 flex items-center justify-between gap-4 border-b border-line pb-3.5">
                                <div>
                                    <h2 className="text-lg font-semibold tracking-tight text-ink">
                                        {editingLink ? `Ubah /${editingLink.slug}` : 'Buat tautan pendek'}
                                    </h2>
                                    <p className="text-xs text-ink-muted">
                                        {editingLink
                                            ? 'Perbarui tujuan, masa berlaku, atau pengaturan akses.'
                                            : 'Kosongkan slug untuk membuat kode acak otomatis.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    aria-label="Tutup form"
                                    className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:min-w-9"
                                >
                                    <CloseIcon />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5 sm:col-span-2">
                                    <label htmlFor="target_url" className="text-xs font-medium text-ink">
                                        URL tujuan
                                    </label>
                                    <input
                                        ref={targetInputRef}
                                        id="target_url"
                                        type="url"
                                        required
                                        value={data.target_url}
                                        onChange={(event) => setData('target_url', event.target.value)}
                                        placeholder="https://contoh.com/halaman-panjang"
                                        aria-invalid={Boolean(errors.target_url)}
                                        aria-describedby={errors.target_url ? 'target-url-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                    />
                                    {errors.target_url && (
                                        <p id="target-url-error" className="text-xs font-medium text-red-400">
                                            {errors.target_url}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="slug" className="text-xs font-medium text-ink">
                                        Custom slug {editingLink ? '' : '(opsional)'}
                                    </label>
                                    <input
                                        id="slug"
                                        type="text"
                                        value={data.slug}
                                        onChange={(event) => setData('slug', event.target.value)}
                                        placeholder="mis. promo-desember"
                                        aria-invalid={Boolean(errors.slug)}
                                        aria-describedby={errors.slug ? 'slug-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                    />
                                    {errors.slug && (
                                        <p id="slug-error" className="text-xs font-medium text-red-400">
                                            {errors.slug}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="title" className="text-xs font-medium text-ink">
                                        Label / judul (opsional)
                                    </label>
                                    <input
                                        id="title"
                                        type="text"
                                        value={data.title}
                                        onChange={(event) => setData('title', event.target.value)}
                                        placeholder="mis. Portofolio GitHub"
                                        aria-invalid={Boolean(errors.title)}
                                        aria-describedby={errors.title ? 'title-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                    />
                                    {errors.title && (
                                        <p id="title-error" className="text-xs font-medium text-red-400">
                                            {errors.title}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="expires_at" className="text-xs font-medium text-ink">
                                        Kedaluwarsa pada (opsional)
                                    </label>
                                    <input
                                        id="expires_at"
                                        type="datetime-local"
                                        value={data.expires_at}
                                        onChange={(event) => setData('expires_at', event.target.value)}
                                        aria-invalid={Boolean(errors.expires_at)}
                                        aria-describedby={errors.expires_at ? 'expires-at-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                    />
                                    {errors.expires_at && (
                                        <p id="expires-at-error" className="text-xs font-medium text-red-400">
                                            {errors.expires_at}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="password" className="text-xs font-medium text-ink">
                                        {editingLink ? 'Ganti kata sandi (opsional)' : 'Proteksi kata sandi (opsional)'}
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        disabled={data.remove_password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        placeholder={
                                            editingLink?.has_password
                                                ? 'Kosongkan untuk pertahankan sandi lama'
                                                : 'Kosongkan jika publik'
                                        }
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={errors.password ? 'link-password-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none disabled:opacity-50 sm:min-h-10"
                                    />
                                    {errors.password && (
                                        <p id="link-password-error" className="text-xs font-medium text-red-400">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                {editingLink && (
                                    <div className="flex flex-wrap items-center gap-5 pt-1 sm:col-span-2">
                                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink select-none">
                                            <input
                                                type="checkbox"
                                                checked={data.is_active}
                                                onChange={(event) => setData('is_active', event.target.checked)}
                                                className="size-4 rounded border-line accent-brand"
                                            />
                                            <span>Tautan aktif</span>
                                        </label>

                                        {editingLink.has_password && (
                                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-muted select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={data.remove_password}
                                                    onChange={(event) => {
                                                        setData('remove_password', event.target.checked);
                                                        if (event.target.checked) {
                                                            setData('password', '');
                                                        }
                                                    }}
                                                    className="size-4 rounded border-line accent-red-600"
                                                />
                                                <span>Hapus proteksi kata sandi</span>
                                            </label>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4 sm:col-span-2">
                                    <button
                                        type="button"
                                        onClick={closeForm}
                                        className="min-h-11 cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="min-h-11 cursor-pointer rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:opacity-60 sm:min-h-9 sm:text-sm"
                                    >
                                        {processing
                                            ? 'Menyimpan...'
                                            : editingLink
                                              ? 'Simpan perubahan'
                                              : 'Simpan tautan'}
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}

                    <section aria-label="Daftar tautan" className="flex flex-col gap-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative w-full sm:max-w-xs">
                                <span
                                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-subtle"
                                    aria-hidden="true"
                                >
                                    <SearchIcon />
                                </span>
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Cari slug, label, atau URL..."
                                    aria-label="Cari tautan"
                                    className="min-h-11 w-full rounded-lg border border-line bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter status">
                                {(
                                    [
                                        ['all', 'Semua'],
                                        ['active', 'Aktif'],
                                        ['protected', 'Ber-password'],
                                        ['inactive', 'Nonaktif'],
                                    ] as const
                                ).map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={statusFilter === value}
                                        onClick={() => setStatusFilter(value)}
                                        className={`min-h-11 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 ${
                                            statusFilter === value
                                                ? 'border-brand/40 bg-brand-soft text-brand-ink'
                                                : 'border-line bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filteredLinks.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
                                <p className="text-sm font-medium text-ink">
                                    {links.length === 0 ? 'Belum ada tautan.' : 'Tidak ada tautan yang cocok.'}
                                </p>
                                <p className="max-w-sm text-xs leading-relaxed text-ink-muted">
                                    {links.length === 0
                                        ? 'Buat tautan pendek pertamamu untuk mulai melacak klik, referrer, dan perangkat.'
                                        : 'Coba ubah kata kunci pencarian atau pilih filter lain.'}
                                </p>
                                {links.length === 0 && (
                                    <button
                                        type="button"
                                        onClick={openCreateForm}
                                        className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                                    >
                                        <PlusIcon />
                                        <span>Buat tautan pertama</span>
                                    </button>
                                )}
                            </div>
                        ) : (
                            <ul className="flex flex-col gap-3">
                                {filteredLinks.map((link) => {
                                    const copied = copiedId === link.id;
                                    const confirming = confirmDeleteId === link.id;
                                    return (
                                        <li
                                            key={link.id}
                                            className="rounded-2xl border border-line bg-surface p-4 shadow-2xs transition hover:border-line sm:p-5"
                                        >
                                            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <a
                                                            href={link.short_url}
                                                            target="_blank"
                                                            rel="noreferrer noopener"
                                                            className="truncate font-mono text-sm font-semibold text-brand-ink hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
                                                        >
                                                            /{link.slug}
                                                        </a>

                                                        {link.title && (
                                                            <span className="truncate text-sm font-medium text-ink">
                                                                &middot; {link.title}
                                                            </span>
                                                        )}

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

                                                        {link.has_password && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                                                                <LockSmallIcon />
                                                                <span>Sandi</span>
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="mt-1 truncate text-xs text-ink-muted">
                                                        {link.target_url}
                                                    </p>

                                                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                                                        <span>Dibuat {formatDate(link.created_at)}</span>
                                                        {link.expires_at && (
                                                            <span>Kedaluwarsa {formatDate(link.expires_at)}</span>
                                                        )}
                                                        {link.last_clicked_at && (
                                                            <span>
                                                                Klik terakhir {formatDate(link.last_clicked_at)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                                                    <div className="mr-2 flex items-baseline gap-1">
                                                        <span className="text-base font-semibold text-ink tabular-nums">
                                                            {link.clicks_count}
                                                        </span>
                                                        <span className="text-xs text-ink-muted">klik</span>
                                                    </div>

                                                    {confirming ? (
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(link.id)}
                                                                disabled={deletingId === link.id}
                                                                className="min-h-11 cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:opacity-60 sm:min-h-9"
                                                            >
                                                                {deletingId === link.id ? 'Menghapus...' : 'Ya, hapus'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmDeleteId(null)}
                                                                className="min-h-11 cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                                                            >
                                                                Batal
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(link)}
                                                                className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:px-2.5 ${
                                                                    copied
                                                                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                                                                        : 'border-line bg-surface text-ink hover:bg-surface-muted'
                                                                }`}
                                                            >
                                                                <CopyIcon />
                                                                <span>{copied ? 'Tersalin' : 'Salin'}</span>
                                                            </button>

                                                            <Link
                                                                href={`/links/${link.id}`}
                                                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:px-2.5"
                                                            >
                                                                <ChartIcon />
                                                                <span>Statistik</span>
                                                            </Link>

                                                            <button
                                                                type="button"
                                                                onClick={() => openEditForm(link)}
                                                                className="min-h-11 cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9 sm:px-2.5"
                                                            >
                                                                Ubah
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmDeleteId(link.id)}
                                                                aria-label={`Hapus /${link.slug}`}
                                                                className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition hover:bg-red-500/15 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 sm:min-h-9 sm:min-w-9"
                                                            >
                                                                <TrashIcon />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                </main>
            </div>
        </>
    );
}

function PlusIcon() {
    return (
        <svg
            className="size-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg
            className="size-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.5 13.5 17 17" strokeLinecap="round" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg
            className="size-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" strokeLinecap="round" />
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

function ChartIcon() {
    return (
        <svg
            className="size-3.5"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <path d="M4.5 15.5V10M10 15.5V5.5M15.5 15.5V8" strokeLinecap="round" />
        </svg>
    );
}

function TrashIcon() {
    return (
        <svg
            className="size-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.65}
            aria-hidden="true"
        >
            <path
                d="M4.5 6h11M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6M6.5 6l.7 9.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9L13.5 6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function LockSmallIcon() {
    return (
        <svg
            className="size-3"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.85}
            aria-hidden="true"
        >
            <rect x="4.5" y="9" width="11" height="8" rx="2" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" strokeLinecap="round" />
        </svg>
    );
}
