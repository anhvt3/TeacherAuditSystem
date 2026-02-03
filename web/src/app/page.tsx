'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import {
    ClipboardCheck,
    Users,
    Clock,
    AlertTriangle,
    TrendingUp,
    CheckCircle,
    XCircle,
    BarChart3
} from 'lucide-react';
import Link from 'next/link';

async function fetchStats() {
    try {
        const res = await fetch('http://localhost:3001/api/stats');
        if (!res.ok) return { auditCases: 0, teachers: 0, sessions: 0, classes: 0 };
        return res.json();
    } catch (e) {
        return { auditCases: 0, teachers: 0, sessions: 0, classes: 0 };
    }
}

async function fetchAuditCases() {
    try {
        const res = await fetch('http://localhost:3001/api/audit-cases?limit=5');
        if (!res.ok) return { data: [], total: 0 };
        return res.json();
    } catch (e) {
        return { data: [], total: 0 };
    }
}

async function fetchAuditTypes() {
    try {
        const res = await fetch('/api/audit-types');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

function StatCard({
    title,
    value,
    icon: Icon,
    color,
    subtitle
}: {
    title: string;
    value: number | string;
    icon: any;
    color: string;
    subtitle?: string;
}) {
    return (
        <div className="card">
            <div className="card-body flex items-center">
                <div className={`p-3 rounded-xl ${color} mr-4`}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                    <p className="text-sm text-gray-500">{title}</p>
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                    {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
                </div>
            </div>
        </div>
    );
}

function getStatusBadgeClass(status: string) {
    const map: Record<string, string> = {
        'NEW': 'badge-new',
        'ASSIGNED': 'badge-assigned',
        'AUDITING': 'badge-auditing',
        'SCORED': 'badge-scored',
        'SENT': 'badge-sent',
        'FINALIZED': 'badge-finalized',
        'CLOSED': 'badge-closed',
        'RETRAIN_REQUIRED': 'badge-retrain',
        'TERMINATED': 'badge-terminated',
    };
    return map[status] || 'badge-new';
}

export default function DashboardPage() {
    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['stats'],
        queryFn: fetchStats,
    });

    const { data: casesData, isLoading: casesLoading } = useQuery({
        queryKey: ['audit-cases-recent'],
        queryFn: fetchAuditCases,
    });

    const { data: auditTypes } = useQuery({
        queryKey: ['audit-types'],
        queryFn: fetchAuditTypes,
    });

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                    <p className="text-gray-500">Teacher Audit System Overview</p>
                </div>
                <Link href="/selection" className="btn btn-primary">
                    <ClipboardCheck className="w-4 h-4 mr-2" />
                    Run Selection
                </Link>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Audit Cases"
                    value={statsLoading ? '...' : stats?.auditCases || 0}
                    icon={ClipboardCheck}
                    color="bg-primary-500"
                />
                <StatCard
                    title="Teachers"
                    value={statsLoading ? '...' : stats?.teachers || 0}
                    icon={Users}
                    color="bg-emerald-500"
                />
                <StatCard
                    title="Sessions"
                    value={statsLoading ? '...' : stats?.sessions || 0}
                    icon={Clock}
                    color="bg-violet-500"
                />
                <StatCard
                    title="Classes"
                    value={statsLoading ? '...' : stats?.classes || 0}
                    icon={BarChart3}
                    color="bg-amber-500"
                />
            </div>

            {/* Audit Types Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Audit Types */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="text-lg font-semibold text-gray-900">Audit Types</h2>
                    </div>
                    <div className="card-body">
                        <div className="space-y-4">
                            {auditTypes?.map((type: any) => (
                                <div key={type.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{type.name}</p>
                                        <p className="text-sm text-gray-500">
                                            Sample Rate: {(type.policy?.sampleRate * 100).toFixed(0)}%
                                            {type.policy?.terminateThreshold && (
                                                <span className="ml-2">• Terminate: &lt;{type.policy.terminateThreshold}</span>
                                            )}
                                        </p>
                                    </div>
                                    <span className={`badge ${type.code === 'ONBOARD' ? 'badge-new' : type.code === 'HOTCASE' ? 'badge-terminated' : type.code === 'WEEKLY' ? 'badge-assigned' : 'badge-scored'}`}>
                                        {type.code}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
                    </div>
                    <div className="card-body">
                        <div className="grid grid-cols-2 gap-4">
                            <Link href="/audit-cases" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group">
                                <ClipboardCheck className="w-8 h-8 text-primary-500 mb-2 group-hover:scale-110 transition-transform" />
                                <p className="font-medium text-gray-900">View Cases</p>
                                <p className="text-sm text-gray-500">Browse all audit cases</p>
                            </Link>
                            <Link href="/selection" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group">
                                <TrendingUp className="w-8 h-8 text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
                                <p className="font-medium text-gray-900">Run Selection</p>
                                <p className="text-sm text-gray-500">Generate new candidates</p>
                            </Link>
                            <Link href="/teachers" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group">
                                <Users className="w-8 h-8 text-violet-500 mb-2 group-hover:scale-110 transition-transform" />
                                <p className="font-medium text-gray-900">Teachers</p>
                                <p className="text-sm text-gray-500">Manage teacher profiles</p>
                            </Link>
                            <Link href="/sessions" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group">
                                <Clock className="w-8 h-8 text-amber-500 mb-2 group-hover:scale-110 transition-transform" />
                                <p className="font-medium text-gray-900">Sessions</p>
                                <p className="text-sm text-gray-500">View teaching sessions</p>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Cases */}
            <div className="card">
                <div className="card-header flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900">Recent Audit Cases</h2>
                    <Link href="/audit-cases" className="text-sm text-primary-600 hover:text-primary-700">
                        View all →
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    {casesLoading ? (
                        <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Teacher</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Auditor</th>
                                    <th>Score</th>
                                    <th>Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {casesData?.data?.map((c: any) => (
                                    <tr key={c.id}>
                                        <td>
                                            <Link href={`/audit-cases/${c.id}`} className="font-medium text-primary-600 hover:text-primary-700">
                                                {c.teacherUsi?.fullname}
                                            </Link>
                                            <p className="text-xs text-gray-500">{c.teacherUsi?.code}</p>
                                        </td>
                                        <td>
                                            <span className="font-medium">{c.auditType?.code}</span>
                                        </td>
                                        <td>
                                            <span className={`badge ${getStatusBadgeClass(c.status)}`}>
                                                {c.status}
                                            </span>
                                        </td>
                                        <td>
                                            {c.assignments?.[0]?.auditorUsi?.fullname || '-'}
                                        </td>
                                        <td>
                                            {c.scoreSheets?.[0]?.totalScore?.toFixed(2) || '-'}
                                        </td>
                                        <td className="text-gray-500">
                                            {new Date(c.createdAt).toLocaleDateString('vi-VN')}
                                        </td>
                                    </tr>
                                ))}
                                {(!casesData?.data || casesData.data.length === 0) && (
                                    <tr>
                                        <td colSpan={6} className="text-center text-gray-500 py-8">
                                            No audit cases found. Run a selection to create new cases.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
