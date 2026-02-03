-- CreateTable
CREATE TABLE "USI" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "fullname" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "UST" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "myusiId" TEXT NOT NULL,
    "roleCode" TEXT NOT NULL,
    "roleName" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UST_myusiId_fkey" FOREIGN KEY ("myusiId") REFERENCES "USI" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TeacherProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherUsiId" TEXT NOT NULL,
    "teacherCode" TEXT NOT NULL,
    "team" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "onboardingDate" DATETIME NOT NULL,
    "activeStatus" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "TeacherProfile_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CLAG" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "productType" TEXT NOT NULL,
    "teacherUsiId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT "CLAG_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ULC" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clagId" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "platform" TEXT NOT NULL,
    "sessionStatus" TEXT NOT NULL DEFAULT 'COMPLETED',
    CONSTRAINT "ULC_clagId_fkey" FOREIGN KEY ("clagId") REFERENCES "CLAG" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SessionVideo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "myulcId" TEXT NOT NULL,
    "videoType" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "partNo" INTEGER NOT NULL,
    "durationSec" INTEGER NOT NULL,
    "startOffsetSec" INTEGER NOT NULL,
    "endOffsetSec" INTEGER NOT NULL,
    "availableStatus" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SessionVideo_myulcId_fkey" FOREIGN KEY ("myulcId") REFERENCES "ULC" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SessionFeatureSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "myulcId" TEXT NOT NULL,
    "teacherUsiId" TEXT NOT NULL,
    "computedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceVersion" TEXT NOT NULL,
    "joinFlag" BOOLEAN NOT NULL DEFAULT false,
    "joinAt" DATETIME,
    "leaveFlag" BOOLEAN NOT NULL DEFAULT false,
    "leaveAt" DATETIME,
    "leaveEarlyFlag" BOOLEAN NOT NULL DEFAULT false,
    "leaveEarlySec" INTEGER,
    "assignPhwFlag" BOOLEAN NOT NULL DEFAULT false,
    "giveCommentFlag" BOOLEAN NOT NULL DEFAULT false,
    "turnOnCamFlag" BOOLEAN NOT NULL DEFAULT false,
    "turnOnDqsFlag" BOOLEAN NOT NULL DEFAULT false,
    "turnOnGqsFlag" BOOLEAN NOT NULL DEFAULT false,
    "ratingAvg" REAL,
    "crn" REAL,
    "crr" REAL,
    "featuresJson" TEXT,
    CONSTRAINT "SessionFeatureSnapshot_myulcId_fkey" FOREIGN KEY ("myulcId") REFERENCES "ULC" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SessionFeatureSnapshot_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "AuditPolicy" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditTypeId" TEXT NOT NULL,
    "allowFeedback" BOOLEAN NOT NULL DEFAULT true,
    "allowReaudit" BOOLEAN NOT NULL DEFAULT false,
    "auditorStrategy" TEXT NOT NULL DEFAULT 'RANDOM',
    "auditorPoolCode" TEXT,
    "retrainMin" REAL,
    "retrainMax" REAL,
    "terminateThreshold" REAL,
    "sampleRate" REAL NOT NULL DEFAULT 1.0,
    "abbaMonthlyQuota" INTEGER,
    "dedupeWindowDays" INTEGER NOT NULL DEFAULT 30,
    "excludeRecentWindowDays" INTEGER NOT NULL DEFAULT 30,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditPolicy_auditTypeId_fkey" FOREIGN KEY ("auditTypeId") REFERENCES "AuditType" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditSelectionRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditTypeId" TEXT NOT NULL,
    "runAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "note" TEXT,
    "createdByUsiId" TEXT,
    CONSTRAINT "AuditSelectionRun_auditTypeId_fkey" FOREIGN KEY ("auditTypeId") REFERENCES "AuditType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditSelectionRun_createdByUsiId_fkey" FOREIGN KEY ("createdByUsiId") REFERENCES "USI" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditCandidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "selectionRunId" TEXT NOT NULL,
    "auditTypeId" TEXT NOT NULL,
    "teacherUsiId" TEXT NOT NULL,
    "myulcId" TEXT NOT NULL,
    "eligibilityStatus" TEXT NOT NULL DEFAULT 'ELIGIBLE',
    "ineligibleReason" TEXT,
    "priorityScore" REAL,
    "randomSeed" TEXT,
    "featureSnapshotId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditCandidate_selectionRunId_fkey" FOREIGN KEY ("selectionRunId") REFERENCES "AuditSelectionRun" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditCandidate_auditTypeId_fkey" FOREIGN KEY ("auditTypeId") REFERENCES "AuditType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCandidate_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCandidate_myulcId_fkey" FOREIGN KEY ("myulcId") REFERENCES "ULC" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCandidate_featureSnapshotId_fkey" FOREIGN KEY ("featureSnapshotId") REFERENCES "SessionFeatureSnapshot" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditCase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditTypeId" TEXT NOT NULL,
    "teacherUsiId" TEXT NOT NULL,
    "myulcId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "selectionRunId" TEXT,
    "candidateId" TEXT,
    "createdByUsiId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditCase_auditTypeId_fkey" FOREIGN KEY ("auditTypeId") REFERENCES "AuditType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCase_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCase_myulcId_fkey" FOREIGN KEY ("myulcId") REFERENCES "ULC" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditCase_selectionRunId_fkey" FOREIGN KEY ("selectionRunId") REFERENCES "AuditSelectionRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AuditCase_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "AuditCandidate" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AuditCase_createdByUsiId_fkey" FOREIGN KEY ("createdByUsiId") REFERENCES "USI" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "auditorUsiId" TEXT NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignmentMethod" TEXT NOT NULL DEFAULT 'MANUAL',
    "dueAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    CONSTRAINT "AuditAssignment_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditAssignment_auditorUsiId_fkey" FOREIGN KEY ("auditorUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditRubric" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "RubricCriterion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rubricId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "maxScore" REAL NOT NULL,
    "weight" REAL NOT NULL,
    "orderNo" INTEGER NOT NULL,
    CONSTRAINT "RubricCriterion_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "AuditRubric" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditScoreSheet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "rubricId" TEXT NOT NULL,
    "scoredByUsiId" TEXT NOT NULL,
    "totalScore" REAL NOT NULL,
    "calculatedScore" REAL NOT NULL,
    "zScore" REAL,
    "scoreMode" TEXT NOT NULL DEFAULT 'NORMAL',
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditScoreSheet_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditScoreSheet_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "AuditRubric" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AuditScoreSheet_scoredByUsiId_fkey" FOREIGN KEY ("scoredByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditScoreItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "scoreSheetId" TEXT NOT NULL,
    "criterionId" TEXT NOT NULL,
    "rawScore" REAL NOT NULL,
    "weightedScore" REAL NOT NULL,
    "comment" TEXT,
    CONSTRAINT "AuditScoreItem_scoreSheetId_fkey" FOREIGN KEY ("scoreSheetId") REFERENCES "AuditScoreSheet" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditScoreItem_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "RubricCriterion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeedbackThread" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdByUsiId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FeedbackThread_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FeedbackThread_createdByUsiId_fkey" FOREIGN KEY ("createdByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeedbackMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "threadId" TEXT NOT NULL,
    "senderUsiId" TEXT NOT NULL,
    "messageText" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FeedbackMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "FeedbackThread" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FeedbackMessage_senderUsiId_fkey" FOREIGN KEY ("senderUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VideoTimestampComment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "createdByUsiId" TEXT NOT NULL,
    "ulcTimeSec" INTEGER NOT NULL,
    "commentText" TEXT NOT NULL,
    "category" TEXT,
    "severity" TEXT,
    "partNo" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VideoTimestampComment_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VideoTimestampComment_createdByUsiId_fkey" FOREIGN KEY ("createdByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ScoreAdjustmentRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "requestedByUsiId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScoreAdjustmentRequest_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScoreAdjustmentRequest_requestedByUsiId_fkey" FOREIGN KEY ("requestedByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ScoreAdjustmentAction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adjustmentRequestId" TEXT NOT NULL,
    "actedByUsiId" TEXT NOT NULL,
    "oldTotal" REAL NOT NULL,
    "newTotal" REAL NOT NULL,
    "changeNote" TEXT NOT NULL,
    "actedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScoreAdjustmentAction_adjustmentRequestId_fkey" FOREIGN KEY ("adjustmentRequestId") REFERENCES "ScoreAdjustmentRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScoreAdjustmentAction_actedByUsiId_fkey" FOREIGN KEY ("actedByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TrainingPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherUsiId" TEXT NOT NULL,
    "auditCaseId" TEXT NOT NULL,
    "planType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TrainingPlan_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrainingPlan_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TrainingSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trainingPlanId" TEXT NOT NULL,
    "trainerUsiId" TEXT NOT NULL,
    "scheduledAt" DATETIME NOT NULL,
    "result" TEXT,
    "note" TEXT,
    CONSTRAINT "TrainingSession_trainingPlanId_fkey" FOREIGN KEY ("trainingPlanId") REFERENCES "TrainingPlan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TrainingSession_trainerUsiId_fkey" FOREIGN KEY ("trainerUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TerminationDecision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherUsiId" TEXT NOT NULL,
    "auditCaseId" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "thresholdSnapshot" TEXT NOT NULL,
    "decidedByUsiId" TEXT NOT NULL,
    "decidedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    CONSTRAINT "TerminationDecision_teacherUsiId_fkey" FOREIGN KEY ("teacherUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TerminationDecision_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TerminationDecision_decidedByUsiId_fkey" FOREIGN KEY ("decidedByUsiId") REFERENCES "USI" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NotificationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditCaseId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "templateCode" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "sentByUsiId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payloadJson" TEXT,
    CONSTRAINT "NotificationLog_auditCaseId_fkey" FOREIGN KEY ("auditCaseId") REFERENCES "AuditCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NotificationLog_sentByUsiId_fkey" FOREIGN KEY ("sentByUsiId") REFERENCES "USI" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "USI_code_key" ON "USI"("code");

-- CreateIndex
CREATE UNIQUE INDEX "USI_email_key" ON "USI"("email");

-- CreateIndex
CREATE INDEX "USI_code_idx" ON "USI"("code");

-- CreateIndex
CREATE INDEX "USI_email_idx" ON "USI"("email");

-- CreateIndex
CREATE INDEX "UST_myusiId_idx" ON "UST"("myusiId");

-- CreateIndex
CREATE INDEX "UST_roleCode_idx" ON "UST"("roleCode");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherProfile_teacherUsiId_key" ON "TeacherProfile"("teacherUsiId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherProfile_teacherCode_key" ON "TeacherProfile"("teacherCode");

-- CreateIndex
CREATE INDEX "TeacherProfile_teacherCode_idx" ON "TeacherProfile"("teacherCode");

-- CreateIndex
CREATE INDEX "TeacherProfile_onboardingDate_idx" ON "TeacherProfile"("onboardingDate");

-- CreateIndex
CREATE UNIQUE INDEX "CLAG_code_key" ON "CLAG"("code");

-- CreateIndex
CREATE INDEX "CLAG_teacherUsiId_idx" ON "CLAG"("teacherUsiId");

-- CreateIndex
CREATE INDEX "CLAG_productType_grade_idx" ON "CLAG"("productType", "grade");

-- CreateIndex
CREATE INDEX "ULC_clagId_idx" ON "ULC"("clagId");

-- CreateIndex
CREATE INDEX "ULC_startAt_endAt_idx" ON "ULC"("startAt", "endAt");

-- CreateIndex
CREATE INDEX "SessionVideo_myulcId_startOffsetSec_endOffsetSec_idx" ON "SessionVideo"("myulcId", "startOffsetSec", "endOffsetSec");

-- CreateIndex
CREATE UNIQUE INDEX "SessionVideo_myulcId_videoType_partNo_key" ON "SessionVideo"("myulcId", "videoType", "partNo");

-- CreateIndex
CREATE INDEX "SessionFeatureSnapshot_myulcId_computedAt_idx" ON "SessionFeatureSnapshot"("myulcId", "computedAt");

-- CreateIndex
CREATE INDEX "SessionFeatureSnapshot_teacherUsiId_idx" ON "SessionFeatureSnapshot"("teacherUsiId");

-- CreateIndex
CREATE UNIQUE INDEX "AuditType_code_key" ON "AuditType"("code");

-- CreateIndex
CREATE INDEX "AuditType_code_idx" ON "AuditType"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AuditPolicy_auditTypeId_key" ON "AuditPolicy"("auditTypeId");

-- CreateIndex
CREATE INDEX "AuditPolicy_auditTypeId_idx" ON "AuditPolicy"("auditTypeId");

-- CreateIndex
CREATE INDEX "AuditSelectionRun_auditTypeId_idx" ON "AuditSelectionRun"("auditTypeId");

-- CreateIndex
CREATE INDEX "AuditSelectionRun_runAt_idx" ON "AuditSelectionRun"("runAt");

-- CreateIndex
CREATE INDEX "AuditCandidate_selectionRunId_idx" ON "AuditCandidate"("selectionRunId");

-- CreateIndex
CREATE INDEX "AuditCandidate_auditTypeId_idx" ON "AuditCandidate"("auditTypeId");

-- CreateIndex
CREATE INDEX "AuditCandidate_teacherUsiId_idx" ON "AuditCandidate"("teacherUsiId");

-- CreateIndex
CREATE INDEX "AuditCandidate_eligibilityStatus_idx" ON "AuditCandidate"("eligibilityStatus");

-- CreateIndex
CREATE UNIQUE INDEX "AuditCase_candidateId_key" ON "AuditCase"("candidateId");

-- CreateIndex
CREATE INDEX "AuditCase_teacherUsiId_auditTypeId_createdAt_idx" ON "AuditCase"("teacherUsiId", "auditTypeId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditCase_myulcId_idx" ON "AuditCase"("myulcId");

-- CreateIndex
CREATE INDEX "AuditCase_status_idx" ON "AuditCase"("status");

-- CreateIndex
CREATE INDEX "AuditAssignment_auditCaseId_idx" ON "AuditAssignment"("auditCaseId");

-- CreateIndex
CREATE INDEX "AuditAssignment_auditorUsiId_idx" ON "AuditAssignment"("auditorUsiId");

-- CreateIndex
CREATE INDEX "AuditAssignment_status_idx" ON "AuditAssignment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AuditRubric_code_key" ON "AuditRubric"("code");

-- CreateIndex
CREATE INDEX "AuditRubric_code_idx" ON "AuditRubric"("code");

-- CreateIndex
CREATE INDEX "AuditRubric_active_idx" ON "AuditRubric"("active");

-- CreateIndex
CREATE INDEX "RubricCriterion_rubricId_idx" ON "RubricCriterion"("rubricId");

-- CreateIndex
CREATE UNIQUE INDEX "RubricCriterion_rubricId_code_key" ON "RubricCriterion"("rubricId", "code");

-- CreateIndex
CREATE INDEX "AuditScoreSheet_auditCaseId_idx" ON "AuditScoreSheet"("auditCaseId");

-- CreateIndex
CREATE INDEX "AuditScoreSheet_rubricId_idx" ON "AuditScoreSheet"("rubricId");

-- CreateIndex
CREATE INDEX "AuditScoreItem_scoreSheetId_idx" ON "AuditScoreItem"("scoreSheetId");

-- CreateIndex
CREATE INDEX "AuditScoreItem_criterionId_idx" ON "AuditScoreItem"("criterionId");

-- CreateIndex
CREATE INDEX "FeedbackThread_auditCaseId_idx" ON "FeedbackThread"("auditCaseId");

-- CreateIndex
CREATE INDEX "FeedbackThread_status_idx" ON "FeedbackThread"("status");

-- CreateIndex
CREATE INDEX "FeedbackMessage_threadId_idx" ON "FeedbackMessage"("threadId");

-- CreateIndex
CREATE INDEX "VideoTimestampComment_auditCaseId_idx" ON "VideoTimestampComment"("auditCaseId");

-- CreateIndex
CREATE INDEX "VideoTimestampComment_ulcTimeSec_idx" ON "VideoTimestampComment"("ulcTimeSec");

-- CreateIndex
CREATE INDEX "ScoreAdjustmentRequest_auditCaseId_idx" ON "ScoreAdjustmentRequest"("auditCaseId");

-- CreateIndex
CREATE INDEX "ScoreAdjustmentRequest_status_idx" ON "ScoreAdjustmentRequest"("status");

-- CreateIndex
CREATE INDEX "ScoreAdjustmentAction_adjustmentRequestId_idx" ON "ScoreAdjustmentAction"("adjustmentRequestId");

-- CreateIndex
CREATE INDEX "TrainingPlan_teacherUsiId_idx" ON "TrainingPlan"("teacherUsiId");

-- CreateIndex
CREATE INDEX "TrainingPlan_auditCaseId_idx" ON "TrainingPlan"("auditCaseId");

-- CreateIndex
CREATE INDEX "TrainingSession_trainingPlanId_idx" ON "TrainingSession"("trainingPlanId");

-- CreateIndex
CREATE INDEX "TerminationDecision_teacherUsiId_idx" ON "TerminationDecision"("teacherUsiId");

-- CreateIndex
CREATE INDEX "TerminationDecision_auditCaseId_idx" ON "TerminationDecision"("auditCaseId");

-- CreateIndex
CREATE INDEX "NotificationLog_auditCaseId_idx" ON "NotificationLog"("auditCaseId");

-- CreateIndex
CREATE INDEX "NotificationLog_status_idx" ON "NotificationLog"("status");
