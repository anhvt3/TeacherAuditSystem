'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import { Users, Calendar, Star } from 'lucide-react';
import Link from 'next/link';

async function fetchTeachers() {
    try {
        const res = await fetch('http://localhost:3001/api/teachers');
        if (!res.ok) return [];
        return res.json();
    } catch (e) {
        return [];
    }
}

export default function TeachersPage() {
    const { data: teachers, isLoading } = useQuery({
        queryKey: ['teachers'],
        queryFn: fetchTeachers,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Teachers</h1>
                <p className="text-gray-500">Manage teacher profiles</p>
            </div>

            <div className="card">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Teacher</th>
                                    <th>Code</th>
                                    <th>Team</th>
                                    <th>Level</th>
                                    <th>Onboarding Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {teachers?.map((t: any) => (
                                    <tr key={t.id}>
                                        <td>
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                                                    <Users className="w-5 h-5 text-primary-600" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{t.fullname}</p>
                                                    <p className="text-xs text-gray-500">{t.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="font-mono">{t.code}</td>
                                        <td>{t.teacherProfile?.team || '-'}</td>
                                        <td>
                                            <span className={`badge ${t.teacherProfile?.level === 'Expert' ? 'badge-finalized' :
                                                t.teacherProfile?.level === 'Senior' ? 'badge-scored' :
                                                    'badge-new'
                                                }`}>
                                                {t.teacherProfile?.level || 'N/A'}
                                            </span>
                                        </td>
                                        <td className="text-gray-500">
                                            {t.teacherProfile?.onboardingDate
                                                ? new Date(t.teacherProfile.onboardingDate).toLocaleDateString('vi-VN')
                                                : '-'
                                            }
                                        </td>
                                        <td>
                                            <span className={`badge ${t.teacherProfile?.activeStatus ? 'badge-finalized' : 'badge-terminated'}`}>
                                                {t.teacherProfile?.activeStatus ? 'Active' : 'Inactive'}
                                            </span>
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
