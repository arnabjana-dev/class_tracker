'use client';

import React, { useState, useEffect } from 'react';
import { format, getDay } from 'date-fns';
import { ClassEntry, Schedule } from '@/types/class.types';
import ScheduleEditor from '@/components/ScheduleEditor';
import { format12Hour } from '@/utils/date.util';


// Default schedule for demo
const DEFAULT_SCHEDULE: Schedule = [];


// Helper: Get today's schedule sorted by time
const getTodaySchedule = (schedule: Schedule): ClassEntry[] => {
  const today = getDay(new Date()); // getDay returns 0-6
  return schedule
    .filter((cls) => cls.dayOfWeek === today)
    .sort((a, b) => a.time.localeCompare(b.time));
};

// Helper: Check if a class is currently ongoing
const isClassOngoing = (classTime: string, duration: number): boolean => {
  const now = new Date();
  const [hours, minutes] = classTime.split(':').map(Number);
  const start = new Date();
  start.setHours(hours, minutes, 0, 0);
  const end = new Date(start.getTime() + duration * 60000);
  return now >= start && now <= end;
};

// Helper: Get next class from schedule
const getNextClass = (schedule: ClassEntry[]): ClassEntry | null => {
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();

  const futureClasses = schedule
    .map((cls) => {
      const [hours, minutes] = cls.time.split(':').map(Number);
      const classStartMinutes = hours * 60 + minutes;
      return { cls, classStartMinutes };
    })
    .filter(({ classStartMinutes }) => classStartMinutes > currentTime)
    .sort((a, b) => a.classStartMinutes - b.classStartMinutes);

  return futureClasses.length > 0 ? futureClasses[0].cls : null;
};

