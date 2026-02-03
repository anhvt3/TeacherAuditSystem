// Selection Service - Business logic for candidate selection

import { prisma } from '../index';

interface SelectionResult {
    totalCandidates: number;
    eligible: number;
    selected: number;
    skipped: number;
    ineligible: number;
    casesCreated: number;
}

export class SelectionService {

    // ONBOARD: Select new teachers within first week
    async runOnboardSelection(runId: string, auditType: any): Promise<SelectionResult> {
        const policy = auditType.policy;
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        // Find teachers onboarded within last 7 days
        const newTeachers = await prisma.teacherProfile.findMany({
            where: {
                onboardingDate: { gte: sevenDaysAgo },
                activeStatus: true,
            },
            include: {
                teacherUsi: true,
            },
        });

        let eligible = 0;
        let selected = 0;
        let ineligible = 0;
        let skipped = 0;
        let casesCreated = 0;

        for (const teacher of newTeachers) {
            // Get sessions with available videos
            const sessions = await prisma.uLC.findMany({
                where: {
                    clag: { teacherUsiId: teacher.teacherUsiId },
                    videos: { some: { availableStatus: 'AVAILABLE' } },
                    startAt: { gte: teacher.onboardingDate },
                },
                include: {
                    videos: true,
                    featureSnapshots: { orderBy: { computedAt: 'desc' }, take: 1 },
                },
                orderBy: { startAt: 'desc' },
                take: 1, // Take most recent session
            });

            if (sessions.length === 0) {
                // No sessions with videos - skip without creating candidate
                ineligible++;
                continue;
            }

            const session = sessions[0];

            // Check for existing onboard audit
            const existingCase = await prisma.auditCase.findFirst({
                where: {
                    teacherUsiId: teacher.teacherUsiId,
                    auditType: { code: 'ONBOARD' },
                    createdAt: { gte: new Date(now.getTime() - policy.dedupeWindowDays * 24 * 60 * 60 * 1000) },
                },
            });

            if (existingCase) {
                await prisma.auditCandidate.create({
                    data: {
                        selectionRunId: runId,
                        auditTypeId: auditType.id,
                        teacherUsiId: teacher.teacherUsiId,
                        myulcId: session.id,
                        eligibilityStatus: 'INELIGIBLE',
                        ineligibleReason: `Already has ONBOARD case within ${policy.dedupeWindowDays} days`,
                        featureSnapshotId: session.featureSnapshots[0]?.id,
                    },
                });
                ineligible++;
                continue;
            }

            // Create candidate
            const candidate = await prisma.auditCandidate.create({
                data: {
                    selectionRunId: runId,
                    auditTypeId: auditType.id,
                    teacherUsiId: teacher.teacherUsiId,
                    myulcId: session.id,
                    eligibilityStatus: 'SELECTED',
                    priorityScore: 1.0,
                    randomSeed: `onboard_${Date.now()}`,
                    featureSnapshotId: session.featureSnapshots[0]?.id,
                },
            });
            eligible++;
            selected++;

            // Create audit case (sample rate = 1.0 for ONBOARD)
            await prisma.auditCase.create({
                data: {
                    auditTypeId: auditType.id,
                    teacherUsiId: teacher.teacherUsiId,
                    myulcId: session.id,
                    status: 'NEW',
                    priority: 1,
                    selectionRunId: runId,
                    candidateId: candidate.id,
                },
            });
            casesCreated++;
        }

        return {
            totalCandidates: newTeachers.length,
            eligible,
            selected,
            skipped,
            ineligible,
            casesCreated,
        };
    }

