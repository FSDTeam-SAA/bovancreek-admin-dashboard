"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { routesAPI, schoolsAPI } from "@/lib/api"
import { TableSkeleton } from "@/components/table-skeleton"
import { Plus, Users, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { Route, School } from "@/lib/types"
import { RouteFormModal } from "./_components/route-form-modal"
import { PERIOD_LABEL, apiError, gbp, refId, refName, unwrap } from "@/lib/format"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

function SeatPill({ label, booked, capacity, enabled }: { label: string; booked: number; capacity: number; enabled: boolean }) {
  if (!enabled) return <span className="text-xs text-gray-400">{label}: —</span>
  const full = booked >= capacity
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${full ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}>
      {label} {booked}/{capacity}
    </span>
  )
}

export default function RoutesPage() {
  const [schoolFilter, setSchoolFilter] = useState("all")
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<"create" | "edit">("create")
  const [selected, setSelected] = useState<Route | null>(null)

  const qc = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ["routes"], queryFn: () => routesAPI.getAllRoutes() })
  const { data: schoolsRes } = useQuery({ queryKey: ["schools"], queryFn: schoolsAPI.getAll })
  const schools = unwrap<School[]>(schoolsRes, [])

  const allRoutes = unwrap<Route[]>(data, [])
  const routes = useMemo(
    () => (schoolFilter === "all" ? allRoutes : allRoutes.filter((r) => refId(r.schoolId) === schoolFilter)),
    [allRoutes, schoolFilter]
  )

  const deleteMutation = useMutation({
    mutationFn: (id: string) => routesAPI.deleteRoute(id),
    onSuccess: () => {
      toast.success("Route deleted")
      qc.invalidateQueries({ queryKey: ["routes"] })
    },
    onError: (e) => toast.error(apiError(e, "Failed to delete route")),
  })

  const openCreate = () => { setSelected(null); setFormMode("create"); setFormOpen(true) }
  const openEdit = (r: Route) => { setSelected(r); setFormMode("edit"); setFormOpen(true) }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Routes</h1>
        <p className="text-gray-500 mt-1">Minibus routes, their pickup points, times, prices, seats, driver and vehicle.</p>
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center flex-wrap">
          <Button className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-full px-5 gap-2" onClick={openCreate}>
            <Plus size={16} /> Add route
          </Button>
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-full bg-white text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All schools</option>
            {schools.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </div>
        <span className="text-sm text-gray-400">{routes.length} routes</span>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-gray-200 bg-gray-50 hover:bg-gray-50">
                  <TableHead>Route</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Times</TableHead>
                  <TableHead>Driver / vehicle</TableHead>
                  <TableHead>Seats booked</TableHead>
                  <TableHead>Prices</TableHead>
                  <TableHead>Stops</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableSkeleton rows={6} columns={9} />
                ) : routes.length > 0 ? (
                  routes.map((route) => {
                    const a = route.availability
                    const p = route.prices
                    return (
                      <TableRow key={route._id} className="border-b border-gray-100 hover:bg-gray-50 align-top">
                        <TableCell className="font-semibold text-gray-900">
                          <Link href={`/dashboard/routes/${route._id}`} className="hover:underline">{route.routeName}</Link>
                        </TableCell>
                        <TableCell className="text-gray-600">{refName(route.schoolId)}</TableCell>
                        <TableCell className="text-gray-600 text-xs space-y-0.5">
                          <div>AM {route.morning?.enabled === false ? "—" : route.morning?.schoolArrivalTime || "TBC"}</div>
                          <div>PM {route.afternoon?.enabled === false ? "—" : route.afternoon?.schoolDepartureTime || "TBC"}</div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          <div>{refName(route.driverId) !== "—" ? refName(route.driverId) : <span className="text-orange-600">No driver</span>}</div>
                          <div className="text-xs text-gray-400">{refName(route.vehicleId, "regNum") !== "—" ? refName(route.vehicleId, "regNum") : "No vehicle"}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <SeatPill label="AM" booked={a?.morning.booked ?? 0} capacity={route.capacity} enabled={a?.morning.enabled ?? true} />
                            <SeatPill label="PM" booked={a?.afternoon.booked ?? 0} capacity={route.capacity} enabled={a?.afternoon.enabled ?? true} />
                            {!!a?.waitlisted && <span className="text-xs text-orange-700">{a.waitlisted} waiting</span>}
                            {!!a?.pending && <span className="text-xs text-yellow-700">{a.pending} pending</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-gray-700 space-y-0.5 whitespace-nowrap">
                          <div>AM {gbp(p?.morning)}</div>
                          <div>PM {gbp(p?.afternoon)}</div>
                          <div>Both {gbp(p?.both)}</div>
                          <div className="text-gray-400">{PERIOD_LABEL[p?.period ?? "per_week"]}</div>
                        </TableCell>
                        <TableCell className="text-gray-600">{route.stops?.length ?? 0}</TableCell>
                        <TableCell>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${route.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                            {route.isActive ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button asChild size="sm" variant="outline" className="h-7 w-7 p-0 border-blue-200 text-blue-600 hover:bg-blue-50 bg-transparent" title="Children on this route">
                              <Link href={`/dashboard/routes/${route._id}`}><Users size={13} /></Link>
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 w-7 p-0 bg-transparent" onClick={() => openEdit(route)} title="Edit">
                              <Pencil size={13} />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="sm" variant="outline" className="h-7 w-7 p-0 border-red-200 text-red-500 hover:bg-red-50 bg-transparent" title="Delete">
                                  <Trash2 size={13} />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogTitle>Delete route</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Delete &quot;{route.routeName}&quot;? Routes with active bookings can&apos;t be deleted — mark them inactive instead.
                                </AlertDialogDescription>
                                <div className="flex justify-end gap-3 mt-4">
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => deleteMutation.mutate(route._id)}>
                                    Delete
                                  </AlertDialogAction>
                                </div>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-10 text-gray-400">
                      {schools.length ? "No routes yet" : "Add a school first, then create its routes"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <RouteFormModal
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setSelected(null) }}
        mode={formMode}
        initial={selected}
      />
    </div>
  )
}
