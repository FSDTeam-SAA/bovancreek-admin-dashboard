"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, MapPin } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { journeysAPI } from "@/lib/api"
import { ukDateTime, unwrap } from "@/lib/format"
import type { Journey } from "@/lib/types"

const todayUK = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" })

const STATUS_STYLE: Record<string, string> = {
  waiting: "bg-gray-100 text-gray-600",
  boarded: "bg-blue-100 text-blue-700",
  dropped: "bg-green-100 text-green-700",
  absent: "bg-orange-100 text-orange-700",
}

export default function JourneysPage() {
  const [date, setDate] = useState(todayUK())

  const { data, isLoading } = useQuery({
    queryKey: ["journeys", date],
    queryFn: () => journeysAPI.list(date),
    refetchInterval: date === todayUK() ? 15000 : false,
  })
  const journeys = unwrap<Journey[]>(data, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Journeys</h1>
          <p className="text-gray-500 mt-1">Runs started by drivers, children on board and any delays or issues reported.</p>
        </div>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44 bg-white" />
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <Skeleton className="h-48" /><Skeleton className="h-48" />
        </div>
      ) : journeys.length === 0 ? (
        <Card className="border-0 shadow-sm"><CardContent className="py-12 text-center text-gray-400">No journeys on this day.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {journeys.map((j) => (
            <Card key={j._id} className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{j.route?.routeName} · {j.session === "morning" ? "Morning" : "Afternoon"}</CardTitle>
                    <p className="text-sm text-gray-500">
                      {j.driver?.name ?? "—"}{j.vehicle?.regNum ? ` · ${j.vehicle.regNum}` : ""} · {j.school?.name ?? ""}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${j.status === "in_progress" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}`}>
                    {j.status === "in_progress" ? "Live" : "Completed"}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="text-gray-600">
                  Started {ukDateTime(j.startedAt)}{j.endedAt ? ` · ended ${ukDateTime(j.endedAt)}` : ""}
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-full bg-gray-100">{j.totals.total} children</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{j.totals.boarded} on board</span>
                  <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700">{j.totals.dropped} dropped off</span>
                  {j.totals.absent > 0 && <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">{j.totals.absent} absent</span>}
                </div>
                {j.lastLocation && (
                  <a className="inline-flex items-center gap-1 text-primary hover:underline text-xs" target="_blank" rel="noreferrer"
                    href={`https://www.google.com/maps?q=${j.lastLocation.latitude},${j.lastLocation.longitude}`}>
                    <MapPin size={12} /> Last location {ukDateTime(j.lastLocation.updatedAt)}
                  </a>
                )}
                {j.issues.length > 0 && (
                  <div className="space-y-1">
                    {j.issues.map((i) => (
                      <div key={i._id} className="flex gap-2 p-2 rounded-lg bg-orange-50 text-orange-800">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold capitalize">{i.type}</span>
                          {i.delayMinutes ? ` · ~${i.delayMinutes} min late` : ""}
                          {i.message ? ` — ${i.message}` : ""}
                          <div className="text-xs opacity-70">{ukDateTime(i.createdAt)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <details>
                  <summary className="cursor-pointer text-gray-600">Children</summary>
                  <div className="mt-2 space-y-1">
                    {j.passengers.map((p) => (
                      <div key={p.bookingId} className="flex justify-between gap-2">
                        <span>{p.child?.fullName ?? "—"} <span className="text-gray-400 text-xs">{j.stops.find((s) => s._id === p.stopId)?.name ?? ""}</span></span>
                        <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_STYLE[p.status]}`}>{p.status}</span>
                      </div>
                    ))}
                  </div>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
