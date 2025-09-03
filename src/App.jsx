"use client"
import { useMemo, useState, useEffect } from "react"
import TimetableForm from "./components/TimetableForm"
import TimetableGrid from "./components/TimetableGrid"
import CatalogPreview from "./components/CatalogPreview"

const DEFAULT_DAYS_FRI = ["Mon", "Tue", "Wed", "Thu", "Fri"]
const DEFAULT_DAYS_SAT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function makeDefaultPeriodTimes(count) {
  // default 50-min periods starting 9:00 with 10-min gaps
  const times = []
  let hour = 9
  let minute = 0
  for (let i = 0; i < count; i++) {
    const startH = String(hour).padStart(2, "0")
    const startM = String(minute).padStart(2, "0")
    // 50 min duration
    let endH = hour
    let endM = minute + 50
    if (endM >= 60) {
      endH += Math.floor(endM / 60)
      endM = endM % 60
    }
    const endHS = String(endH).padStart(2, "0")
    const endMS = String(endM).padStart(2, "0")
    times.push({ start: `${startH}:${startM}`, end: `${endHS}:${endMS}` })
    // add 10-min gap between periods
    let gapH = endH
    let gapM = endM + 10
    if (gapM >= 60) {
      gapH += Math.floor(gapM / 60)
      gapM = gapM % 60
    }
    hour = gapH
    minute = gapM
  }
  return times
}

