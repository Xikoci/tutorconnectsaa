import React, { useState, useEffect } from 'react';
import { Teacher } from '../types.ts';
import {
  X,
  Calendar,
  Clock,
  Loader2,
  CheckCircle,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Trophy,
  BookOpen,
  User as UserIcon,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { processEscrowCheckout, CheckoutReceipt } from '../services/payfastService.ts';

interface PaymentModalProps {
  isOpen: boolean;
  teacher: Teacher | null;
  onClose: () => void;
  onConfirmBooking: (details: {
    date: string;
    time: string;
    subject: string;
    duration: number;
    method: string;
    reference: string;
  }) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, teacher, onClose, onConfirmBooking }) => {
  const [step, setStep] = useState(1);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'payfast' | 'ozow' | 'card' | ''>('');
  const [receipt, setReceipt] = useState<CheckoutReceipt | null>(null);

  useEffect(() => {
    if (isOpen && teacher) {
      setStep(1);
      setDate('');
      setTime('');
      setSubject(teacher.subjects[0] || 'General Tutoring');
      setDuration(1);
      setPaymentMethod('');
      setReceipt(null);
    }
  }, [isOpen, teacher]);

  if (!isOpen || !teacher) return null;

  const tutorFee = Math.round(teacher.hourlyRate * duration);
  const platformFee = Math.round(tutorFee * 0.15);
  const total = tutorFee + platformFee;

  const handlePayment = async () => {
    if (!paymentMethod) return;
    setStep(3);
    const checkoutReceipt = await processEscrowCheckout({
      bookingId: `b-${Date.now()}`,
      teacherName: teacher.name,
      subject,
      amountZar: total,
      method: paymentMethod,
    });
    setReceipt(checkoutReceipt);
    setStep(4);
  };

  const handleFinish = () => {
    onConfirmBooking({
      date,
      time,
      subject,
      duration,
      method: paymentMethod || 'payfast',
      reference: receipt?.reference || `PF-${Date.now()}`,
    });
  };

  const timeSlots = [
    { time: '08:00', cat: 'morning' },
    { time: '09:00', cat: 'morning' },
    { time: '10:00', cat: 'morning' },
    { time: '11:00', cat: 'morning' },
    { time: '12:00', cat: 'afternoon' },
    { time: '13:00', cat: 'afternoon' },
    { time: '14:00', cat: 'afternoon' },
    { time: '15:00', cat: 'afternoon' },
    { time: '16:00', cat: 'afternoon' },
    { time: '17:00', cat: 'afternoon' },
    { time: '18:00', cat: 'evening' },
    { time: '19:00', cat: 'evening' },
  ];

  const getAvailableSlots = () => {
    if (!date) return [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const selectedDay = dayNames[new Date(`${date}T12:00:00`).getDay()];
    return teacher.availability[selectedDay] || [];
  };

  const availableSlots = getAvailableSlots();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in transition-colors border border-slate-200 dark:border-slate-700 max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white">
            {step === 1
              ? 'Book a Lesson'
              : step === 2
              ? 'Escrow Checkout'
              : step === 3
              ? 'Securing Escrow Payment'
              : 'Booking Confirmed'}
          </h3>
          {step !== 3 && step !== 4 && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition">
              <X size={20} />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={teacher.avatar}
                  alt={teacher.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-teal-100 dark:border-teal-900"
                />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{teacher.name}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">R{teacher.hourlyRate}/hr</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] mb-1.5">
                    Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {teacher.subjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] mb-1.5">
                    Duration
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value={1}>60 mins</option>
                    <option value={1.5}>90 mins</option>
                    <option value={2}>120 mins</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] mb-1.5">
                  1. Select Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    className="w-full pl-4 pr-10 py-3 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                    value={date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setTime('');
                    }}
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                </div>
              </div>

              {date && (
                <div className="animate-fade-in">
                  <label className="block font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] mb-2">
                    2. Pick an Available Time Slot
                  </label>
                  {availableSlots.length > 0 ? (
                    <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2">
                      {['morning', 'afternoon', 'evening'].map((category) => {
                        const categorySlots = timeSlots.filter(
                          (s) => s.cat === category && availableSlots.includes(s.time)
                        );
                        if (categorySlots.length === 0) return null;

                        return (
                          <div key={category}>
                            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase mb-2">
                              {category === 'morning' && <Sun size={12} />}
                              {category === 'afternoon' && <Sunset size={12} />}
                              {category === 'evening' && <Moon size={12} />}
                              {category}
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              {categorySlots.map((slot) => (
                                <button
                                  key={slot.time}
                                  type="button"
                                  onClick={() => setTime(slot.time)}
                                  className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                                    time === slot.time
                                      ? 'bg-teal-600 border-teal-600 text-white shadow-lg shadow-teal-600/20 ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-800'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-500'
                                  }`}
                                >
                                  {slot.time}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-6 px-4 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-center text-xs text-slate-500">
                      This tutor has no open slots on that day. Try another weekday.
                    </div>
                  )}
                </div>
              )}

              {!date && (
                <div className="py-10 border-2 border-dashed border-slate-100 dark:border-slate-700 rounded-2xl text-center">
                  <Clock className="mx-auto text-slate-300 dark:text-slate-600 mb-2" size={28} />
                  <p className="text-slate-400 text-xs font-medium">Select a date to view available slots</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!date || !time}
                className="w-full mt-2 py-4 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 text-white font-black rounded-xl transition shadow-lg flex items-center justify-center gap-2"
              >
                Review Booking <ArrowRight size={18} />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-700">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Lesson Summary</h4>
                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Subject & Duration</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {subject} ({Math.round(duration * 60)}m)
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Date & Time</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {new Date(`${date}T12:00:00`).toLocaleDateString('en-ZA')} at {time}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Lesson Rate</span>
                    <span className="font-bold text-slate-900 dark:text-white">R{tutorFee}.00</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Escrow & Platform Fee (15%)</span>
                    <span className="font-bold text-slate-900 dark:text-white">R{platformFee}.00</span>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between text-lg font-black text-teal-600">
                    <span>Total to Pay</span>
                    <span>R{total}.00</span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                <ShieldCheck size={16} className="shrink-0 mt-0.5" />
                <span>Funds are held in escrow and only released to the tutor once your lesson is completed.</span>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-black uppercase tracking-widest text-slate-400">
                  Payment Method
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('payfast')}
                    className={`flex items-center justify-between p-3.5 rounded-xl border-2 transition ${
                      paymentMethod === 'payfast'
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-8 bg-red-600 rounded flex items-center justify-center text-white font-bold text-[10px]">
                        PAYFAST
                      </div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">PayFast Instant EFT</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ozow')}
                    className={`flex items-center justify-between p-3.5 rounded-xl border-2 transition ${
                      paymentMethod === 'ozow'
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-8 bg-orange-500 rounded flex items-center justify-center text-white font-bold text-[10px]">
                        OZOW
                      </div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Ozow Capitec Pay</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex items-center justify-between p-3.5 rounded-xl border-2 transition ${
                      paymentMethod === 'card'
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-8 bg-slate-800 rounded flex items-center justify-center text-white">
                        <CreditCard size={16} />
                      </div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Visa / Mastercard</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handlePayment}
                  disabled={!paymentMethod}
                  className="flex-1 py-3.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-black rounded-xl transition shadow-lg"
                >
                  Pay R{total}.00
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <Loader2 size={48} className="text-teal-600 animate-spin" />
              <h4 className="text-xl font-bold text-slate-900 dark:text-white">Securing Funds in Escrow...</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">Verifying payment reference with gateway</p>
            </div>
          )}

          {step === 4 && (
            <div className="py-2 flex flex-col items-center justify-center text-center animate-scale-in">
              <div className="relative mb-5">
                <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xl shadow-emerald-500/10">
                  <CheckCircle size={48} />
                </div>
                <Sparkles className="absolute -top-2 -right-2 text-amber-500 animate-pulse" size={22} />
              </div>

              <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Lesson Booked!</h4>
              <p className="text-slate-500 dark:text-slate-400 mb-5 text-xs font-mono">
                Ref: {receipt?.reference} • Held in Escrow
              </p>

              <div className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 mb-6 text-left space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white dark:bg-slate-800 rounded-lg flex items-center justify-center shadow-sm">
                    <UserIcon size={16} className="text-teal-600" />
                  </div>
                  <div className="text-sm">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-widest">Tutor</span>
                    <span className="font-bold text-slate-800 dark:text-white">{teacher.name}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white dark:bg-slate-800 rounded-lg flex items-center justify-center shadow-sm">
                    <BookOpen size={16} className="text-teal-600" />
                  </div>
                  <div className="text-sm">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-widest">Subject</span>
                    <span className="font-bold text-slate-800 dark:text-white">{subject}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white dark:bg-slate-800 rounded-lg flex items-center justify-center shadow-sm">
                    <Calendar size={16} className="text-teal-600" />
                  </div>
                  <div className="text-sm">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-widest">Schedule</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {new Date(`${date}T12:00:00`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' })} at{' '}
                      {time}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinish}
                className="w-full py-4 bg-slate-900 dark:bg-slate-700 hover:bg-black text-white font-black rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 group"
              >
                Go to My Dashboard <Trophy size={18} className="text-amber-400 group-hover:rotate-12 transition-transform" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ArrowRight = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);
