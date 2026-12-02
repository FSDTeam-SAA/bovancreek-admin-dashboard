"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { TableSkeleton } from "@/components/table-skeleton"
import { schoolsAPI } from "@/lib/api"
import { apiError, unwrap } from "@/lib/format"
import type { School } from "@/lib/types"

type Form = {
  name: string
  address: string
  town: string
  postcode: string
  latitude: string
  longitude: string
  isActive: boolean
}

const emptyForm: Form = {
  name: "", address: "", town: "", postcode: "", latitude: "", longitude: "", isActive: true,
}

export default function SchoolsPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<School | null>(null)
  const [form, setForm] = useState<Form>(emptyForm)

  const { data, isLoading } = useQuery({ queryKey: ["schools"], queryFn: schoolsAPI.getAll })
  const schools = unwrap<School[]>(data, [])

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        name: editing.name ?? "",
        address: editing.address ?? "",
        town: editing.town ?? "",
        postcode: editing.postcode ?? "",
        latitude: String(editing.location?.coordinates?.[1] ?? ""),
        longitude: String(editing.location?.coordinates?.[0] ?? ""),
        isActive: editing.isActive !== false,
      })
    } else {
      setForm(emptyForm)
    }
  }, [open, editing])

  const save = useMutation({
    mutationFn: (payload: Form) =>
      editing ? schoolsAPI.update(editing._id, payload) : schoolsAPI.create(payload),
    onSuccess: () => {
      toast.success(editing ? "School updated" : "School added")
      qc.invalidateQueries({ queryKey: ["schools"] })
      setOpen(false)
    },
    onError: (e) => toast.error(apiError(e, "Could not save school")),
  })

  const remove = useMutation({
    mutationFn: (id: string) => schoolsAPI.remove(id),
    onSuccess: () => {
      toast.success("School deleted")
      qc.invalidateQueries({ queryKey: ["schools"] })
    },
    onError: (e) => toast.error(apiError(e, "Could not delete school")),
  })

  const set = (k: keyof Form, v: any) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Schools</h1>
          <p className="text-gray-500 mt-1">Schools served by B Pool routes. Parents pick a school first when booking.</p>
        </div>
        <Button
          className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-full px-5 gap-2"
          onClick={() => { setEditing(null); setOpen(true) }}
        >
          <Plus size={16} /> Add school
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead>School</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Town/City</TableHead>
                <TableHead>Postcode</TableHead>
                <TableHead>Routes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : schools.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-gray-400">
                    No schools yet. Add the first school to start creating routes.
                  </TableCell>
                </TableRow>
              ) : (
                schools.map((s) => (
                  <TableRow key={s._id}>
                    <TableCell className="font-semibold">{s.name}</TableCell>
                    <TableCell className="text-gray-600 max-w-56 truncate">{s.address || "—"}</TableCell>
                    <TableCell className="text-gray-600">{s.town || "—"}</TableCell>
                    <TableCell className="text-gray-600">{s.postcode || "—"}</TableCell>
                    <TableCell>{s.routeCount ?? 0}</TableCell>
                    <TableCell>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${s.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                        {s.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 w-7 p-0" title="Edit"
                          onClick={() => { setEditing(s); setOpen(true) }}>
                          <Pencil size={13} />
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 w-7 p-0 text-red-500 border-red-200" title="Delete"
                          onClick={() => { if (confirm(`Delete ${s.name}?`)) remove.mutate(s._id) }}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit school" : "Add school"}</DialogTitle>
            <DialogDescription>Coordinates are optional; they place the school on the parent tracking map.</DialogDescription>
          </DialogHeader>
          <form
            id="school-form"
            className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); save.mutate(form) }}
          >
            <div className="space-y-1.5">
              <Label>School name *</Label>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Town/City</Label>
                <Input value={form.town} onChange={(e) => set("town", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Postcode</Label>
                <Input value={form.postcode} onChange={(e) => set("postcode", e.target.value.toUpperCase())} />
              </div>
              <div className="space-y-1.5">
                <Label>Latitude</Label>
                <Input type="number" step="any" value={form.latitude} onChange={(e) => set("latitude", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Longitude</Label>
                <Input type="number" step="any" value={form.longitude} onChange={(e) => set("longitude", e.target.value)} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} />
              <Label>Active (visible to parents)</Label>
            </div>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="school-form" disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
