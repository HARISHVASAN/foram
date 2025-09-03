import { Router } from 'express';
import { generate } from '../controllers/timetableController.js';

const router = Router();

router.post('/generate', generate);

export default router;


