import { generateTimetables } from '../utils/scheduler.js';

export async function generate(req, res) {
	try {
		const payload = req.body || {};
		const data = generateTimetables(payload);
		return res.json(data);
	} catch (err) {
		console.error(err);
		return res.status(500).json({ error: 'Failed to generate timetable' });
	}
}


