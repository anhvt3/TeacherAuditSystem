// Admin routes

import { Router } from 'express';
import { execSync } from 'child_process';
import path from 'path';

const router = Router();

// POST /api/admin/db-reset - Reset database (dev only)
router.post('/db-reset', async (req, res) => {
    try {
        console.log('🔄 Resetting database...');

        const serverDir = path.resolve(__dirname, '../..');

        // Run prisma migrate reset with force flag
        execSync('npx prisma migrate reset --force', {
            cwd: serverDir,
            stdio: 'inherit',
        });

        res.json({
            success: true,
            message: 'Database reset and seeded successfully',
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Error resetting database:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to reset database',
            details: String(error),
        });
    }
});

// GET /api/admin/audit-types - Get all audit types with policies
router.get('/audit-types', async (req, res) => {
    try {
        const { prisma } = await import('../index');

        const auditTypes = await prisma.auditType.findMany({
            include: {
                policy: true,
            },
            orderBy: { code: 'asc' },
        });

        res.json(auditTypes);
    } catch (error) {
        console.error('Error fetching audit types:', error);
        res.status(500).json({ error: 'Failed to fetch audit types' });
    }
});

// GET /api/admin/rubrics - Get all rubrics
router.get('/rubrics', async (req, res) => {
    try {
        const { prisma } = await import('../index');

        const rubrics = await prisma.auditRubric.findMany({
            where: { active: true },
            include: {
                criteria: {
                    orderBy: { orderNo: 'asc' },
                },
            },
        });

        res.json(rubrics);
    } catch (error) {
        console.error('Error fetching rubrics:', error);
        res.status(500).json({ error: 'Failed to fetch rubrics' });
    }
});

export default router;
