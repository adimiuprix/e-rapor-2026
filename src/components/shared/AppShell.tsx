"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LAST_ROUTE_KEY = "eraport:last-route";
const RESTORABLE_PREFIXES = [
  "/pengaturan",
  "/guru",
  "/murid",
  "/mapel",
  "/nilai",
  "/kokurikuler",
  "/legger",
  "/raport",
  "/import",
];

function isValidRestorableRoute(route: string): boolean {
  if (!route.startsWith("/") || route.startsWith("//")) return false;
  const pathOnly = route.split(/[?#]/)[0] ?? "";
  return RESTORABLE_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
  );
}

interface AppShellProps {
  schoolName?: string;
  activeSemester?: string;
  academicYear?: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/",
    label: "Ringkasan",
    subtitle:
      "Pusat administrasi e-Rapor Kurikulum Merdeka SD tanpa form login",
    icon: "fa-solid fa-table-columns",
  },
  {
    href: "/pengaturan",
    label: "Profil Sekolah",
    subtitle:
      "Identitas kop sekolah, alamat lengkap, kepala sekolah, fase, kelas, dan tanggal rapor",
    icon: "fa-solid fa-school",
  },
  {
    href: "/guru",
    label: "Data Guru",
    subtitle: "Input, ubah, dan kelola data guru pengampu serta wali kelas",
    icon: "fa-solid fa-chalkboard-user",
  },
  {
    href: "/murid",
    label: "Data Murid",
    subtitle:
      "Biodata Dapodik lengkap peserta didik, agama, orang tua, dan wali",
    icon: "fa-solid fa-user-graduate",
  },
  {
    href: "/mapel",
    label: "Mapel & TP",
    subtitle:
      "Kelola mata pelajaran wajib, pilihan, mulok, Tujuan Pembelajaran (TP1–TP10), dan KKTP",
    icon: "fa-solid fa-list-check",
  },
  {
    href: "/nilai",
    label: "Nilai & KKTP",
    subtitle:
      "Input nilai Sumatif Harian & Akhir berbasis TP, deskripsi KKTP otomatis, dan absensi",
    icon: "fa-solid fa-book-open",
  },
  {
    href: "/kokurikuler",
    label: "Kokurikuler & Ekskul",
    subtitle:
      "Program dimensi kokurikuler serta ekstrakurikuler (8 bidang) beserta bank deskripsi",
    icon: "fa-solid fa-medal",
  },
  {
    href: "/legger",
    label: "Legger Nilai",
    subtitle:
      "Rekap matriks nilai seluruh mata pelajaran, jumlah, rata-rata, dan peringkat kelas",
    icon: "fa-solid fa-table",
  },
  {
    href: "/raport",
    label: "Cetak Raport",
    subtitle:
      "Pratinjau & cetak PDF 3 format resmi: Identitas, Semester 1, dan Semester 2",
    icon: "fa-solid fa-print",
  },
  {
    href: "/import",
    label: "Import Excel",
    subtitle:
      "Migrasi langsung workbook aplikasi V1.4 (.xlsm/.xlsx) dan Deskripsi Ekskul",
    icon: "fa-solid fa-file-excel",
  },
];

