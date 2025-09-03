import React from "react";
"use client"
import { useEffect, useState } from "react"

export default function TimetableForm({ value, onUpdateConfig, onUpdateCatalog, onGenerate }) {
  const { workingDaysMode, periodsPerDay, periodTimes, breaks, subjects, faculty, rooms } = value

  // Local draft state for form editing to avoid flicker
  const [mode, setMode] = useState(workingDaysMode)
  const [pCount, setPCount] = useState(periodsPerDay)
  const [times, setTimes] = useState(periodTimes)
  const [brk, setBrk] = useState(breaks)
  const [subjectForm, setSubjectForm] = useState({ id: "", name: "", hours: "" })
  const [roomForm, setRoomForm] = useState({
    id: "",
    name: "",
    type: "classroom",
  })
  const [classesForm, setClassesForm] = useState({ type: "", strength: "" })
  const [classesList, setClassesList] = useState([]) // [{type,strength}]
  const [facultyForm, setFacultyForm] = useState({ id: "", name: "", subjects: "" })

  useEffect(() => setMode(workingDaysMode), [workingDaysMode])
  useEffect(() => setPCount(periodsPerDay), [periodsPerDay])
  useEffect(() => setTimes(periodTimes), [periodTimes])
  useEffect(() => setBrk(breaks), [breaks])

  useEffect(() => {
    if (times.length !== pCount) {
      const next = Array.from({ length: pCount }, (_, i) => times[i] || { start: "09:00", end: "09:50" })
      setTimes(next)
    }
  }, [pCount]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleBreakAt = (index, type) => {
    setBrk((prev) => {
      const exists = prev.find((b) => b.periodIndex === index)
      if (exists) {
        // toggle type or remove if same
        if (exists.type === type) {
          return prev.filter((b) => b.periodIndex !== index)
        }
        return prev.map((b) => (b.periodIndex === index ? { ...b, type } : b))
      }
      return [...prev, { type, periodIndex: index }]
    })
  }

  const isBreakAt = (idx, type) => brk.some((b) => b.periodIndex === idx && (!type || b.type === type))

  const saveConfig = () => {
    onUpdateConfig({
      workingDaysMode: mode,
      periodsPerDay: pCount,
      periodTimes: times,
      breaks: brk.sort((a, b) => a.periodIndex - b.periodIndex),
    })
  }
  const handleGenerateClick = async () => {
    // always persist latest form state to parent first
    saveConfig()
    if (typeof onGenerate === "function") {
      await onGenerate()
    }
  }

  // Catalog editing
  const hoursNum = Number(subjectForm.hours) || 0
  const canAddSubject = subjectForm.id.trim() && subjectForm.name.trim() && hoursNum > 0
  const addSubject = () => {
    if (!canAddSubject) return
    const exists = subjects.some((s) => s.id.trim().toLowerCase() === subjectForm.id.trim().toLowerCase())
    if (exists) return
    const payload = {
      id: subjectForm.id.trim(), // Subject Code
      name: subjectForm.name.trim(), // Subject Name
      isLab: false,
      durationSlots: 1,
      weeklyHours: hoursNum, // store hours per week
    }
    onUpdateCatalog({ subjects: [...subjects, payload] })
    setSubjectForm({ id: "", name: "", hours: "" }) // reset hours too
  }
  const removeSubject = (id) => onUpdateCatalog({ subjects: subjects.filter((s) => s.id !== id) })

  const canAddFaculty = facultyForm.id.trim() && facultyForm.name.trim()

  const addFaculty = () => {
    if (!canAddFaculty) return
    const exists = faculty.some((f) => f.id.trim().toLowerCase() === facultyForm.id.trim().toLowerCase())
    if (exists) {
      // avoid popups; simply return. You can render inline error text if needed.
      return
    }
    const subjectsArr = facultyForm.subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    onUpdateCatalog({
      faculty: [...faculty, { id: facultyForm.id.trim(), name: facultyForm.name.trim(), subjects: subjectsArr }],
    })
    setFacultyForm({ id: "", name: "", subjects: "" })
  }
  const removeFaculty = (id) => onUpdateCatalog({ faculty: faculty.filter((f) => f.id !== id) })

  const canAddRoom = roomForm.id.trim() && roomForm.name.trim() && (roomForm.type === "classroom" || roomForm.type === "lab")

  const addRoom = () => {
    if (!canAddRoom) return
    const exists = rooms.some((r) => r.id.trim().toLowerCase() === roomForm.id.trim().toLowerCase())
    if (exists) {
      // Simple inline feedback pattern; avoid popups by early return
      // You can later add a small inline error text if desired.
      return
    }
    const payload = { id: roomForm.id.trim(), name: roomForm.name.trim(), type: roomForm.type }
    onUpdateCatalog({ rooms: [...rooms, payload] })
    // reset form
    setRoomForm({ id: "", name: "", type: "classroom" })
  }
  const removeRoom = (id) => onUpdateCatalog({ rooms: rooms.filter((r) => r.id !== id) })

  // Classes handlers
  const canAddClass = classesForm.type.trim() && String(classesForm.strength).trim() !== ""
  const addClass = () => {
    if (!canAddClass) return
    setClassesList((prev) => [...prev, { type: classesForm.type.trim(), strength: Number(classesForm.strength) || 0 }])
    setClassesForm({ type: "", strength: "" })
    onUpdateCatalog({ classes: [...classesList, { type: classesForm.type.trim(), strength: Number(classesForm.strength) || 0 }] })
  }
  const removeClass = (type) => {
    const next = classesList.filter((c) => c.type !== type)
    setClassesList(next)
    onUpdateCatalog({ classes: next })
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="mb-3 text-lg font-semibold">Timetable Input</h2>

      <div className="space-y-6">
        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-300">Working Days</h3>
          <div className="flex gap-2">
            {["Mon–Fri", "Mon–Sat"].map((opt) => (
              <button
                key={opt}
                onClick={() => setMode(opt)}
                className={`rounded-md px-3 py-1.5 text-sm ring-1 ring-inset transition ${
                  mode === opt
                    ? "bg-cyan-500/20 text-cyan-200 ring-cyan-400/40"
                    : "bg-zinc-800 text-zinc-300 ring-zinc-700 hover:bg-zinc-800/70"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-300">Periods Per Day</h3>
          <input
            type="number"
            min={1}
            max={12}
            value={pCount}
            onChange={(e) => setPCount(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
            className="w-28 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-0 focus:border-cyan-500/50"
          />
        </div>

        <div>
          <h3 className="mb-2 text-sm font-medium text-zinc-300">Period Times</h3>
          <div className="grid grid-cols-1 gap-2">
            {times.map((t, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-10 text-xs text-zinc-400">P{idx + 1}</span>
                <input
                  type="time"
                  value={t.start}
                  onChange={(e) => {
                    const next = [...times]
                    next[idx] = { ...next[idx], start: e.target.value }
                    setTimes(next)
                  }}
                  className="w-28 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-cyan-500/50"
                />
                <span className="text-zinc-500 text-xs">→</span>
                <input
                  type="time"
                  value={t.end}
                  onChange={(e) => {
                    const next = [...times]
                    next[idx] = { ...next[idx], end: e.target.value }
                    setTimes(next)
                  }}
                  className="w-28 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-cyan-500/50"
                />
                <div className="ml-auto flex gap-1">
                  <button
                    type="button"
                    onClick={() => toggleBreakAt(idx, "short")}
                    className={`rounded px-2 py-1 text-[11px] ring-1 ring-inset transition ${
                      isBreakAt(idx, "short")
                        ? "bg-cyan-500/15 text-cyan-300 ring-cyan-400/35"
                        : "bg-zinc-800 text-zinc-300 ring-zinc-700 hover:bg-zinc-800/70"
                    }`}
                  >
                    Short Break
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBreakAt(idx, "lunch")}
                    className={`rounded px-2 py-1 text-[11px] ring-1 ring-inset transition ${
                      isBreakAt(idx, "lunch")
                        ? "bg-lime-500/15 text-lime-300 ring-lime-400/35"
                        : "bg-zinc-800 text-zinc-300 ring-zinc-700 hover:bg-zinc-800/70"
                    }`}
                  >
                    Lunch
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-zinc-200">Subjects</h3>
          <div className="mb-2 flex flex-wrap gap-2">
            {subjects.map((s) => (
              <span
                key={s.id}
                className={`inline-flex items-center gap-2 rounded-md border px-2 py-1 text-xs ${
                  s.isLab
                    ? "border-cyan-700/40 bg-cyan-500/10 text-cyan-200"
                    : "border-zinc-700 bg-zinc-800 text-zinc-200"
                }`}
                title={s.isLab ? `Lab • ${s.durationSlots} periods` : "Theory"}
              >
                {s.id}: {s.name}
                {typeof s.weeklyHours === "number" && s.weeklyHours > 0 ? (
                  <em className="not-italic text-zinc-400">({s.weeklyHours}h/wk)</em>
                ) : null}
                <button
                  onClick={() => removeSubject(s.id)}
                  className="rounded bg-transparent px-1 text-zinc-400 hover:text-red-400"
                  aria-label={`Remove ${s.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Subject Code</span>
              <input
                type="text"
                value={subjectForm.id}
                onChange={(e) => setSubjectForm((v) => ({ ...v, id: e.target.value }))}
                placeholder="SUB1"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Subject Name</span>
              <input
                type="text"
                value={subjectForm.name}
                onChange={(e) => setSubjectForm((v) => ({ ...v, name: e.target.value }))}
                placeholder="Mathematics"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Hours per week</span>
              <input
                type="number"
                min={1}
                value={subjectForm.hours}
                onChange={(e) => setSubjectForm((v) => ({ ...v, hours: e.target.value.replace(/[^0-9]/g, "") }))}
                placeholder="3"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <div className="md:col-span-3">
              <button
                type="button"
                onClick={addSubject}
                disabled={!canAddSubject}
                className={`rounded-md px-3 py-1.5 text-xs ring-1 ring-inset transition ${
                  canAddSubject
                    ? "bg-zinc-800 text-zinc-200 ring-zinc-700 hover:bg-zinc-800/70"
                    : "cursor-not-allowed bg-zinc-900 text-zinc-500 ring-zinc-800"
                }`}
              >
                + Add Subject
              </button>
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-zinc-200">Faculty</h3>

          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Faculty ID</span>
              <input
                type="text"
                value={facultyForm.id}
                onChange={(e) => setFacultyForm((v) => ({ ...v, id: e.target.value }))}
                placeholder="FAC1"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Faculty Name</span>
              <input
                type="text"
                value={facultyForm.name}
                onChange={(e) => setFacultyForm((v) => ({ ...v, name: e.target.value }))}
                placeholder="Dr. Jane Doe"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="text-xs text-zinc-400">Subjects (codes, comma-separated)</span>
              <input
                type="text"
                value={facultyForm.subjects}
                onChange={(e) => setFacultyForm((v) => ({ ...v, subjects: e.target.value }))}
                placeholder="SUB1,SUB2"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={addFaculty}
                disabled={!canAddFaculty}
                className={`rounded-md px-3 py-1.5 text-xs ring-1 ring-inset transition ${
                  canAddFaculty
                    ? "bg-zinc-800 text-zinc-200 ring-zinc-700 hover:bg-zinc-800/70"
                    : "cursor-not-allowed bg-zinc-900 text-zinc-500 ring-zinc-800"
                }`}
              >
                + Add Faculty
              </button>
            </div>
          </div>

          {/* existing list */}
          <div className="mb-2 flex flex-wrap gap-2">
            {faculty.map((f) => (
              <span
                key={f.id}
                className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200"
              >
                {f.id}: {f.name}
                <button
                  onClick={() => removeFaculty(f.id)}
                  className="rounded bg-transparent px-1 text-zinc-400 hover:text-red-400"
                  aria-label={`Remove ${f.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-zinc-200">Rooms</h3>

          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Room ID</span>
              <input
                type="text"
                value={roomForm.id}
                onChange={(e) => setRoomForm((v) => ({ ...v, id: e.target.value }))}
                placeholder="R101"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Room Name</span>
              <input
                type="text"
                value={roomForm.name}
                onChange={(e) => setRoomForm((v) => ({ ...v, name: e.target.value }))}
                placeholder="Room 101"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Type</span>
              <select
                value={roomForm.type}
                onChange={(e) => setRoomForm((v) => ({ ...v, type: e.target.value }))}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              >
                <option value="classroom">Classroom</option>
                <option value="lab">Lab</option>
              </select>
            </label>
            
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={addRoom}
                disabled={!canAddRoom}
                className={`rounded-md px-3 py-1.5 text-xs ring-1 ring-inset transition ${
                  canAddRoom
                    ? "bg-zinc-800 text-zinc-200 ring-zinc-700 hover:bg-zinc-800/70"
                    : "cursor-not-allowed bg-zinc-900 text-zinc-500 ring-zinc-800"
                }`}
              >
                + Add Room
              </button>
            </div>
          </div>

          {/* existing list of rooms with extra fields shown */}
          <div className="mb-2 flex flex-wrap gap-2">
            {rooms.map((r) => (
              <span
                key={r.id}
                className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200"
              >
                {r.id}: {r.name}{" "}
                <em className="text-zinc-400 not-italic">
                  ({r.type}
                  {typeof r.numberOfStudents === "number" ? ` • ${r.numberOfStudents} students` : ""}
                  {typeof r.numberOfClasses === "number" ? ` • ${r.numberOfClasses} classes` : ""})
                </em>
                <button
                  onClick={() => removeRoom(r.id)}
                  className="rounded bg-transparent px-1 text-zinc-400 hover:text-red-400"
                  aria-label={`Remove ${r.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-zinc-200">Classes</h3>
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Class Type</span>
              <input
                type="text"
                value={classesForm.type}
                onChange={(e) => setClassesForm((v) => ({ ...v, type: e.target.value }))}
                placeholder="CSE-A"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-400">Class Strength</span>
              <input
                type="number"
                value={classesForm.strength}
                onChange={(e) => setClassesForm((v) => ({ ...v, strength: e.target.value.replace(/[^0-9]/g, "") }))}
                placeholder="60"
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500/50"
              />
            </label>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={addClass}
                disabled={!canAddClass}
                className={`rounded-md px-3 py-1.5 text-xs ring-1 ring-inset transition ${
                  canAddClass ? "bg-zinc-800 text-zinc-200 ring-zinc-700 hover:bg-zinc-800/70" : "cursor-not-allowed bg-zinc-900 text-zinc-500 ring-zinc-800"
                }`}
              >
                + Add Class
              </button>
            </div>
          </div>
          {classesList.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {classesList.map((c) => (
                <span key={c.type} className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200">
                  {c.type} <em className="text-zinc-400 not-italic">({c.strength})</em>
                  <button onClick={() => removeClass(c.type)} className="rounded bg-transparent px-1 text-zinc-400 hover:text-red-400" aria-label={`Remove ${c.type}`}>×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            onClick={handleGenerateClick}
            className="w-full rounded-md bg-cyan-500/20 px-3 py-2 text-sm font-medium text-cyan-200 ring-1 ring-inset ring-cyan-400/40 transition hover:bg-cyan-500/25 hover:text-cyan-100"
          >
            Generate Time Table
          </button>
        </div>
      </div>
    </div>
  )
}
