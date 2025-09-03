// Simple rule-based multi-class scheduler with constraints

const dayShort = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat' };

function shuffle(arr) {
	const a = arr.slice();
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

function buildGrid(days, periodsPerDay, breaksByIndex) {
	const grid = {};
	for (const d of days) {
		grid[d] = Array.from({ length: periodsPerDay }, (_, i) => {
			const br = breaksByIndex.get(i + 1);
			return br ? { isBreak: true, breakType: br } : {};
		});
	}
	return grid;
}

export function generateTimetables(payload) {
	const days = (payload.workingDays && payload.workingDays.length ? payload.workingDays : ['Monday','Tuesday','Wednesday','Thursday','Friday']);
	const periodsPerDay = payload.periodsPerDay || (payload.periodTimes?.length || 7);
	const breaksByIndex = new Map((payload.periodTimes || []).filter(p => p.breakType && p.breakType !== 'NONE').map(p => [p.index, p.breakType]));

	const classSections = payload.classSections || [];
	const rooms = payload.rooms || [];
	const labRooms = rooms.filter(r => String(r.type).toLowerCase() === 'lab');

	// global busy maps across all sections
	const facultyBusy = new Map(); // key: fid -> Set("Day#index")
	const roomBusy = new Map(); // roomId -> Set("Day#index")

	const isFree = (map, id, day, index, span=1) => {
		if (!id) return true;
		const s = map.get(id);
		if (!s) return true;
		for (let i=0;i<span;i++) if (s.has(`${day}#${index+i}`)) return false;
		return true;
	};
	const markBusy = (map, id, day, index, span=1) => {
		if (!id) return;
		const s = map.get(id) || new Set();
		for (let i=0;i<span;i++) s.add(`${day}#${index+i}`);
		map.set(id, s);
	};

	const result = { timetables: {}, unscheduled: [] };

	for (const sec of classSections) {
		const classroomId = sec.classroomId;
		const byDay = buildGrid(days, periodsPerDay, breaksByIndex);

		// subjects for this section (filter by sectionId or global)
		const subjects = (payload.subjects || []).filter(s => !s.sectionId || s.sectionId === sec.id).map(s => ({ ...s, remaining: s.hoursPerWeek || 0 }));
		const labs = subjects.filter(s => String(s.type).toLowerCase() === 'lab');
		const theories = subjects.filter(s => String(s.type).toLowerCase() !== 'lab');

		// Labs first
		for (const lab of labs) {
			let span = Math.max(2, Math.min(3, lab.labBlockSize || lab.hoursPerWeek || 2));
			let sessions = Math.max(1, Math.floor((lab.hoursPerWeek || span) / span));
			for (const day of shuffle(days)) {
				if (sessions <= 0) break;
				const order = shuffle(Array.from({ length: periodsPerDay - span + 1 }, (_, i) => i + 1));
				for (const startPeriod of order) {
					let ok = true;
					for (let i=0;i<span;i++) {
						const slot = byDay[day][startPeriod-1+i];
						if (!slot || slot.isBreak || slot.subject) { ok = false; break; }
					}
					if (!ok) continue;
					if (!isFree(facultyBusy, lab.facultyId, day, startPeriod, span)) continue;
					const freeLab = labRooms.find(r => isFree(roomBusy, r.id, day, startPeriod, span));
					if (!freeLab) continue;
					for (let i=0;i<span;i++) {
						byDay[day][startPeriod-1+i] = { subject: lab.code, faculty: lab.facultyId, room: freeLab.id };
					}
					markBusy(facultyBusy, lab.facultyId, day, startPeriod, span);
					markBusy(roomBusy, freeLab.id, day, startPeriod, span);
					sessions -= 1;
					if (sessions <= 0) break;
				}
			}
		}

		// Theories with constraints: max 2 consecutive per faculty (soft)
		for (const subj of theories) {
			let remaining = subj.hoursPerWeek || 0;
			for (const day of shuffle(days)) {
				const order = shuffle(Array.from({ length: periodsPerDay }, (_, i) => i + 1));
				for (const p of order) {
					if (remaining <= 0) break;
					const slot = byDay[day][p-1];
					if (!slot || slot.isBreak || slot.subject) continue;
					// enforce faculty not double-booked and not >2 consecutive theory
					if (!isFree(facultyBusy, subj.facultyId, day, p, 1)) continue;
					const prev1 = isFree(facultyBusy, subj.facultyId, day, p-1, 1) ? 0 : 1;
					const prev2 = isFree(facultyBusy, subj.facultyId, day, p-2, 1) ? 0 : 1;
					if (prev1 && prev2) continue; // would become 3rd consecutive
					if (!isFree(roomBusy, classroomId, day, p, 1)) continue;
					byDay[day][p-1] = { subject: subj.code, faculty: subj.facultyId, room: classroomId };
					markBusy(facultyBusy, subj.facultyId, day, p, 1);
					markBusy(roomBusy, classroomId, day, p, 1);
					remaining -= 1;
				}
				if (remaining <= 0) break;
			}
			if (remaining > 0) {
				for (let i=0;i<remaining;i++) result.unscheduled.push({ sectionId: sec.id, subject: subj.code, reason: 'no-slot' });
			}
		}

		// Build normalized day map
		const dayMap = {};
		for (const d of days) {
			dayMap[d] = byDay[d].map((c, idx) => {
				if (c.isBreak) return { period: idx+1, subject: c.breakType === 'LUNCH' ? 'LUNCH' : 'BREAK', faculty: null, room: null };
				if (c.subject) return { period: idx+1, subject: c.subject, faculty: c.faculty || null, room: c.room || classroomId };
				return { period: idx+1, subject: 'Empty', faculty: null, room: classroomId };
			});
		}
		result.timetables[sec.id] = dayMap;
	}

	return result;
}


