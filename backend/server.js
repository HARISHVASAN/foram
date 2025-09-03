import express from 'express';
import cors from 'cors';
import timetableRouter from './routes/timetable.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/timetable', timetableRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server running on ${port}`));

export default app;


