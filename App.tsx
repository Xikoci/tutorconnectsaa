import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Home } from './views/Home.tsx';
import { FindTutors } from './views/FindTutors.tsx';
import { TeacherDashboard } from './views/TeacherDashboard.tsx';
import { StudentDashboard } from './views/StudentDashboard.tsx';
import { Classroom } from './views/Classroom.tsx';
import { TeacherProfile } from './views/TeacherProfile.tsx';
import { AdminDashboard } from './views/AdminDashboard.tsx';
import { PaymentModal } from './components/PaymentModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { User, UserRole, Booking, Teacher, Review, VerificationStatus } from './types.ts';
import { MOCK_TEACHERS, MOCK_BOOKINGS } from './mockData.ts';
import { CheckCircle, X, ShieldCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from './services/supabaseClient.ts';

const TEACHERS_STORAGE_KEY = 'tutorconnect_teachers_v1';
const BOOKINGS_STORAGE_KEY = 'tutorconnect_bookings_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState('home');
  const [user, setUser] = useState<User | null>(null);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'signup'>('login');
  const [searchInitialSubject, setSearchInitialSubject] = useState('All');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => loadStored(TEACHERS_STORAGE_KEY, MOCK_TEACHERS));
  const [bookings, setBookings] = useState<Booking[]>(() => loadStored(BOOKINGS_STORAGE_KEY, MOCK_BOOKINGS));
  const [selectedTeacherForBooking, setSelectedTeacherForBooking] = useState<Teacher | null>(null);
  const [selectedTeacherIdForProfile, setSelectedTeacherIdForProfile] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(teachers));
    } catch {
      // ignore storage quota errors
    }
  }, [teachers]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // ignore storage quota errors
    }
  }, [bookings]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const metadata = session.user.user_metadata;
        setUser({
          id: session.user.id,
          name: metadata.full_name || 'User',
          email: session.user.email || '',
          role: metadata.role || UserRole.STUDENT,
          avatar:
            metadata.avatar_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(metadata.full_name || 'User')}`,
          balance: 0,
        });
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const metadata = session.user.user_metadata;
        setUser({
          id: session.user.id,
          name: metadata.full_name || 'User',
          email: session.user.email || '',
          role: metadata.role || UserRole.STUDENT,
          avatar:
            metadata.avatar_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(metadata.full_name || 'User')}`,
          balance: 0,
        });
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const openAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalInitialMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser: User) => {
    if (authenticatedUser.role === UserRole.TEACHER) {
      const existingTeacher = teachers.find(
        (t) => t.id === authenticatedUser.id || t.email.toLowerCase() === authenticatedUser.email.toLowerCase()
      );
      if (existingTeacher) {
        setUser(existingTeacher);
      } else {
        const newTeacher: Teacher = {
          ...(authenticatedUser as Teacher),
          role: UserRole.TEACHER,
          subjects: ['Mathematics'],
          grades: ['Grade 10', 'Grade 11', 'Matric (Grade 12)'],
          hourlyRate: 220,
          bio: 'Passionate South African educator offering CAPS & IEB extra lessons.',
          rating: 5.0,
          reviewsCount: 0,
          isOnline: true,
          verified: false,
          verificationStatus: VerificationStatus.NOT_STARTED,
          qualifications: ['SACE Registered Educator'],
          reviews: [],
          availability: {
            Monday: ['14:00', '15:00', '16:00'],
            Wednesday: ['14:00', '15:00'],
            Friday: ['14:00', '15:00'],
          },
        };
        setTeachers((prev) => [newTeacher, ...prev]);
        setUser(newTeacher);
      }
      setIsAuthModalOpen(false);
      setView('teacher-dashboard');
      return;
    }

    setUser(authenticatedUser);
    setIsAuthModalOpen(false);

    if (authenticatedUser.role === UserRole.ADMIN) {
      setView('admin-dashboard');
    } else if (!selectedTeacherForBooking) {
      setView('student-dashboard');
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setView('home');
    setNotification({ message: 'You have been logged out safely.', type: 'success' });
  };

  const handleFindTutors = (subject?: string) => {
    setSearchInitialSubject(subject || 'All');
    setView('search');
  };

  const handleBookTeacher = (teacher: Teacher) => {
    if (!user) {
      setSelectedTeacherForBooking(teacher);
      openAuthModal('login');
      return;
    }
    setSelectedTeacherForBooking(teacher);
    setIsPaymentModalOpen(true);
  };

  const handleViewProfile = (teacher: Teacher) => {
    setSelectedTeacherIdForProfile(teacher.id);
    setView('teacher-profile');
  };

  const handleUpdateTutorStatus = (
    teacherId: string,
    status: VerificationStatus,
    details?: { saceNumber: string; idNumber: string }
  ) => {
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id === teacherId) {
          return {
            ...t,
            verificationStatus: status,
            verified: status === VerificationStatus.VERIFIED,
            saceNumber: details?.saceNumber ?? t.saceNumber,
            idNumber: details?.idNumber ?? t.idNumber,
          };
        }
        return t;
      })
    );

    if (user?.id === teacherId) {
      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          verificationStatus: status,
          verified: status === VerificationStatus.VERIFIED,
          saceNumber: details?.saceNumber ?? (prev as Teacher).saceNumber,
          idNumber: details?.idNumber ?? (prev as Teacher).idNumber,
        } as Teacher;
      });
    }

    setNotification({
      message:
        status === VerificationStatus.PENDING
          ? 'KYC credentials submitted for admin review.'
          : `Teacher status updated to ${status}.`,
      type: 'success',
    });
  };

  const handleSaveAvailability = (teacherId: string, availability: { [day: string]: string[] }) => {
    setTeachers((prev) => prev.map((t) => (t.id === teacherId ? { ...t, availability } : t)));
    if (user?.id === teacherId) {
      setUser((prev) => (prev ? ({ ...prev, availability } as Teacher) : null));
    }
    setNotification({ message: 'Weekly teaching schedule saved.', type: 'success' });
  };

  const handleRequestPayout = (teacherId: string, amount: number) => {
    if (amount <= 0) return;
    setTeachers((prev) => prev.map((t) => (t.id === teacherId ? { ...t, balance: 0 } : t)));
    if (user?.id === teacherId) {
      setUser((prev) => (prev ? { ...prev, balance: 0 } : null));
    }
    setNotification({
      message: `EFT payout of R${amount.toLocaleString()} initiated to your bank account.`,
      type: 'success',
    });
  };

  const handleCompleteLesson = (bookingId: string) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking || booking.status === 'completed') return;

    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: 'completed' } : b)));
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id !== booking.teacherId) return t;
        const newPending = Math.max(0, (t.pendingBalance || 0) - booking.tutorFee);
        return {
          ...t,
          pendingBalance: newPending,
          balance: (t.balance || 0) + booking.tutorFee,
        };
      })
    );
    if (user?.id === booking.teacherId) {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              pendingBalance: Math.max(0, (prev.pendingBalance || 0) - booking.tutorFee),
              balance: (prev.balance || 0) + booking.tutorFee,
            }
          : null
      );
    }
    setNotification({
      message: `Lesson marked complete! R${booking.tutorFee} released from escrow.`,
      type: 'success',
    });
  };

  const handleJoinClass = (bookingId: string) => {
    setActiveBookingId(bookingId);
    setView('classroom');
  };

  const handleConfirmBooking = (details: {
    date: string;
    time: string;
    subject: string;
    duration: number;
    method: string;
    reference: string;
  }) => {
    if (!selectedTeacherForBooking || !user) return;
    const tutorFee = Math.round(selectedTeacherForBooking.hourlyRate * details.duration);
    const platformFee = Math.round(tutorFee * 0.15);
    const newBooking: Booking = {
      id: `b-${Date.now()}`,
      teacherId: selectedTeacherForBooking.id,
      studentId: user.id,
      teacherName: selectedTeacherForBooking.name,
      studentName: user.name,
      subject: details.subject,
      date: new Date(`${details.date}T12:00:00`).toISOString(),
      time: details.time,
      duration: details.duration,
      tutorFee,
      platformFee,
      totalPaid: tutorFee + platformFee,
      status: 'upcoming',
      meetLink: `room-${details.reference}`,
      paymentMethod: details.method,
    };

    setBookings((prev) => [newBooking, ...prev]);
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === selectedTeacherForBooking.id
          ? { ...t, pendingBalance: (t.pendingBalance || 0) + tutorFee }
          : t
      )
    );
    setIsPaymentModalOpen(false);
    setSelectedTeacherForBooking(null);
    setNotification({
      message: `Lesson booked with ${selectedTeacherForBooking.name} (${details.reference}).`,
      type: 'success',
    });
    if (user.role === UserRole.STUDENT) {
      setView('student-dashboard');
    }
  };

  const handleAddReview = (teacherId: string, rating: number, comment: string) => {
    const newReview: Review = {
      id: `r-${Date.now()}`,
      studentName: user?.name || 'Student',
      rating,
      comment,
      date: new Date().toISOString().split('T')[0],
    };

    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id !== teacherId) return t;
        const updatedReviews = [newReview, ...t.reviews];
        const totalCount = t.reviewsCount + 1;
        const updatedRating = Number(((t.rating * t.reviewsCount + rating) / totalCount).toFixed(1));
        return {
          ...t,
          reviews: updatedReviews,
          reviewsCount: totalCount,
          rating: updatedRating,
        };
      })
    );

    setNotification({ message: 'Thank you! Your review has been posted.', type: 'success' });
  };

  const activeBooking = bookings.find((b) => b.id === activeBookingId) || null;

  const renderView = () => {
    switch (view) {
      case 'home':
        return <Home onFindTutors={handleFindTutors} onJoinAsTeacher={() => openAuthModal('signup')} />;
      case 'search':
        return (
          <FindTutors
            teachers={teachers}
            initialSubject={searchInitialSubject}
            onBookTeacher={handleBookTeacher}
            onViewProfile={handleViewProfile}
          />
        );
      case 'teacher-profile': {
        const profileTeacher = teachers.find((t) => t.id === selectedTeacherIdForProfile);
        return profileTeacher ? (
          <TeacherProfile
            teacher={profileTeacher}
            onBook={() => handleBookTeacher(profileTeacher)}
            onBack={() => setView('search')}
            onAddReview={(rating, comment) => handleAddReview(profileTeacher.id, rating, comment)}
          />
        ) : null;
      }
      case 'teacher-dashboard':
        return user?.role === UserRole.TEACHER ? (
          <TeacherDashboard
            user={user}
            bookings={bookings}
            onJoinClass={handleJoinClass}
            onUpdateTutorStatus={(status, details) => handleUpdateTutorStatus(user.id, status, details)}
            onSaveAvailability={(availability) => handleSaveAvailability(user.id, availability)}
            onRequestPayout={(amount) => handleRequestPayout(user.id, amount)}
            onCompleteLesson={handleCompleteLesson}
          />
        ) : null;
      case 'student-dashboard':
        return user?.role === UserRole.STUDENT ? (
          <StudentDashboard
            user={user}
            bookings={bookings}
            onJoinClass={handleJoinClass}
            onBrowseTutors={() => handleFindTutors()}
          />
        ) : null;
      case 'admin-dashboard':
        return user?.role === UserRole.ADMIN ? (
          <AdminDashboard teachers={teachers} bookings={bookings} onVerify={handleUpdateTutorStatus} />
        ) : null;
      case 'classroom':
        return (
          <Classroom
            user={user}
            booking={activeBooking}
            onLeave={() => setView(user?.role === UserRole.TEACHER ? 'teacher-dashboard' : 'student-dashboard')}
          />
        );
      default:
        return <Home onFindTutors={handleFindTutors} onJoinAsTeacher={() => openAuthModal('signup')} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {view !== 'classroom' && (
        <Navbar
          user={user}
          onNavigate={(target) => {
            if (target === 'search') setSearchInitialSubject('All');
            setView(target);
          }}
          onLogout={handleLogout}
          onLoginClick={() => openAuthModal('login')}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      {notification && (
        <div className="fixed top-20 right-4 z-[100] max-w-sm w-full animate-slide-up">
          <div
            className={`p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-3 border ${
              notification.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-900/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-900/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              {notification.type === 'success' ? <CheckCircle size={20} /> : <X size={20} />}
              <p className="text-sm font-bold leading-tight">{notification.message}</p>
            </div>
            <button onClick={() => setNotification(null)} className="p-1 hover:bg-black/5 rounded-lg transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <main>{renderView()}</main>

      <PaymentModal
        isOpen={isPaymentModalOpen}
        teacher={selectedTeacherForBooking}
        onClose={() => setIsPaymentModalOpen(false)}
        onConfirmBooking={handleConfirmBooking}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        initialMode={authModalInitialMode}
      />

      {user?.role === UserRole.ADMIN && view !== 'admin-dashboard' && (
        <button
          onClick={() => setView('admin-dashboard')}
          className="fixed bottom-6 right-6 bg-teal-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-2 hover:scale-105 transition-transform z-40"
        >
          <ShieldCheck size={20} />
          <span className="font-bold text-sm">Review Queue</span>
        </button>
      )}
    </div>
  );
}