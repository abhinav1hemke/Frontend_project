const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'focusflow_tasks_v1';
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let activeFilter = 'all';
let focusMinutes = Number(localStorage.getItem('focusflow_minutes') || 0);
let sessions = Number(localStorage.getItem('focusflow_sessions') || 0);
let remaining = 25 * 60;
let timerInterval = null;
let selectedMinutes = 25;

$('todayLabel').textContent = new Intl.DateTimeFormat('en', {weekday:'short', month:'short', day:'numeric'}).format(new Date());

function saveTasks(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function renderTasks(){
  const list = $('taskList');
  const visible = tasks.filter(t => activeFilter === 'all' || (activeFilter === 'active' ? !t.done : t.done));
  list.innerHTML = '';
  visible.forEach(task => {
    const item = document.createElement('div');
    item.className = `task-item ${task.done ? 'done' : ''}`;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.className = 'check-task'; checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', 'Mark task complete');
    checkbox.addEventListener('change', () => { task.done = checkbox.checked; saveTasks(); renderTasks(); });
    const copy = document.createElement('div'); copy.className = 'task-copy';
    const title = document.createElement('strong'); title.textContent = task.title;
    const sub = document.createElement('small'); sub.textContent = task.done ? 'Completed' : 'Added to your list';
    copy.append(title, sub);
    const priority = document.createElement('span'); priority.className = `priority ${task.priority}`; priority.textContent = task.priority;
    const del = document.createElement('button'); del.className = 'delete-task'; del.textContent = '×'; del.title = 'Delete task';
    del.addEventListener('click', () => { tasks = tasks.filter(t => t.id !== task.id); saveTasks(); renderTasks(); });
    item.append(checkbox, copy, priority, del); list.append(item);
  });
  $('emptyState').classList.toggle('hidden', visible.length !== 0);
  $('completedCount').textContent = tasks.filter(t => t.done).length;
  $('totalCount').textContent = tasks.length;
  const ratio = tasks.length ? Math.round(tasks.filter(t=>t.done).length / tasks.length * 100) : 0;
  $('taskProgress').style.width = ratio + '%';
  $('productivityScore').innerHTML = ratio + '<small>%</small>';
  $('scoreProgress').style.width = ratio + '%';
}
renderTasks();
$('focusMinutes').textContent = focusMinutes;
$('sessionCount').textContent = sessions;
$('focusProgress').style.width = Math.min(focusMinutes / 120 * 100, 100) + '%';

$('openTaskForm').addEventListener('click', () => {
  $('taskForm').classList.toggle('hidden');
  if (!$('taskForm').classList.contains('hidden')) $('taskInput').focus();
});
$('taskForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = $('taskInput').value.trim();
  if (!title) return;
  tasks.unshift({id: Date.now(), title, priority: $('taskPriority').value, done:false});
  saveTasks(); renderTasks(); $('taskInput').value = ''; $('taskForm').classList.add('hidden');
});
document.querySelectorAll('.filter').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); activeFilter = btn.dataset.filter; renderTasks();
}));

function paintTimer(){
  const m = Math.floor(remaining / 60), s = remaining % 60;
  $('timerDisplay').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  const progress = 1 - remaining / (selectedMinutes * 60);
  document.querySelector('.timer-ring').style.background = `conic-gradient(#9b8cff ${progress*360}deg,#393650 0deg)`;
}
function stopTimer(){ clearInterval(timerInterval); timerInterval = null; $('toggleTimer').textContent = 'Start focus'; }
function startTimer(){
  if(timerInterval){ stopTimer(); return; }
  $('toggleTimer').textContent = 'Pause';
  timerInterval = setInterval(() => {
    remaining--;
    paintTimer();
    if(remaining <= 0){
      stopTimer();
      if(selectedMinutes === 25){
        focusMinutes += 25; sessions++;
        localStorage.setItem('focusflow_minutes', focusMinutes);
        localStorage.setItem('focusflow_sessions', sessions);
        $('focusMinutes').textContent = focusMinutes;
        $('sessionCount').textContent = sessions;
        $('focusProgress').style.width = Math.min(focusMinutes / 120 * 100, 100) + '%';
        alert('Focus session complete! Take a short break.');
      } else alert('Break complete. Ready for another focus session?');
    }
  }, 1000);
}
$('toggleTimer').addEventListener('click', startTimer);
$('resetTimer').addEventListener('click', () => { stopTimer(); remaining = selectedMinutes * 60; paintTimer(); });
$('skipTimer').addEventListener('click', () => { stopTimer(); remaining = 0; paintTimer(); });
document.querySelectorAll('.mode-btn').forEach(btn => btn.addEventListener('click', () => {
  stopTimer();
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedMinutes = Number(btn.dataset.minutes); remaining = selectedMinutes * 60; paintTimer();
}));
paintTimer();
