import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  FileText,
  DollarSign,
  Settings,
  Upload,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = () => {
  const { profile } = useAuth();

  const adminLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/students', icon: Users, label: 'Students' },
    { to: '/admin/teachers', icon: GraduationCap, label: 'Teachers' },
    { to: '/admin/classes', icon: BookOpen, label: 'Classes' },
    { to: '/admin/fees', icon: DollarSign, label: 'Fee Management' },
  ];

  const teacherLinks = [
    { to: '/teacher', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/teacher/attendance', icon: ClipboardCheck, label: 'Attendance' },
    { to: '/teacher/marks', icon: BarChart3, label: 'Enter Marks' },
    { to: '/teacher/documents', icon: Upload, label: 'Documents' },
  ];

  const studentLinks = [
    { to: '/student', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/student/attendance', icon: ClipboardCheck, label: 'My Attendance' },
    { to: '/student/results', icon: BarChart3, label: 'My Results' },
    { to: '/student/fees', icon: DollarSign, label: 'Fee Status' },
    { to: '/student/documents', icon: FileText, label: 'Documents' },
  ];

  const links =
    profile?.role === 'ADMIN'
      ? adminLinks
      : profile?.role === 'TEACHER'
      ? teacherLinks
      : studentLinks;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen sticky top-0">
      <div className="p-6">
        <div className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/admin' || link.to === '/teacher' || link.to === '/student'}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50'
                }`
              }
            >
              <link.icon className="w-5 h-5" />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;