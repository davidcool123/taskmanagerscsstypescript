// @ts-ignore

const Priority = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high'
} as const;

type PriorityType = typeof Priority[keyof typeof Priority];

class Task {
    id: string;
    title: string;
    description: string;
    priority: PriorityType;
    completed: boolean;
    createdAt: Date;

    constructor(title: string, description: string = '', priority: PriorityType = Priority.MEDIUM) {
        this.id = this.generateId();
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.completed = false;
        this.createdAt = new Date();
    }

    private generateId(): string {
        return Math.random().toString(36).substr(2, 9);
    }

    toggle(): void {
        this.completed = !this.completed;
    }

    isOverdue(): boolean {
        const daysSinceCreated = (new Date().getTime() - this.createdAt.getTime()) / (1000 * 3600 * 24);
        return !this.completed && daysSinceCreated > 7;
    }
}

class TaskManager {
    public tasks: Task[];

    constructor() {
        this.tasks = this.loadTasks();
        this.initializeEventListeners();
        this.updateUI();
    }

    private loadTasks(): Task[] {
        try {
            const stored = localStorage.getItem('tasks');
            if (stored) {
                const taskData = JSON.parse(stored);
                return taskData.map((data: any) => {
                    const task = new Task(data.title, data.description, data.priority);
                    // @ts-ignore
                    Object.assign(task, data);
                    task.createdAt = new Date(data.createdAt);
                    return task;
                });
            }
        } catch (error) {
            console.error('Error loading tasks:', error);
        }
        return [];
    }

    private saveTasks(): void {
        try {
            localStorage.setItem('tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
        }
    }

    addTask(title: string, description: string, priority: PriorityType): Task {
        if (!title.trim()) {
            throw new Error('Task title is required');
        }
        const task = new Task(title, description, priority);
        this.tasks.unshift(task);
        this.saveTasks();
        this.updateUI();
        return task;
    }

    deleteTask(taskId: string): void {
        // @ts-ignore
        const index = this.tasks.findIndex(task => task.id === taskId);
        if (index !== -1) {
            this.tasks.splice(index, 1);
            this.saveTasks();
            this.updateUI();
        }
    }

    toggleTask(taskId: string): void {
        // @ts-ignore
        const task = this.tasks.find(task => task.id === taskId);
        if (task) {
            task.toggle();
            this.saveTasks();
            this.updateUI();
        }
    }

    clearAllTasks(): void {
        if (this.tasks.length > 0 && confirm('Are you sure you want to delete all tasks?')) {
            this.tasks = [];
            this.saveTasks();
            this.updateUI();
        }
    }

    getCompletedTasks(): Task[] {
        return this.tasks.filter(task => task.completed);
    }

    getPendingTasks(): Task[] {
        return this.tasks.filter(task => !task.completed);
    }

    getTasksByPriority(priority: PriorityType): Task[] {
        return this.tasks.filter(task => task.priority === priority);
    }

    getOverdueTasks(): Task[] {
        return this.tasks.filter(task => task.isOverdue());
    }

    private initializeEventListeners(): void {
        const form = document.getElementById('taskForm') as HTMLFormElement | null;
        const clearAllBtn = document.getElementById('clearAllBtn') as HTMLButtonElement | null;

        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleFormSubmit();
            });
        }

        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => {
                this.clearAllTasks();
            });
        }
    }

    private handleFormSubmit(): void {
        const titleInput = document.getElementById('taskTitle') as HTMLInputElement | null;
        const descriptionInput = document.getElementById('taskDescription') as HTMLTextAreaElement | null;
        const priorityInput = document.getElementById('taskPriority') as HTMLSelectElement | null;

        if (!titleInput || !descriptionInput || !priorityInput) return;

        try {
            this.addTask(titleInput.value, descriptionInput.value, priorityInput.value as PriorityType);

            titleInput.value = '';
            descriptionInput.value = '';
            priorityInput.value = Priority.MEDIUM;
            titleInput.focus();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'An error occurred';
            alert(errorMessage);
        }
    }

    private updateUI(): void {
        this.updateStats();
        this.renderTasks();
    }

    private updateStats(): void {
        const totalElement = document.getElementById('totalTasks') as HTMLElement | null;
        const completedElement = document.getElementById('completedTasks') as HTMLElement | null;
        const pendingElement = document.getElementById('pendingTasks') as HTMLElement | null;

        if (totalElement) totalElement.textContent = this.tasks.length.toString();
        if (completedElement) completedElement.textContent = this.getCompletedTasks().length.toString();
        if (pendingElement) pendingElement.textContent = this.getPendingTasks().length.toString();
    }

    private renderTasks(): void {
        const container = document.getElementById('tasksContainer') as HTMLElement | null;

        if (!container) return;

        if (this.tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No tasks yet!</h3>
                    <p>Add your first task above to get started.</p>
                </div>
            `;
            return;
        }

        const tasksHTML = this.tasks.map(task => this.renderTask(task)).join('');
        container.innerHTML = tasksHTML;
    }

    private renderTask(task: Task): string {
        const isOverdue = task.isOverdue();
        const overdueClass = isOverdue ? 'overdue' : '';
        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${overdueClass}" data-task-id="${task.id}">
                <div class="task-header">
                    <div class="task-title">${this.escapeHtml(task.title)}</div>
                    <div class="task-priority ${task.priority}">${task.priority}</div>
                </div>
                ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                <div class="task-meta">
                    <span>Created: ${task.createdAt.toLocaleDateString()}</span>
                    ${isOverdue ? '<span style="color: var(--danger-color); font-weight: 600;">⚠️ Overdue</span>' : ''}
                </div>
                <div class="task-actions">
                    <button class="btn-${task.completed ? 'warning' : 'success'}" onclick="window.taskManager.toggleTask('${task.id}')">
                        ${task.completed ? 'Undo' : 'Complete'}
                    </button>
                    <button class="btn-danger" onclick="window.taskManager.deleteTask('${task.id}')">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }

    private escapeHtml(text: string): string {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

const taskManager = new TaskManager();
// @ts-ignore
declare global {
    interface Window {
        taskManager: TaskManager;
    }
}
// @ts-ignore
window.taskManager = taskManager;

// BONUS - Add demo tasks if none exist
setTimeout(() => {
    if (taskManager.tasks.length === 0) {
        try {
            taskManager.addTask('Welcome to Task Manager!', 'This is a demo task. You can edit, complete, or delete it.', Priority.MEDIUM);
            taskManager.addTask('Learn TypeScript', 'Study TypeScript interfaces, classes, and type annotations.', Priority.HIGH);
            taskManager.addTask('Practice SCSS', 'Explore SCSS variables, mixins, and nesting features.', Priority.LOW);
        } catch (error) {
            console.error('Error adding demo tasks:', error);
        }
    }
}, 500);