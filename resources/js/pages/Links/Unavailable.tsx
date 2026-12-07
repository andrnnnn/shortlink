import { Head, Link } from '@inertiajs/react';

interface Props {
    slug: string;
    expired: boolean;
}

export default function Unavailable({ slug, expired }: Props) {
    return (
        <>
            <Head title={expired ? 'Tautan kedaluwarsa - Shortlink' : 'Tautan tidak aktif - Shortlink'} />

            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
                <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-xs">
                    <span className="inline-flex items-center rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink-muted">
                        /{slug}
                    </span>

                    <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">
                        {expired ? 'Tautan ini sudah kedaluwarsa' : 'Tautan ini sedang nonaktif'}
                    </h1>

                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {expired
                            ? 'Masa berlaku tautan pendek ini sudah habis sehingga tidak bisa dibuka lagi.'
                            : 'Pemilik tautan menonaktifkan sementara akses ke alamat ini.'}
                    </p>

                    <div className="mt-6">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                        >
                            Kembali ke beranda
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
