'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import {
    ArrowLeft,
    User,
    Video,
    Star,
    MessageSquare,
    Clock,
    Send,
    UserPlus,
    FileText,
    AlertCircle,
    CheckCircle,
    XCircle,
    Play,
    RefreshCw
} from 'lucide-react';

async function fetchAuditCase(id: string) {
    const res = await fetch(`/api/audit-cases/${id}`);
    if (!res.ok) throw new Error('Failed to fetch case');
    return res.json();
}

async function fetchAuditors() {
    const res = await fetch('/api/auditors');
    if (!res.ok) throw new Error('Failed to fetch auditors');
    return res.json();
}

async function fetchRubrics() {
    const res = await fetch('/api/rubrics');
    if (!res.ok) throw new Error('Failed to fetch rubrics');
    return res.json();
}

function getStatusBadgeClass(status: string) {
    const map: Record<string, string> = {
        'NEW': 'badge-new',
        'ASSIGNED': 'badge-assigned',
        'AUDITING': 'badge-auditing',
        'SCORED': 'badge-scored',
        'SENT': 'badge-sent',
        'IN_FEEDBACK': 'badge-auditing',
        'ADJUSTED': 'badge-scored',
        'FINALIZED': 'badge-finalized',
        'CLOSED': 'badge-closed',
        'RETRAIN_REQUIRED': 'badge-retrain',
        'TERMINATED': 'badge-terminated',
    };
    return map[status] || 'badge-new';
}

