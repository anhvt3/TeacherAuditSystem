'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import { Calendar, Video, Play } from 'lucide-react';
import Link from 'next/link';

async function fetchSessions() {
    try {
        const res = await fetch('http://localhost:3001/api/ulc?limit=50');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
}

export default function SessionsPage() {
    const { data: sessions, isLoading } = useQuery({
        queryKey: ['sessions'],
        queryFn: fetchSessions,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
                <p className="text-gray-500">View teaching sessions (ULC)</p>
            </div>

            <div className="card">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Class</th>
                                    <th>Teacher</th>
                                    <th>Date/Time</th>
                                    <th>Platform</th>
                                    <th>Videos</th>
                                    <th>Audit Cases</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {sessions?.map((s: any) => (
                                    <tr key={s.id}>
                                        <td>
                                            <div>
                                                <p className="font-medium">{s.clag?.code}</p>
                                                <p className="text-xs text-gray-500">
                                                    {s.clag?.subject} - G{s.clag?.grade}
                                                </p>
                                            </div>
                                        </td>
                                        <td>
                                            <p className="text-sm">{s.clag?.teacherUsi?.fullname}</p>
                                            <p className="text-xs text-gray-500">{s.clag?.teacherUsi?.code}</p>
                                        </td>
                                        <td className="text-gray-500">
                                            {new Date(s.startAt).toLocaleString('vi-VN')}
                                        </td>
                                        <td>{s.platform}</td>
                                        <td>
                                            <div className="flex items-center">
                                                <Video className="w-4 h-4 mr-1 text-gray-400" />
                                                <span>{s.videos?.length || 0} parts</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge ${s._count?.auditCases > 0 ? 'badge-assigned' : 'badge-new'}`}>
                                                {s._count?.auditCases || 0} cases
                                            </span>
                                        </td>
                                        <td>
                                            <Link
                                                href={`/sessions/${s.id}`}
                                                className="btn btn-secondary py-1 px-2 text-xs"
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
