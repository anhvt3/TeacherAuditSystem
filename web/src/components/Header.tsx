'use client';

import { useSearchParams } from 'next/navigation';
import { Bell, Search, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

async function fetchCurrentUser(userCode: string) {
    if (!userCode) return null;
    const res = await fetch(`/api/me?userCode=${userCode}`);
    if (!res.ok) return null;
    return res.json();
}

export function Header() {
    const searchParams = useSearchParams();
    const userCode = searchParams.get('userCode') || 'ADMIN001';

    const { data: user } = useQuery({
        queryKey: ['current-user', userCode],
        queryFn: () => fetchCurrentUser(userCode),
    });

    return (
        <header className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
                {/* Search */}
                <div className="relative w-96">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search cases, teachers..."
                        className="form-input pl-10 w-full"
                    />
                </div>

                {/* Right side */}
                <div className="flex items-center space-x-4">
                    {/* Notifications */}
                    <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                        <Bell className="w-5 h-5" />
                        <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                    </button>

                    {/* User */}
                    <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
                        <div className="text-right">
                            <p className="text-sm font-medium text-gray-900">
                                {user?.fullname || 'Loading...'}
                            </p>
                            <p className="text-xs text-gray-500">
                                {user?.roles?.[0]?.name || userCode}
                            </p>
                        </div>
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Mock user hint */}
            <div className="mt-2 text-xs text-gray-400">
                💡 Mock user via URL: <code className="bg-gray-100 px-1 rounded">?userCode=AUDITOR001</code>
            </div>
        </header>
    );
}
