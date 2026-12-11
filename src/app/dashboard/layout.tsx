"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Sidebar from "@/components/dashboard/Sidebar";
import { AppStoreProvider } from "@/lib/store";
import { useCurrentUser, exitImpersonationToSuperAdmin } from "@/lib/useCurrentUser";
import { Menu, BookOpen, Sun, Moon, Home, Users, CheckSquare, Award, ShieldAlert, ArrowLeft, ArrowLeftRight, Loader2 } from "lucide-react";
import { useTheme } from "@/lib/theme";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isReturningSuperAdmin, setIsReturningSuperAdmin] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { update: updateSession } = useSession();
  const pathname = usePathname();
  const currentUser = useCurrentUser();
  const hasAccess = currentUser.canAccess(pathname);
  const isDashboardHome = pathname === "/dashboard";

  const handleReturnToSuperAdmin = async () => {
    if (isReturningSuperAdmin || !currentUser.impersonatedBy) return;
    setIsReturningSuperAdmin(true);
    try {
      await exitImpersonationToSuperAdmin(currentUser.impersonatedBy, updateSession);
    } catch (err) {
      console.error("Failed to return to Super Admin:", err);
      setIsReturningSuperAdmin(false);
    }
  };

  return (
    <div className="h-screen print:h-auto w-full flex print:block overflow-hidden print:overflow-visible bg-math-pattern print:bg-white text-slate-900 dark:text-slate-100 font-sans relative">
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="no-print print:hidden fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          aria-label="Tutup Menu"
        />
      )}

      {/* Sidebar (Responsive off-canvas on mobile/tablet, sticky/static on desktop) */}
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col print:block h-screen print:h-auto overflow-hidden print:overflow-visible min-w-0">
        {/* Mobile & Tablet Header Bar (Visible on < lg, hidden on /dashboard home as it has native app header) */}
        {!isDashboardHome && (
          <header className="no-print print:hidden lg:hidden flex items-center justify-between px-4 sm:px-6 md:px-8 py-3 bg-white/95 dark:bg-[#0a1128]/95 backdrop-blur-md border-b border-emerald-100/80 dark:border-[#162244] shrink-0 z-30 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="p-2 -ml-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-[#132042] transition-colors cursor-pointer"
                title="Buka Navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white p-0.5 border border-emerald-100 dark:border-[#1d2d5a] flex items-center justify-center font-bold shadow-2xs">
                  <img
                    src="/logo.png"
                    alt="Easy Learning House"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <span className="font-black text-sm text-slate-900 dark:text-slate-100 tracking-tight">
                    Easy Learning House
                  </span>
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold">
                    v3.3
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-[#132042] transition-colors cursor-pointer"
                title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-emerald-600" />
                )}
              </button>

              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shadow-2xs">
                MF
              </div>
            </div>
          </header>
        )}

        {/* Impersonation Banner when Super Admin is controlling a branch account */}
        {currentUser.impersonatedBy && (
          <div className="no-print print:hidden bg-gradient-to-r from-amber-50 via-amber-100/80 to-emerald-50 dark:from-amber-950/70 dark:via-amber-900/40 dark:to-emerald-950/50 border-b border-amber-200 dark:border-amber-800/70 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2 shrink-0 z-30 text-[11px] sm:text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold min-w-0 flex-1">
              <span className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                <ArrowLeftRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </span>
              <span className="truncate sm:whitespace-normal">
                <span className="hidden sm:inline">Mode Kontrol Akun: </span>
                <strong>{currentUser.name}</strong>{" "}
                <span className="opacity-85">
                  ({currentUser.role} • {currentUser.branchName})
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleReturnToSuperAdmin}
              disabled={isReturningSuperAdmin}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] sm:text-[11px] shadow-xs transition-colors cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
            >
              {isReturningSuperAdmin ? (
                <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin" />
              ) : (
                <ArrowLeftRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              )}
              <span className="sm:hidden">{isReturningSuperAdmin ? "Keluar..." : "Super Admin"}</span>
              <span className="hidden sm:inline">{isReturningSuperAdmin ? "Mengembalikan..." : "Kembali ke Super Admin"}</span>
            </button>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto print:overflow-visible overflow-x-hidden min-w-0 pb-20 lg:pb-0 print:pb-0">
          {hasAccess ? (
            children
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center animate-in fade-in">
              <div className="w-16 h-16 rounded-3xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 flex items-center justify-center mb-4 shadow-lg">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                Akses Menu Dibatasi
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
                Akun Anda dengan peran{" "}
                <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {currentUser.role} (
                  {currentUser.allowedBranch ? `Cabang ${currentUser.allowedBranch}` : "Pusat"}
                  )
                </strong>{" "}
                tidak memiliki izin untuk mengakses halaman ini.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/25 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Dashboard</span>
              </Link>
            </div>
          )}
        </main>

        {/* Mobile & Tablet Bottom Navigation Dock (Persistent App Bar) */}
        <nav className="no-print print:hidden lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0a1128]/95 backdrop-blur-xl border-t border-emerald-100/80 dark:border-[#162244] px-3 sm:px-6 pt-1.5 pb-2.5 shadow-2xl">
          <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto flex items-end justify-around relative">
            {/* 1. Home (Elevated circle when on /dashboard or clicked) */}
            <Link
              href="/dashboard"
              className="flex flex-col items-center group cursor-pointer"
            >
              <div
                className={`w-11 h-11 -mt-4 rounded-full flex items-center justify-center shadow-lg transition-transform group-hover:scale-105 border-4 border-white dark:border-[#0a1128] ${
                  pathname === "/dashboard"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white ring-2 ring-emerald-500/30"
                    : "bg-slate-100 dark:bg-[#132042] text-slate-600 dark:text-slate-300"
                }`}
              >
                <Home className="w-5 h-5" />
              </div>
              <span
                className={`text-[10px] font-extrabold mt-0.5 ${
                  pathname === "/dashboard"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Home
              </span>
            </Link>

            {/* 2. Siswa */}
            <Link
              href="/dashboard/siswa"
              className="flex flex-col items-center py-1 group cursor-pointer"
            >
              <Users
                className={`w-5 h-5 ${
                  pathname.startsWith("/dashboard/siswa")
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              />
              <span
                className={`text-[10px] font-semibold mt-0.5 ${
                  pathname.startsWith("/dashboard/siswa")
                    ? "text-emerald-600 dark:text-emerald-400 font-bold"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Siswa
              </span>
            </Link>

            {/* 3. Absensi */}
            <Link
              href="/dashboard/absensi"
              className="flex flex-col items-center py-1 group cursor-pointer"
            >
              <CheckSquare
                className={`w-5 h-5 ${
                  pathname.startsWith("/dashboard/absensi")
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              />
              <span
                className={`text-[10px] font-semibold mt-0.5 ${
                  pathname.startsWith("/dashboard/absensi")
                    ? "text-emerald-600 dark:text-emerald-400 font-bold"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Absensi
              </span>
            </Link>

            {/* 4. Nilai */}
            <Link
              href="/dashboard/input-nilai"
              className="flex flex-col items-center py-1 group cursor-pointer"
            >
              <Award
                className={`w-5 h-5 ${
                  pathname.startsWith("/dashboard/input-nilai") || pathname.startsWith("/dashboard/rapor")
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              />
              <span
                className={`text-[10px] font-semibold mt-0.5 ${
                  pathname.startsWith("/dashboard/input-nilai") || pathname.startsWith("/dashboard/rapor")
                    ? "text-emerald-600 dark:text-emerald-400 font-bold"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Nilai
              </span>
            </Link>

            {/* 5. Lainnya (with blue badge 14, triggers sidebar drawer) */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center py-1 group cursor-pointer relative"
            >
              <div className="relative">
                <Menu className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[15px] h-3.5 rounded-full bg-emerald-600 text-white text-[8px] font-black flex items-center justify-center shadow-xs">
                  14
                </span>
              </div>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                Lainnya
              </span>
            </button>
          </div>

          {/* iOS Bottom Indicator Bar */}
          <div className="w-28 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2" />
        </nav>
      </div>
    </div>
  );
}
