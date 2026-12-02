"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Clock, X } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { TableSkeleton } from "@/components/table-skeleton"
import { bookingRequestsAPI, routesAPI } from "@/lib/api"
import {
  PERIOD_LABEL, REQUEST_STATUS_STYLE, SESSION_LABEL, apiError, gbp, ukDate, unwrap,
} from "@/lib/format"
import type { Route, RouteBooking } from "@/lib/types"

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "waitlisted", label: "Waiting list" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
] as const

type TabKey = (typeof TABS)[number]["key"]

function seatsText(b: RouteBooking) {
  if (!b.seats) return "—"
  const parts: string[] = []
  if (b.session !== "afternoon") parts.push(`AM ${b.seats.morningLeft} left`)
  if (b.session !== "morning") parts.push(`PM ${b.seats.afternoonLeft} left`)
  return parts.join(" · ")
}

function hasSeat(b: RouteBooking) {
  if (!b.seats) return false
  if (b.session === "morning") return b.seats.morningLeft > 0
  if (b.session === "afternoon") return b.seats.afternoonLeft > 0
  return b.seats.morningLeft > 0 && b.seats.afternoonLeft > 0
}

export default function BookingRequestsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<TabKey>("pending")
  const [routeId, setRouteId] = useState("")
  const [rejecting, setRejecting] = useState<RouteBooking | null>(null)
  const [reason, setReason] = useState("")

  const { data, isLoading } = useQuery({
    queryKey: ["booking-requests", tab, routeId],
    queryFn: () => bookingRequestsAPI.list({ status: tab, routeId }),
  })
  const { data: routesRes } = useQuery({ queryKey: ["routes"], queryFn: () => routesAPI.getAllRoutes() })
  const routes = unwrap<Route[]>(routesRes, [])

  const result = unwrap<{ bookings: RouteBooking[]; counts: Record<string, number> }>(data, {
    bookings: [],
    counts: {},
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["booking-requests"] })
    qc.invalidateQueries({ queryKey: ["routes"] })
    qc.invalidateQueries({ queryKey: ["route"] })
  }

  const approve = useMutation({
    mutationFn: (id: string) => bookingRequestsAPI.approve(id),
    onSuccess: () => { toast.success("Approved — the parent has been notified"); refresh() },
    onError: (e) => toast.error(apiError(e, "Could not approve")),
  })
  const waitlist = useMutation({
    mutationFn: (id: string) => bookingRequestsAPI.waitlist(id),
    onSuccess: () => { toast.success("Moved to the waiting list"); refresh() },
    onError: (e) => toast.error(apiError(e, "Could not update")),
  })
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => bookingRequestsAPI.reject(id, reason),
    onSuccess: () => { toast.success("Request rejected"); setRejecting(null); setReason(""); refresh() },
    onError: (e) => toast.error(apiError(e, "Could not reject")),
  })

  const busy = approve.isPending || waitlist.isPending || reject.isPending

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Booking requests</h1>
        <p className="text-gray-500 mt-1">
          Approve or reject parents&apos; requests. Requests for full journeys go to the waiting list automatically.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                tab === t.key ? "bg-[#8E97FD] text-white" : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t.label}
              {t.key !== "cancelled" && result.counts[t.key] ? (
                <span className={`ml-2 text-xs ${tab === t.key ? "text-white/80" : "text-gray-400"}`}>{result.counts[t.key]}</span>
              ) : null}
            </button>
          ))}
        </div>
        <select
          value={routeId}
          onChange={(e) => setRouteId(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-full bg-white text-gray-700 text-sm"
        >
          <option value="">All routes</option>
          {routes.map((r) => <option key={r._id} value={r._id}>{r.routeName}</option>)}
        </select>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                {tab === "waitlisted" && <TableHead>#</TableHead>}
                <TableHead>Child / parent</TableHead>
                <TableHead>School &amp; route</TableHead>
                <TableHead>Pickup point</TableHead>
                <TableHead>Journey</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Seats</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton rows={6} columns={tab === "waitlisted" ? 10 : 9} />
              ) : result.bookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10 text-gray-400">Nothing here</TableCell>
                </TableRow>
              ) : (
                result.bookings.map((b, i) => {
                  const st = b.status === "cancelled" ? REQUEST_STATUS_STYLE.cancelled : REQUEST_STATUS_STYLE[b.requestStatus]
                  const canAct = b.status !== "cancelled"
                  return (
                    <TableRow key={b._id} className="align-top">
                      {tab === "waitlisted" && <TableCell className="text-gray-500">{i + 1}</TableCell>}
                      <TableCell>
                        <div className="font-semibold text-gray-900">{b.child?.fullName ?? "—"}</div>
                        <div className="text-xs text-gray-500">{b.parent?.name ?? "—"}</div>
                        <div className="text-xs text-gray-400">{b.parent?.phone || b.parent?.parentSetup?.phoneNumber || b.parent?.email || ""}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-gray-900">{b.school?.name ?? "—"}</div>
                        {b.route ? (
                          <Link href={`/dashboard/routes/${b.route._id}`} className="text-xs text-primary hover:underline">{b.route.routeName}</Link>
                        ) : <span className="text-xs text-gray-400">—</span>}
                      </TableCell>
                      <TableCell>
                        <div>{b.stop?.name ?? <span className="text-orange-600">Stop removed</span>}</div>
                        <div className="text-xs text-gray-500">
                          {b.session !== "afternoon" && b.stop?.morningTime ? `AM ${b.stop.morningTime}` : ""}
                          {b.session === "both" && b.stop?.morningTime && b.stop?.afternoonTime ? " · " : ""}
                          {b.session !== "morning" && b.stop?.afternoonTime ? `PM ${b.stop.afternoonTime}` : ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{SESSION_LABEL[b.session]}</div>
                        <div className="text-xs text-gray-500">from {ukDate(b.startDate)}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {gbp(b.price)}
                        <div className="text-xs text-gray-400">{PERIOD_LABEL[b.pricePeriod ?? "per_week"]}</div>
                      </TableCell>
                      <TableCell className={`text-xs whitespace-nowrap ${hasSeat(b) ? "text-gray-600" : "text-red-600 font-semibold"}`}>
                        {seatsText(b)}
                      </TableCell>
                      <TableCell className="text-xs text-gray-500 whitespace-nowrap">{ukDate(b.createdAt)}</TableCell>
                      <TableCell>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${st.className}`}>{st.label}</span>
                        {b.rejectionReason && <div className="text-xs text-gray-500 mt-1 max-w-40">{b.rejectionReason}</div>}
                      </TableCell>
                      <TableCell className="text-right">
                        {canAct && (
                          <div className="flex justify-end gap-1">
                            {b.requestStatus !== "approved" && (
                              <Button size="sm" className="h-8 rounded-full gap-1 bg-green-600 hover:bg-green-700"
                                disabled={busy || !hasSeat(b)}
                                title={hasSeat(b) ? "Approve" : "Journey is full"}
                                onClick={() => approve.mutate(b._id)}>
                                <Check size={14} /> Approve
                              </Button>
                            )}
                            {b.requestStatus !== "waitlisted" && (
                              <Button size="sm" variant="outline" className="h-8 rounded-full gap-1" disabled={busy}
                                onClick={() => waitlist.mutate(b._id)}>
                                <Clock size={14} /> Wait list
                              </Button>
                            )}
                            {b.requestStatus !== "rejected" && (
                              <Button size="sm" variant="outline" className="h-8 rounded-full gap-1 text-red-600 border-red-200" disabled={busy}
                                onClick={() => { setRejecting(b); setReason("") }}>
                                <X size={14} /> Reject
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!rejecting} onOpenChange={(v) => !v && setRejecting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject request</DialogTitle>
            <DialogDescription>
              {rejecting?.child?.fullName} on {rejecting?.route?.routeName}. The parent will see the reason you give.
            </DialogDescription>
          </DialogHeader>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Reason (optional)" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700" disabled={reject.isPending}
              onClick={() => rejecting && reject.mutate({ id: rejecting._id, reason })}>
              Reject request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
