import { useState, useRef } from 'react';
import { proxyAPI } from '../utils/api';
import { DF_COLORS } from '../utils/dailyFlow';

const PROMPT = (text) => `You are a task extraction assistant. Extract individual tasks from the user's voice description. If a task is complex, break it into smaller sub-tasks.

Return ONLY valid JSON:
{
  "folderName": "Short descriptive name for this group",
  "tasks": [
    { "name": "Task description", "subtasks": ["Sub-task 1", "Sub-task 2"] }
  ]
}

If no sub-tasks needed, use empty array. Keep names concise and actionable.

Voice input: "${text}"`;

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Speak your tasks; the AI groups them into a folder of tasks and sub-tasks.
// onTasks(folderName, tasks) is called with the result.
export function useVoiceTasks({ aiKey, onTasks, onError }) {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef(null);
  const handlers = useRef({ onTasks, onError });
  handlers.current = { onTasks, onError };

  const supported = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const processWithAI = async (text) => {
    setProcessing(true);
    try {
      const prompt = PROMPT(text);
      let result;
      try {
        const data = await proxyAPI.openai([{ role: 'user', content: prompt }], 'gpt-4o-mini', 0.3);
        result = data.choices[0].message.content;
      } catch (proxyErr) {
        // No server: call OpenAI directly with the key from Settings
        if (!aiKey) throw proxyErr;
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${aiKey}` },
          body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], temperature: 0.3 }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error.message);
        result = data.choices[0].message.content;
      }

      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Could not read the AI response');
      const parsed = JSON.parse(jsonMatch[0]);

      const tasks = [];
      for (const task of parsed.tasks || []) {
        const color = DF_COLORS[tasks.length % DF_COLORS.length];
        const subs = Array.isArray(task.subtasks) ? task.subtasks : [];
        tasks.push({ id: newId(), name: task.name, done: false, color, order: tasks.length, isParent: subs.length > 0 });
        for (const sub of subs) {
          tasks.push({ id: newId(), name: sub, done: false, color, order: tasks.length, isSubtask: true });
        }
      }
      handlers.current.onTasks(parsed.folderName || 'Tasks', tasks);
      setTranscript('');
    } catch (err) {
      handlers.current.onError?.('AI error: ' + (err.message || 'failed'));
    }
    setProcessing(false);
  };

  const start = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { handlers.current.onError?.('Voice is not supported here'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = true;
    recognitionRef.current = recognition;
    let full = '';
    recognition.onstart = () => { setListening(true); setTranscript(''); };
    recognition.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) { full += e.results[i][0].transcript + ' '; setTranscript(full.trim()); }
      }
    };
    recognition.onerror = (e) => {
      setListening(false);
      if (e.error !== 'aborted') handlers.current.onError?.('Voice error: ' + e.error);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (full.trim()) processWithAI(full.trim());
    };
    recognition.start();
  };

  const stop = () => {
    try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
  };

  return { supported, listening, processing, transcript, start, stop };
}
