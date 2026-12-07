import { Head, Link } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <Head title={`${error.status} - Shortlink`} />

            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
                <main className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-xs">
                    <span className="inline-flex items-center rounded-full bg-surface-muted px-3 py-1 font-mono text-xs font-medium text-ink-muted">
                        {error.status}
                    </span>

                    <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">{error.message}</h1>

                    <div className="mt-6">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:min-h-9"
                        >
                            Kembali ke beranda
                        </Link>
                    </div>
                </main>
            </div>
        </>
    );
}