// Main Dashboard Component
export default function Home() {
  const [schedule, setSchedule] = useState<Schedule>([]);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('SW registered:', reg))
        .catch(err => console.log('SW registration failed:', err));
    }
  }, []);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('teacher_schedule');
    if (stored) {
      try {
        setSchedule(JSON.parse(stored));
      } catch (e) {
        setSchedule(DEFAULT_SCHEDULE);
      }
    } else {
      setSchedule(DEFAULT_SCHEDULE);
    }
  }, []);

  // Save to localStorage whenever schedule changes
  useEffect(() => {
    if (schedule.length > 0) {
      localStorage.setItem('teacher_schedule', JSON.stringify(schedule));
    }
  }, [schedule]);

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const todaySchedule = getTodaySchedule(schedule);
  const nextClass = getNextClass(todaySchedule);
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const formattedTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

  // Calculate ongoing class
  const ongoingClass = todaySchedule.find(cls => isClassOngoing(cls.time, cls.duration));

  const handleResetToDefault = () => {
    if (confirm('Reset to default schedule? This will erase your current schedule.')) {
      setSchedule(DEFAULT_SCHEDULE);
    }
  };

  return (
    <main className="min-h-screen bg-linear-to-br from-blue-50 via-yellow-100 to-indigo-200 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">📚 Lecture Reminder</h1>
            <p className="text-gray-600">Never forget your classes</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleResetToDefault}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
            >
              Reset
            </button>
            <button
              onClick={() => setIsEditorOpen(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
            >
              ✏️ Edit Schedule
            </button>
          </div>
        </div>

        {/* Today's Date & Time */}
        <p className="text-xl text-center font-semibold text-slate-600 mb-4">{format(new Date(), 'EEEE, MMMM do, yyyy')}</p>

        {/* Now/Next Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Ongoing / Now Card */}
          <div className={`rounded-2xl shadow-md p-5 ${ongoingClass ? 'bg-green-50 border border-green-500' : 'bg-gray-50'}`}>
            <h2 className="text-lg font-semibold flex items-center text-slate-600">{ongoingClass ? 'Ongoing class' : 'No class now'}
            </h2>
            {ongoingClass ? (
              <div className="mt-2">
                <p className="text-2xl font-bold text-green-700">{ongoingClass.dept}-{ongoingClass.subject}</p>
                <p className="text-gray-600">Started at {format12Hour(ongoingClass.time)} ({ongoingClass.duration} min)</p>
                <p className="text-sm text-green-600 mt-1">✓ Class in progress</p>
              </div>
            ) : nextClass ? (
              <div className="mt-2">
                <p className="text-gray-600">Next class:</p>
                <p className="text-xl font-semibold">{nextClass.subject}</p>
                <p className="text-gray-600">at {format12Hour(nextClass.time)}</p>
              </div>
            ) : (
              <p className="text-gray-500 mt-2">No more classes today. Enjoy your day! 🎉</p>
            )}
          </div>

          {/* Next Class Reminder */}
          <div className="bg-blue-50 rounded-2xl shadow-md p-5 border border-blue-400">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-600">
              <span>🔔</span> Next Class Reminder
            </h2>
            {nextClass ? (
              <div className="mt-2">
                <p className="text-gray-700">Upcoming: <span className="font-bold text-blue-800">{nextClass.dept}-{nextClass.subject}</span></p>
                <p className="text-gray-600">Time: {format12Hour(nextClass.time)} • Duration: {nextClass.duration} min</p>
                <p className="text-sm text-blue-600 mt-1">
                  {(() => {
                    const [hours, minutes] = nextClass.time.split(':').map(Number);
                    const classStart = new Date();
                    classStart.setHours(hours, minutes, 0, 0);
                    const diffMinutes = Math.round((classStart.getTime() - currentTime.getTime()) / 60000);
                    if (diffMinutes > 0 && diffMinutes <= 60) {
                      return `⏳ Starts in ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''}`;
                    } else if (diffMinutes > 0) {
                      return `Starts at ${format12Hour(nextClass.time)}`;
                    }
                    return '';
                  })()}
                </p>
              </div>
            ) : (
              <p className="text-gray-500 mt-2">No upcoming classes today. Relax! 🌟</p>
            )}
          </div>
        </div>

        {/* Today's Full Schedule */}
        <div className="bg-white rounded-2xl shadow-md overflow-hidden">
          <div className="bg-indigo-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Today's Classes</h2>
          </div>
          {todaySchedule.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No classes scheduled for today.
              <button onClick={() => setIsEditorOpen(true)} className="text-indigo-600 underline ml-1">Add classes?</button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {todaySchedule.map((cls) => {
                const isOngoing = isClassOngoing(cls.time, cls.duration);
                return (
                  <div key={cls.id} className={`p-4 flex justify-between items-center hover:bg-gray-50 ${isOngoing ? 'bg-green-50' : ''}`}>
                    <div>
                      <p className={`font-semibold text-lg ${isOngoing ? 'text-green-700' : 'text-gray-800'}`}>
                        {cls.dept}-{cls.subject}
                        {isOngoing && <span className="ml-2 text-sm bg-green-200 text-green-800 px-2 py-0.5 rounded-full">Ongoing</span>}
                      </p>
                      <p className="text-gray-500 text-sm">{format12Hour(cls.time)} • {cls.duration} minutes</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-400">Ends at {format12Hour((() => {
                        const [h, m] = cls.time.split(':').map(Number);
                        const totalMinutes = h * 60 + m + cls.duration;
                        const endHours = Math.floor(totalMinutes / 60);
                        const endMinutes = totalMinutes % 60;
                        return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
                      })())}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <footer className="mt-8 text-center text-gray-500 text-sm">
          Developed by Arnab - BCA Department @Mahishadal Raj College
        </footer>
      </div>

      {/* Schedule Editor Modal */}
      {isEditorOpen && (
        <ScheduleEditor
          schedule={schedule}
          onSave={(newSchedule) => setSchedule(newSchedule)}
          onClose={() => setIsEditorOpen(false)}
        />
      )}
    </main>
  );
}