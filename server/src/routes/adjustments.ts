// Score Adjustment routes

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../index';

const router = Router();

const adjustmentActionSchema = z.object({
    oldTotal: z.number(),
    newTotal: z.number(),
    changeNote: z.string().min(1),
    status: z.enum(['APPROVED', 'REJECTED', 'DONE']).optional(),
});

// GET /api/adjustments - List all adjustment requests
router.get('/adjustments', async (req, res) => {
    try {
        const { status, auditCaseId } = req.query;

        const where: any = {};
        if (status) where.status = String(status);
        if (auditCaseId) where.auditCaseId = String(auditCaseId);

        const requests = await prisma.scoreAdjustmentRequest.findMany({
            where,
            include: {
                auditCase: {
                    include: {
                        auditType: true,
                        teacherUsi: {
                            select: { code: true, fullname: true },
                        },
                    },
                },
                requestedBy: {
                    select: { id: true, code: true, fullname: true },
                },
                actions: {
                    include: {
                        actedBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                    },
                    orderBy: { actedAt: 'desc' },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(requests);
    } catch (error) {
        console.error('Error listing adjustment requests:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/adjustments/:id - Get adjustment request details
router.get('/adjustments/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const request = await prisma.scoreAdjustmentRequest.findUnique({
            where: { id },
            include: {
                auditCase: {
                    include: {
                        auditType: true,
                        teacherUsi: {
                            include: { teacherProfile: true },
                        },
                        scoreSheets: {
                            include: {
                                scoreItems: {
                                    include: { criterion: true },
                                },
                            },
                            orderBy: { createdAt: 'desc' },
                        },
                    },
                },
                requestedBy: {
                    select: { id: true, code: true, fullname: true },
                },
                actions: {
                    include: {
                        actedBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                    },
                    orderBy: { actedAt: 'desc' },
                },
            },
        });

        if (!request) {
            return res.status(404).json({ error: 'Adjustment request not found' });
        }

        res.json(request);
    } catch (error) {
        console.error('Error fetching adjustment request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/adjustments/:id/action - Take action on adjustment request
router.post('/adjustments/:id/action', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const body = adjustmentActionSchema.parse(req.body);

        const user = await prisma.uSI.findUnique({ where: { code: String(userCode) } });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        // Create action
        const action = await prisma.scoreAdjustmentAction.create({
            data: {
                adjustmentRequestId: id,
                actedByUsiId: user.id,
                oldTotal: body.oldTotal,
                newTotal: body.newTotal,
                changeNote: body.changeNote,
            },
            include: {
                actedBy: {
                    select: { id: true, code: true, fullname: true },
                },
            },
        });

        // Update request status
        if (body.status) {
            await prisma.scoreAdjustmentRequest.update({
                where: { id },
                data: { status: body.status },
            });
        }

        // If approved/done, update audit case status
        if (body.status === 'APPROVED' || body.status === 'DONE') {
            const request = await prisma.scoreAdjustmentRequest.findUnique({
                where: { id },
            });

            if (request) {
                await prisma.auditCase.update({
                    where: { id: request.auditCaseId },
                    data: { status: 'ADJUSTED' },
                });
            }
        }

        res.status(201).json(action);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating adjustment action:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
