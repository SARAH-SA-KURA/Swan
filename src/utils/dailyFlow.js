// Daily Flow data: flowData[day] = { [folderName]: [task, ...] }  (older data: flowData[day] = [task, ...])

export const DF_COLORS = ['#5a8a5a', '#a36a4a', '#c49a3c', '#4a7ab5', '#7a5a8a', '#b94a4a', '#6aaa6a', '#d4607a'];
export const MANUAL_FOLDER = 'My Tasks';

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

// All tasks of a day as a flat list, each tagged with the folder it lives in (null for older array data)
export function tasksForDay(dayData) {
  if (!dayData) return [];
  if (Array.isArray(dayData)) return dayData.map(t => ({ ...t, folderId: null }));
  return Object.entries(dayData).flatMap(([folderId, tasks]) =>
    (Array.isArray(tasks) ? tasks : []).map(t => ({ ...t, folderId })));
}

// Returns new flowData with a typed task added to today's "My Tasks" folder
export function addManualTask(flowData, day, name) {
  const dayData = flowData[day] || {};
  const existing = Array.isArray(dayData) ? { [MANUAL_FOLDER]: dayData } : dayData;
  const folder = existing[MANUAL_FOLDER] || [];
  const task = {
    id: newId(), name, done: false,
    color: DF_COLORS[folder.length % DF_COLORS.length], order: folder.length,
  };
  return { ...flowData, [day]: { ...existing, [MANUAL_FOLDER]: [...folder, task] } };
}

// Apply fn(list) to the task list that holds a task (folder or older array data)
function updateList(flowData, day, folderId, fn) {
  const dayData = flowData[day];
  if (!dayData) return flowData;
  if (Array.isArray(dayData)) return { ...flowData, [day]: fn(dayData) };
  if (!dayData[folderId]) return flowData;
  const list = fn(dayData[folderId]);
  const next = { ...dayData, [folderId]: list };
  if (list.length === 0) delete next[folderId];
  return { ...flowData, [day]: next };
}

export function renameTask(flowData, day, folderId, taskId, name) {
  return updateList(flowData, day, folderId, list => list.map(t => (t.id === taskId ? { ...t, name } : t)));
}

export function removeTask(flowData, day, folderId, taskId) {
  return updateList(flowData, day, folderId, list => list.filter(t => t.id !== taskId));
}

export function removeFolder(flowData, day, folderId) {
  const dayData = flowData[day];
  if (!dayData || Array.isArray(dayData)) return flowData;
  const next = { ...dayData };
  delete next[folderId];
  return { ...flowData, [day]: next };
}

// Add a folder of tasks (e.g. from voice + AI); same name on the same day gets a number
export function addFolder(flowData, day, folderName, tasks) {
  const dayData = flowData[day] || {};
  const existing = Array.isArray(dayData) ? { [MANUAL_FOLDER]: dayData } : dayData;
  let name = folderName;
  for (let n = 2; existing[name]; n++) name = `${folderName} (${n})`;
  return { ...flowData, [day]: { ...existing, [name]: tasks } };
}

// Returns new flowData with one task's done state flipped
export function toggleTaskDone(flowData, day, folderId, taskId) {
  const dayData = flowData[day];
  if (!dayData) return flowData;
  const flip = list => list.map(t => (t.id === taskId ? { ...t, done: !t.done } : t));
  if (Array.isArray(dayData)) return { ...flowData, [day]: flip(dayData) };
  if (!dayData[folderId]) return flowData;
  return { ...flowData, [day]: { ...dayData, [folderId]: flip(dayData[folderId]) } };
}


// Copy unfinished tasks to another day without deleting today's history.
// Repeated transfers are idempotent thanks to the source task reference.
export function carryUnfinishedTasks(flowData, fromDay, toDay) {
  if (fromDay === toDay) return flowData;
  const pending = tasksForDay(flowData?.[fromDay]).filter(t => !t.done);
  if (!pending.length) return flowData;
  const target = flowData[toDay] || {};
  const folders = Array.isArray(target) ? { [MANUAL_FOLDER]: target } : { ...target };
  let changed = false;
  for (const task of pending) {
    const folder = task.folderId || MANUAL_FOLDER;
    const list = folders[folder] || [];
    const sourceRef = fromDay + ':' + folder + ':' + task.id;
    if (list.some(t => t.carrySource === sourceRef)) continue;
    folders[folder] = [...list, {
      ...task, id: newId(), done: false, linked: false,
      carrySource: sourceRef, carriedFrom: fromDay
    }];
    changed = true;
  }
  return changed ? { ...flowData, [toDay]: folders } : flowData;
}
