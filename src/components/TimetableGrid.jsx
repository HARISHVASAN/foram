import React from "react";
"use client"
import { useMemo, useState } from "react"

export default function TimetableGrid({ value, onPlaceSession, onClearCell }) {
  const { days, periodsPerDay, periodTimes, subjects, faculty, rooms, assignments } = value
  const [selected, setSelected] = useState(null) // { day, periodIndex }
  const [form, setForm] = useState({ subjectId: "", facultyId: "", roomId: "" })
  const selectedSubject = useMemo(() => subjects.find((s) => s.id === form.subjectId), [subjects, form.subjectId])

  const openEditor = (day, periodIndex) => {
    const cell = assignments[day][periodIndex]
    if (cell.kind === "break") return
    setSelected({ day, periodIndex })
    setForm((prev) => ({ ...prev, subjectId: "", facultyId: "", roomId: "" }))
  }

  const assign = () => {
    if (!selected) return
    const { day, periodIndex } = selected
    if (!form.subjectId) {
      alert("Select a subject")
      return
    }
    const result = onPlaceSession({
      day,
      periodIndex,
      subjectId: form.subjectId,
      facultyId: form.facultyId || undefined,
      roomId: form.roomId || undefined,
    })
    if (!result.ok) {
      alert(result.error || "Could not place session")
    } else {
      setSelected(null)
    }
  }

  const clear = () => {
    if (!selected) return
    const { day, periodIndex } = selected
    onClearCell({ day, periodIndex })
    setSelected(null)
  }

  const headerTimes = useMemo(
    () => Array.from({ length: periodsPerDay }, (_, i) => ({ idx: i, ...(periodTimes[i] || {}) })),
    [periodsPerDay, periodTimes],
  )

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-lg font-semibold">Timetable Preview</h2>
        <p className="text-xs text-zinc-400">Click a cell to schedule. Labs auto-span consecutive periods.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-zinc-900/60 px-3 py-2 text-left text-xs font-medium text-zinc-400 backdrop-blur">
                Day / Period
              </th>
              {headerTimes.map((t, i) => (
                <th key={i} className="px-3 py-2 text-left text-xs font-medium text-zinc-400">
                  <div className="flex flex-col leading-tight">
                    <span>P{i + 1}</span>
                    {t.start && t.end ? (
                      <span className="text-[11px] text-zinc-500">
                        {t.start}–{t.end}
                      </span>
                    ) : null}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day} className="border-t border-zinc-800">
                <th className="sticky left-0 z-10 bg-zinc-900/60 px-3 py-2 text-left text-sm font-medium text-zinc-200 backdrop-blur">
                  {day}
                </th>
                {renderRowCells({ day, periodsPerDay, row: assignments[day], onClick: openEditor })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Editor Drawer */}
      <div
        className={`mt-0 border-t border-zinc-800 transition-[max-height,opacity] ${
          selected ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        } overflow-hidden`}
      >
        {selected && (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <div className="col-span-1 sm:col-span-4 text-sm text-zinc-300">
              Editing: <strong className="text-zinc-100">{selected.day}</strong>, Period{" "}
              <strong className="text-zinc-100">{selected.periodIndex + 1}</strong>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Subject</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))}
                className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              >
                <option value="">— Select Subject —</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} — {s.name}
                    {s.isLab ? ` (Lab x${s.durationSlots || 2})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Faculty</label>
              <select
                value={form.facultyId}
                onChange={(e) => setForm((f) => ({ ...f, facultyId: e.target.value }))}
                className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              >
                <option value="">— Optional —</option>
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id} — {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Room</label>
              <select
                value={form.roomId}
                onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))}
                className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              >
                <option value="">— Optional —</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} — {r.name} ({r.type})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-1 sm:col-span-4 flex items-center justify-end gap-2">
              <button
                onClick={clear}
                className="rounded-md bg-zinc-800 px-3 py-2 text-sm text-zinc-200 ring-1 ring-inset ring-zinc-700 hover:bg-zinc-800/70"
              >
                Clear
              </button>
              <button
                onClick={assign}
                className="rounded-md bg-cyan-500/20 px-3 py-2 text-sm font-medium text-cyan-200 ring-1 ring-inset ring-cyan-400/40 hover:bg-cyan-500/25 hover:text-cyan-100"
              >
                Save
              </button>
            </div>

            {selectedSubject?.isLab ? (
              <div className="col-span-1 sm:col-span-4 text-xs text-cyan-300">
                Lab will occupy {selectedSubject?.durationSlots || 2} consecutive periods.
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

function renderRowCells({ day, periodsPerDay, row, onClick }) {
  const cells = []
  let i = 0
  while (i < periodsPerDay) {
    const cell = row[i]
    if (!cell) {
      cells.push(
        <td key={`${day}-${i}`} className="px-2 py-2">
          <button
            onClick={() => onClick(day, i)}
            className="block w-full rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-left text-xs text-zinc-400 transition hover:border-cyan-400/30 hover:bg-zinc-900/80 hover:text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            title="Click to schedule"
          >
            Empty
          </button>
        </td>,
      )
      i += 1
      continue
    }
    if (cell.kind === "break") {
      const label = cell.type === "lunch" ? "Lunch Break" : "Short Break"
      cells.push(
        <td key={`${day}-${i}`} className="px-2 py-2">
          <div
            className={`rounded-lg border px-2 py-3 text-center text-xs font-medium ${
              cell.type === "lunch"
                ? "border-lime-500/30 bg-lime-500/10 text-lime-300"
                : "border-cyan-400/35 bg-cyan-500/10 text-cyan-200"
            }`}
          >
            {label}
          </div>
        </td>,
      )
      i += 1
      continue
    }

    if (cell.kind === "lab-continued") {
      // This cell is visually merged by the session start, so skip emitting a <td>
      i += 1
      continue
    }

    if (cell.kind === "session") {
      const span = Math.max(1, cell.span || 1)
      cells.push(
        <td key={`${day}-${i}`} className="px-2 py-2" colSpan={span}>
          <button
            onClick={() => onClick(day, i)}
            className="group relative block w-full rounded-lg border border-cyan-400/35 bg-cyan-500/10 p-3 text-left transition hover:bg-cyan-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            title="Click to edit"
          >
            <div className="text-sm font-semibold text-cyan-100">{cell.title}</div>
            {cell.facultyId || cell.roomId ? (
              <div className="mt-0.5 text-xs text-cyan-200/80">
                {cell.facultyId ? `Faculty: ${cell.facultyId}` : ""}
                {cell.facultyId && cell.roomId ? " • " : ""}
                {cell.roomId ? `Room: ${cell.roomId}` : ""}
              </div>
            ) : null}
            {/* Hover tooltip */}
            <div className="pointer-events-none absolute inset-x-2 top-full z-10 hidden translate-y-1 rounded-md border border-cyan-400/30 bg-zinc-900/95 p-2 text-xs text-zinc-200 shadow-lg ring-1 ring-cyan-400/20 group-hover:block">
              <div className="font-medium">{cell.title}</div>
              {cell.facultyId || cell.roomId ? (
                <div className="text-[11px] text-zinc-400">
                  {cell.facultyId ? `Faculty: ${cell.facultyId}` : ""}
                  {cell.facultyId && cell.roomId ? " • " : ""}
                  {cell.roomId ? `Room: ${cell.roomId}` : ""}
                </div>
              ) : (
                <div className="text-[11px] text-zinc-500">No extra info</div>
              )}
            </div>
          </button>
        </td>,
      )
      i += span
      continue
    }

    // empty
    cells.push(
      <td key={`${day}-${i}`} className="px-2 py-2">
        <button
          onClick={() => onClick(day, i)}
          className="block w-full rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-left text-xs text-zinc-400 transition hover:border-cyan-400/30 hover:bg-zinc-900/80 hover:text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          title="Click to schedule"
        >
          Empty
        </button>
      </td>,
    )
    i += 1
  }
  return cells
}
