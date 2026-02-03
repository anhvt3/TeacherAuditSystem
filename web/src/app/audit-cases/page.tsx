'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import {
    Filter,
    Plus,
    ChevronDown,
    Eye,
    UserPlus,
    Star,
    RefreshCw
} from 'lucide-react';

async function fetchAuditCases(params: Record<string, string>) {
    try {
        const searchParams = new URLSearchParams(params);
        const res = await fetch(`http://localhost:3001/api/audit-cases?${searchParams}`);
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
        'UNREGISTERED': 'badge-terminated',
    };
    return map[status] || 'badge-new';
}

const statuses = [
    'NEW', 'ASSIGNED', 'AUDITING', 'SCORED', 'SENT',
    'IN_FEEDBACK', 'ADJUSTED', 'FINALIZED', 'CLOSED',
    'RETRAIN_REQUIRED', 'TERMINATED'
];

export default function AuditCasesPage() {
    const queryClient = useQueryClient();
    const [filters, setFilters] = useState({
        auditTypeCode: '',
        status: '',
        teacherCode: '',
        limit: '50',
    });

    const { data: auditTypes } = useQuery({
        queryKey: ['audit-types'],
        queryFn: fetchAuditTypes,
    });

    const { data: casesData, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['audit-cases', filters],
        queryFn: () => fetchAuditCases(filters),
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Audit Cases</h1>
                    <p className="text-gray-500">
                        {casesData?.total || 0} total cases
                    </p>
                </div>
                <div className="flex items-center space-x-3">
                    <button
                        onClick={() => refetch()}
                        className="btn btn-secondary"
                        disabled={isFetching}
                    >
                        <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                    <Link href="/selection" className="btn btn-primary">
                        <Plus className="w-4 h-4 mr-2" />
                        Create via Selection
                    </Link>
                </div>
            </div>

            {/* Filters */}
            <div className="card">
                <div className="card-body">
                    <div className="flex items-center space-x-4">
                        <Filter className="w-5 h-5 text-gray-400" />
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="form-label">Audit Type</label>
                                <select
                                    className="form-select"
                                    value={filters.auditTypeCode}
                                    onChange={(e) => handleFilterChange('auditTypeCode', e.target.value)}
                                >
                                    <option value="">All Types</option>
                                    {auditTypes?.map((type: any) => (
                                        <option key={type.id} value={type.code}>{type.code}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Status</label>
                                <select
                                    className="form-select"
                                    value={filters.status}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                >
                                    <option value="">All Statuses</option>
                                    {statuses.map(status => (
                                        <option key={status} value={status}>{status}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Teacher Code</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. TEACHER001"
                                    value={filters.teacherCode}
                                    onChange={(e) => handleFilterChange('teacherCode', e.target.value)}
                                />
                            </div>
                            <div className="flex items-end">
                                <button
                                    onClick={() => setFilters({ auditTypeCode: '', status: '', teacherCode: '', limit: '50' })}
                                    className="btn btn-secondary w-full"
                                >
                                    Clear Filters
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Cases Table */}
            <div className="card">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="p-8 text-center">
                            <RefreshCw className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-2" />
                            <p className="text-gray-500">Loading cases...</p>
                        </div>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Teacher</th>
                                    <th>Class</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Auditor</th>
                                    <th>Score</th>
                                    <th>Comments</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {casesData?.data?.map((c: any) => (
                                    <tr key={c.id}>
                                        <td>
                                            <div>
                                                <p className="font-medium text-gray-900">{c.teacherUsi?.fullname}</p>
                                                <p className="text-xs text-gray-500">{c.teacherUsi?.code}</p>
                                            </div>
                                        </td>
                                        <td>
                                            <div>
                                                <p className="text-sm">{c.myulc?.clag?.code}</p>
                                                <p className="text-xs text-gray-500">
                                                    {c.myulc?.clag?.subject} - G{c.myulc?.clag?.grade}
                                                </p>
                                            </div>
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
                                            {c.assignments?.[0]?.auditorUsi ? (
                                                <div>
                                                    <p className="text-sm">{c.assignments[0].auditorUsi.fullname}</p>
                                                    <p className="text-xs text-gray-500">{c.assignments[0].status}</p>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">Unassigned</span>
                                            )}
                                        </td>
                                        <td>
                                            {c.scoreSheets?.[0] ? (
                                                <div className="flex items-center">
                                                    <Star className="w-4 h-4 text-yellow-500 mr-1" />
                                                    <span className="font-medium">{c.scoreSheets[0].totalScore?.toFixed(2)}</span>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className="text-sm text-gray-600">
                                                {c._count?.timestampComments || 0}
                                            </span>
                                        </td>
                                        <td className="text-gray-500 text-sm">
                                            {new Date(c.createdAt).toLocaleDateString('vi-VN')}
                                        </td>
                                        <td>
                                            <Link
                                                href={`/audit-cases/${c.id}`}
                                                className="btn btn-secondary py-1 px-2 text-xs"
                                            >
                                                <Eye className="w-3 h-3 mr-1" />
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {(!casesData?.data || casesData.data.length === 0) && (
                                    <tr>
                                        <td colSpan={9} className="text-center py-12">
                                            <div className="text-gray-400">
                                                <Filter className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                <p className="text-lg font-medium">No audit cases found</p>
                                                <p className="text-sm">Try adjusting your filters or run a selection</p>
                                            </div>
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