export default function AppShell({
  schoolName = "e-Raport Akademik",
  activeSemester = "Ganjil",
  academicYear = "2025-2026",
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isRestoringRoute, setIsRestoringRoute] = useState(false);
  const initialRestoreCheckedRef = useRef(false);
  const isRestoringRouteRef = useRef(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!initialRestoreCheckedRef.current) {
      initialRestoreCheckedRef.current = true;
      if (pathname === "/" && !window.location.search) {
        try {
          const saved = window.sessionStorage.getItem(LAST_ROUTE_KEY);
          if (saved && saved !== "/" && isValidRestorableRoute(saved)) {
            isRestoringRouteRef.current = true;
            setIsRestoringRoute(true);
            router.replace(saved);
            return;
          }
        } catch {
          // Ignore storage access errors
        }
      }
    }

    if (pathname !== "/") {
      isRestoringRouteRef.current = false;
      setIsRestoringRoute(false);
    } else if (isRestoringRouteRef.current) {
      return;
    }

    try {
      const current = `${window.location.pathname}${window.location.search}`;
      if (current === "/" || isValidRestorableRoute(current)) {
        window.sessionStorage.setItem(LAST_ROUTE_KEY, current);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [pathname, router]);

  useEffect(() => {
    if (!isRestoringRoute) return;
    const timer = window.setTimeout(() => {
      isRestoringRouteRef.current = false;
      setIsRestoringRoute(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [isRestoringRoute]);

  useEffect(() => {
    const saveCurrentRoute = () => {
      if (isRestoringRouteRef.current) return;
      try {
        const current = `${window.location.pathname}${window.location.search}`;
        if (current === "/" || isValidRestorableRoute(current)) {
          window.sessionStorage.setItem(LAST_ROUTE_KEY, current);
        }
      } catch {
        // Ignore storage access errors
      }
    };

    window.addEventListener("beforeunload", saveCurrentRoute);
    window.addEventListener("popstate", saveCurrentRoute);
    return () => {
      window.removeEventListener("beforeunload", saveCurrentRoute);
      window.removeEventListener("popstate", saveCurrentRoute);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (href === "/") {
      isRestoringRouteRef.current = false;
      setIsRestoringRoute(false);
    }
    try {
      window.sessionStorage.setItem(LAST_ROUTE_KEY, href);
    } catch {
      // Ignore storage access errors
    }
  };

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const activeMeta =
    NAV_ITEMS.find((item) => isNavActive(item.href)) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-neutral-900 print:block print:bg-white">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-neutral-900/40 z-40 lg:hidden print:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Navigasi samping"
        className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-neutral-200 flex flex-col transition-all duration-200 lg:static print:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${sidebarCollapsed ? "lg:w-20" : "w-64"}`}
      >
        <div className="h-16 px-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <Link
            href="/"
            onClick={() => handleNavClick("/")}
            className="flex items-center gap-2.5 text-neutral-900 font-bold tracking-tight whitespace-nowrap shrink-0 overflow-hidden"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-800 text-white flex items-center justify-center text-sm shrink-0">
              <i className="fa-solid fa-graduation-cap" aria-hidden="true" />
            </span>
            {!sidebarCollapsed && <span className="text-base">e-Raport SD</span>}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden w-8 h-8 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
            aria-label="Tutup menu"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:flex w-8 h-8 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 items-center justify-center shrink-0 cursor-pointer"
            aria-label={sidebarCollapsed ? "Perluas menu" : "Ciutkan menu"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Perluas menu" : "Ciutkan menu"}
          >
            <i
              className={
                sidebarCollapsed
                  ? "fa-solid fa-angles-right text-xs"
                  : "fa-solid fa-angles-left text-xs"
              }
              aria-hidden="true"
            />
          </button>
        </div>

        <nav
          aria-label="Menu utama"
          className="flex-1 p-3 space-y-1 overflow-y-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                aria-current={active ? "page" : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                } ${
                  active
                    ? "bg-blue-800 text-white"
                    : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
                }`}
              >
                <i
                  className={`${item.icon} w-4 text-center text-xs shrink-0 ${
                    active ? "text-white" : "text-neutral-500"
                  }`}
                  aria-hidden="true"
                />
                <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div
          className={`p-4 border-t border-neutral-200 space-y-3 ${
            sidebarCollapsed ? "lg:hidden" : ""
          }`}
        >
          <div className="text-xs text-neutral-500 space-y-1">
            <p className="font-semibold text-neutral-800 truncate">
              {schoolName}
            </p>
            <p>
              Semester {activeSemester} · {academicYear}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 print:block">
        <header className="h-16 bg-white border-b border-neutral-200 px-6 flex items-center justify-between gap-6 sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
              className="lg:hidden w-9 h-9 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <i
                className={
                  mobileOpen
                    ? "fa-solid fa-xmark text-sm"
                    : "fa-solid fa-bars text-sm"
                }
                aria-hidden="true"
              />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-neutral-900 truncate">
                {activeMeta.label}
              </h1>
              <p className="text-xs text-neutral-500 truncate hidden sm:block">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-medium text-neutral-500 whitespace-nowrap">
              Semester {activeSemester} · {academicYear}
            </span>
            <Link
              href="/import"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
            >
              <i className="fa-solid fa-file-excel text-[11px] text-emerald-700" aria-hidden="true" />
              <span>Import Excel</span>
            </Link>
            <Link
              href="/raport"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              <i className="fa-solid fa-print text-[11px]" aria-hidden="true" />
              <span>Cetak Raport</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto print:p-0 print:max-w-none">
          {isRestoringRoute ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-24 bg-white border border-neutral-200 rounded-xl" />
              <div className="h-64 bg-white border border-neutral-200 rounded-xl" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
