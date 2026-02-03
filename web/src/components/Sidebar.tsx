'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    ClipboardCheck,
    PlayCircle,
    Users,
    Calendar,
    Settings,
    FileSearch
} from 'lucide-react';
import clsx from 'clsx';

const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Audit Cases', href: '/audit-cases', icon: ClipboardCheck },
    { name: 'Run Selection', href: '/selection', icon: PlayCircle },
    { name: 'Teachers', href: '/teachers', icon: Users },
    { name: 'Sessions', href: '/sessions', icon: Calendar },
    { name: 'Adjustments', href: '/adjustments', icon: FileSearch },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-64 bg-gray-900 text-white flex flex-col">
            {/* Logo */}
            <div className="p-6 border-b border-gray-800">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center">
                        <ClipboardCheck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold">Teacher Audit</h1>
                        <p className="text-xs text-gray-400">Management System</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-6 space-y-1">
                {navigation.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href !== '/' && pathname.startsWith(item.href));

                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={clsx(
                                'flex items-center px-4 py-3 rounded-lg transition-all duration-200',
                                isActive
                                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                            )}
                        >
                            <item.icon className={clsx(
                                'w-5 h-5 mr-3',
                                isActive ? 'text-white' : 'text-gray-400'
                            )} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-gray-800">
                <div className="bg-gray-800 rounded-lg p-4">
                    <p className="text-sm text-gray-400">API Server</p>
                    <p className="text-sm font-mono text-emerald-400">localhost:3001</p>
                </div>
            </div>
        </aside>
    );
}
