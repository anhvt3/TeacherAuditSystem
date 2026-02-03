// Mock auth routes

import { Router } from 'express';
import { prisma } from '../index';

const router = Router();

// GET /api/me?userCode=... - Get current user info (mock auth)
router.get('/me', async (req, res) => {
    try {
        const { userCode } = req.query;

        if (!userCode || typeof userCode !== 'string') {
            return res.status(400).json({ error: 'userCode query parameter is required' });
        }

        const user = await prisma.uSI.findUnique({
            where: { code: userCode },
            include: {
                roles: true,
                teacherProfile: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            id: user.id,
            code: user.code,
            email: user.email,
            fullname: user.fullname,
            status: user.status,
            roles: user.roles.map(r => ({
                code: r.roleCode,
                name: r.roleName,
                active: r.active,
            })),
            teacherProfile: user.teacherProfile,
        });
    } catch (error) {
        console.error('Error in /me:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/users - List all users
router.get('/users', async (req, res) => {
    try {
        const { role } = req.query;

        const users = await prisma.uSI.findMany({
            where: role ? {
                roles: {
                    some: {
                        roleCode: String(role),
                        active: true,
                    }
                }
            } : undefined,
            include: {
                roles: true,
                teacherProfile: true,
            },
            orderBy: { fullname: 'asc' },
        });

        res.json(users.map(user => ({
            id: user.id,
            code: user.code,
            email: user.email,
            fullname: user.fullname,
            status: user.status,
            roles: user.roles.map(r => ({
                code: r.roleCode,
                name: r.roleName,
                active: r.active,
            })),
            teacherProfile: user.teacherProfile,
        })));
    } catch (error) {
        console.error('Error in /users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/auditors - List all auditors
router.get('/auditors', async (req, res) => {
    try {
        const auditors = await prisma.uSI.findMany({
            where: {
                roles: {
                    some: {
                        roleCode: 'AUDITOR',
                        active: true,
                    }
                }
            },
            include: {
                roles: true,
            },
            orderBy: { fullname: 'asc' },
        });

        res.json(auditors.map(user => ({
            id: user.id,
            code: user.code,
            email: user.email,
            fullname: user.fullname,
        })));
    } catch (error) {
        console.error('Error in /auditors:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/teachers - List all teachers
router.get('/teachers', async (req, res) => {
    try {
        const teachers = await prisma.uSI.findMany({
            where: {
                roles: {
                    some: {
                        roleCode: 'TEACHER',
                        active: true,
                    }
                }
            },
            include: {
                roles: true,
                teacherProfile: true,
            },
            orderBy: { fullname: 'asc' },
        });

        res.json(teachers.map(user => ({
            id: user.id,
            code: user.code,
            email: user.email,
            fullname: user.fullname,
            teacherProfile: user.teacherProfile,
        })));
    } catch (error) {
        console.error('Error in /teachers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
