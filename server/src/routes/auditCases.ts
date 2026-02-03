// Audit Cases routes - Main CRUD and workflow operations

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../index';

const router = Router();

// Validation schemas
const assignAuditorSchema = z.object({
    auditorCode: z.string().min(1),
    assignmentMethod: z.enum(['MANUAL', 'RANDOM', 'FIXED', 'RULE']).optional(),
    dueAt: z.string().datetime().optional(),
});

const scoreSchema = z.object({
    rubricCode: z.string().min(1),
    items: z.array(z.object({
        criterionCode: z.string().min(1),
        rawScore: z.number().min(0).max(5),
        comment: z.string().optional(),
    })),
    scoreMode: z.enum(['NORMAL', 'Z']).optional(),
    note: z.string().optional(),
});

const timestampCommentSchema = z.object({
    ulcTimeSec: z.number().int().min(0),
    commentText: z.string().min(1),
    category: z.string().optional(),
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    partNo: z.number().int().optional(),
});

const feedbackSchema = z.object({
    messageText: z.string().min(1),
    threadId: z.string().optional(), // If provided, add to existing thread
});

const adjustmentRequestSchema = z.object({
    reason: z.string().min(1),
});

// GET /api/audit-cases - List audit cases with filters
router.get('/audit-cases', async (req, res) => {
    try {
        const {
            auditTypeCode,
            status,
            teacherCode,
            from,
            to,
            limit = '50',
            offset = '0',
        } = req.query;

        const where: any = {};

        if (auditTypeCode) {
            where.auditType = { code: String(auditTypeCode) };
        }

        if (status) {
            where.status = String(status);
        }

        if (teacherCode) {
            where.teacherUsi = { code: String(teacherCode) };
        }

        if (from || to) {
            where.createdAt = {};
            if (from) where.createdAt.gte = new Date(String(from));
            if (to) where.createdAt.lte = new Date(String(to));
        }

        const [cases, total] = await Promise.all([
            prisma.auditCase.findMany({
                where,
                include: {
                    auditType: true,
                    teacherUsi: {
                        select: {
                            id: true,
                            code: true,
                            fullname: true,
                            email: true,
                        },
                    },
                    myulc: {
                        include: {
                            clag: {
                                select: { code: true, subject: true, grade: true, productType: true },
                            },
                        },
                    },
                    assignments: {
                        include: {
                            auditorUsi: {
                                select: { id: true, code: true, fullname: true },
                            },
                        },
                        orderBy: { assignedAt: 'desc' },
                        take: 1,
                    },
                    scoreSheets: {
                        orderBy: { createdAt: 'desc' },
                        take: 1,
                        select: {
                            id: true,
                            totalScore: true,
                            calculatedScore: true,
                            scoreMode: true,
                            createdAt: true,
                        },
                    },
                    _count: {
                        select: {
                            timestampComments: true,
                            feedbackThreads: true,
                            adjustmentRequests: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: parseInt(String(limit)),
                skip: parseInt(String(offset)),
            }),
            prisma.auditCase.count({ where }),
        ]);

        res.json({
            data: cases,
            total,
            limit: parseInt(String(limit)),
            offset: parseInt(String(offset)),
        });
    } catch (error) {
        console.error('Error listing audit cases:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/audit-cases/:id - Get single audit case with all details
router.get('/audit-cases/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const auditCase = await prisma.auditCase.findUnique({
            where: { id },
            include: {
                auditType: {
                    include: { policy: true },
                },
                teacherUsi: {
                    include: {
                        teacherProfile: true,
                        roles: true,
                    },
                },
                myulc: {
                    include: {
                        clag: true,
                        videos: {
                            orderBy: [{ videoType: 'asc' }, { partNo: 'asc' }],
                        },
                        featureSnapshots: {
                            orderBy: { computedAt: 'desc' },
                            take: 1,
                        },
                    },
                },
                selectionRun: true,
                candidate: true,
                assignments: {
                    include: {
                        auditorUsi: {
                            select: { id: true, code: true, fullname: true, email: true },
                        },
                    },
                    orderBy: { assignedAt: 'desc' },
                },
                scoreSheets: {
                    include: {
                        rubric: true,
                        scoredBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                        scoreItems: {
                            include: {
                                criterion: true,
                            },
                            orderBy: { criterion: { orderNo: 'asc' } },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
                timestampComments: {
                    include: {
                        createdBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                    },
                    orderBy: { ulcTimeSec: 'asc' },
                },
                feedbackThreads: {
                    include: {
                        createdBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                        messages: {
                            include: {
                                sender: {
                                    select: { id: true, code: true, fullname: true },
                                },
                            },
                            orderBy: { createdAt: 'asc' },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
                adjustmentRequests: {
                    include: {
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
                },
                notificationLogs: {
                    orderBy: { sentAt: 'desc' },
                },
                trainingPlans: {
                    include: {
                        sessions: true,
                    },
                },
                terminationDecisions: {
                    include: {
                        decidedBy: {
                            select: { id: true, code: true, fullname: true },
                        },
                    },
                },
            },
        });

        if (!auditCase) {
            return res.status(404).json({ error: 'Audit case not found' });
        }

        res.json(auditCase);
    } catch (error) {
        console.error('Error fetching audit case:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/assign - Assign auditor
router.post('/audit-cases/:id/assign', async (req, res) => {
    try {
        const { id } = req.params;
        const body = assignAuditorSchema.parse(req.body);

        // Find auditor
        const auditor = await prisma.uSI.findUnique({
            where: { code: body.auditorCode },
            include: { roles: true },
        });

        if (!auditor) {
            return res.status(404).json({ error: 'Auditor not found' });
        }

        // Verify auditor role
        const isAuditor = auditor.roles.some(r => r.roleCode === 'AUDITOR' && r.active);
        if (!isAuditor) {
            return res.status(400).json({ error: 'User is not an active auditor' });
        }

        // Create assignment
        const assignment = await prisma.auditAssignment.create({
            data: {
                auditCaseId: id,
                auditorUsiId: auditor.id,
                assignmentMethod: body.assignmentMethod || 'MANUAL',
                dueAt: body.dueAt ? new Date(body.dueAt) : undefined,
                status: 'PENDING',
            },
            include: {
                auditorUsi: {
                    select: { id: true, code: true, fullname: true },
                },
            },
        });

        // Update case status
        await prisma.auditCase.update({
            where: { id },
            data: { status: 'ASSIGNED' },
        });

        res.status(201).json(assignment);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error assigning auditor:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/score - Submit score sheet
router.post('/audit-cases/:id/score', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const body = scoreSchema.parse(req.body);

        // Get scorer
        const scorer = await prisma.uSI.findUnique({
            where: { code: String(userCode) },
        });

        if (!scorer) {
            return res.status(400).json({ error: 'User not found. Provide userCode query param.' });
        }

        // Get rubric with criteria
        const rubric = await prisma.auditRubric.findUnique({
            where: { code: body.rubricCode },
            include: { criteria: true },
        });

        if (!rubric) {
            return res.status(404).json({ error: 'Rubric not found' });
        }

        // Calculate scores
        let totalScore = 0;
        let totalWeight = 0;
        const scoreItems: Array<{
            criterionId: string;
            rawScore: number;
            weightedScore: number;
            comment?: string;
        }> = [];

        for (const item of body.items) {
            const criterion = rubric.criteria.find(c => c.code === item.criterionCode);
            if (!criterion) {
                return res.status(400).json({ error: `Criterion ${item.criterionCode} not found` });
            }

            const weightedScore = item.rawScore * criterion.weight;
            totalScore += weightedScore;
            totalWeight += criterion.weight;

            scoreItems.push({
                criterionId: criterion.id,
                rawScore: item.rawScore,
                weightedScore,
                comment: item.comment,
            });
        }

        const calculatedScore = totalWeight > 0 ? totalScore / totalWeight : 0;

        // Create score sheet
        const scoreSheet = await prisma.auditScoreSheet.create({
            data: {
                auditCaseId: id,
                rubricId: rubric.id,
                scoredByUsiId: scorer.id,
                totalScore: parseFloat(calculatedScore.toFixed(2)),
                calculatedScore: parseFloat(calculatedScore.toFixed(2)),
                scoreMode: body.scoreMode || 'NORMAL',
                note: body.note,
                scoreItems: {
                    create: scoreItems,
                },
            },
            include: {
                rubric: true,
                scoredBy: {
                    select: { id: true, code: true, fullname: true },
                },
                scoreItems: {
                    include: { criterion: true },
                    orderBy: { criterion: { orderNo: 'asc' } },
                },
            },
        });

        // Update case status
        await prisma.auditCase.update({
            where: { id },
            data: { status: 'SCORED' },
        });

        // Update assignment status
        await prisma.auditAssignment.updateMany({
            where: { auditCaseId: id, status: 'IN_PROGRESS' },
            data: { status: 'SUBMITTED' },
        });

        res.status(201).json(scoreSheet);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating score sheet:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/send-notification - Send notification (mock)
router.post('/audit-cases/:id/send-notification', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const { channel = 'EMAIL', templateCode = 'AUDIT_RESULT' } = req.body;

        const auditCase = await prisma.auditCase.findUnique({
            where: { id },
            include: {
                teacherUsi: true,
                auditType: true,
                scoreSheets: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
        });

        if (!auditCase) {
            return res.status(404).json({ error: 'Audit case not found' });
        }

        let sentByUsi = null;
        if (userCode) {
            sentByUsi = await prisma.uSI.findUnique({ where: { code: String(userCode) } });
        }

        const notification = await prisma.notificationLog.create({
            data: {
                auditCaseId: id,
                channel,
                templateCode,
                recipient: auditCase.teacherUsi.email || auditCase.teacherUsi.code,
                sentByUsiId: sentByUsi?.id,
                status: 'SENT',
                payloadJson: JSON.stringify({
                    subject: `Kết quả audit - ${auditCase.auditType.name}`,
                    teacherName: auditCase.teacherUsi.fullname,
                    score: auditCase.scoreSheets[0]?.totalScore,
                    caseId: auditCase.id,
                }),
            },
        });

        // Update case status
        await prisma.auditCase.update({
            where: { id },
            data: { status: 'SENT' },
        });

        res.status(201).json({
            ...notification,
            message: 'Notification sent (mock)',
        });
    } catch (error) {
        console.error('Error sending notification:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/timestamp-comments - Add timestamp comment
router.post('/audit-cases/:id/timestamp-comments', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const body = timestampCommentSchema.parse(req.body);

        const user = await prisma.uSI.findUnique({ where: { code: String(userCode) } });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        const comment = await prisma.videoTimestampComment.create({
            data: {
                auditCaseId: id,
                createdByUsiId: user.id,
                ulcTimeSec: body.ulcTimeSec,
                commentText: body.commentText,
                category: body.category,
                severity: body.severity,
                partNo: body.partNo,
            },
            include: {
                createdBy: {
                    select: { id: true, code: true, fullname: true },
                },
            },
        });

        res.status(201).json(comment);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating timestamp comment:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/feedback - Create or add to feedback thread
router.post('/audit-cases/:id/feedback', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const body = feedbackSchema.parse(req.body);

        const user = await prisma.uSI.findUnique({ where: { code: String(userCode) } });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        let thread;

        if (body.threadId) {
            // Add to existing thread
            thread = await prisma.feedbackThread.findUnique({
                where: { id: body.threadId },
            });

            if (!thread) {
                return res.status(404).json({ error: 'Thread not found' });
            }
        } else {
            // Create new thread
            thread = await prisma.feedbackThread.create({
                data: {
                    auditCaseId: id,
                    status: 'OPEN',
                    createdByUsiId: user.id,
                },
            });

            // Update case status
            await prisma.auditCase.update({
                where: { id },
                data: { status: 'IN_FEEDBACK' },
            });
        }

        // Add message
        const message = await prisma.feedbackMessage.create({
            data: {
                threadId: thread.id,
                senderUsiId: user.id,
                messageText: body.messageText,
            },
            include: {
                sender: {
                    select: { id: true, code: true, fullname: true },
                },
            },
        });

        res.status(201).json({
            thread,
            message,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating feedback:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/audit-cases/:id/adjustment-request - Request score adjustment
router.post('/audit-cases/:id/adjustment-request', async (req, res) => {
    try {
        const { id } = req.params;
        const { userCode } = req.query;
        const body = adjustmentRequestSchema.parse(req.body);

        const user = await prisma.uSI.findUnique({ where: { code: String(userCode) } });
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        const request = await prisma.scoreAdjustmentRequest.create({
            data: {
                auditCaseId: id,
                requestedByUsiId: user.id,
                reason: body.reason,
                status: 'OPEN',
            },
            include: {
                requestedBy: {
                    select: { id: true, code: true, fullname: true },
                },
            },
        });

        res.status(201).json(request);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation error', details: error.errors });
        }
        console.error('Error creating adjustment request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/audit-types - List all audit types
router.get('/audit-types', async (req, res) => {
    try {
        const types = await prisma.auditType.findMany({
            include: { policy: true },
            orderBy: { code: 'asc' },
        });
        res.json(types);
    } catch (error) {
        console.error('Error fetching audit types:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/rubrics - List all rubrics
router.get('/rubrics', async (req, res) => {
    try {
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
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
