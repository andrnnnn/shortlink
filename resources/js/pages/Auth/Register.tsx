import { Form, Head, Link } from '@inertiajs/react';

export default function Register() {
    return (
        <>
            <Head title="Daftar - Shortlink" />

            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
                <div className="w-full max-w-sm">
                    <div className="mb-8 flex flex-col gap-1.5">
                        <h1 className="text-3xl font-bold tracking-tight text-ink">Buat akun</h1>
                        <p className="text-sm text-ink-muted">
                            Buat tautan pendek, atur masa aktif, dan pantau klik secara langsung.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-7">
                        <Form action="/register" method="post" className="flex flex-col gap-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="name" className="text-xs font-medium text-ink">
                                            Nama
                                        </label>
                                        <input
                                            id="name"
                                            name="name"
                                            type="text"
                                            autoComplete="name"
                                            required
                                            placeholder="Andrian"
                                            aria-invalid={Boolean(errors.name)}
                                            aria-describedby={errors.name ? 'name-error' : undefined}
                                            className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                        />
                                        {errors.name && (
                                            <p id="name-error" className="text-xs font-medium text-red-400">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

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
                                            className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                        />
                                        {errors.email && (
                                            <p id="email-error" className="text-xs font-medium text-red-400">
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
                                            autoComplete="new-password"
                                            required
                                            placeholder="Minimal 8 karakter"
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

                                    <div className="flex flex-col gap-1.5">
                                        <label htmlFor="password_confirmation" className="text-xs font-medium text-ink">
                                            Ulangi kata sandi
                                        </label>
                                        <input
                                            id="password_confirmation"
                                            name="password_confirmation"
                                            type="password"
                                            autoComplete="new-password"
                                            required
                                            placeholder="Ketik ulang kata sandi"
                                            className="min-h-11 w-full rounded-lg border border-line bg-canvas/60 px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/40 focus:outline-none sm:min-h-10"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="mt-1 min-h-11 w-full cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {processing ? 'Membuat akun...' : 'Daftar'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>

                    <p className="mt-6 text-center text-xs text-ink-muted">
                        Sudah punya akun?{' '}
                        <Link
                            href="/login"
                            className="font-medium text-brand-ink underline decoration-brand-ink/40 underline-offset-4 transition hover:text-ink hover:decoration-ink focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
                        >
                            Masuk
                        </Link>
                    </p>
                </div>
            </div>
        </>
    );
}
