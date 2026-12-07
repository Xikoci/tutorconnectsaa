import React, { useState } from 'react';
import { Booking, Teacher, VerificationStatus } from '../types.ts';
import {
  ShieldCheck,
  UserCheck,
  UserX,
  FileText,
  CheckCircle,
  X,
  Award,
  Wallet,
  Users,
  Clock,
} from 'lucide-react';

interface AdminDashboardProps {
  teachers: Teacher[];
  bookings: Booking[];
  onVerify: (teacherId: string, status: VerificationStatus) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ teachers, bookings, onVerify }) => {
  const [filter, setFilter] = useState<VerificationStatus | 'ALL'>(VerificationStatus.PENDING);
  const [inspectingTeacher, setInspectingTeacher] = useState<Teacher | null>(null);

  const filteredTeachers = teachers.filter((t) =>
    filter === 'ALL' ? true : t.verificationStatus === filter
  );

  const pendingCount = teachers.filter((t) => t.verificationStatus === VerificationStatus.PENDING).length;
  const verifiedCount = teachers.filter((t) => t.verificationStatus === VerificationStatus.VERIFIED).length;
  const totalEscrowHeld = bookings
    .filter((b) => b.status === 'upcoming')
    .reduce((sum, b) => sum + b.totalPaid, 0);
  const platformRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.platformFee, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <ShieldCheck className="text-teal-600" size={32} /> Safety & Platform Operations
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Review SACE credentials, verify SA IDs, and monitor escrow bookings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {([VerificationStatus.PENDING, VerificationStatus.VERIFIED, VerificationStatus.REJECTED, 'ALL'] as const).map(
            (f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  filter === f
                    ? 'bg-white dark:bg-slate-700 text-teal-600 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {f}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase mb-2">
            <span>Pending Review</span>
            <Clock size={16} className="text-amber-500" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{pendingCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase mb-2">
            <span>Verified Tutors</span>
            <Users size={16} className="text-emerald-500" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{verifiedCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase mb-2">
            <span>Escrow Held</span>
            <Wallet size={16} className="text-teal-500" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            R{totalEscrowHeld.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase mb-2">
            <span>Platform Fees (15%)</span>
            <ShieldCheck size={16} className="text-indigo-500" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            R{platformRevenue.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 overflow-x-auto shadow-sm">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
              <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-400">Teacher</th>
              <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-400">
                SACE / ID Number
              </th>
              <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-400">Status</th>
              <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredTeachers.length > 0 ? (
              filteredTeachers.map((teacher) => (
                <tr key={teacher.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img src={teacher.avatar} className="w-10 h-10 rounded-full object-cover" alt="" />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{teacher.name}</div>
                        <div className="text-xs text-slate-500">{teacher.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-sm text-slate-600 dark:text-slate-400">
                    <div className="flex flex-col">
                      <span className="font-bold">{teacher.saceNumber || 'Not submitted'}</span>
                      <span className="text-[10px] opacity-70">ID: {teacher.idNumber || 'Not submitted'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        teacher.verificationStatus === VerificationStatus.VERIFIED
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : teacher.verificationStatus === VerificationStatus.REJECTED
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                      }`}
                    >
                      {teacher.verificationStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setInspectingTeacher(teacher)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-teal-50 hover:text-teal-700 text-xs font-bold flex items-center gap-1.5 transition"
                        title="Inspect Credentials"
                      >
                        <FileText size={14} /> Review
                      </button>
                      {teacher.verificationStatus !== VerificationStatus.VERIFIED && (
                        <button
                          onClick={() => onVerify(teacher.id, VerificationStatus.VERIFIED)}
                          className="p-2 text-slate-400 hover:text-emerald-600 transition"
                          title="Approve"
                        >
                          <UserCheck size={18} />
                        </button>
                      )}
                      {teacher.verificationStatus !== VerificationStatus.REJECTED && (
                        <button
                          onClick={() => onVerify(teacher.id, VerificationStatus.REJECTED)}
                          className="p-2 text-slate-400 hover:text-red-600 transition"
                          title="Reject"
                        >
                          <UserX size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center">
                  <div className="max-w-xs mx-auto">
                    <CheckCircle className="mx-auto text-slate-200 dark:text-slate-700 mb-4" size={48} />
                    <p className="text-slate-400 font-medium">No teachers currently match this filter.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {inspectingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 dark:border-slate-700 animate-scale-in">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/40">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck size={20} className="text-teal-600" /> Educator Credential Check
              </h3>
              <button
                onClick={() => setInspectingTeacher(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src={inspectingTeacher.avatar}
                  alt={inspectingTeacher.name}
                  className="w-16 h-16 rounded-2xl object-cover"
                />
                <div>
                  <h4 className="text-lg font-black text-slate-900 dark:text-white">{inspectingTeacher.name}</h4>
                  <p className="text-sm text-slate-500">{inspectingTeacher.email}</p>
                  <p className="text-xs text-teal-600 font-bold mt-0.5">
                    {inspectingTeacher.subjects.join(', ')} • R{inspectingTeacher.hourlyRate}/hr
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">SACE Number</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {inspectingTeacher.saceNumber || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">SA ID Number</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {inspectingTeacher.idNumber || 'Not provided'}
                  </span>
                </div>
              </div>

              <div>
                <h5 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                  <Award size={14} /> Qualifications
                </h5>
                <ul className="space-y-2">
                  {inspectingTeacher.qualifications.map((q, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 rounded-xl"
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    onVerify(inspectingTeacher.id, VerificationStatus.REJECTED);
                    setInspectingTeacher(null);
                  }}
                  className="flex-1 py-3 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 font-bold rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                >
                  Reject
                </button>
                <button
                  onClick={() => {
                    onVerify(inspectingTeacher.id, VerificationStatus.VERIFIED);
                    setInspectingTeacher(null);
                  }}
                  className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl transition shadow-md"
                >
                  Approve Educator
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
