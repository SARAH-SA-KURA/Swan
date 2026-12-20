import { createContext, useContext, useCallback, useState, useRef, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from './AuthContext';
import { dataAPI } from '../utils/api';
import { useFocusTimer } from '../hooks/useFocusTimer';

const AppContext = createContext();

// Debounce helper for syncing
function useDebouncedSync(field, value, isLoggedIn) {
  const timerRef = useRef(null);
  const prevRef = useRef(value);

  useEffect(() => {
    if (!isLoggedIn) return;
    if (prevRef.current === value) return;
    prevRef.current = value;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      dataAPI.updateField(field, value).catch(() => {});
    }, 2000);

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [field, value, isLoggedIn]);
}

export function AppProvider({ children }) {
  const { user } = useAuth();
  const isLoggedIn = !!user && !!import.meta.env.VITE_API_URL;

  const [tasks, setTasks] = useLocalStorage('tasks', []);
  const [habits, setHabits] = useLocalStorage('habits', []);
  const [focusData, setFocusData] = useLocalStorage('focusData', {});
  const [habitLog, setHabitLog] = useLocalStorage('habitLog', {});
  const [sleepData, setSleepData] = useLocalStorage('sleepData', {});
  const [waterData, setWaterData] = useLocalStorage('waterData', {});
  const [calEvents, setCalEvents] = useLocalStorage('calendarEvents', []);
  const [waterTarget, setWaterTarget] = useLocalStorage('waterTarget', 8);
  const [focusSessions, setFocusSessions] = useLocalStorage('focusSessions', []);
  const [habitFolders, setHabitFolders] = useLocalStorage('habitFolders', []);
  const [dailyFlowData, setDailyFlowData] = useLocalStorage('dailyFlowFolders', {});
  const [adhkarDone, setAdhkarDone] = useLocalStorage('adhkarDone', {});
  const [notes, setNotes] = useLocalStorage('notes', []);

  // Load data from server on login
  const [serverLoaded, setServerLoaded] = useState(false);
  useEffect(() => {
    if (!isLoggedIn || serverLoaded) return;
    dataAPI.getAll().then(data => {
      if (data.habits?.length) setHabits(data.habits);
      if (data.habitLog && Object.keys(data.habitLog).length) setHabitLog(data.habitLog);
      if (data.focusData && Object.keys(data.focusData).length) setFocusData(data.focusData);
      if (data.focusSessions?.length) setFocusSessions(data.focusSessions);
      if (data.sleepData && Object.keys(data.sleepData).length) setSleepData(data.sleepData);
      if (data.waterData && Object.keys(data.waterData).length) setWaterData(data.waterData);
      if (data.calEvents?.length) setCalEvents(data.calEvents);
      if (data.dailyFlowData && Object.keys(data.dailyFlowData).length) setDailyFlowData(data.dailyFlowData);
      if (data.adhkarDone && Object.keys(data.adhkarDone).length) setAdhkarDone(data.adhkarDone);
      if (data.notes?.length) setNotes(data.notes);
      setServerLoaded(true);
    }).catch(() => setServerLoaded(true));
  }, [isLoggedIn, serverLoaded]);

  // Auto-sync each field to server (debounced)
  useDebouncedSync('habits', habits, isLoggedIn);
  useDebouncedSync('habitLog', habitLog, isLoggedIn);
  useDebouncedSync('focusData', focusData, isLoggedIn);
  useDebouncedSync('focusSessions', focusSessions, isLoggedIn);
  useDebouncedSync('sleepData', sleepData, isLoggedIn);
  useDebouncedSync('waterData', waterData, isLoggedIn);
  useDebouncedSync('calEvents', calEvents, isLoggedIn);
  useDebouncedSync('dailyFlowData', dailyFlowData, isLoggedIn);
  useDebouncedSync('adhkarDone', adhkarDone, isLoggedIn);
  useDebouncedSync('notes', notes, isLoggedIn);

  // Task operations
  const addTask = useCallback((task) => {
    setTasks(prev => [...prev, { ...task, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), created: new Date().toISOString() }]);
  }, [setTasks]);

  const updateTask = useCallback((id, updates) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, [setTasks]);

  const deleteTask = useCallback((id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, [setTasks]);

  const toggleTask = useCallback((id) => {
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, done: !t.done, completedAt: !t.done ? new Date().toISOString() : null } : t
    ));
  }, [setTasks]);

  // Habit operations
  const addHabit = useCallback((habit) => {
    setHabits(prev => [...prev, { ...habit, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }]);
  }, [setHabits]);

  const updateHabit = useCallback((id, updates) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h));
  }, [setHabits]);

  const deleteHabit = useCallback((id) => {
    setHabits(prev => prev.filter(h => h.id !== id));
  }, [setHabits]);

  const toggleHabitDay = useCallback((habitId, date) => {
    setHabitLog(prev => {
      const key = `${habitId}_${date}`;
      const next = { ...prev };
      next[key] = !next[key];
      return next;
    });
  }, [setHabitLog]);

  // Calendar event operations
  const addCalEvent = useCallback((event) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    setCalEvents(prev => [...prev, { ...event, id }]);
    return id;
  }, [setCalEvents]);

  const deleteCalEvent = useCallback((id) => {
    setCalEvents(prev => prev.filter(e => e.id !== id));
  }, [setCalEvents]);

  // Water tracking
  const addWater = useCallback((date) => {
    setWaterData(prev => {
      const next = { ...prev };
      next[date] = (next[date] || 0) + 1;
      return next;
    });
  }, [setWaterData]);

  const removeWater = useCallback((date) => {
    setWaterData(prev => {
      const next = { ...prev };
      if (next[date] > 0) next[date]--;
      return next;
    });
  }, [setWaterData]);

  // Sleep operations
  const setSleep = useCallback((date, data) => {
    setSleepData(prev => ({ ...prev, [date]: data }));
  }, [setSleepData]);

  // Focus operations
  const addFocusSession = useCallback((session) => {
    setFocusSessions(prev => [...prev, session]);
    setFocusData(prev => {
      const date = session.date;
      const next = { ...prev };
      next[date] = (next[date] || 0) + session.duration;
      return next;
    });
  }, [setFocusSessions, setFocusData]);

  // Focus timer: exact, saved, keeps running across pages, other apps and restarts
  const focusTimer = useFocusTimer(addFocusSession);

  return (
    <AppContext.Provider value={{
      tasks, setTasks, addTask, updateTask, deleteTask, toggleTask,
      habits, setHabits, addHabit, updateHabit, deleteHabit,
      habitLog, setHabitLog, toggleHabitDay,
      focusData, setFocusData, focusSessions, setFocusSessions, addFocusSession,
      ...focusTimer,
      sleepData, setSleepData, setSleep,
      waterData, setWaterData, waterTarget, setWaterTarget, addWater, removeWater,
      calEvents, setCalEvents, addCalEvent, deleteCalEvent,
      habitFolders, setHabitFolders,
      dailyFlowData, setDailyFlowData,
      adhkarDone, setAdhkarDone,
      notes, setNotes,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
