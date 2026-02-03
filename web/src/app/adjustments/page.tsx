'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import { FileSearch, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';

async function fetchAdjustments() {
    try {
        const res = await fetch('http://localhost:3001/api/adjustments');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

export default function AdjustmentsPage() {
    const { data: adjustments, isLoading } = useQuery({
        queryKey: ['adjustments'],
        queryFn: fetchAdjustments,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Score Adjustments</h1>
                <p className="text-gray-500">Manage score adjustment requests</p>
            </div>

            <div className="card">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Case</th>
                                    <th>Teacher</th>
                                    <th>Requested By</th>
                                    <th>Reason</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {adjustments?.map((adj: any) => (
                                    <tr key={adj.id}>
                                        <td>
                                            <Link
                                                href={`/audit-cases/${adj.auditCaseId}`}
                                                className="text-primary-600 hover:text-primary-700"
                                            >
                                                {adj.auditCase?.auditType?.code}
                                            </Link>
                                        </td>
                                        <td>
                                            <p className="text-sm">{adj.auditCase?.teacherUsi?.fullname}</p>
                                        </td>
                                        <td>{adj.requestedBy?.fullname}</td>
                                        <td className="max-w-xs truncate" title={adj.reason}>
                                            {adj.reason}
                                        </td>
                                        <td>
                                            <span className={`badge ${adj.status === 'DONE' || adj.status === 'APPROVED' ? 'badge-finalized' :
                                                adj.status === 'REJECTED' ? 'badge-terminated' :
                                                    'badge-new'
                                                }`}>
                                                {adj.status}
                                            </span>
                                        </td>
                                        <td className="text-gray-500">
                                            {new Date(adj.createdAt).toLocaleDateString('vi-VN')}
                                        </td>
                                    </tr>
                                ))}
                                {(!adjustments || adjustments.length === 0) && (
                                    <tr>
                                        <td colSpan={6} className="text-center py-8 text-gray-500">
                                            No adjustment requests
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
