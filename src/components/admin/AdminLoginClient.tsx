"use client";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { assetPath } from "@/lib/assets";

export function AdminLoginClient() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Невірний логін або пароль");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Помилка авторизації");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#F5F0E8] text-[#12100E] lg:grid-cols-12">
      {/* Left Editorial Panel */}
      <div className="relative hidden overflow-hidden bg-[#12100E] text-[#F5F0E8] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        {/* Background photography with warm dark editorial gradient */}
        <img
          src={assetPath("/assets/editorial/campaign-atelier.jpg")}
          alt="Sophie Bilynska Atelier"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#12100E]/95 via-[#1B1714]/80 to-[#24201C]/75" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#B58E58]/15 blur-3xl" />

        {/* Top Brand Mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.28em] text-[#B58E58] uppercase">
              Sophie Bilynska Cosmetics
            </p>
            <p className="mt-1 text-xs tracking-[0.18em] text-[#F5F0E8]/60 uppercase">
              Lviv · Artisanal Botanical Atelier
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B58E58]/35 bg-[#B58E58]/10 px-3 py-1 text-[10px] font-medium tracking-[0.18em] text-[#E6C796] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            Staff Portal
          </span>
        </div>

        {/* Center Editorial Statement */}
        <div className="relative z-10 my-auto max-w-md py-12">
          <div className="mb-5 h-px w-12 bg-[#B58E58]" />
          <h1 className="text-4xl leading-[1.12] font-light tracking-tight text-[#FBF8F3] xl:text-5xl">
            Atelier Backoffice
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#F5F0E8]/75">
            Єдиний центр управління вітриною Sophie Bilynska: каталог, фото,
            оптимізація під Google та AI-пошук, замовлення, склад партій та
            інтеграції.
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {[
              "Каталог & Фото",
              "SEO & AI-пошук",
              "Замовлення & Оплати",
              "Склад FEFO",
              "Нова Пошта · Checkbox",
            ].map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[11px] text-[#F5F0E8]/85 backdrop-blur-sm"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-[11px] text-[#F5F0E8]/50">
          <span>@sb.cosm · Lviv, Ukraine</span>
          <span className="inline-flex items-center gap-1 text-[#B58E58]">
            <Sparkles className="h-3 w-3" />
            Secured Session
          </span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="relative flex flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-6 lg:px-16 lg:py-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#24201C]/70 uppercase transition hover:text-[#12100E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>На вітрину</span>
          </Link>
          <span className="text-[11px] font-semibold tracking-[0.22em] text-[#B58E58] uppercase lg:hidden">
            SB Atelier
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div className="overflow-hidden rounded-3xl border border-[#12100E]/10 bg-[#FBF8F3] shadow-[0_24px_60px_-24px_rgba(18,16,14,0.18)]">
            <div className="h-1 w-full bg-gradient-to-r from-[#12100E] via-[#B58E58] to-[#12100E]" />

            <div className="p-7 sm:p-9">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B58E58] uppercase">
                Вхід для команди
              </p>
              <h2 className="mt-1.5 text-2xl font-medium tracking-tight text-[#12100E]">
                Авторизація в адмінці
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#24201C]/65">
                Введіть логін та пароль співробітника для доступу до управління
                магазином.
              </p>

              {error && (
                <div className="mt-5 rounded-xl border border-red-900/20 bg-red-50/90 px-4 py-3 text-xs font-medium text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-username"
                    className="mb-1.5 block text-xs font-medium text-[#24201C]"
                  >
                    Логін (Username)
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      className="w-full rounded-xl border border-[#12100E]/15 bg-white py-3 pr-4 pl-10 text-sm text-[#12100E] transition outline-none placeholder:text-[#24201C]/35 focus:border-[#B58E58] focus:ring-2 focus:ring-[#B58E58]/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-xs font-medium text-[#24201C]"
                  >
                    Пароль (Password)
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#12100E]/15 bg-white py-3 pr-11 pl-10 text-sm text-[#12100E] transition outline-none placeholder:text-[#24201C]/35 focus:border-[#B58E58] focus:ring-2 focus:ring-[#B58E58]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-[#24201C]/45 transition hover:text-[#12100E]"
                      aria-label={
                        showPassword ? "Сховати пароль" : "Показати пароль"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#12100E] px-6 py-3.5 text-xs font-medium tracking-[0.18em] text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-55"
                >
                  <span>{loading ? "Перевірка…" : "Увійти в адмін-панель"}</span>
                  {!loading && <ArrowRight className="h-4 w-4 text-[#B58E58]" />}
                </button>
              </form>
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-[#24201C]/50">
            Доступ захищено підписаною HttpOnly-сесією та журналом аудиту.
          </p>
        </div>

        <div className="text-center text-[11px] text-[#24201C]/45 lg:text-right">
          © {new Date().getFullYear()} Sophie Bilynska Cosmetics
        </div>
      </div>
    </div>
  );
}
