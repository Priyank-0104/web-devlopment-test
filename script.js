"use strict";

const STORAGE_KEY = "studyspace.tasks.v1";
const taskForm = document.querySelector("#task-form");
const taskList = document.querySelector("#task-list");
const taskFilter = document.querySelector("#task-filter");
const emptyState = document.querySelector("#empty-state");
const dateInput = document.querySelector("#task-date");
const feedbackForm = document.querySelector("#feedback-form");
const feedbackStatus = document.querySelector("#feedback-status");

const today = new Date();
const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
dateInput.min = localDate;
document.querySelector("#today-label").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric"
}).format(today);

function createStarterTasks() {
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 4);
  const toDateString = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  return [
    { id: crypto.randomUUID(), title: "Finish chapter 4 exercises", subject: "Mathematics", dueDate: toDateString(tomorrow), completed: false },
    { id: crypto.randomUUID(), title: "Prepare cell structure notes", subject: "Biology", dueDate: toDateString(nextWeek), completed: false },
    { id: crypto.randomUUID(), title: "Read assigned literature", subject: "English", dueDate: toDateString(tomorrow), completed: true }
  ];
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (savedTasks === null) {
    const starterTasks = createStarterTasks();
    saveTasks(starterTasks);
    return starterTasks;
  }

  try {
    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks) || !parsedTasks.every((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.title === "string" &&
      typeof task.subject === "string" &&
      typeof task.dueDate === "string" &&
      typeof task.completed === "boolean"
    )) {
      throw new Error("Saved tasks have an invalid format.");
    }
    return parsedTasks;
  } catch (error) {
    console.error("Could not read saved planner tasks:", error);
    return [];
  }
}

let tasks = loadTasks();

function saveTasks(nextTasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTasks));
  } catch (error) {
    console.error("Could not save planner tasks:", error);
  }
}

function formatDueDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" })
    .format(new Date(year, month - 1, day));
}

function renderTasks() {
  const filter = taskFilter.value;
  const visibleTasks = tasks.filter((task) => {
    if (filter === "pending") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  taskList.replaceChildren();
  emptyState.hidden = visibleTasks.length > 0;

  visibleTasks.forEach((task) => {
    const row = document.createElement("div");
    row.className = `task-row${task.completed ? " is-completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.title} ${task.completed ? "as to do" : "as completed"}`);
    checkbox.addEventListener("change", () => updateTask(task.id, { completed: checkbox.checked }));

    const main = document.createElement("div");
    main.className = "task-main";
    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.title;
    const subject = document.createElement("span");
    subject.className = "task-subject";
    subject.textContent = task.subject;
    main.append(name, subject);

    const due = document.createElement("span");
    due.className = "task-due";
    due.textContent = formatDueDate(task.dueDate);
    if (!task.completed && task.dueDate < localDate) due.classList.add("overdue");

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-task";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${task.title}`);
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    row.append(checkbox, main, due, deleteButton);
    taskList.append(row);
  });

  updateProgress();
}

function updateProgress() {
  const completed = tasks.filter((task) => task.completed).length;
  const total = tasks.length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.querySelector("#total-count").textContent = total;
  document.querySelector("#completed-count").textContent = completed;
  document.querySelector("#pending-count").textContent = pending;
  document.querySelector("#completion-rate").textContent = `${percentage}%`;
  document.querySelector("#progress-value").textContent = `${percentage}%`;
  document.querySelector("#progress-fill").style.width = `${percentage}%`;
  document.querySelector("#task-total-pill").textContent = total;
}

function updateTask(id, changes) {
  tasks = tasks.map((task) => task.id === id ? { ...task, ...changes } : task);
  saveTasks(tasks);
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks(tasks);
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!taskForm.reportValidity()) return;

  const formData = new FormData(taskForm);
  const newTask = {
    id: crypto.randomUUID(),
    title: formData.get("title").trim(),
    subject: formData.get("subject").trim(),
    dueDate: formData.get("dueDate"),
    completed: false
  };
  if (!newTask.title || !newTask.subject || newTask.dueDate < localDate) {
    if (newTask.dueDate < localDate) dateInput.setCustomValidity("Choose today or a future date.");
    taskForm.reportValidity();
    dateInput.setCustomValidity("");
    return;
  }

  tasks.unshift(newTask);
  saveTasks(tasks);
  taskFilter.value = "all";
  taskForm.reset();
  renderTasks();
  document.querySelector("#task-title").focus();
});

dateInput.addEventListener("input", () => dateInput.setCustomValidity(""));
taskFilter.addEventListener("change", renderTasks);

feedbackForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!feedbackForm.reportValidity()) return;
  feedbackStatus.textContent = "Thanks for sharing your feedback!";
  feedbackForm.reset();
});

renderTasks();