    // HOTCASE: Select from trigger list (100% sample)
    async runHotcaseSelection(
        runId: string,
        auditType: any,
        teacherCodes: string[]
    ): Promise<SelectionResult> {
        let eligible = 0;
        let selected = 0;
        let ineligible = 0;
        let casesCreated = 0;

        // If no teachers provided, mock some hotcase triggers
        if (teacherCodes.length === 0) {
            const randomTeachers = await prisma.uSI.findMany({
                where: { roles: { some: { roleCode: 'TEACHER' } } },
                take: 2,
            });
            teacherCodes = randomTeachers.map((t: { code: string }) => t.code);
        }

        for (const code of teacherCodes) {
            const teacher = await prisma.uSI.findUnique({
                where: { code },
                include: { teacherProfile: true },
            });

            if (!teacher) {
                ineligible++;
                continue;
            }

            // Get most recent session
            const session = await prisma.uLC.findFirst({
                where: {
                    clag: { teacherUsiId: teacher.id },
                    videos: { some: { availableStatus: 'AVAILABLE' } },
                },
                include: {
                    featureSnapshots: { orderBy: { computedAt: 'desc' }, take: 1 },
                },
                orderBy: { startAt: 'desc' },
            });

            if (!session) {
                ineligible++;
                continue;
            }

            const candidate = await prisma.auditCandidate.create({
                data: {
                    selectionRunId: runId,
                    auditTypeId: auditType.id,
                    teacherUsiId: teacher.id,
                    myulcId: session.id,
                    eligibilityStatus: 'SELECTED',
                    priorityScore: 2.0, // High priority for hotcase
                    randomSeed: `hotcase_${Date.now()}`,
                    featureSnapshotId: session.featureSnapshots[0]?.id,
                },
            });
            eligible++;
            selected++;

            await prisma.auditCase.create({
                data: {
                    auditTypeId: auditType.id,
                    teacherUsiId: teacher.id,
                    myulcId: session.id,
                    status: 'NEW',
                    priority: 3, // High priority
                    selectionRunId: runId,
                    candidateId: candidate.id,
                },
            });
            casesCreated++;
        }

        return {
            totalCandidates: teacherCodes.length,
            eligible,
            selected,
            skipped: 0,
            ineligible,
            casesCreated,
        };
    }

    // WEEKLY: Random sampling (10%)
    async runWeeklySelection(runId: string, auditType: any): Promise<SelectionResult> {
        const policy = auditType.policy;
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const dedupeDate = new Date(now.getTime() - policy.dedupeWindowDays * 24 * 60 * 60 * 1000);

        // Get sessions from the past week
        const sessions = await prisma.uLC.findMany({
            where: {
                startAt: { gte: sevenDaysAgo },
                sessionStatus: 'COMPLETED',
                videos: { some: { availableStatus: 'AVAILABLE' } },
            },
            include: {
                clag: true,
                featureSnapshots: { orderBy: { computedAt: 'desc' }, take: 1 },
            },
        });

        let eligible = 0;
        let selected = 0;
        let skipped = 0;
        let ineligible = 0;
        let casesCreated = 0;

        // Group by cohort (productType + grade)
        const cohortMap = new Map<string, typeof sessions>();
        for (const session of sessions) {
            const cohortKey = `${session.clag.productType}_${session.clag.grade}`;
            if (!cohortMap.has(cohortKey)) {
                cohortMap.set(cohortKey, []);
            }
            cohortMap.get(cohortKey)!.push(session);
        }

        for (const [cohort, cohortSessions] of cohortMap) {
            for (const session of cohortSessions) {
                const teacherUsiId = session.clag.teacherUsiId;

                // Check for recent WEEKLY audit
                const existingCase = await prisma.auditCase.findFirst({
                    where: {
                        teacherUsiId,
                        auditType: { code: 'WEEKLY' },
                        createdAt: { gte: dedupeDate },
                    },
                });

                if (existingCase) {
                    await prisma.auditCandidate.create({
                        data: {
                            selectionRunId: runId,
                            auditTypeId: auditType.id,
                            teacherUsiId,
                            myulcId: session.id,
                            eligibilityStatus: 'INELIGIBLE',
                            ineligibleReason: `Already has WEEKLY case within ${policy.dedupeWindowDays} days`,
                            featureSnapshotId: session.featureSnapshots[0]?.id,
                        },
                    });
                    ineligible++;
                    continue;
                }

                eligible++;

                // Apply sampling rate
                const random = Math.random();
                const isSelected = random < policy.sampleRate;

                const candidate = await prisma.auditCandidate.create({
                    data: {
                        selectionRunId: runId,
                        auditTypeId: auditType.id,
                        teacherUsiId,
                        myulcId: session.id,
                        eligibilityStatus: isSelected ? 'SELECTED' : 'SKIPPED',
                        ineligibleReason: isSelected ? null : 'Random sampling - not selected',
                        priorityScore: random,
                        randomSeed: `weekly_${Date.now()}_${Math.random()}`,
                        featureSnapshotId: session.featureSnapshots[0]?.id,
                    },
                });

                if (isSelected) {
                    selected++;
                    await prisma.auditCase.create({
                        data: {
                            auditTypeId: auditType.id,
                            teacherUsiId,
                            myulcId: session.id,
                            status: 'NEW',
                            priority: 2,
                            selectionRunId: runId,
                            candidateId: candidate.id,
                        },
                    });
                    casesCreated++;
                } else {
                    skipped++;
                }
            }
        }

        return {
            totalCandidates: sessions.length,
            eligible,
            selected,
            skipped,
            ineligible,
            casesCreated,
        };
    }

