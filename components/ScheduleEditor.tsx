'use client'

import { ClassEntry, Schedule } from "@/types/class.types";
import { format12Hour } from "@/utils/date.util";
import { useState } from "react";


// Helper: Check if a new class time clashes with existing classes on the same day
const hasTimeClash = (schedule: Schedule, newClass: Partial<ClassEntry>, editingId?: string | null): boolean => {
    const [newHour, newMinute] = (newClass.time || '').split(':').map(Number);
    const newStart = newHour * 60 + newMinute;
    const newEnd = newStart + (newClass.duration || 0);

    return schedule.some(existing => {
        // Skip if editing the same class
        if (editingId && existing.id === editingId) return false;
        // Only check same day
        if (existing.dayOfWeek !== newClass.dayOfWeek) return false;

        const [exHour, exMinute] = existing.time.split(':').map(Number);
        const exStart = exHour * 60 + exMinute;
        const exEnd = exStart + existing.duration;

        // Check for overlap
        return (newStart < exEnd && newEnd > exStart);
    });
};

const ScheduleEditor = ({
    schedule,
    onSave,
    onClose,
}: {
    schedule: Schedule;
    onSave: (newSchedule: Schedule) => void;
    onClose: () => void;
}) => {
    const [entries, setEntries] = useState<ClassEntry[]>(schedule);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formData, setFormData] = useState<Partial<ClassEntry>>({
        dept: '',
        subject: '',
        time: '09:00',
        duration: 60,
        dayOfWeek: 1,
    });

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const handleAddOrUpdate = () => {
        if (!formData.dept || !formData.subject || !formData.time || !formData.duration || formData.dayOfWeek === undefined) {
            alert('Please fill all fields');
            return;
        }

        if (hasTimeClash(entries, formData, editingId)) {
            const dayName = days[formData.dayOfWeek || 0];
            alert(`⚠️ Time clash detected on ${dayName}!\n\nAnother class is already scheduled at this time. Please choose a different time or adjust duration.`);
            return;
        }

        if (editingId) {
            setEntries(entries.map((e) => (e.id === editingId ? { ...e, ...formData } as ClassEntry : e)));
            setEditingId(null);
        } else {
            const newId = Date.now().toString();
            setEntries([...entries, { ...formData, id: newId } as ClassEntry]);
        }
        setFormData({ dept: '', subject: '', time: '09:00', duration: 60, dayOfWeek: 1 });
    };

    const handleEdit = (entry: ClassEntry) => {
        setEditingId(entry.id);
        setFormData(entry);
    };

    const handleDelete = (id: string) => {
        if (confirm('Delete this class?')) {
            setEntries(entries.filter((e) => e.id !== id));
        }
    };

    const handleSaveAll = () => {
        onSave(entries);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 text-black">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-bold text-gray-800">Weekly Schedule</h2>
                        <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
                    </div>

                    {/* Add/Edit Form */}
                    <div className="bg-gray-50 p-4 rounded-lg mb-6">
                        <h3 className="font-semibold mb-3">{editingId ? 'Edit Class' : 'Add New Class'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <input
                                type="text"
                                placeholder="Department"
                                value={formData.dept}
                                onChange={(e) => setFormData({ ...formData, dept: e.target.value })}
                                className="border rounded px-3 py-2"
                            />
                            <input
                                type="text"
                                placeholder="Subject"
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                className="border rounded px-3 py-2"
                            />
                            <input
                                type="time"
                                value={formData.time}
                                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                className="border rounded px-3 py-2"
                            />
                            <select
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) })}
                                className="border rounded px-3 py-2"
                            >
                                <option value={30}>30 min</option>
                                <option value={45}>45 min</option>
                                <option value={60}>1 hour</option>
                                <option value={90}>1.5 hours</option>
                                <option value={120}>2 hours</option>
                            </select>
                            <select
                                value={formData.dayOfWeek}
                                onChange={(e) => setFormData({ ...formData, dayOfWeek: Number(e.target.value) })}
                                className="border rounded px-3 py-2"
                            >
                                {days.map((day, idx) => (
                                    <option key={idx} value={idx}>{day}</option>
                                ))}
                            </select>
                            <button
                                onClick={handleAddOrUpdate}
                                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 md:col-span-4"
                            >
                                {editingId ? 'Update' : 'Add Class'}
                            </button>
                        </div>
                    </div>

                    {/* Schedule Table */}
                    <div className="overflow-x-auto">
                        <table className="min-w-full bg-white border">
                            <thead>
                                <tr className="bg-gray-200">
                                    <th className="px-4 py-2 border">Day</th>
                                    <th className="px-4 py-2 border">Department</th>
                                    <th className="px-4 py-2 border">Subject</th>
                                    <th className="px-4 py-2 border">Time</th>
                                    <th className="px-4 py-2 border">Duration</th>
                                    <th className="px-4 py-2 border">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {days.map((day, dayIdx) => {
                                    const dayEntries = entries.filter((e) => e.dayOfWeek === dayIdx);
                                    if (dayEntries.length === 0) {
                                        return (
                                            <tr key={dayIdx} className="hover:bg-gray-50">
                                                <td className="px-4 py-2 border font-medium">{day}</td>
                                                <td colSpan={4} className="px-4 py-2 border text-gray-400 text-center">No classes</td>
                                            </tr>
                                        );
                                    }
                                    return dayEntries.map((entry, idx) => (
                                        <tr key={entry.id} className="hover:bg-gray-50">
                                            {idx === 0 && <td rowSpan={dayEntries.length} className="px-4 py-2 border font-medium align-top">{day}</td>}
                                            <td className="px-4 py-2 border">{entry.dept}</td>
                                            <td className="px-4 py-2 border">{entry.subject}</td>
                                            <td className="px-4 py-2 border">{format12Hour(entry.time)}</td>
                                            <td className="px-4 py-2 border">{entry.duration} min</td>
                                            <td className="px-4 py-2 border">
                                                <button onClick={() => handleEdit(entry)} className="text-blue-600 mr-2 hover:underline">Edit</button>
                                                <button onClick={() => handleDelete(entry.id)} className="text-red-600 hover:underline">Delete</button>
                                            </td>
                                        </tr>
                                    ));
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 border rounded hover:bg-gray-100">Cancel</button>
                        <button onClick={handleSaveAll} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save Schedule</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ScheduleEditor