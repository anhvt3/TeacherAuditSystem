// Health check routes

import { Router } from 'express';
import { prisma } from '../index';

const router = Router();

router.get('/health', async (req, res) => {
    try {
        // Check database connection
        await prisma.$queryRaw`SELECT 1`;

        const stats = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            database: 'connected',
            uptime: process.uptime(),
            memory: process.memoryUsage(),
        };

        res.json(stats);
    } catch (error) {
        res.status(503).json({
            status: 'unhealthy',
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: String(error),
        });
    }
});

// Get database stats
router.get('/stats', async (req, res) => {
    try {
        const [
            userCount,
            teacherCount,
            clagCount,
            ulcCount,
            auditCaseCount,
            auditTypeCount,
        ] = await Promise.all([
            prisma.uSI.count(),
            prisma.teacherProfile.count(),
            prisma.cLAG.count(),
            prisma.uLC.count(),
            prisma.auditCase.count(),
            prisma.auditType.count(),
        ]);

        res.json({
            users: userCount,
            teachers: teacherCount,
            classes: clagCount,
            sessions: ulcCount,
            auditCases: auditCaseCount,
            auditTypes: auditTypeCount,
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

export default router;
