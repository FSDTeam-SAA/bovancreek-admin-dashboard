"use client"

import * as React from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { routesAPI, driversAPI, vehiclesAPI, schoolsAPI } from "@/lib/api"
import { apiError, refId, unwrap } from "@/lib/format"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import type { PricePeriod, Route, School } from "@/lib/types"

type StopForm = {
  _id?: string
  name: string
  address: string
  morningTime: string
  afternoonTime: string
  lat: string
  lng: string
  isActive: boolean
}

const emptyStop = (): StopForm => ({
  name: "", address: "", morningTime: "", afternoonTime: "", lat: "", lng: "", isActive: true,
})

const NONE = "__none__"

export function RouteFormModal({
  open,
  onOpenChange,
  mode,
  initial,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  mode: "create" | "edit"
  initial?: Route | null
}) {
  const qc = useQueryClient()

  const [routeName, setRouteName] = React.useState("")
  const [schoolId, setSchoolId] = React.useState("")
  const [driverId, setDriverId] = React.useState(NONE)
  const [vehicleId, setVehicleId] = React.useState(NONE)
  const [capacity, setCapacity] = React.useState("16")
  const [morningEnabled, setMorningEnabled] = React.useState(true)
  const [morningTime, setMorningTime] = React.useState("")
  const [afternoonEnabled, setAfternoonEnabled] = React.useState(true)
  const [afternoonTime, setAfternoonTime] = React.useState("")
  const [priceMorning, setPriceMorning] = React.useState("")
  const [priceAfternoon, setPriceAfternoon] = React.useState("")
  const [priceBoth, setPriceBoth] = React.useState("")
  const [period, setPeriod] = React.useState<PricePeriod>("per_week")
  const [isActive, setIsActive] = React.useState(true)
  const [notes, setNotes] = React.useState("")
  const [stops, setStops] = React.useState<StopForm[]>([emptyStop()])

  const { data: driversRes } = useQuery({
    queryKey: ["drivers", 1, 200],
    queryFn: () => driversAPI.getAllDrivers(1, 200),
    enabled: open,
  })
  const { data: vehiclesRes } = useQuery({
    queryKey: ["vehicles", "all"],
    queryFn: () => vehiclesAPI.getAllVehicles(1, 200),
    enabled: open,
  })
  const { data: schoolsRes } = useQuery({
    queryKey: ["schools"],
    queryFn: schoolsAPI.getAll,
    enabled: open,
  })
  const drivers: any[] = unwrap(driversRes, [])
  const vehicles: any[] = unwrap(vehiclesRes, [])
  const schools: School[] = unwrap(schoolsRes, [])

  const selectedVehicle = vehicles.find((v) => v._id === vehicleId)

  React.useEffect(() => {
    if (!open) return
    if (mode === "edit" && initial) {
      setRouteName(initial.routeName ?? "")
      setSchoolId(refId(initial.schoolId))
      setDriverId(refId(initial.driverId) || NONE)
      setVehicleId(refId(initial.vehicleId) || NONE)
      setCapacity(String(initial.capacity ?? 16))
      setMorningEnabled(initial.morning?.enabled !== false)
      setMorningTime(initial.morning?.schoolArrivalTime ?? initial.routeTime ?? "")
      setAfternoonEnabled(initial.afternoon?.enabled !== false)
      setAfternoonTime(initial.afternoon?.schoolDepartureTime ?? "")
      setPriceMorning(String(initial.pricing?.morning ?? initial.routeFare ?? ""))
      setPriceAfternoon(String(initial.pricing?.afternoon ?? ""))
      setPriceBoth(initial.pricing?.both ? String(initial.pricing.both) : "")
      setPeriod(initial.pricing?.period ?? "per_week")
      setIsActive(initial.isActive !== false)
      setNotes(initial.notes ?? "")
      setStops(
        initial.stops?.length
          ? [...initial.stops]
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
              .map((s: any) => ({
                _id: s._id,
                name: s.name ?? "",
                address: s.address ?? "",
                morningTime: s.morningTime ?? s.arrivalTime ?? "",
                afternoonTime: s.afternoonTime ?? "",
                lat: String(s.location?.coordinates?.[1] ?? ""),
                lng: String(s.location?.coordinates?.[0] ?? ""),
                isActive: s.isActive !== false,
              }))
          : [emptyStop()]
      )
    } else {
      setRouteName(""); setSchoolId(""); setDriverId(NONE); setVehicleId(NONE)
      setCapacity("16"); setMorningEnabled(true); setMorningTime(""); setAfternoonEnabled(true)
      setAfternoonTime(""); setPriceMorning(""); setPriceAfternoon(""); setPriceBoth("")
      setPeriod("per_week"); setIsActive(true); setNotes(""); setStops([emptyStop()])
    }
  }, [open, mode, initial])

  const mutationOptions = {
    onSuccess: () => {
      toast.success(`Route ${mode === "create" ? "created" : "updated"}`)
      qc.invalidateQueries({ queryKey: ["routes"] })
      qc.invalidateQueries({ queryKey: ["route"] })
      qc.invalidateQueries({ queryKey: ["schools"] })
      onOpenChange(false)
    },
    onError: (err: any) => toast.error(apiError(err, "Could not save route")),
  }
  const createMutation = useMutation({ mutationFn: routesAPI.createRoute, ...mutationOptions })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => routesAPI.updateRoute(id, data),
    ...mutationOptions,
  })

  const buildPayload = () => ({
    routeName: routeName.trim(),
    schoolId,
    driverId: driverId === NONE ? null : driverId,
    vehicleId: vehicleId === NONE ? null : vehicleId,
    capacity: parseInt(capacity) || 0,
    morning: { enabled: morningEnabled, schoolArrivalTime: morningTime },
    afternoon: { enabled: afternoonEnabled, schoolDepartureTime: afternoonTime },
    pricing: {
      morning: parseFloat(priceMorning) || 0,
      afternoon: parseFloat(priceAfternoon) || 0,
      both: parseFloat(priceBoth) || 0,
      period,
    },
    isActive,
    notes,
    stops: stops.map((s, i) => ({
      _id: s._id,
      name: s.name,
      address: s.address,
      morningTime: s.morningTime,
      afternoonTime: s.afternoonTime,
      latitude: s.lat,
      longitude: s.lng,
      order: i + 1,
      isActive: s.isActive,
    })),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolId) return toast.error("Please choose a school")
    if (!morningEnabled && !afternoonEnabled) return toast.error("Enable at least one journey")
    if (!stops.some((s) => s.name.trim())) return toast.error("Add at least one pickup point")
    if (selectedVehicle && (parseInt(capacity) || 0) > selectedVehicle.capacity) {
      return toast.error(`Seats can't exceed the vehicle's ${selectedVehicle.capacity} seats`)
    }
    if (mode === "create") createMutation.mutate(buildPayload())
    else if (initial?._id) updateMutation.mutate({ id: initial._id, data: buildPayload() })
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  const updateStop = (i: number, field: keyof StopForm, value: string | boolean) =>
    setStops((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)))

  const moveStop = (i: number, dir: -1 | 1) =>
    setStops((prev) => {
      const j = i + dir
      if (j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const derivedBoth = (parseFloat(priceMorning) || 0) + (parseFloat(priceAfternoon) || 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 overflow-hidden">
        <div className="p-6 border-b bg-muted/30">
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "Add route" : "Edit route"}</DialogTitle>
            <DialogDescription>
              A route serves one school. Parents choose a pickup point on it for the morning run, the afternoon run or both.
            </DialogDescription>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[65vh]">
          <form id="route-form" onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Basics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Route name *</Label>
                <Input value={routeName} onChange={(e) => setRouteName(e.target.value)} placeholder="e.g. Route A – Northside" required />
              </div>
              <div className="space-y-1.5">
                <Label>School *</Label>
                <Select value={schoolId} onValueChange={setSchoolId}>
                  <SelectTrigger><SelectValue placeholder={schools.length ? "Select school" : "Add a school first"} /></SelectTrigger>
                  <SelectContent>
                    {schools.map((s) => (
                      <SelectItem key={s._id} value={s._id}>{s.name}{s.town ? ` (${s.town})` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Driver</Label>
                <Select value={driverId} onValueChange={setDriverId}>
                  <SelectTrigger><SelectValue placeholder="Select driver" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not assigned yet</SelectItem>
                    {drivers.map((d) => (
                      <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Vehicle</Label>
                <Select value={vehicleId} onValueChange={setVehicleId}>
                  <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not assigned yet</SelectItem>
                    {vehicles.map((v) => (
                      <SelectItem key={v._id} value={v._id}>{v.regNum} · {v.type} · {v.capacity} seats</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Seats available to book *</Label>
                <Input type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
                <p className="text-xs text-muted-foreground">
                  Per journey.{selectedVehicle ? ` Vehicle has ${selectedVehicle.capacity} seats.` : ""} When full, new requests go to the waiting list.
                </p>
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>Active (parents can book)</Label>
              </div>
            </div>

            <Separator />

            {/* Journeys & times */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Morning journey</h4>
                  <Switch checked={morningEnabled} onCheckedChange={setMorningEnabled} />
                </div>
                <div className="space-y-1.5">
                  <Label>Arrives at school</Label>
                  <Input type="time" value={morningTime} onChange={(e) => setMorningTime(e.target.value)} disabled={!morningEnabled} />
                </div>
                <div className="space-y-1.5">
                  <Label>Price (£)</Label>
                  <Input type="number" min={0} step={0.01} value={priceMorning} onChange={(e) => setPriceMorning(e.target.value)} disabled={!morningEnabled} />
                </div>
              </div>
              <div className="border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Afternoon journey</h4>
                  <Switch checked={afternoonEnabled} onCheckedChange={setAfternoonEnabled} />
                </div>
                <div className="space-y-1.5">
                  <Label>Leaves school</Label>
                  <Input type="time" value={afternoonTime} onChange={(e) => setAfternoonTime(e.target.value)} disabled={!afternoonEnabled} />
                </div>
                <div className="space-y-1.5">
                  <Label>Price (£)</Label>
                  <Input type="number" min={0} step={0.01} value={priceAfternoon} onChange={(e) => setPriceAfternoon(e.target.value)} disabled={!afternoonEnabled} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Price for both journeys (£)</Label>
                <Input type="number" min={0} step={0.01} value={priceBoth} onChange={(e) => setPriceBoth(e.target.value)}
                  placeholder={`Leave blank for £${derivedBoth.toFixed(2)}`} />
              </div>
              <div className="space-y-1.5">
                <Label>Prices are charged</Label>
                <Select value={period} onValueChange={(v) => setPeriod(v as PricePeriod)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="per_trip">Per trip</SelectItem>
                    <SelectItem value="per_week">Per week</SelectItem>
                    <SelectItem value="per_month">Per month</SelectItem>
                    <SelectItem value="per_term">Per term</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Stops */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Pickup points ({stops.length})</h4>
                  <p className="text-xs text-muted-foreground">In the order the minibus reaches them in the morning.</p>
                </div>
                <Button type="button" size="sm" variant="outline" className="gap-1.5 rounded-full bg-transparent"
                  onClick={() => setStops((p) => [...p, emptyStop()])}>
                  <Plus size={14} /> Add pickup point
                </Button>
              </div>
              {stops.map((stop, i) => (
                <div key={stop._id ?? `new-${i}`} className={`border rounded-xl p-4 space-y-3 ${stop.isActive ? "" : "opacity-60"}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-muted-foreground">Stop {i + 1}</span>
                    <div className="flex items-center gap-1">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground mr-2">
                        <Switch checked={stop.isActive} onCheckedChange={(v) => updateStop(i, "isActive", v)} /> In use
                      </label>
                      <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => moveStop(i, -1)} disabled={i === 0} title="Move up">
                        <ArrowUp size={14} />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => moveStop(i, 1)} disabled={i === stops.length - 1} title="Move down">
                        <ArrowDown size={14} />
                      </Button>
                      {stops.length > 1 && (
                        <Button type="button" variant="ghost" size="sm" className="text-destructive h-7 w-7 p-0" title="Remove"
                          onClick={() => setStops((p) => p.filter((_, idx) => idx !== i))}>
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Input value={stop.name} onChange={(e) => updateStop(i, "name", e.target.value)} placeholder="Stop name (e.g. Library)" className="col-span-2" />
                    <Input value={stop.address} onChange={(e) => updateStop(i, "address", e.target.value)} placeholder="Address / landmark" className="col-span-2" />
                    <div className="space-y-1">
                      <Label className="text-xs">Morning pickup</Label>
                      <Input type="time" value={stop.morningTime} onChange={(e) => updateStop(i, "morningTime", e.target.value)} disabled={!morningEnabled} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Afternoon drop-off</Label>
                      <Input type="time" value={stop.afternoonTime} onChange={(e) => updateStop(i, "afternoonTime", e.target.value)} disabled={!afternoonEnabled} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Latitude</Label>
                      <Input value={stop.lat} onChange={(e) => updateStop(i, "lat", e.target.value)} type="number" step="any" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Longitude</Label>
                      <Input value={stop.lng} onChange={(e) => updateStop(i, "lng", e.target.value)} type="number" step="any" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Internal notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Only visible to admins" />
            </div>
          </form>
        </ScrollArea>

        <DialogFooter className="p-4 border-t gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
          <Button type="submit" form="route-form" disabled={isPending}>
            {isPending ? "Saving..." : mode === "create" ? "Create route" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