export default function App() {
  const [workingDaysMode, setWorkingDaysMode] = useState("Mon–Fri") // or "Mon–Sat"
  const days = useMemo(() => (workingDaysMode === "Mon–Sat" ? DEFAULT_DAYS_SAT : DEFAULT_DAYS_FRI), [workingDaysMode])

  const [periodsPerDay, setPeriodsPerDay] = useState(7)
  const [periodTimes, setPeriodTimes] = useState(makeDefaultPeriodTimes(periodsPerDay))
  const [breaks, setBreaks] = useState([
    // { type: "short", periodIndex: 2 }, { type: "lunch", periodIndex: 4 }
  ])

  // Catalog: subjects, faculty, rooms
  const [subjects, setSubjects] = useState([
    // { id: "SUB1", name: "Mathematics", isLab: false, durationSlots: 1 }
    // { id: "LAB1", name: "Data Structures Lab", isLab: true, durationSlots: 2 }
  ])
  const [faculty, setFaculty] = useState([
    // { id: "FAC1", name: "Dr. A" }
  ])
  const [rooms, setRooms] = useState([
    // { id: "R101", name: "Room 101", type: "classroom" }
  ])
  const [classes, setClasses] = useState([]) // { type, strength }

  // Timetable assignments:
  // per day -> array of length periodsPerDay
  // cell: { kind: 'empty'|'break'|'session'|'lab-continued', span?: number, subjectId?, facultyId?, roomId?, title? }
  const emptyRow = useMemo(() => Array.from({ length: periodsPerDay }, () => ({ kind: "empty" })), [periodsPerDay])

  const makeInitialAssignments = () => {
    const base = {}
    for (const d of days) {
      base[d] = emptyRow.map((c) => ({ ...c }))
      // inject breaks based on config
      for (const br of breaks) {
        if (br.periodIndex >= 0 && br.periodIndex < periodsPerDay) {
          base[d][br.periodIndex] = { kind: "break", type: br.type }
        }
      }
    }
    return base
  }

  const [assignments, setAssignments] = useState(makeInitialAssignments)

  // Rebuild assignments skeleton when structure changes
  // Keep existing sessions if possible by aligning indices where possible
  // For simplicity, reset when structure changes
  const structureKey = JSON.stringify({ days, periodsPerDay, breaks })
  useEffect(() => {
    setAssignments(makeInitialAssignments())
  }, [structureKey]) // reinitialize grid on structure changes

  // Handlers
  const handleUpdateConfig = (next) => {
    if (next.workingDaysMode && next.workingDaysMode !== workingDaysMode) {
      setWorkingDaysMode(next.workingDaysMode)
    }
    if (typeof next.periodsPerDay === "number" && next.periodsPerDay !== periodsPerDay) {
      setPeriodsPerDay(next.periodsPerDay)
      setPeriodTimes((prev) => {
        const fresh = makeDefaultPeriodTimes(next.periodsPerDay)
        // if previous exists, try to copy first n times
        for (let i = 0; i < Math.min(prev.length, fresh.length); i++) {
          fresh[i] = prev[i]
        }
        return fresh
      })
    }
    if (Array.isArray(next.periodTimes)) {
      setPeriodTimes(next.periodTimes)
    }
    if (Array.isArray(next.breaks)) {
      setBreaks(next.breaks)
    }
  }

  const handleUpdateCatalog = (next) => {
    if (Array.isArray(next.subjects)) setSubjects(next.subjects)
    if (Array.isArray(next.faculty)) setFaculty(next.faculty)
    if (Array.isArray(next.rooms)) setRooms(next.rooms)
    if (Array.isArray(next.classes)) setClasses(next.classes)
  }

  const isBreakAt = (periodIndex) => breaks.some((b) => b.periodIndex === periodIndex)

  const canPlaceSession = (day, periodIndex, subject) => {
    const duration = subject?.isLab ? Math.max(2, subject?.durationSlots || 2) : 1
    if (periodIndex + duration - 1 >= periodsPerDay) return false
    for (let i = 0; i < duration; i++) {
      const idx = periodIndex + i
      if (isBreakAt(idx)) return false
      const cell = assignments[day]?.[idx]
      if (!cell || cell.kind === "break" || cell.kind === "session" || cell.kind === "lab-continued") {
        return false
      }
    }
    return true
  }

  const placeSession = ({ day, periodIndex, subjectId, facultyId, roomId }) => {
    const subject = subjects.find((s) => s.id === subjectId)
    if (!subject) return { ok: false, error: "Subject not found" }
    const duration = subject.isLab ? Math.max(2, subject.durationSlots || 2) : 1
    if (!canPlaceSession(day, periodIndex, subject)) {
      return { ok: false, error: "Cannot place session here (conflict, break, or overflow)" }
    }
    setAssignments((prev) => {
      const next = structuredClone(prev)
      next[day][periodIndex] = {
        kind: "session",
        span: duration,
        subjectId,
        facultyId,
        roomId,
        title: subject.name,
      }
      for (let i = 1; i < duration; i++) {
        next[day][periodIndex + i] = { kind: "lab-continued" }
      }
      return next
    })
    return { ok: true }
  }

  const clearCell = ({ day, periodIndex }) => {
    setAssignments((prev) => {
      const next = structuredClone(prev)
      const cell = next[day][periodIndex]
      if (cell.kind === "session" && cell.span && cell.span > 1) {
        for (let i = 0; i < cell.span; i++) {
          next[day][periodIndex + i] = { kind: "empty" }
        }
      } else if (cell.kind === "lab-continued") {
        // find the session start to remove all
        let start = periodIndex
        while (start >= 0 && next[day][start].kind === "lab-continued") start--
        if (start >= 0 && next[day][start].kind === "session") {
          const span = next[day][start].span || 1
          for (let i = 0; i < span; i++) {
            next[day][start + i] = { kind: "empty" }
          }
        } else {
          next[day][periodIndex] = { kind: "empty" }
        }
      } else if (cell.kind === "session") {
        next[day][periodIndex] = { kind: "empty" }
      }
      return next
    })
  }

  const exportJSON = () => {
    const data = {
      config: {
        workingDaysMode,
        days,
        periodsPerDay,
        periodTimes,
        breaks,
      },
      catalog: { subjects, faculty, rooms },
      timetable: { assignments },
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "timetable.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  const context = {
    workingDaysMode,
    days,
    periodsPerDay,
    periodTimes,
    breaks,
    subjects,
    faculty,
    rooms,
    classes,
    assignments,
  }

  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

  async function handleGenerate() {
    const payload = {
      workingDays: workingDaysMode === "Mon–Sat" ? "Mon-Sat" : "Mon-Fri",
      periodsPerDay,
      periodTimes,
      breaks: breaks.map((b) => ({ index: b.periodIndex, type: b.type })),
      subjects: subjects.map((s) => ({
        code: s.id,
        name: s.name,
        hoursPerWeek: s.weeklyHours ?? (s.isLab ? (s.durationSlots || 2) : 1),
        isLab: !!s.isLab,
        span: s.isLab ? (s.durationSlots || 2) : 1,
      })),
      faculty: faculty.map((f) => ({ id: f.id, name: f.name, subjects: Array.isArray(f.subjects) ? f.subjects : String(f.subjects||'').split(',').map(s=>s.trim()).filter(Boolean) })),
      rooms: rooms.map((r) => ({
        id: r.id,
        name: r.name,
        type: r.type === 'lab' ? 'Lab' : 'Classroom',
      })),
      classes: classes.map((c) => ({ type: c.type, strength: Number(c.strength) || 0 })),
    }

    try {
      const res = await fetch(`${backendUrl}/api/timetable/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to generate')

      // Map backend grid -> UI assignments (use first section if multiple)
      const grid = Array.isArray(data.timetables) ? data.timetables[0]?.grid || [] : (data.timetable || [])
      const next = {}
      for (const d of days) {
        next[d] = Array.from({ length: periodsPerDay }, () => ({ kind: 'empty' }))
      }
      for (const cell of grid) {
        const d = cell.day
        const idx = cell.periodIndex
        if (!next[d]) continue
        if (cell.isBreak) {
          next[d][idx] = { kind: 'break', type: cell.breakType === 'lunch' ? 'lunch' : 'short' }
          continue
        }
        if (cell.subjectCode) {
          next[d][idx] = { kind: 'session', span: 1, subjectId: cell.subjectCode, facultyId: cell.facultyId || undefined, roomId: cell.roomId || undefined, title: cell.subjectCode }
        }
      }
      setAssignments(next)
    } catch (err) {
      console.error(err)
      alert(err.message)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-pretty text-2xl font-semibold tracking-tight">
          AI-powered Intelligent Timetable Scheduling
        </h1>
        <div className="flex items-center gap-3">
          <button
            onClick={exportJSON}
            className="rounded-md bg-cyan-500/20 px-3 py-2 text-sm font-medium text-cyan-300 ring-1 ring-inset ring-cyan-400/40 transition hover:bg-cyan-500/25 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Export JSON
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="lg:col-span-2">
          <TimetableForm value={context} onUpdateConfig={handleUpdateConfig} onUpdateCatalog={handleUpdateCatalog} onGenerate={handleGenerate} />
        </section>

        <section className="lg:col-span-3">
          <TimetableGrid value={context} onPlaceSession={placeSession} onClearCell={clearCell} />
          <CatalogPreview subjects={subjects} faculty={faculty} rooms={rooms} />
        </section>
      </div>
    </div>
  )
}