function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function AuditCaseDetailPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const caseId = params.id as string;
    const userCode = searchParams.get('userCode') || 'AUDITOR001';

    const [activeTab, setActiveTab] = useState<'videos' | 'scoring' | 'comments' | 'feedback'>('videos');
    const [selectedAuditor, setSelectedAuditor] = useState('');
    const [newComment, setNewComment] = useState({ ulcTimeSec: 0, commentText: '', category: 'CONTENT', severity: 'MEDIUM' });
    const [newFeedback, setNewFeedback] = useState('');
    const [scores, setScores] = useState<Record<string, { rawScore: number; comment: string }>>({});

    const { data: auditCase, isLoading, refetch } = useQuery({
        queryKey: ['audit-case', caseId],
        queryFn: () => fetchAuditCase(caseId),
    });

    const { data: auditors } = useQuery({
        queryKey: ['auditors'],
        queryFn: fetchAuditors,
    });

    const { data: rubrics } = useQuery({
        queryKey: ['rubrics'],
        queryFn: fetchRubrics,
    });

    // Mutations
    const assignMutation = useMutation({
        mutationFn: async (auditorCode: string) => {
            const res = await fetch(`/api/audit-cases/${caseId}/assign`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ auditorCode }),
            });
            if (!res.ok) throw new Error('Failed to assign');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['audit-case', caseId] });
        },
    });

    const scoreMutation = useMutation({
        mutationFn: async () => {
            const rubric = rubrics?.[0];
            if (!rubric) throw new Error('No rubric found');

            const items = rubric.criteria.map((c: any) => ({
                criterionCode: c.code,
                rawScore: scores[c.code]?.rawScore || 3,
                comment: scores[c.code]?.comment || '',
            }));

            const res = await fetch(`/api/audit-cases/${caseId}/score?userCode=${userCode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rubricCode: rubric.code,
                    items,
                    scoreMode: 'NORMAL',
                }),
            });
            if (!res.ok) throw new Error('Failed to score');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['audit-case', caseId] });
            setScores({});
        },
    });

    const commentMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch(`/api/audit-cases/${caseId}/timestamp-comments?userCode=${userCode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newComment),
            });
            if (!res.ok) throw new Error('Failed to add comment');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['audit-case', caseId] });
            setNewComment({ ulcTimeSec: 0, commentText: '', category: 'CONTENT', severity: 'MEDIUM' });
        },
    });

    const feedbackMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch(`/api/audit-cases/${caseId}/feedback?userCode=${userCode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messageText: newFeedback }),
            });
            if (!res.ok) throw new Error('Failed to add feedback');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['audit-case', caseId] });
            setNewFeedback('');
        },
    });

    const notifyMutation = useMutation({
        mutationFn: async () => {
            const res = await fetch(`/api/audit-cases/${caseId}/send-notification?userCode=${userCode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channel: 'EMAIL', templateCode: 'AUDIT_RESULT' }),
            });
            if (!res.ok) throw new Error('Failed to send');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['audit-case', caseId] });
        },
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <RefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
            </div>
        );
    }

    if (!auditCase) {
        return (
            <div className="text-center py-12">
                <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <p className="text-xl font-medium text-gray-900">Case not found</p>
            </div>
        );
    }

    const latestSnapshot = auditCase.myulc?.featureSnapshots?.[0];
    const rubric = rubrics?.[0];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center space-x-4">
                <Link href="/audit-cases" className="btn btn-secondary p-2">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div className="flex-1">
                    <div className="flex items-center space-x-3">
                        <h1 className="text-2xl font-bold text-gray-900">
                            {auditCase.auditType?.code} Audit
                        </h1>
                        <span className={`badge ${getStatusBadgeClass(auditCase.status)}`}>
                            {auditCase.status}
                        </span>
                    </div>
                    <p className="text-gray-500">Case ID: {auditCase.id.slice(0, 8)}...</p>
                </div>
                <div className="flex items-center space-x-2">
                    <button
                        onClick={() => notifyMutation.mutate()}
                        disabled={notifyMutation.isPending || auditCase.status === 'NEW'}
                        className="btn btn-secondary"
                    >
                        <Send className="w-4 h-4 mr-2" />
                        Send Notification
                    </button>
                    <button onClick={() => refetch()} className="btn btn-secondary p-2">
                        <RefreshCw className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Teacher Info */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="font-semibold flex items-center">
                            <User className="w-4 h-4 mr-2" />
                            Teacher Information
                        </h3>
                    </div>
                    <div className="card-body space-y-3">
                        <div>
                            <p className="text-sm text-gray-500">Name</p>
                            <p className="font-medium">{auditCase.teacherUsi?.fullname}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Code</p>
                            <p className="font-mono">{auditCase.teacherUsi?.code}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Email</p>
                            <p>{auditCase.teacherUsi?.email || '-'}</p>
                        </div>
                        {auditCase.teacherUsi?.teacherProfile && (
                            <>
                                <div>
                                    <p className="text-sm text-gray-500">Team</p>
                                    <p>{auditCase.teacherUsi.teacherProfile.team}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Level</p>
                                    <p>{auditCase.teacherUsi.teacherProfile.level}</p>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Session Info */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="font-semibold flex items-center">
                            <Video className="w-4 h-4 mr-2" />
                            Session Information
                        </h3>
                    </div>
                    <div className="card-body space-y-3">
                        <div>
                            <p className="text-sm text-gray-500">Class</p>
                            <p className="font-medium">{auditCase.myulc?.clag?.code}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Subject / Grade</p>
                            <p>{auditCase.myulc?.clag?.subject} - Grade {auditCase.myulc?.clag?.grade}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Platform</p>
                            <p>{auditCase.myulc?.platform}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Date</p>
                            <p>{new Date(auditCase.myulc?.startAt).toLocaleString('vi-VN')}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Video Parts</p>
                            <p>{auditCase.myulc?.videos?.length || 0} parts</p>
                        </div>
                    </div>
                </div>

                {/* Assignment & Score */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="font-semibold flex items-center">
                            <Star className="w-4 h-4 mr-2" />
                            Assignment & Score
                        </h3>
                    </div>
                    <div className="card-body space-y-3">
                        {/* Auditor Assignment */}
                        <div>
                            <p className="text-sm text-gray-500 mb-2">Auditor</p>
                            {auditCase.assignments?.length > 0 ? (
                                <div className="flex items-center space-x-2">
                                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                                        <User className="w-4 h-4 text-primary-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium">{auditCase.assignments[0].auditorUsi?.fullname}</p>
                                        <p className="text-xs text-gray-500">{auditCase.assignments[0].status}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center space-x-2">
                                    <select
                                        className="form-select flex-1"
                                        value={selectedAuditor}
                                        onChange={(e) => setSelectedAuditor(e.target.value)}
                                    >
                                        <option value="">Select auditor...</option>
                                        {auditors?.map((a: any) => (
                                            <option key={a.id} value={a.code}>{a.fullname}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => assignMutation.mutate(selectedAuditor)}
                                        disabled={!selectedAuditor || assignMutation.isPending}
                                        className="btn btn-primary"
                                    >
                                        <UserPlus className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Score */}
                        <div>
                            <p className="text-sm text-gray-500 mb-2">Score</p>
                            {auditCase.scoreSheets?.length > 0 ? (
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-3xl font-bold text-primary-600">
                                            {auditCase.scoreSheets[0].totalScore?.toFixed(2)}
                                        </span>
                                        <span className="text-sm text-gray-500">
                                            / 5.00
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        by {auditCase.scoreSheets[0].scoredBy?.fullname}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-gray-400">Not scored yet</p>
                            )}
                        </div>

                        {/* Feature Snapshot */}
                        {latestSnapshot && (
                            <div>
                                <p className="text-sm text-gray-500 mb-2">Feature Snapshot</p>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className={`flex items-center ${latestSnapshot.joinFlag ? 'text-green-600' : 'text-gray-400'}`}>
                                        {latestSnapshot.joinFlag ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                                        Joined
                                    </div>
                                    <div className={`flex items-center ${latestSnapshot.turnOnCamFlag ? 'text-green-600' : 'text-orange-500'}`}>
                                        {latestSnapshot.turnOnCamFlag ? <CheckCircle className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
                                        Camera
                                    </div>
                                    <div className={`flex items-center ${latestSnapshot.assignPhwFlag ? 'text-green-600' : 'text-gray-400'}`}>
                                        {latestSnapshot.assignPhwFlag ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                                        Assign HW
                                    </div>
                                    <div className={`flex items-center ${latestSnapshot.giveCommentFlag ? 'text-green-600' : 'text-gray-400'}`}>
                                        {latestSnapshot.giveCommentFlag ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                                        Comments
                                    </div>
                                </div>
                                {latestSnapshot.ratingAvg && (
                                    <div className="mt-2 text-sm">
                                        <span className="text-gray-500">Avg Rating:</span>{' '}
                                        <span className="font-medium">{latestSnapshot.ratingAvg.toFixed(2)}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="card">
                <div className="border-b border-gray-200">
                    <nav className="flex -mb-px">
                        {[
                            { id: 'videos', label: 'Videos', icon: Video },
                            { id: 'scoring', label: 'Scoring', icon: Star },
                            { id: 'comments', label: 'Timestamp Comments', icon: MessageSquare },
                            { id: 'feedback', label: 'Feedback', icon: FileText },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`
                  flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors
                  ${activeTab === tab.id
                                        ? 'border-primary-500 text-primary-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }
                `}
                            >
                                <tab.icon className="w-4 h-4 mr-2" />
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="card-body">
                    {/* Videos Tab */}
                    {activeTab === 'videos' && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Session Videos</h3>
                            {auditCase.myulc?.videos?.length > 0 ? (
                                <div className="grid gap-3">
                                    {auditCase.myulc.videos.map((video: any) => (
                                        <div key={video.id} className="flex items-center p-4 bg-gray-50 rounded-lg">
                                            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mr-4">
                                                <Play className="w-6 h-6 text-primary-600" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium">
                                                    {video.videoType} - Part {video.partNo}
                                                </p>
                                                <p className="text-sm text-gray-500">
                                                    Duration: {formatDuration(video.durationSec)} |
                                                    Offset: {formatDuration(video.startOffsetSec)} - {formatDuration(video.endOffsetSec)}
                                                </p>
                                            </div>
                                            <a
                                                href={video.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-secondary"
                                            >
                                                Open Video
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500">No videos available</p>
                            )}
                        </div>
                    )}

                    {/* Scoring Tab */}
                    {activeTab === 'scoring' && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Score Sheet</h3>

                            {auditCase.scoreSheets?.length > 0 ? (
                                <div className="space-y-3">
                                    {auditCase.scoreSheets[0].scoreItems?.map((item: any) => (
                                        <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex-1">
                                                <p className="font-medium">{item.criterion?.name}</p>
                                                <p className="text-sm text-gray-500">{item.criterion?.description}</p>
                                                {item.comment && (
                                                    <p className="text-sm text-gray-600 mt-1 italic">"{item.comment}"</p>
                                                )}
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xl font-bold text-primary-600">{item.rawScore.toFixed(1)}</p>
                                                <p className="text-xs text-gray-500">/ {item.criterion?.maxScore}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : rubric ? (
                                <div className="space-y-3">
                                    <p className="text-sm text-gray-500 mb-4">Enter scores for each criterion:</p>
                                    {rubric.criteria.map((criterion: any) => (
                                        <div key={criterion.id} className="p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center justify-between mb-2">
                                                <div>
                                                    <p className="font-medium">{criterion.name}</p>
                                                    <p className="text-xs text-gray-500">{criterion.description}</p>
                                                </div>
                                                <span className="text-xs text-gray-400">Weight: {(criterion.weight * 100).toFixed(0)}%</span>
                                            </div>
                                            <div className="flex items-center space-x-4">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="5"
                                                    step="0.5"
                                                    value={scores[criterion.code]?.rawScore || 3}
                                                    onChange={(e) => setScores(prev => ({
                                                        ...prev,
                                                        [criterion.code]: {
                                                            ...prev[criterion.code],
                                                            rawScore: parseFloat(e.target.value),
                                                        }
                                                    }))}
                                                    className="flex-1"
                                                />
                                                <span className="w-12 text-center font-bold text-primary-600">
                                                    {scores[criterion.code]?.rawScore || 3}
                                                </span>
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Comment (optional)"
                                                className="form-input mt-2"
                                                value={scores[criterion.code]?.comment || ''}
                                                onChange={(e) => setScores(prev => ({
                                                    ...prev,
                                                    [criterion.code]: {
                                                        ...prev[criterion.code],
                                                        comment: e.target.value,
                                                    }
                                                }))}
                                            />
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => scoreMutation.mutate()}
                                        disabled={scoreMutation.isPending}
                                        className="btn btn-primary w-full mt-4"
                                    >
                                        {scoreMutation.isPending ? 'Submitting...' : 'Submit Score'}
                                    </button>
                                </div>
                            ) : (
                                <p className="text-gray-500">No rubric available</p>
                            )}
                        </div>
                    )}

                    {/* Timestamp Comments Tab */}
                    {activeTab === 'comments' && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Timestamp Comments</h3>

                            {/* Add new comment */}
                            <div className="p-4 bg-gray-50 rounded-lg space-y-3">
                                <p className="text-sm font-medium">Add New Comment</p>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="form-label">Time (seconds)</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            value={newComment.ulcTimeSec}
                                            onChange={(e) => setNewComment(prev => ({ ...prev, ulcTimeSec: parseInt(e.target.value) || 0 }))}
                                        />
                                    </div>
                                    <div>
                                        <label className="form-label">Category</label>
                                        <select
                                            className="form-select"
                                            value={newComment.category}
                                            onChange={(e) => setNewComment(prev => ({ ...prev, category: e.target.value }))}
                                        >
                                            <option value="CONTENT">Content</option>
                                            <option value="ENGAGEMENT">Engagement</option>
                                            <option value="TECHNICAL">Technical</option>
                                            <option value="BEHAVIOR">Behavior</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="form-label">Severity</label>
                                        <select
                                            className="form-select"
                                            value={newComment.severity}
                                            onChange={(e) => setNewComment(prev => ({ ...prev, severity: e.target.value }))}
                                        >
                                            <option value="LOW">Low</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HIGH">High</option>
                                            <option value="CRITICAL">Critical</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="form-label">Comment</label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        value={newComment.commentText}
                                        onChange={(e) => setNewComment(prev => ({ ...prev, commentText: e.target.value }))}
                                        placeholder="Enter your comment..."
                                    />
                                </div>
                                <button
                                    onClick={() => commentMutation.mutate()}
                                    disabled={!newComment.commentText || commentMutation.isPending}
                                    className="btn btn-primary"
                                >
                                    {commentMutation.isPending ? 'Adding...' : 'Add Comment'}
                                </button>
                            </div>

                            {/* Comments list */}
                            <div className="space-y-2">
                                {auditCase.timestampComments?.map((comment: any) => (
                                    <div key={comment.id} className="flex items-start p-3 bg-white border rounded-lg">
                                        <div className="w-16 text-center mr-4">
                                            <Clock className="w-4 h-4 mx-auto text-gray-400 mb-1" />
                                            <span className="text-sm font-mono">{formatDuration(comment.ulcTimeSec)}</span>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center space-x-2 mb-1">
                                                <span className={`badge ${comment.severity === 'HIGH' || comment.severity === 'CRITICAL'
                                                        ? 'badge-terminated'
                                                        : comment.severity === 'MEDIUM'
                                                            ? 'badge-assigned'
                                                            : 'badge-new'
                                                    }`}>
                                                    {comment.severity}
                                                </span>
                                                <span className="text-xs text-gray-500">{comment.category}</span>
                                            </div>
                                            <p className="text-sm">{comment.commentText}</p>
                                            <p className="text-xs text-gray-400 mt-1">
                                                by {comment.createdBy?.fullname}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                                {(!auditCase.timestampComments || auditCase.timestampComments.length === 0) && (
                                    <p className="text-gray-500 text-center py-4">No comments yet</p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Feedback Tab */}
                    {activeTab === 'feedback' && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Feedback Threads</h3>

                            {/* Add new feedback */}
                            <div className="p-4 bg-gray-50 rounded-lg space-y-3">
                                <p className="text-sm font-medium">Send Feedback</p>
                                <textarea
                                    className="form-input"
                                    rows={3}
                                    value={newFeedback}
                                    onChange={(e) => setNewFeedback(e.target.value)}
                                    placeholder="Type your feedback message..."
                                />
                                <button
                                    onClick={() => feedbackMutation.mutate()}
                                    disabled={!newFeedback || feedbackMutation.isPending}
                                    className="btn btn-primary"
                                >
                                    {feedbackMutation.isPending ? 'Sending...' : 'Send Feedback'}
                                </button>
                            </div>

                            {/* Threads */}
                            <div className="space-y-4">
                                {auditCase.feedbackThreads?.map((thread: any) => (
                                    <div key={thread.id} className="border rounded-lg overflow-hidden">
                                        <div className="bg-gray-50 px-4 py-2 flex items-center justify-between">
                                            <span className="text-sm font-medium">Thread by {thread.createdBy?.fullname}</span>
                                            <span className={`badge ${thread.status === 'OPEN' ? 'badge-new' : 'badge-finalized'}`}>
                                                {thread.status}
                                            </span>
                                        </div>
                                        <div className="p-4 space-y-3">
                                            {thread.messages?.map((msg: any) => (
                                                <div key={msg.id} className="flex items-start space-x-3">
                                                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                                                        <User className="w-4 h-4 text-primary-600" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-medium">{msg.sender?.fullname}</p>
                                                        <p className="text-sm text-gray-700">{msg.messageText}</p>
                                                        <p className="text-xs text-gray-400">
                                                            {new Date(msg.createdAt).toLocaleString('vi-VN')}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                {(!auditCase.feedbackThreads || auditCase.feedbackThreads.length === 0) && (
                                    <p className="text-gray-500 text-center py-4">No feedback threads</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
