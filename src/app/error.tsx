"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-8 text-center">
        <div className="w-11 h-11 rounded-lg bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-5">
          <i
            className="fa-solid fa-triangle-exclamation text-base"
            aria-hidden="true"
          />
        </div>
        <h1 className="text-xl font-bold text-neutral-900 mb-2">
          Something went wrong
        </h1>
        <p className="text-sm text-neutral-600 mb-6">
          An unexpected error occurred while rendering this route.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right text-xs" aria-hidden="true" />
          <span>Try again</span>
        </button>
      </div>
    </main>
  );
}
