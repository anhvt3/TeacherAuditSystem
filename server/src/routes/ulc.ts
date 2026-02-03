// ULC (Session) routes

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../index';

const router = Router();

// GET /api/ulc - List all sessions
router.get('/ulc', async (req, res) => {
    try {
        const { teacherCode, clagCode, from, to, limit = '50' } = req.query;

        const where: any = {};

        if (teacherCode) {
            where.clag = { teacherUsi: { code: String(teacherCode) } };
        }

        if (clagCode) {
            where.clag = { ...where.clag, code: String(clagCode) };
        }

        if (from || to) {
            where.startAt = {};
            if (from) where.startAt.gte = new Date(String(from));
            if (to) where.startAt.lte = new Date(String(to));
        }

        const sessions = await prisma.uLC.findMany({
            where,
            include: {
                clag: {
                    include: {
                        teacherUsi: {
                            select: { id: true, code: true, fullname: true },
                        },
                    },
                },
                videos: {
                    orderBy: [{ videoType: 'asc' }, { partNo: 'asc' }],
                },
                featureSnapshots: {
                    orderBy: { computedAt: 'desc' },
                    take: 1,
                },
                _count: {
                    select: { auditCases: true },
                },
            },
            orderBy: { startAt: 'desc' },
            take: parseInt(String(limit)),
        });

        res.json(sessions);
    } catch (error) {
        console.error('Error listing sessions:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/ulc/:id - Get session details
router.get('/ulc/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const session = await prisma.uLC.findUnique({
            where: { id },
            include: {
                clag: {
                    include: {
                        teacherUsi: {
                            include: { teacherProfile: true },
                        },
                    },
                },
                videos: {
                    orderBy: [{ videoType: 'asc' }, { partNo: 'asc' }],
                },
                featureSnapshots: {
                    orderBy: { computedAt: 'desc' },
                },
                auditCases: {
                    include: {
                        auditType: true,
                        assignments: {
                            include: {
                                auditorUsi: {
                                    select: { code: true, fullname: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        res.json(session);
    } catch (error) {
        console.error('Error fetching session:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/ulc/:id/compute-snapshot - Compute feature snapshot (mock)
router.post('/ulc/:id/compute-snapshot', async (req, res) => {
    try {
        const { id } = req.params;

        const session = await prisma.uLC.findUnique({
            where: { id },
            include: {
                clag: true,
                videos: true,
            },
        });

        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        // Mock compute - generate random features
        const hasVideos = session.videos.length > 0;
        const totalDuration = session.videos.reduce((sum, v) => sum + v.durationSec, 0);

        const snapshot = await prisma.sessionFeatureSnapshot.create({
            data: {
                myulcId: id,
                teacherUsiId: session.clag.teacherUsiId,
                sourceVersion: 'v1.0.0-mock',
                joinFlag: true,
                joinAt: session.startAt,
                leaveFlag: true,
                leaveAt: session.endAt,
                leaveEarlyFlag: Math.random() > 0.8,
                leaveEarlySec: Math.random() > 0.8 ? Math.floor(Math.random() * 600) : null,
                assignPhwFlag: Math.random() > 0.3,
                giveCommentFlag: Math.random() > 0.4,
                turnOnCamFlag: Math.random() > 0.2,
                turnOnDqsFlag: Math.random() > 0.5,
                turnOnGqsFlag: Math.random() > 0.5,
                ratingAvg: parseFloat((3 + Math.random() * 2).toFixed(2)),
                crn: parseFloat((0.6 + Math.random() * 0.4).toFixed(2)),
                crr: parseFloat((0.5 + Math.random() * 0.45).toFixed(2)),
                featuresJson: JSON.stringify({
                    computed: true,
                    hasVideos,
                    totalDuration,
                    videoCount: session.videos.length,
                    computedAt: new Date().toISOString(),
                }),
            },
        });

        res.status(201).json({
            ...snapshot,
            message: 'Feature snapshot computed (mock)',
        });
    } catch (error) {
        console.error('Error computing snapshot:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/ulc/:id/snapshots - Get all snapshots for a session
router.get('/ulc/:id/snapshots', async (req, res) => {
    try {
        const { id } = req.params;

        const snapshots = await prisma.sessionFeatureSnapshot.findMany({
            where: { myulcId: id },
            include: {
                teacherUsi: {
                    select: { id: true, code: true, fullname: true },
                },
            },
            orderBy: { computedAt: 'desc' },
        });

        res.json(snapshots);
    } catch (error) {
        console.error('Error fetching snapshots:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/classes - List all classes
router.get('/classes', async (req, res) => {
    try {
        const { teacherCode } = req.query;

        const where: any = {};
        if (teacherCode) {
            where.teacherUsi = { code: String(teacherCode) };
        }

        const classes = await prisma.cLAG.findMany({
            where,
            include: {
                teacherUsi: {
                    select: { id: true, code: true, fullname: true },
                },
                _count: {
                    select: { sessions: true },
                },
            },
            orderBy: { code: 'asc' },
        });

        res.json(classes);
    } catch (error) {
        console.error('Error listing classes:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
