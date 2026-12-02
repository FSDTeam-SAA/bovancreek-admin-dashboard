"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Pencil, Phone } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { bookingRequestsAPI, routePassengersAPI } from "@/lib/api"
import { PERIOD_LABEL, SESSION_LABEL, apiError, gbp, refName, ukDate, unwrap } from "@/lib/format"
import type { Route, Session } from "@/lib/types"
import { RouteFormModal } from "../_components/route-form-modal"

type Passenger = {
  bookingId: string
  child?: { fullName: string; dateOfBirth?: string } | null
  parent?: { name: string; email?: string; phone?: string; parentSetup?: { phoneNumber?: string } } | null
  session: Session
  requestStatus: string
  startDate?: string | null
  stopId?: string
  createdAt?: string
  waitlistedAt?: string
}

type PassengersData = {
  route: Route
  stops: (Route["stops"][number] & { _id: string; passengers: Passenger[] })[]
  unassigned: Passenger[]
  waitlist: Passenger[]
  pending: Passenger[]
}

const phoneOf = (p: Passenger) => p.parent?.phone || p.parent?.parentSetup?.phoneNumber || ""

const SessionTag = ({ s }: { s: Session }) => (
  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
    s === "morning" ? "bg-sky-100 text-sky-700" : s === "afternoon" ? "bg-violet-100 text-violet-700" : "bg-emerald-100 text-emerald-700"
  }`}>
    {SESSION_LABEL[s]}
  </span>
)

function PassengerRow({ p, children }: { p: Passenger; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b last:border-0">
      <div className="min-w-0">
        <div className="font-medium text-gray-900">{p.child?.fullName ?? "Unknown child"}</div>
        <div className="text-xs text-gray-500 flex flex-wrap items-center gap-2">
          <span>{p.parent?.name ?? "—"}</span>
          {phoneOf(p) && (
            <a href={`tel:${phoneOf(p)}`} className="inline-flex items-center gap-1 hover:underline">
              <Phone size={11} /> {phoneOf(p)}
            </a>
          )}
          {p.startDate && <span>from {ukDate(p.startDate)}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SessionTag s={p.session} />
        {children}
      </div>
    </div>
  )
}

export default function RoutePassengersPage() {
  const { id: routeId } = useParams() as { id: string }
  const qc = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["route", routeId, "passengers"],
    queryFn: () => routePassengersAPI.get(routeId),
    enabled: !!routeId,
  })
  const d = unwrap<PassengersData | null>(data, null)

  const approve = useMutation({
    mutationFn: (id: string) => bookingRequestsAPI.approve(id),
    onSuccess: () => {
      toast.success("Approved — the parent has been notified")
      qc.invalidateQueries({ queryKey: ["route"] })
      qc.invalidateQueries({ queryKey: ["routes"] })
    },
    onError: (e) => toast.error(apiError(e, "Could not approve")),
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }
  if (!d) return <p className="text-gray-500">Route not found.</p>

  const r = d.route
  const a = r.availability
  const totalApproved = d.stops.reduce((n, s) => n + s.passengers.length, 0) + d.unassigned.length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard/routes" className="text-sm text-gray-500 inline-flex items-center gap-1 hover:underline">
            <ArrowLeft size={14} /> Routes
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-1">{r.routeName}</h1>
          <p className="text-gray-500">{refName(r.schoolId)} · {r.isActive ? "Active" : "Inactive"}</p>
        </div>
        <Button variant="outline" className="rounded-full gap-2" onClick={() => setEditOpen(true)}>
          <Pencil size={14} /> Edit route
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm"><CardContent className="p-4">
          <div className="text-xs text-gray-500">Driver</div>
          <div className="font-semibold">{refName(r.driverId) !== "—" ? refName(r.driverId) : <span className="text-orange-600">Not assigned</span>}</div>
          <div className="text-xs text-gray-500 mt-1">Vehicle: {refName(r.vehicleId, "regNum")}</div>
        </CardContent></Card>
        <Card className="border-0 shadow-sm"><CardContent className="p-4">
          <div className="text-xs text-gray-500">Morning seats</div>
          <div className="font-semibold">{a?.morning.enabled ? `${a.morning.booked} / ${r.capacity}` : "No morning run"}</div>
          <div className="text-xs text-gray-500 mt-1">Arrive school {r.morning?.schoolArrivalTime || "TBC"}</div>
        </CardContent></Card>
        <Card className="border-0 shadow-sm"><CardContent className="p-4">
          <div className="text-xs text-gray-500">Afternoon seats</div>
          <div className="font-semibold">{a?.afternoon.enabled ? `${a.afternoon.booked} / ${r.capacity}` : "No afternoon run"}</div>
          <div className="text-xs text-gray-500 mt-1">Leave school {r.afternoon?.schoolDepartureTime || "TBC"}</div>
        </CardContent></Card>
        <Card className="border-0 shadow-sm"><CardContent className="p-4">
          <div className="text-xs text-gray-500">Prices ({PERIOD_LABEL[r.prices?.period ?? "per_week"]})</div>
          <div className="text-sm">AM {gbp(r.prices?.morning)} · PM {gbp(r.prices?.afternoon)}</div>
          <div className="text-sm">Both {gbp(r.prices?.both)}</div>
        </CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader><CardTitle>Children by pickup point ({totalApproved})</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            {d.stops.length === 0 && <p className="text-gray-400 text-sm">This route has no pickup points yet.</p>}
            {d.stops.map((s, i) => (
              <div key={s._id} className={s.isActive === false ? "opacity-60" : ""}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <div className="font-semibold text-gray-900">
                    {i + 1}. {s.name} {s.isActive === false && <span className="text-xs text-gray-500">(not in use)</span>}
                  </div>
                  <div className="text-xs text-gray-500">
                    AM pickup {s.morningTime || "—"} · PM drop-off {s.afternoonTime || "—"}
                  </div>
                </div>
                {s.address && <div className="text-xs text-gray-500 mb-1">{s.address}</div>}
                <div className="pl-3 border-l-2 border-gray-100">
                  {s.passengers.length === 0 ? (
                    <div className="text-sm text-gray-400 py-1">No children at this stop</div>
                  ) : (
                    s.passengers.map((p) => <PassengerRow key={p.bookingId} p={p} />)
                  )}
                </div>
              </div>
            ))}
            {d.unassigned.length > 0 && (
              <div>
                <div className="font-semibold text-orange-700 mb-1">Pickup point removed — needs reassigning</div>
                {d.unassigned.map((p) => <PassengerRow key={p.bookingId} p={p} />)}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle>Waiting list ({d.waitlist.length})</CardTitle></CardHeader>
            <CardContent>
              {d.waitlist.length === 0 ? (
                <p className="text-sm text-gray-400">Nobody is waiting.</p>
              ) : (
                d.waitlist.map((p, i) => (
                  <PassengerRow key={p.bookingId} p={p}>
                    <span className="text-xs text-gray-400">#{i + 1}</span>
                    <Button size="sm" className="h-7 rounded-full" disabled={approve.isPending}
                      onClick={() => approve.mutate(p.bookingId)}>
                      Give seat
                    </Button>
                  </PassengerRow>
                ))
              )}
              <p className="text-xs text-gray-400 mt-3">Oldest request first. Approving fails if the journey is still full.</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle>Awaiting approval ({d.pending.length})</CardTitle></CardHeader>
            <CardContent>
              {d.pending.length === 0 ? (
                <p className="text-sm text-gray-400">No pending requests.</p>
              ) : (
                <>
                  {d.pending.map((p) => <PassengerRow key={p.bookingId} p={p} />)}
                  <Link href="/dashboard/booking-requests" className="text-sm text-primary hover:underline mt-2 inline-block">
                    Review in Booking requests →
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <RouteFormModal open={editOpen} onOpenChange={setEditOpen} mode="edit" initial={r} />
    </div>
  )
}
