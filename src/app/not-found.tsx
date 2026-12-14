"use client";

import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-8 text-center">
        <p className="font-mono text-xs font-medium text-neutral-500 mb-2">
          404
        </p>
        <h1 className="text-2xl font-bold text-neutral-900 mb-2">
          Page not found
        </h1>
        <p className="text-sm text-neutral-600 mb-6">
          The route you requested does not exist in this App Router project.
        </p>
        <Link
          href="/"
          onClick={() => {
            try {
              window.sessionStorage.setItem("eraport:last-route", "/");
            } catch {
              // Ignore storage access errors
            }
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 transition-colors"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </div>
    </main>
  );
}
