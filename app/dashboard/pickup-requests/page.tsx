"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { TableSkeleton } from "@/components/table-skeleton"
import { pickupRequestsAPI, routesAPI } from "@/lib/api"
import { SESSION_LABEL, apiError, refId, ukDate, unwrap } from "@/lib/format"
import type { PickupRequest, Route } from "@/lib/types"

const TABS = ["pending", "approved", "rejected"] as const
type Tab = (typeof TABS)[number]

export default function PickupRequestsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>("pending")
  const [reviewing, setReviewing] = useState<{ req: PickupRequest; decision: "approved" | "rejected" } | null>(null)
  const [note, setNote] = useState("")
  const [addStop, setAddStop] = useState(true)
  const [stop, setStop] = useState({ routeId: "", name: "", morningTime: "", afternoonTime: "", latitude: "", longitude: "" })

  const { data, isLoading } = useQuery({
    queryKey: ["pickup-requests", tab],
    queryFn: () => pickupRequestsAPI.list(tab),
  })
  const { data: routesRes } = useQuery({ queryKey: ["routes"], queryFn: () => routesAPI.getAllRoutes() })
  const routes = unwrap<Route[]>(routesRes, [])
  const result = unwrap<{ requests: PickupRequest[]; counts: Record<string, number> }>(data, { requests: [], counts: {} })

  useEffect(() => {
    if (!reviewing) return
    const r = reviewing.req
    const schoolRoutes = routes.filter((x) => refId(x.schoolId) === refId(r.schoolId))
    setNote("")
    setAddStop(true)
    setStop({
      routeId: refId(r.routeId) || schoolRoutes[0]?._id || "",
      name: r.address,
      morningTime: "",
      afternoonTime: "",
      latitude: "",
      longitude: "",
    })
  }, [reviewing, routes])

  const review = useMutation({
    mutationFn: (payload: any) => pickupRequestsAPI.review(reviewing!.req._id, payload),
    onSuccess: () => {
      toast.success("Done — the parent has been notified")
      setReviewing(null)
      qc.invalidateQueries({ queryKey: ["pickup-requests"] })
      qc.invalidateQueries({ queryKey: ["routes"] })
    },
    onError: (e) => toast.error(apiError(e, "Could not save")),
  })

  const submit = () => {
    if (!reviewing) return
    const payload: any = { status: reviewing.decision, adminNote: note }
    if (reviewing.decision === "approved" && addStop) {
      if (!stop.routeId) return toast.error("Choose the route to add this stop to")
      if (!stop.name.trim()) return toast.error("Give the stop a name")
      payload.addStop = stop
    }
    review.mutate(payload)
  }

  const schoolRoutes = reviewing
    ? routes.filter((x) => refId(x.schoolId) === refId(reviewing.req.schoolId))
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Pickup point requests</h1>
        <p className="text-gray-500 mt-1">
          Parents whose stop isn&apos;t listed can ask for a new one. Nothing changes on a route until you approve it here.
        </p>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${tab === t ? "bg-[#8E97FD] text-white" : "bg-white text-gray-600 hover:bg-gray-100"}`}>
            {t}{result.counts[t] ? <span className="ml-2 text-xs opacity-80">{result.counts[t]}</span> : null}
          </button>
        ))}
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead>Parent</TableHead>
                <TableHead>Requested location</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Journey</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Received</TableHead>
                <TableHead className="text-right">{tab === "pending" ? "Decision" : "Admin note"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton rows={4} columns={7} />
              ) : result.requests.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-10 text-gray-400">No {tab} requests</TableCell></TableRow>
              ) : (
                result.requests.map((r) => (
                  <TableRow key={r._id} className="align-top">
                    <TableCell>
                      <div className="font-semibold">{r.parentId?.name ?? "—"}</div>
                      <div className="text-xs text-gray-500">{r.parentId?.phone || r.parentId?.email || ""}</div>
                      {r.childId?.fullName && <div className="text-xs text-gray-400">for {r.childId.fullName}</div>}
                    </TableCell>
                    <TableCell>
                      <div>{r.address}</div>
                      <div className="text-xs text-gray-500">{r.town} · {r.postcode}</div>
                      <a className="text-xs text-primary hover:underline" target="_blank" rel="noreferrer"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.address}, ${r.town} ${r.postcode}, UK`)}`}>
                        View on map
                      </a>
                    </TableCell>
                    <TableCell>
                      <div>{r.schoolId?.name ?? "—"}</div>
                      {r.routeId?.routeName && <div className="text-xs text-gray-500">{r.routeId.routeName}</div>}
                    </TableCell>
                    <TableCell>{SESSION_LABEL[r.session]}</TableCell>
                    <TableCell className="text-sm text-gray-600 max-w-56">{r.notes || "—"}</TableCell>
                    <TableCell className="text-xs text-gray-500">{ukDate(r.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      {r.status === "pending" ? (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" className="h-8 rounded-full bg-green-600 hover:bg-green-700"
                            onClick={() => setReviewing({ req: r, decision: "approved" })}>Approve</Button>
                          <Button size="sm" variant="outline" className="h-8 rounded-full text-red-600 border-red-200"
                            onClick={() => setReviewing({ req: r, decision: "rejected" })}>Reject</Button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-600">{r.adminNote || "—"}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!reviewing} onOpenChange={(v) => !v && setReviewing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{reviewing?.decision === "approved" ? "Approve pickup point" : "Reject pickup point"}</DialogTitle>
            <DialogDescription>
              {reviewing?.req.address}, {reviewing?.req.town} {reviewing?.req.postcode}
            </DialogDescription>
          </DialogHeader>

          {reviewing?.decision === "approved" && (
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <Switch checked={addStop} onCheckedChange={setAddStop} />
                <span className="text-sm">Add it to a route as a new stop now</span>
              </label>
              {addStop && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <Label>Route</Label>
                    <select value={stop.routeId} onChange={(e) => setStop({ ...stop, routeId: e.target.value })}
                      className="w-full h-9 px-3 border rounded-md bg-white text-sm">
                      <option value="">Select route</option>
                      {schoolRoutes.map((r) => <option key={r._id} value={r._id}>{r.routeName}</option>)}
                    </select>
                    {schoolRoutes.length === 0 && <p className="text-xs text-orange-600">No routes for this school yet.</p>}
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label>Stop name</Label>
                    <Input value={stop.name} onChange={(e) => setStop({ ...stop, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Morning pickup</Label>
                    <Input type="time" value={stop.morningTime} onChange={(e) => setStop({ ...stop, morningTime: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Afternoon drop-off</Label>
                    <Input type="time" value={stop.afternoonTime} onChange={(e) => setStop({ ...stop, afternoonTime: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Latitude</Label>
                    <Input type="number" step="any" value={stop.latitude} onChange={(e) => setStop({ ...stop, latitude: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Longitude</Label>
                    <Input type="number" step="any" value={stop.longitude} onChange={(e) => setStop({ ...stop, longitude: e.target.value })} />
                  </div>
                  <p className="col-span-2 text-xs text-gray-500">The stop is added at the end of the route; reorder it in the route editor if needed.</p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{reviewing?.decision === "approved" ? "Message to parent (optional)" : "Reason (shown to parent)"}</Label>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button disabled={review.isPending} onClick={submit}
              className={reviewing?.decision === "rejected" ? "bg-red-600 hover:bg-red-700" : ""}>
              {reviewing?.decision === "approved" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
