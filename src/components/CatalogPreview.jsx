import React from "react";
"use client"
export default function CatalogPreview({ subjects, faculty, rooms }) {
  return (
    <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h3 className="text-sm font-semibold text-zinc-200">Added Items</h3>
        <span className="text-xs text-zinc-500">
          {subjects.length} subjects • {faculty.length} faculty • {rooms.length} rooms
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">Subjects</h4>
          {subjects.length === 0 ? (
            <p className="text-xs text-zinc-500">No subjects added yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <li
                  key={s.id}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    s.isLab
                      ? "border-cyan-700/40 bg-cyan-500/10 text-cyan-200"
                      : "border-zinc-700 bg-zinc-800 text-zinc-200"
                  }`}
                  title={s.isLab ? `Lab • ${s.durationSlots || 2} periods` : "Theory"}
                >
                  {s.id}: {s.name}
                  {typeof s.weeklyHours === "number" && s.weeklyHours > 0 ? (
                    <span className="text-zinc-400"> — {s.weeklyHours}h/wk</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">Faculty</h4>
          {faculty.length === 0 ? (
            <p className="text-xs text-zinc-500">No faculty added yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {faculty.map((f) => (
                <li
                  key={f.id}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200"
                >
                  {f.id}: {f.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">Rooms</h4>
          {rooms.length === 0 ? (
            <p className="text-xs text-zinc-500">No rooms added yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {rooms.map((r) => (
                <li
                  key={r.id}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200"
                >
                  {r.id}: {r.name}{" "}
                  <span className="text-zinc-400">
                    ({r.type}
                    {typeof r.numberOfStudents === "number" ? ` • ${r.numberOfStudents} students` : ""}
                    {typeof r.numberOfClasses === "number" ? ` • ${r.numberOfClasses} classes` : ""})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
