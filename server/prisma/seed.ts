// Teacher Audit System - Seed Data
// Creates comprehensive test data for development

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Helper functions
function randomDate(start: Date, end: Date): Date {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
    return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
    console.log('🌱 Starting seed...');

    // Clean existing data
    await prisma.$executeRaw`PRAGMA foreign_keys = OFF;`;

    const tables = [
        'NotificationLog', 'TerminationDecision', 'TrainingSession', 'TrainingPlan',
        'ScoreAdjustmentAction', 'ScoreAdjustmentRequest', 'VideoTimestampComment',
        'FeedbackMessage', 'FeedbackThread', 'AuditScoreItem', 'AuditScoreSheet',
        'RubricCriterion', 'AuditRubric', 'AuditAssignment', 'AuditCase',
        'AuditCandidate', 'AuditSelectionRun', 'AuditPolicy', 'AuditType',
        'SessionFeatureSnapshot', 'SessionVideo', 'ULC', 'CLAG',
        'TeacherProfile', 'UST', 'USI'
    ];

    for (const table of tables) {
        await prisma.$executeRawUnsafe(`DELETE FROM "${table}";`);
    }

    await prisma.$executeRaw`PRAGMA foreign_keys = ON;`;

    console.log('✅ Cleaned existing data');

    // ==========================================
    // 1. CREATE USERS (USI)
    // ==========================================
    console.log('👤 Creating users...');

    const users = await Promise.all([
        // Admin
        prisma.uSI.create({
            data: {
                code: 'ADMIN001',
                email: 'admin@clevai.edu.vn',
                fullname: 'Nguyễn Văn Admin',
                status: 'ACTIVE',
            }
        }),
        // Auditors
        prisma.uSI.create({
            data: {
                code: 'AUDITOR001',
                email: 'auditor1@clevai.edu.vn',
                fullname: 'Trần Thị Auditor Một',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'AUDITOR002',
                email: 'auditor2@clevai.edu.vn',
                fullname: 'Lê Văn Auditor Hai',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'AUDITOR003',
                email: 'auditor3@clevai.edu.vn',
                fullname: 'Phạm Thị Auditor Ba',
                status: 'ACTIVE',
            }
        }),
        // OPS
        prisma.uSI.create({
            data: {
                code: 'OPS001',
                email: 'ops@clevai.edu.vn',
                fullname: 'Hoàng Văn OPS',
                status: 'ACTIVE',
            }
        }),
        // Teachers
        prisma.uSI.create({
            data: {
                code: 'TEACHER001',
                email: 'teacher1@clevai.edu.vn',
                phone: '0901234561',
                fullname: 'Nguyễn Thị Giáo Viên Một',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'TEACHER002',
                email: 'teacher2@clevai.edu.vn',
                phone: '0901234562',
                fullname: 'Trần Văn Giáo Viên Hai',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'TEACHER003',
                email: 'teacher3@clevai.edu.vn',
                phone: '0901234563',
                fullname: 'Lê Thị Giáo Viên Ba',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'TEACHER004',
                email: 'teacher4@clevai.edu.vn',
                phone: '0901234564',
                fullname: 'Phạm Văn Giáo Viên Bốn',
                status: 'ACTIVE',
            }
        }),
        prisma.uSI.create({
            data: {
                code: 'TEACHER005',
                email: 'teacher5@clevai.edu.vn',
                phone: '0901234565',
                fullname: 'Vũ Thị Giáo Viên Năm',
                status: 'ACTIVE',
            }
        }),
    ]);

    const [admin, auditor1, auditor2, auditor3, ops, teacher1, teacher2, teacher3, teacher4, teacher5] = users;

    // ==========================================
    // 2. CREATE ROLES (UST)
    // ==========================================
    console.log('🎭 Creating roles...');

    await Promise.all([
        prisma.uST.create({ data: { myusiId: admin.id, roleCode: 'ADMIN', roleName: 'Administrator', active: true } }),
        prisma.uST.create({ data: { myusiId: auditor1.id, roleCode: 'AUDITOR', roleName: 'Auditor', active: true } }),
        prisma.uST.create({ data: { myusiId: auditor2.id, roleCode: 'AUDITOR', roleName: 'Auditor', active: true } }),
        prisma.uST.create({ data: { myusiId: auditor3.id, roleCode: 'AUDITOR', roleName: 'Auditor', active: true } }),
        prisma.uST.create({ data: { myusiId: ops.id, roleCode: 'OPS', roleName: 'Operations', active: true } }),
        prisma.uST.create({ data: { myusiId: teacher1.id, roleCode: 'TEACHER', roleName: 'Teacher', active: true } }),
        prisma.uST.create({ data: { myusiId: teacher2.id, roleCode: 'TEACHER', roleName: 'Teacher', active: true } }),
        prisma.uST.create({ data: { myusiId: teacher3.id, roleCode: 'TEACHER', roleName: 'Teacher', active: true } }),
        prisma.uST.create({ data: { myusiId: teacher4.id, roleCode: 'TEACHER', roleName: 'Teacher', active: true } }),
        prisma.uST.create({ data: { myusiId: teacher5.id, roleCode: 'TEACHER', roleName: 'Teacher', active: true } }),
    ]);

    // ==========================================
    // 3. CREATE TEACHER PROFILES
    // ==========================================
    console.log('👨‍🏫 Creating teacher profiles...');

    const now = new Date();
    const teacherProfiles = await Promise.all([
        // Teacher 1: Onboarded 3 days ago (for ONBOARD audit testing)
        prisma.teacherProfile.create({
            data: {
                teacherUsiId: teacher1.id,
                teacherCode: 'T001',
                team: 'Math Team A',
                level: 'Junior',
                onboardingDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
                activeStatus: true,
            }
        }),
        // Teacher 2: Onboarded 5 days ago (for ONBOARD audit testing)
        prisma.teacherProfile.create({
            data: {
                teacherUsiId: teacher2.id,
                teacherCode: 'T002',
                team: 'English Team B',
                level: 'Junior',
                onboardingDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
                activeStatus: true,
            }
        }),
        // Teacher 3: Onboarded 30 days ago (senior, for WEEKLY)
        prisma.teacherProfile.create({
            data: {
                teacherUsiId: teacher3.id,
                teacherCode: 'T003',
                team: 'Math Team B',
                level: 'Senior',
                onboardingDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
                activeStatus: true,
            }
        }),
        // Teacher 4: Onboarded 60 days ago (for ABBA)
        prisma.teacherProfile.create({
            data: {
                teacherUsiId: teacher4.id,
                teacherCode: 'T004',
                team: 'Science Team A',
                level: 'Senior',
                onboardingDate: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
                activeStatus: true,
            }
        }),
        // Teacher 5: Onboarded 90 days ago (experienced)
        prisma.teacherProfile.create({
            data: {
                teacherUsiId: teacher5.id,
                teacherCode: 'T005',
                team: 'English Team A',
                level: 'Expert',
                onboardingDate: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
                activeStatus: true,
            }
        }),
    ]);

    // ==========================================
    // 4. CREATE CLASSES (CLAG)
    // ==========================================
    console.log('📚 Creating classes...');

    const subjects = ['Math', 'English', 'Science', 'Vietnamese', 'Physics'];
    const grades = ['6', '7', '8', '9', '10'];
    const productTypes = ['PT', 'GG', 'VIP'];
    const teachers = [teacher1, teacher2, teacher3, teacher4, teacher5];

    const clags = await Promise.all(
        teachers.map((teacher, idx) =>
            prisma.cLAG.create({
                data: {
                    code: `CLAG${String(idx + 1).padStart(3, '0')}`,
                    subject: subjects[idx],
                    grade: grades[idx],
                    productType: productTypes[idx % 3],
                    teacherUsiId: teacher.id,
                    status: 'ACTIVE',
                }
            })
        )
    );

    // ==========================================
    // 5. CREATE SESSIONS (ULC) - 5-7 per class
    // ==========================================
    console.log('📅 Creating sessions...');

    const ulcs: any[] = [];
    const platforms = ['Zoom', 'Google Meet', 'MS Teams'];

    for (const clag of clags) {
        const sessionCount = randomInt(5, 7);
        for (let i = 0; i < sessionCount; i++) {
            const startAt = new Date(now.getTime() - randomInt(1, 14) * 24 * 60 * 60 * 1000);
            const durationMinutes = randomInt(45, 90);
            const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);

            const ulc = await prisma.uLC.create({
                data: {
                    clagId: clag.id,
                    startAt,
                    endAt,
                    platform: platforms[randomInt(0, 2)],
                    sessionStatus: 'COMPLETED',
                }
            });
            ulcs.push({ ...ulc, teacherUsiId: clag.teacherUsiId });
        }
    }

    console.log(`   Created ${ulcs.length} sessions`);

    // ==========================================
    // 6. CREATE SESSION VIDEOS (2-5 parts per session)
    // ==========================================
    console.log('🎬 Creating session videos...');

    let videoCount = 0;
    for (const ulc of ulcs) {
        const partCount = randomInt(2, 5);
        let currentOffset = 0;

        for (let partNo = 1; partNo <= partCount; partNo++) {
            const duration = randomInt(300, 900); // 5-15 minutes per part

            await prisma.sessionVideo.create({
                data: {
                    myulcId: ulc.id,
                    videoType: 'PRIMARY',
                    provider: 'CloudStorage',
                    url: `https://storage.clevai.edu.vn/videos/${ulc.id}/primary_part${partNo}.mp4`,
                    partNo,
                    durationSec: duration,
                    startOffsetSec: currentOffset,
                    endOffsetSec: currentOffset + duration,
                    availableStatus: 'AVAILABLE',
                }
            });

            // Add backup for some parts
            if (partNo === 1) {
                await prisma.sessionVideo.create({
                    data: {
                        myulcId: ulc.id,
                        videoType: 'BACKUP',
                        provider: 'CloudStorage',
                        url: `https://storage.clevai.edu.vn/videos/${ulc.id}/backup_part${partNo}.mp4`,
                        partNo,
                        durationSec: duration,
                        startOffsetSec: currentOffset,
                        endOffsetSec: currentOffset + duration,
                        availableStatus: 'AVAILABLE',
                    }
                });
                videoCount++;
            }

            currentOffset += duration;
            videoCount++;
        }
    }

    console.log(`   Created ${videoCount} video parts`);

    // ==========================================
    // 7. CREATE FEATURE SNAPSHOTS
    // ==========================================
    console.log('📊 Creating feature snapshots...');

    for (const ulc of ulcs) {
        const hasLeaveEarly = Math.random() > 0.8;
        const leaveEarlySec = hasLeaveEarly ? randomInt(60, 600) : null;

        await prisma.sessionFeatureSnapshot.create({
            data: {
                myulcId: ulc.id,
                teacherUsiId: ulc.teacherUsiId,
                sourceVersion: 'v1.0.0',
                joinFlag: true,
                joinAt: ulc.startAt,
                leaveFlag: true,
                leaveAt: ulc.endAt,
                leaveEarlyFlag: hasLeaveEarly,
                leaveEarlySec,
                assignPhwFlag: Math.random() > 0.3,
                giveCommentFlag: Math.random() > 0.4,
                turnOnCamFlag: Math.random() > 0.2,
                turnOnDqsFlag: Math.random() > 0.5,
                turnOnGqsFlag: Math.random() > 0.5,
                ratingAvg: randomFloat(3.0, 5.0),
                crn: randomFloat(0.6, 1.0),
                crr: randomFloat(0.5, 0.95),
                featuresJson: JSON.stringify({
                    totalStudents: randomInt(5, 30),
                    avgEngagement: randomFloat(0.5, 1.0),
                    questionsAsked: randomInt(0, 20),
                    pollsCreated: randomInt(0, 5),
                }),
            }
        });
    }

    // ==========================================
    // 8. CREATE AUDIT TYPES & POLICIES
    // ==========================================
    console.log('📋 Creating audit types and policies...');

    const auditTypes = await Promise.all([
        prisma.auditType.create({
            data: {
                code: 'ONBOARD',
                name: 'Onboarding Audit',
                policy: {
                    create: {
                        allowFeedback: true,
                        allowReaudit: true,
                        auditorStrategy: 'RANDOM',
                        retrainMin: 2.29,
                        retrainMax: 3.0,
                        terminateThreshold: 2.29,
                        sampleRate: 1.0,
                        dedupeWindowDays: 30,
                        excludeRecentWindowDays: 7,
                    }
                }
            }
        }),
        prisma.auditType.create({
            data: {
                code: 'HOTCASE',
                name: 'Hotcase Audit',
                policy: {
                    create: {
                        allowFeedback: false,
                        allowReaudit: false,
                        auditorStrategy: 'FIXED',
                        retrainMin: 2.5,
                        retrainMax: 3.0,
                        terminateThreshold: 2.5,
                        sampleRate: 1.0,
                        dedupeWindowDays: 30,
                        excludeRecentWindowDays: 7,
                    }
                }
            }
        }),
        prisma.auditType.create({
            data: {
                code: 'WEEKLY',
                name: 'Weekly Audit',
                policy: {
                    create: {
                        allowFeedback: true,
                        allowReaudit: false,
                        auditorStrategy: 'RANDOM',
                        retrainMin: 2.5,
                        retrainMax: 3.0,
                        terminateThreshold: 2.5,
                        sampleRate: 0.1,
                        dedupeWindowDays: 30,
                        excludeRecentWindowDays: 30,
                    }
                }
            }
        }),
        prisma.auditType.create({
            data: {
                code: 'ABBA',
                name: 'ABBA Audit',
                policy: {
                    create: {
                        allowFeedback: true,
                        allowReaudit: true,
                        auditorStrategy: 'RULE',
                        terminateThreshold: 2.29,
                        sampleRate: 0.0,
                        abbaMonthlyQuota: 1,
                        dedupeWindowDays: 30,
                        excludeRecentWindowDays: 30,
                    }
                }
            }
        }),
    ]);

    const [onboardType, hotcaseType, weeklyType, abbaType] = auditTypes;

    // ==========================================
    // 9. CREATE RUBRIC
    // ==========================================
    console.log('📝 Creating rubric...');

    const rubric = await prisma.auditRubric.create({
        data: {
            code: 'RUBRIC_V1',
            name: 'Standard Teaching Rubric v1',
            version: '1.0',
            active: true,
            criteria: {
                create: [
                    { code: 'C1', name: 'Lesson Preparation', description: 'Teacher prepared materials and content adequately', maxScore: 5, weight: 0.15, orderNo: 1 },
                    { code: 'C2', name: 'Content Delivery', description: 'Clear and effective content delivery', maxScore: 5, weight: 0.20, orderNo: 2 },
                    { code: 'C3', name: 'Student Engagement', description: 'Actively engages students in learning', maxScore: 5, weight: 0.15, orderNo: 3 },
                    { code: 'C4', name: 'Time Management', description: 'Manages class time effectively', maxScore: 5, weight: 0.10, orderNo: 4 },
                    { code: 'C5', name: 'Technology Usage', description: 'Effective use of teaching technology', maxScore: 5, weight: 0.10, orderNo: 5 },
                    { code: 'C6', name: 'Communication', description: 'Clear and professional communication', maxScore: 5, weight: 0.10, orderNo: 6 },
                    { code: 'C7', name: 'Assessment', description: 'Proper assessment and feedback to students', maxScore: 5, weight: 0.10, orderNo: 7 },
                    { code: 'C8', name: 'Professionalism', description: 'Professional conduct and appearance', maxScore: 5, weight: 0.10, orderNo: 8 },
                ]
            }
        },
        include: { criteria: true }
    });

    // ==========================================
    // 10. CREATE SAMPLE AUDIT CASES
    // ==========================================
    console.log('📦 Creating sample audit cases...');

    // Get some ULCs for audit cases
    const sampleUlcs = ulcs.slice(0, 5);

    // Case 1: ONBOARD - Fully processed
    const onboardCase = await prisma.auditCase.create({
        data: {
            auditTypeId: onboardType.id,
            teacherUsiId: teacher1.id,
            myulcId: sampleUlcs[0].id,
            status: 'FINALIZED',
            priority: 1,
            createdByUsiId: ops.id,
        }
    });

    // Create assignment for onboard case
    await prisma.auditAssignment.create({
        data: {
            auditCaseId: onboardCase.id,
            auditorUsiId: auditor1.id,
            assignmentMethod: 'RANDOM',
            status: 'SUBMITTED',
            dueAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        }
    });

    // Create score sheet for onboard case
    const onboardScoreSheet = await prisma.auditScoreSheet.create({
        data: {
            auditCaseId: onboardCase.id,
            rubricId: rubric.id,
            scoredByUsiId: auditor1.id,
            totalScore: 3.45,
            calculatedScore: 3.45,
            scoreMode: 'NORMAL',
            note: 'Good performance for new teacher',
        }
    });

    // Create score items
    for (const criterion of rubric.criteria) {
        const rawScore = randomFloat(2.5, 5.0);
        await prisma.auditScoreItem.create({
            data: {
                scoreSheetId: onboardScoreSheet.id,
                criterionId: criterion.id,
                rawScore,
                weightedScore: rawScore * criterion.weight,
                comment: rawScore >= 4 ? 'Good' : rawScore >= 3 ? 'Acceptable' : 'Needs improvement',
            }
        });
    }

    // Case 2: WEEKLY - In progress
    const weeklyCase = await prisma.auditCase.create({
        data: {
            auditTypeId: weeklyType.id,
            teacherUsiId: teacher3.id,
            myulcId: sampleUlcs[2].id,
            status: 'AUDITING',
            priority: 2,
            createdByUsiId: ops.id,
        }
    });

    await prisma.auditAssignment.create({
        data: {
            auditCaseId: weeklyCase.id,
            auditorUsiId: auditor2.id,
            assignmentMethod: 'RANDOM',
            status: 'IN_PROGRESS',
        }
    });

    // Case 3: HOTCASE - New case
    const hotcaseCase = await prisma.auditCase.create({
        data: {
            auditTypeId: hotcaseType.id,
            teacherUsiId: teacher4.id,
            myulcId: sampleUlcs[3].id,
            status: 'ASSIGNED',
            priority: 3,
            createdByUsiId: admin.id,
        }
    });

    await prisma.auditAssignment.create({
        data: {
            auditCaseId: hotcaseCase.id,
            auditorUsiId: auditor3.id,
            assignmentMethod: 'FIXED',
            status: 'PENDING',
        }
    });

    // ==========================================
    // 11. CREATE TIMESTAMP COMMENTS
    // ==========================================
    console.log('💬 Creating timestamp comments...');

    await Promise.all([
        prisma.videoTimestampComment.create({
            data: {
                auditCaseId: onboardCase.id,
                createdByUsiId: auditor1.id,
                ulcTimeSec: 120,
                commentText: 'Giáo viên cần giải thích rõ hơn phần này',
                category: 'CONTENT',
                severity: 'MEDIUM',
                partNo: 1,
            }
        }),
        prisma.videoTimestampComment.create({
            data: {
                auditCaseId: onboardCase.id,
                createdByUsiId: auditor1.id,
                ulcTimeSec: 450,
                commentText: 'Tốt! Học sinh tham gia tích cực',
                category: 'ENGAGEMENT',
                severity: 'LOW',
                partNo: 2,
            }
        }),
        prisma.videoTimestampComment.create({
            data: {
                auditCaseId: weeklyCase.id,
                createdByUsiId: auditor2.id,
                ulcTimeSec: 300,
                commentText: 'Camera bị tắt trong phần này',
                category: 'TECHNICAL',
                severity: 'HIGH',
                partNo: 1,
            }
        }),
    ]);

    // ==========================================
    // 12. CREATE FEEDBACK THREAD & MESSAGES
    // ==========================================
    console.log('📨 Creating feedback...');

    const feedbackThread = await prisma.feedbackThread.create({
        data: {
            auditCaseId: onboardCase.id,
            status: 'RESOLVED',
            createdByUsiId: teacher1.id,
            messages: {
                create: [
                    {
                        senderUsiId: teacher1.id,
                        messageText: 'Em muốn giải thích về phần điểm C2. Em đã chuẩn bị kỹ nhưng học sinh hơi thụ động hôm đó.',
                    },
                    {
                        senderUsiId: auditor1.id,
                        messageText: 'Cảm ơn em đã phản hồi. Anh đã xem lại và ghi nhận. Tuy nhiên điểm vẫn giữ nguyên vì cần cải thiện kỹ năng engage học sinh.',
                    },
                    {
                        senderUsiId: teacher1.id,
                        messageText: 'Em hiểu rồi. Em sẽ cải thiện trong các buổi sau.',
                    },
                ]
            }
        }
    });

    // ==========================================
    // 13. CREATE NOTIFICATION LOG
    // ==========================================
    console.log('🔔 Creating notification logs...');

    await prisma.notificationLog.create({
        data: {
            auditCaseId: onboardCase.id,
            channel: 'EMAIL',
            templateCode: 'AUDIT_RESULT',
            recipient: teacher1.email!,
            sentByUsiId: auditor1.id,
            status: 'SENT',
            payloadJson: JSON.stringify({
                subject: 'Kết quả audit bài giảng',
                totalScore: 3.45,
                status: 'FINALIZED',
            }),
        }
    });

    // ==========================================
    // 14. CREATE ADJUSTMENT REQUEST & ACTION
    // ==========================================
    console.log('⚖️ Creating score adjustment...');

    const adjustmentRequest = await prisma.scoreAdjustmentRequest.create({
        data: {
            auditCaseId: onboardCase.id,
            requestedByUsiId: teacher1.id,
            reason: 'Xin xem xét lại điểm C4 (Time Management) vì buổi học bị delay do lỗi kỹ thuật từ phía platform.',
            status: 'DONE',
            actions: {
                create: {
                    actedByUsiId: admin.id,
                    oldTotal: 3.45,
                    newTotal: 3.55,
                    changeNote: 'Đã xem xét và điều chỉnh điểm C4 từ 3.0 lên 4.0 do xác nhận lỗi platform.',
                }
            }
        }
    });

    // ==========================================
    // 15. CREATE SELECTION RUN (for demo)
    // ==========================================
    console.log('🎯 Creating selection run...');

    const selectionRun = await prisma.auditSelectionRun.create({
        data: {
            auditTypeId: weeklyType.id,
            status: 'DONE',
            note: 'Weekly selection run - auto generated',
            createdByUsiId: ops.id,
            candidates: {
                create: ulcs.slice(5, 10).map((ulc, idx) => ({
                    auditTypeId: weeklyType.id,
                    teacherUsiId: ulc.teacherUsiId,
                    myulcId: ulc.id,
                    eligibilityStatus: idx < 3 ? 'SELECTED' : 'SKIPPED',
                    ineligibleReason: idx >= 3 ? 'Random sampling - not selected' : null,
                    priorityScore: randomFloat(0, 1),
                    randomSeed: `seed_${Date.now()}_${idx}`,
                }))
            }
        }
    });

    console.log('');
    console.log('✅ Seed completed!');
    console.log('');
    console.log('📊 Summary:');
    console.log(`   - Users: 10 (1 Admin, 3 Auditors, 1 OPS, 5 Teachers)`);
    console.log(`   - Classes: ${clags.length}`);
    console.log(`   - Sessions: ${ulcs.length}`);
    console.log(`   - Video parts: ${videoCount}`);
    console.log(`   - Feature snapshots: ${ulcs.length}`);
    console.log(`   - Audit types: 4`);
    console.log(`   - Rubric criteria: ${rubric.criteria.length}`);
    console.log(`   - Sample audit cases: 3`);
    console.log('');
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
