'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
    PlayCircle,
    CheckCircle,
    AlertCircle,
    Users,
    RefreshCw,
    ArrowRight,
    Filter
} from 'lucide-react';

async function fetchAuditTypes() {
    try {
        const res = await fetch('http://localhost:3001/api/audit-types');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

async function fetchSelectionRuns() {
    try {
        const res = await fetch('http://localhost:3001/api/selection-runs?limit=10');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

export default function SelectionPage() {
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const userCode = searchParams.get('userCode') || 'OPS001';

    const [selectedType, setSelectedType] = useState('');
    const [hotcaseTeachers, setHotcaseTeachers] = useState('');
    const [lastResult, setLastResult] = useState<any>(null);

    const { data: auditTypes } = useQuery({
        queryKey: ['audit-types'],
        queryFn: fetchAuditTypes,
    });

    const { data: recentRuns, refetch: refetchRuns } = useQuery({
        queryKey: ['selection-runs'],
        queryFn: fetchSelectionRuns,
    });

    const runSelectionMutation = useMutation({
        mutationFn: async () => {
            const body: any = { auditTypeCode: selectedType };

            if (selectedType === 'HOTCASE' && hotcaseTeachers.trim()) {
                body.hotcaseTeachers = hotcaseTeachers.split(',').map(s => s.trim());
            }

            const res = await fetch(`/api/selection-runs?userCode=${userCode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (!res.ok) throw new Error('Failed to run selection');
            return res.json();
        },
        onSuccess: (data) => {
            setLastResult(data);
            queryClient.invalidateQueries({ queryKey: ['selection-runs'] });
            queryClient.invalidateQueries({ queryKey: ['audit-cases'] });
        },
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Run Selection</h1>
                <p className="text-gray-500">Generate audit candidates and cases based on selection rules</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Selection Form */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="font-semibold flex items-center">
                            <PlayCircle className="w-5 h-5 mr-2 text-primary-500" />
                            New Selection Run
                        </h2>
                    </div>
                    <div className="card-body space-y-4">
                        <div>
                            <label className="form-label">Audit Type</label>
                            <div className="grid grid-cols-2 gap-3">
                                {auditTypes?.map((type: any) => (
                                    <button
                                        key={type.id}
                                        onClick={() => setSelectedType(type.code)}
                                        className={`
                      p-4 rounded-lg border-2 text-left transition-all
                      ${selectedType === type.code
                                                ? 'border-primary-500 bg-primary-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                            }
                    `}
                                    >
                                        <p className="font-medium">{type.code}</p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Sample: {(type.policy?.sampleRate * 100).toFixed(0)}%
                                        </p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {selectedType === 'HOTCASE' && (
                            <div>
                                <label className="form-label">Teacher Codes (comma-separated)</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="TEACHER001, TEACHER002"
                                    value={hotcaseTeachers}
                                    onChange={(e) => setHotcaseTeachers(e.target.value)}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Leave empty to use random teachers for demo
                                </p>
                            </div>
                        )}

                        {/* Type descriptions */}
                        {selectedType && (
                            <div className="bg-gray-50 rounded-lg p-4 text-sm">
                                {selectedType === 'ONBOARD' && (
                                    <div>
                                        <p className="font-medium text-gray-900">Onboard Selection</p>
                                        <ul className="mt-2 text-gray-600 space-y-1">
                                            <li>• Selects teachers onboarded within last 7 days</li>
                                            <li>• Requires sessions with available videos</li>
                                            <li>• Sample rate: 100%</li>
                                            <li>• Dedupe: Skip if already has ONBOARD case in 30 days</li>
                                        </ul>
                                    </div>
                                )}
                                {selectedType === 'HOTCASE' && (
                                    <div>
                                        <p className="font-medium text-gray-900">Hotcase Selection</p>
                                        <ul className="mt-2 text-gray-600 space-y-1">
                                            <li>• Triggered by specific teacher list</li>
                                            <li>• High priority cases</li>
                                            <li>• Sample rate: 100%</li>
                                            <li>• No feedback allowed</li>
                                        </ul>
                                    </div>
                                )}
                                {selectedType === 'WEEKLY' && (
                                    <div>
                                        <p className="font-medium text-gray-900">Weekly Selection</p>
                                        <ul className="mt-2 text-gray-600 space-y-1">
                                            <li>• Selects from sessions in past 7 days</li>
                                            <li>• Random sampling by cohort (product/grade)</li>
                                            <li>• Sample rate: 10%</li>
                                            <li>• Dedupe: Skip if teacher has WEEKLY case in 30 days</li>
                                        </ul>
                                    </div>
                                )}
                                {selectedType === 'ABBA' && (
                                    <div>
                                        <p className="font-medium text-gray-900">ABBA Selection</p>
                                        <ul className="mt-2 text-gray-600 space-y-1">
                                            <li>• Monthly run</li>
                                            <li>• Max 1 case per teacher per month</li>
                                            <li>• Exclude teachers audited last month</li>
                                            <li>• Supports Z-score mode</li>
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}

                        <button
                            onClick={() => runSelectionMutation.mutate()}
                            disabled={!selectedType || runSelectionMutation.isPending}
                            className="btn btn-primary w-full"
                        >
                            {runSelectionMutation.isPending ? (
                                <>
                                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                    Running Selection...
                                </>
                            ) : (
                                <>
                                    <PlayCircle className="w-4 h-4 mr-2" />
                                    Run Selection
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Result */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="font-semibold flex items-center">
                            <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
                            Selection Result
                        </h2>
                    </div>
                    <div className="card-body">
                        {lastResult ? (
                            <div className="space-y-4">
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                    <p className="font-medium text-green-800">Selection Complete!</p>
                                    <p className="text-sm text-green-600 mt-1">
                                        Run ID: {lastResult.id?.slice(0, 8)}...
                                    </p>
                                </div>

                                {lastResult.summary && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <p className="text-sm text-gray-500">Total Candidates</p>
                                            <p className="text-2xl font-bold">{lastResult.summary.totalCandidates}</p>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <p className="text-sm text-gray-500">Eligible</p>
                                            <p className="text-2xl font-bold text-green-600">{lastResult.summary.eligible}</p>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <p className="text-sm text-gray-500">Selected</p>
                                            <p className="text-2xl font-bold text-primary-600">{lastResult.summary.selected}</p>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <p className="text-sm text-gray-500">Cases Created</p>
                                            <p className="text-2xl font-bold text-emerald-600">{lastResult.summary.casesCreated}</p>
                                        </div>
                                    </div>
                                )}

                                {lastResult.summary?.ineligible > 0 && (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                        <div className="flex items-center">
                                            <AlertCircle className="w-4 h-4 text-yellow-600 mr-2" />
                                            <p className="text-sm text-yellow-800">
                                                {lastResult.summary.ineligible} candidates were ineligible
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Candidates list */}
                                {lastResult.candidates?.length > 0 && (
                                    <div>
                                        <p className="text-sm font-medium text-gray-700 mb-2">Candidates</p>
                                        <div className="max-h-48 overflow-y-auto space-y-2">
                                            {lastResult.candidates.map((c: any) => (
                                                <div key={c.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                                    <div>
                                                        <p className="text-sm font-medium">{c.teacherUsi?.fullname}</p>
                                                        <p className="text-xs text-gray-500">{c.teacherUsi?.code}</p>
                                                    </div>
                                                    <span className={`badge ${c.eligibilityStatus === 'SELECTED' ? 'badge-finalized' :
                                                        c.eligibilityStatus === 'SKIPPED' ? 'badge-assigned' :
                                                            'badge-terminated'
                                                        }`}>
                                                        {c.eligibilityStatus}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <Link href="/audit-cases" className="btn btn-secondary w-full">
                                    View All Cases
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </Link>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-400">
                                <Filter className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>Select an audit type and run selection</p>
                                <p className="text-sm">Results will appear here</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Runs */}
            <div className="card">
                <div className="card-header flex items-center justify-between">
                    <h2 className="font-semibold">Recent Selection Runs</h2>
                    <button onClick={() => refetchRuns()} className="text-sm text-primary-600 hover:text-primary-700">
                        Refresh
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Candidates</th>
                                <th>Cases Created</th>
                                <th>Run At</th>
                                <th>Created By</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {recentRuns?.map((run: any) => (
                                <tr key={run.id}>
                                    <td className="font-medium">{run.auditType?.code}</td>
                                    <td>
                                        <span className={`badge ${run.status === 'DONE' ? 'badge-finalized' : run.status === 'FAILED' ? 'badge-terminated' : 'badge-new'}`}>
                                            {run.status}
                                        </span>
                                    </td>
                                    <td>{run._count?.candidates || 0}</td>
                                    <td>{run._count?.auditCases || 0}</td>
                                    <td className="text-gray-500">{new Date(run.runAt).toLocaleString('vi-VN')}</td>
                                    <td>{run.createdBy?.fullname || '-'}</td>
                                </tr>
                            ))}
                            {(!recentRuns || recentRuns.length === 0) && (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-gray-500">
                                        No selection runs yet
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
