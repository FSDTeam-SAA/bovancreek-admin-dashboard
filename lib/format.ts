import type { PricePeriod, RequestStatus, Session } from "./types"

export const SESSION_LABEL: Record<Session, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  both: "Morning & afternoon",
}

export const PERIOD_LABEL: Record<PricePeriod, string> = {
  per_trip: "per trip",
  per_week: "per week",
  per_month: "per month",
  per_term: "per term",
}

export const REQUEST_STATUS_STYLE: Record<RequestStatus | "cancelled", { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800" },
  approved: { label: "Approved", className: "bg-green-100 text-green-700" },
  rejected: { label: "Rejected", className: "bg-red-100 text-red-700" },
  waitlisted: { label: "Waiting list", className: "bg-orange-100 text-orange-700" },
  cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-600" },
}

export const gbp = (n?: number | null) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(Number(n ?? 0))

export const ukDate = (d?: string | null) => {
  if (!d) return "—"
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

export const ukDateTime = (d?: string | null) => {
  if (!d) return "—"
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export const apiError = (err: any, fallback = "Something went wrong") =>
  err?.response?.data?.message || err?.message || fallback

/** Unwraps `{ data: { data } }` axios + sendResponse envelopes. */
export const unwrap = <T,>(res: any, fallback: T): T => res?.data?.data ?? fallback

export const refName = (ref: any, key = "name") =>
  ref && typeof ref === "object" ? ref[key] ?? "—" : "—"

export const refId = (ref: any): string =>
  ref && typeof ref === "object" ? ref._id ?? "" : ref ?? ""
