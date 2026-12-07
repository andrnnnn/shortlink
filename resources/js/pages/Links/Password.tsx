import { Form, Head } from '@inertiajs/react';

interface Props {
    slug: string;
    title: string | null;
}

export default function Password({ slug, title }: Props) {
    return (
        <>
            <Head title="Tautan dilindungi - Shortlink" />

            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
                <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-7">
                    <div className="mb-5 flex flex-col gap-1.5">
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300">
                            <LockIcon />
                            <span>Tautan dilindungi</span>
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
                            {title?.trim() || `/${slug}`}
                        </h1>
                        <p className="text-sm text-ink-muted">
                            Masukkan kata sandi untuk melanjutkan ke halaman tujuan.
                        </p>
                    </div>

                    <Form action={`/${slug}/unlock`} method="post" className="flex flex-col gap-4">
                        {({ errors, processing }) => (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="password" className="text-xs font-medium text-ink">
                                        Kata sandi
                                    </label>
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        autoFocus
                                        placeholder="Masukkan kata sandi"
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={errors.password ? 'password-error' : undefined}
                                        className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                    />
                                    {errors.password && (
                                        <p id="password-error" className="text-xs font-medium text-red-400">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="min-h-11 w-full cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:opacity-60"
                                >
                                    {processing ? 'Memeriksa...' : 'Buka tautan'}
                                </button>
                            </>
                        )}
                    </Form>
                </div>
            </div>
        </>
    );
}

function LockIcon() {
    return (
        <svg
            className="size-3.5"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
        >
            <rect x="4.5" y="9" width="11" height="8" rx="2" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" strokeLinecap="round" />
        </svg>
    );
}
