// Selection run routes - Handles candidate generation and selection logic

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../index';
import { SelectionService } from '../services/selectionService';

const router = Router();

// Input validation
const createSelectionRunSchema = z.object({
    auditTypeCode: z.enum(['ONBOARD', 'HOTCASE', 'WEEKLY', 'ABBA']),
    hotcaseTeachers: z.array(z.string()).optional(), // For HOTCASE type
    note: z.string().optional(),
});

// POST /api/selection-runs - Create a new selection run
router.post('/selection-runs', async (req, res) => {
    try {
        const { userCode } = req.query;
        const body = createSelectionRunSchema.parse(req.body);

        // Get audit type
        const auditType = await prisma.auditType.findUnique({
            where: { code: body.auditTypeCode },
            include: { policy: true },
        });

        if (!auditType) {
            return res.status(404).json({ error: 'Audit type not found' });
        }

        // Get user if provided
        let createdByUsi = null;
        if (userCode && typeof userCode === 'string') {
            createdByUsi = await prisma.uSI.findUnique({ where: { code: userCode } });
        }

        // Create selection run
        const selectionRun = await prisma.auditSelectionRun.create({
            data: {
                auditTypeId: auditType.id,
                status: 'NEW',
                note: body.note,
                createdByUsiId: createdByUsi?.id,
            },
        });

        // Run selection logic based on audit type
        const selectionService = new SelectionService();
        let result;

        switch (body.auditTypeCode) {
            case 'ONBOARD':
                result = await selectionService.runOnboardSelection(selectionRun.id, auditType);
                break;
            case 'HOTCASE':
                result = await selectionService.runHotcaseSelection(
                    selectionRun.id,
                    auditType,
                    body.hotcaseTeachers || []
                );
                break;
            case 'WEEKLY':
                result = await selectionService.runWeeklySelection(selectionRun.id, auditType);
                break;
            case 'ABBA':
                result = await selectionService.runAbbaSelection(selectionRun.id, auditType);
                break;
        }

        // Update run status
        await prisma.auditSelectionRun.update({
            where: { id: selectionRun.id },
            data: { status: 'DONE' },
        });

        // Get updated run with candidates
        const updatedRun = await prisma.auditSelectionRun.findUnique({
            where: { id: selectionRun.id },
            include: {
                auditType: true,
                candidates: {
                    include: {
                        teacherUsi: {
                            include: { teacherProfile: true },
                        },
                        myulc: true,
                    },
                },
                auditCases: {
                    include: {
                        teacherUsi: true,
                        myulc: true,
                    },
                },
            },
        });

        res.status(201).json({
            ...updatedRun,
            summary: result,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating selection run:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/selection-runs - List all selection runs
router.get('/selection-runs', async (req, res) => {
    try {
        const { auditTypeCode, status, limit = '20' } = req.query;

        const runs = await prisma.auditSelectionRun.findMany({
            where: {
                ...(auditTypeCode && {
                    auditType: { code: String(auditTypeCode) },
                }),
                ...(status && { status: String(status) }),
            },
            include: {
                auditType: true,
                createdBy: {
                    select: { id: true, code: true, fullname: true },
                },
                _count: {
                    select: {
                        candidates: true,
                        auditCases: true,
                    },
                },
            },
            orderBy: { runAt: 'desc' },
            take: parseInt(String(limit)),
        });

        res.json(runs);
    } catch (error) {
        console.error('Error listing selection runs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/selection-runs/:id - Get selection run details
router.get('/selection-runs/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const run = await prisma.auditSelectionRun.findUnique({
            where: { id },
            include: {
                auditType: {
                    include: { policy: true },
                },
                createdBy: {
                    select: { id: true, code: true, fullname: true },
                },
                candidates: {
                    include: {
                        teacherUsi: {
                            include: { teacherProfile: true },
                        },
                        myulc: {
                            include: {
                                clag: true,
                                videos: {
                                    where: { videoType: 'PRIMARY' },
                                    orderBy: { partNo: 'asc' },
                                },
                            },
                        },
                        featureSnapshot: true,
                    },
                    orderBy: { createdAt: 'desc' },
                },
                auditCases: {
                    include: {
                        teacherUsi: {
                            select: { id: true, code: true, fullname: true },
                        },
                        myulc: true,
                        assignments: {
                            include: {
                                auditorUsi: {
                                    select: { id: true, code: true, fullname: true },
                                },
                            },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!run) {
            return res.status(404).json({ error: 'Selection run not found' });
        }

        res.json(run);
    } catch (error) {
        console.error('Error fetching selection run:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