    // ABBA: Monthly quota (1 per teacher)
    async runAbbaSelection(runId: string, auditType: any): Promise<SelectionResult> {
        const policy = auditType.policy;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

        // Get all active teachers
        const teachers = await prisma.teacherProfile.findMany({
            where: { activeStatus: true },
            include: {
                teacherUsi: true,
            },
        });

        let eligible = 0;
        let selected = 0;
        let skipped = 0;
        let ineligible = 0;
        let casesCreated = 0;

        for (const teacher of teachers) {
            // Check for ABBA audit this month
            const thisMonthCase = await prisma.auditCase.findFirst({
                where: {
                    teacherUsiId: teacher.teacherUsiId,
                    auditType: { code: 'ABBA' },
                    createdAt: { gte: startOfMonth },
                },
            });

            if (thisMonthCase) {
                ineligible++;
                continue;
            }

            // Check for ABBA audit last month (optional exclude)
            const lastMonthCase = await prisma.auditCase.findFirst({
                where: {
                    teacherUsiId: teacher.teacherUsiId,
                    auditType: { code: 'ABBA' },
                    createdAt: {
                        gte: lastMonth,
                        lt: startOfMonth,
                    },
                },
            });

            // Get most recent session
            const session = await prisma.uLC.findFirst({
                where: {
                    clag: { teacherUsiId: teacher.teacherUsiId },
                    videos: { some: { availableStatus: 'AVAILABLE' } },
                },
                include: {
                    featureSnapshots: { orderBy: { computedAt: 'desc' }, take: 1 },
                },
                orderBy: { startAt: 'desc' },
            });

            if (!session) {
                ineligible++;
                continue;
            }

            eligible++;

            // ABBA uses special rule, not random sampling
            // For now: select teachers who didn't have ABBA last month
            const isSelected = !lastMonthCase;

            const candidate = await prisma.auditCandidate.create({
                data: {
                    selectionRunId: runId,
                    auditTypeId: auditType.id,
                    teacherUsiId: teacher.teacherUsiId,
                    myulcId: session.id,
                    eligibilityStatus: isSelected ? 'SELECTED' : 'SKIPPED',
                    ineligibleReason: isSelected ? null : 'Had ABBA audit last month',
                    priorityScore: Math.random(),
                    randomSeed: `abba_${Date.now()}`,
                    featureSnapshotId: session.featureSnapshots[0]?.id,
                },
            });

            if (isSelected) {
                selected++;

                // Apply monthly quota
                const thisMonthCount = await prisma.auditCase.count({
                    where: {
                        teacherUsiId: teacher.teacherUsiId,
                        auditType: { code: 'ABBA' },
                        createdAt: { gte: startOfMonth },
                    },
                });

                if (thisMonthCount < (policy.abbaMonthlyQuota || 1)) {
                    await prisma.auditCase.create({
                        data: {
                            auditTypeId: auditType.id,
                            teacherUsiId: teacher.teacherUsiId,
                            myulcId: session.id,
                            status: 'NEW',
                            priority: 1,
                            selectionRunId: runId,
                            candidateId: candidate.id,
                        },
                    });
                    casesCreated++;
                }
            } else {
                skipped++;
            }
        }

        return {
            totalCandidates: teachers.length,
            eligible,
            selected,
            skipped,
            ineligible,
            casesCreated,
        };
    }
}
