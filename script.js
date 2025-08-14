class TodoApp {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentDate = new Date();
        this.currentWeekStart = this.getWeekStart(this.currentDate);
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateCurrentDate();
        this.renderDailyView();
        this.renderWeeklyView();
    }

    setupEventListeners() {
        // View switching
        document.getElementById('daily-view-btn').addEventListener('click', () => this.switchView('daily'));
        document.getElementById('weekly-view-btn').addEventListener('click', () => this.switchView('weekly'));

        // Add task
        document.getElementById('add-task-btn').addEventListener('click', () => this.addTask());
        document.getElementById('new-task-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Week navigation
        document.getElementById('prev-week').addEventListener('click', () => this.navigateWeek(-1));
        document.getElementById('next-week').addEventListener('click', () => this.navigateWeek(1));
    }

    addTask() {
        const input = document.getElementById('new-task-input');
        const recurrenceSelect = document.getElementById('recurrence-select');
        const text = input.value.trim();
        
        if (!text) return;

        const task = {
            id: Date.now().toString(),
            text: text,
            recurrence: recurrenceSelect.value,
            createdAt: new Date().toISOString(),
            completions: {} // date -> boolean
        };

        this.tasks.push(task);
        this.saveTasks();
        
        input.value = '';
        recurrenceSelect.value = 'none';
        
        this.renderDailyView();
        this.renderWeeklyView();
    }

    toggleTask(taskId, date) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const dateStr = date.toISOString().split('T')[0];
        task.completions[dateStr] = !task.completions[dateStr];
        
        this.saveTasks();
        this.renderDailyView();
        this.renderWeeklyView();
    }

    isTaskActiveOnDate(task, date) {
        const taskDate = new Date(task.createdAt);
        const dateStr = date.toISOString().split('T')[0];
        
        // Task hasn't been created yet
        if (date < taskDate) return false;

        // Check if completed on this date
        if (task.completions[dateStr]) return false;

        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.

        switch (task.recurrence) {
            case 'none':
                return !Object.keys(task.completions).some(d => task.completions[d]);
            case 'daily':
                return true;
            case 'weekdays':
                return dayOfWeek >= 1 && dayOfWeek <= 5; // Monday to Friday
            case 'weekly':
                const createdDay = taskDate.getDay();
                return date.getDay() === createdDay;
            
            // Specific days
            case 'monday':
                return dayOfWeek === 1;
            case 'tuesday':
                return dayOfWeek === 2;
            case 'wednesday':
                return dayOfWeek === 3;
            case 'thursday':
                return dayOfWeek === 4;
            case 'friday':
                return dayOfWeek === 5;
            case 'saturday':
                return dayOfWeek === 6;
            case 'sunday':
                return dayOfWeek === 0;
            
            // Common patterns
            case 'mon-wed-fri':
                return dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5;
            case 'tue-thu':
                return dayOfWeek === 2 || dayOfWeek === 4;
            case 'mon-thu':
                return dayOfWeek >= 1 && dayOfWeek <= 4;
            case 'weekends':
                return dayOfWeek === 0 || dayOfWeek === 6;
            
            default:
                return false;
        }
    }

    getTasksForDate(date) {
        return this.tasks.filter(task => this.isTaskActiveOnDate(task, date));
    }

    renderDailyView() {
        const today = new Date();
        const tasks = this.getTasksForDate(today);
        const container = document.getElementById('daily-tasks');
        
        container.innerHTML = '';
        
        tasks.forEach(task => {
            const taskElement = this.createTaskElement(task, today, 'daily');
            container.appendChild(taskElement);
        });

        if (tasks.length === 0) {
            container.innerHTML = '<div class="empty-state">No (more) tasks today</div>';
        }
    }

    renderWeeklyView() {
        const container = document.getElementById('weekly-grid');
        container.innerHTML = '';

        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        
        for (let i = 0; i < 7; i++) {
            const date = new Date(this.currentWeekStart);
            date.setDate(this.currentWeekStart.getDate() + i);
            
            const dayColumn = document.createElement('div');
            dayColumn.className = 'day-column';
            
            const header = document.createElement('div');
            header.className = 'day-header';
            header.innerHTML = `
                <div class="day-name">${days[i]}</div>
                <div class="day-date">${date.getDate()}/${date.getMonth() + 1}</div>
            `;
            
            const tasksContainer = document.createElement('div');
            tasksContainer.className = 'day-tasks';
            
            const tasks = this.getTasksForDate(date);
            tasks.forEach(task => {
                const taskElement = this.createTaskElement(task, date, 'weekly');
                tasksContainer.appendChild(taskElement);
            });
            
            dayColumn.appendChild(header);
            dayColumn.appendChild(tasksContainer);
            container.appendChild(dayColumn);
        }

        this.updateWeekRange();
    }

    createTaskElement(task, date, viewType) {
        const element = document.createElement('div');
        element.className = viewType === 'daily' ? 'task-item' : 'weekly-task';
        
        const dateStr = date.toISOString().split('T')[0];
        const isCompleted = task.completions[dateStr];
        
        if (isCompleted) {
            element.classList.add('completed');
        }

        if (viewType === 'daily') {
            element.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${isCompleted ? 'checked' : ''}>
                <span class="task-text">${task.text}</span>
                ${task.recurrence !== 'none' ? `<span class="task-recurrence">${task.recurrence}</span>` : ''}
            `;
        } else {
            element.innerHTML = `<span class="task-text">${task.text}</span>`;
        }

        element.addEventListener('click', (e) => {
            if (e.target.type !== 'checkbox') {
                this.toggleTask(task.id, date);
            }
        });

        const checkbox = element.querySelector('.task-checkbox');
        if (checkbox) {
            checkbox.addEventListener('change', () => this.toggleTask(task.id, date));
        }

        return element;
    }

    switchView(viewName) {
        document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
        document.querySelectorAll('.view-switcher button').forEach(btn => btn.classList.remove('active'));
        
        document.getElementById(`${viewName}-view`).classList.add('active');
        document.getElementById(`${viewName}-view-btn`).classList.add('active');

        if (viewName === 'weekly') {
            this.renderWeeklyView();
        }
    }

    navigateWeek(direction) {
        this.currentWeekStart.setDate(this.currentWeekStart.getDate() + (direction * 7));
        this.renderWeeklyView();
    }

    getWeekStart(date) {
        const start = new Date(date);
        const day = start.getDay();
        const diff = start.getDate() - day;
        start.setDate(diff);
        start.setHours(0, 0, 0, 0);
        return start;
    }

    updateCurrentDate() {
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        document.getElementById('current-date').textContent = 
            this.currentDate.toLocaleDateString('en-US', options);
    }

    updateWeekRange() {
        const weekEnd = new Date(this.currentWeekStart);
        weekEnd.setDate(this.currentWeekStart.getDate() + 6);
        
        const startStr = this.currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const endStr = weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        document.getElementById('week-range').textContent = `${startStr} - ${endStr}`;
    }

    loadTasks() {
        const saved = localStorage.getItem('daily-driver-tasks');
        return saved ? JSON.parse(saved) : [];
    }

    saveTasks() {
        localStorage.setItem('daily-driver-tasks', JSON.stringify(this.tasks));
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
