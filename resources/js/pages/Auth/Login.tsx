import { Form, Head, Link } from '@inertiajs/react';

export default function Login() {
    return (
        <>
            <Head title="Masuk — Shortlink" />

            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
                <div className="w-full max-w-sm">
                    <div className="mb-8 flex flex-col gap-1.5">
                        <span className="font-serif text-4xl tracking-tight text-ink">Shortlink</span>
                        <p className="text-sm text-ink-muted">
                            Masuk untuk mengelola tautan dan melihat statistik klik.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-7">
                        <Form action="/login" method="post" className="flex flex-col gap-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="email" className="text-xs font-medium text-ink">
                                            Email
                                        </label>
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            required
                                            placeholder="nama@contoh.com"
                                            aria-invalid={Boolean(errors.email)}
                                            aria-describedby={errors.email ? 'email-error' : undefined}
                                            className="w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:outline-none"
                                        />
                                        {errors.email && (
                                            <p id="email-error" className="text-xs font-medium text-red-600">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="password" className="text-xs font-medium text-ink">
                                            Kata sandi
                                        </label>
                                        <input
                                            id="password"
                                            name="password"
                                            type="password"
                                            autoComplete="current-password"
                                            required
                                            placeholder="••••••••"
                                            aria-invalid={Boolean(errors.password)}
                                            aria-describedby={errors.password ? 'password-error' : undefined}
                                            className="w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:outline-none"
                                        />
                                        {errors.password && (
                                            <p id="password-error" className="text-xs font-medium text-red-600">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>

                                    <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-ink-muted select-none">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            value="1"
                                            className="size-4 rounded border-line accent-brand"
                                        />
                                        <span>Tetap masuk di perangkat ini</span>
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="mt-1 w-full cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {processing ? 'Memproses...' : 'Masuk'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    <p className="mt-6 text-center text-xs text-ink-muted">
                        Belum punya akun?{' '}
                        <Link
                            href="/register"
                            className="font-medium text-brand underline decoration-brand/35 underline-offset-4 transition hover:text-brand-hover hover:decoration-brand"
                        >
                            Daftar di sini
                        </Link>
                    </p>
                </div>
            </div>
        </>
    );
}
