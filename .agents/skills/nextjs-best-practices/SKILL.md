---
name: "nextjs-best-practices"
description: >
  PRD & Engineering Standards for building modern Next.js 16 App Router applications
  with TypeScript, React Server Components, focused Client Component leaves, Route Handlers,
  Zod validation, Proxy (proxy.ts), and secure caching/authentication.
---

# PRD — Next.js Development Guidelines & Engineering Standards

**Versi Dokumen:** 1.0  
**Tanggal:** 14 Desember 2026  
**Framework:** Next.js 16.x (Latest Stable)  
**Architecture:** App Router  
**Language:** TypeScript  
**Rendering:** React Server Components & Client Components  
**API:** Route Handlers  
**Status:** Development Standard

---

## 1. Tujuan dan Ruang Lingkup

Seluruh implementasi Next.js harus mengutamakan:

1. App Router sebagai sistem routing utama.
2. Route Handlers sebagai sistem pembuatan REST API.
3. TypeScript untuk type safety.
4. React Server Components sebagai pendekatan default.
5. Client Components hanya ketika diperlukan (sedekat mungkin ke leaf).
6. Server-side data fetching untuk mengurangi request yang tidak diperlukan.
7. Keamanan API, autentikasi (HttpOnly cookie/session di server), dan otorisasi.
8. Performa (`next/image`, `next/font`, `next/link`, Suspense), optimasi rendering, dan caching eksplisit.
9. Struktur kode yang modular dan mudah dipelihara.
10. Kompatibilitas penuh dengan Next.js 16.x (termasuk `await params` dan `src/proxy.ts` pengganti `middleware.ts`).

## 2. Aturan Inti & Hal yang Dilarang

- **Wajib App Router & Route Handlers**: Dilarang menggunakan Pages Router, `pages/api`, `getServerSideProps`, `getStaticProps`, atau `getInitialProps`.
- **Server-first**: Jangan menambahkan `'use client'` di root page atau layout; letakkan `'use client'` hanya pada komponen interaktif terkecil.
- **Asynchronous Params**: Pada Next.js 16, `params` dan `searchParams` adalah `Promise` dan wajib di-`await`.
- **Proxy (Next.js 16)**: Gunakan `src/proxy.ts` (`export function proxy(...)`) sebagai pengganti `middleware.ts`, dan tetap validasi auth/authz di server pada Route Handlers & Server Actions.
- **Validasi & Error Boundary**: Validasi semua input API/Server Actions dengan Zod; sediakan `loading.tsx`, `error.tsx`, `not-found.tsx` sesuai kebutuhan segmen route.
- **Standar Response API**: Format konsisten `{ success, message, data | errors }` dengan HTTP status code yang tepat tanpa mengekspos stack trace atau secrets.
- **Keamanan**: Jangan mengekspos secret ke client (`NEXT_PUBLIC_` hanya untuk nilai publik), jangan akses `window`/`document` di Server Component, dan jangan menonaktifkan TypeScript checking.
