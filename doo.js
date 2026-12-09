const STORAGE_KEY = "customTodoListApp_v1";

const defaultThemes = [
  { id: "daily", name: "Daily Life", color: "#ff7777" },
  { id: "study", name: "Study", color: "#b18cff" },
  { id: "college", name: "College Timetable", color: "#55b8ff" },
  { id: "personal", name: "Personal Goals", color: "#5fd6a1" }
];

let themes = defaultThemes.map(theme => ({ ...theme }));
let tasks = [];
let activeTheme = "all";

const themeNameInput = document.getElementById("themeName");
const themeColorInput = document.getElementById("themeColor");
const themeList = document.getElementById("themeList");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskTheme = document.getElementById("taskTheme");
const dueDate = document.getElementById("dueDate");
const taskList = document.getElementById("taskList");
const counter = document.getElementById("counter");
const filterTheme = document.getElementById("filterTheme");
const taskMessage = document.getElementById("taskMessage");
const themeMessage = document.getElementById("themeMessage");

function makeId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      themes,
      tasks,
      activeTheme
    }));
  } catch (error) {
    console.warn("Could not save tasks in this browser.", error);
  }
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    const data = JSON.parse(saved);

    if (Array.isArray(data.themes) && data.themes.length) {
      themes = data.themes;
    }

    if (Array.isArray(data.tasks)) {
      tasks = data.tasks;
    }

    if (typeof data.activeTheme === "string") {
      activeTheme = data.activeTheme;
    }
  } catch (error) {
    console.warn("Saved data could not be loaded.", error);
  }
}

function showMessage(element, message) {
  element.textContent = message;
  element.style.display = "block";
}

function clearMessage(element) {
  element.textContent = "";
  element.style.display = "none";
}

function formatDate(value) {
  if (!value) return "Not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getThemeName(themeId) {
  const theme = themes.find(item => item.id === themeId);
  return theme ? theme.name : "Unknown theme";
}

function getThemeColor(themeId) {
  const theme = themes.find(item => item.id === themeId);
  return theme ? theme.color : "#ff5555";
}

function renderThemes() {
  themeList.replaceChildren();
  taskTheme.replaceChildren();
  filterTheme.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All themes";
  filterTheme.appendChild(allOption);

  themes.forEach(theme => {
    const chip = document.createElement("div");
    chip.className = "theme-chip" +
      (activeTheme === theme.id ? " active" : "");

    const dot = document.createElement("span");
    dot.className = "theme-dot";
    dot.style.backgroundColor = theme.color;

    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "theme-select";
    selectButton.textContent = theme.name;
    selectButton.addEventListener("click", () => {
      activeTheme = theme.id;
      filterTheme.value = theme.id;
      renderAll();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "theme-delete";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete " + theme.name + " theme";
    deleteButton.setAttribute("aria-label",
      "Delete theme " + theme.name);
    deleteButton.addEventListener("click", () => deleteTheme(theme.id));

    chip.append(dot, selectButton, deleteButton);
    themeList.appendChild(chip);

    const taskOption = document.createElement("option");
    taskOption.value = theme.id;
    taskOption.textContent = theme.name;
    taskTheme.appendChild(taskOption);

    const filterOption = document.createElement("option");
    filterOption.value = theme.id;
    filterOption.textContent = theme.name;
    filterTheme.appendChild(filterOption);
  });

  if (!themes.some(theme => theme.id === activeTheme)) {
    activeTheme = "all";
  }

  filterTheme.value = activeTheme;

  if (themes.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Create a theme first";
    taskTheme.appendChild(option);
  }

  if (!themes.some(theme => theme.id === taskTheme.value)) {
    taskTheme.value = themes[0]?.id || "";
  }
}

function addTheme() {
  const name = themeNameInput.value.trim();

  if (!name) {
    showMessage(themeMessage, "Please enter a theme name.");
    themeNameInput.focus();
    return;
  }

  const duplicate = themes.some(theme =>
    theme.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    showMessage(themeMessage, "That theme already exists.");
    return;
  }

  const theme = {
    id: makeId(),
    name,
    color: themeColorInput.value
  };

  themes.push(theme);
  activeTheme = theme.id;
  themeNameInput.value = "";

  clearMessage(themeMessage);
  renderAll();
  taskInput.focus();
}

function deleteTheme(themeId) {
  const theme = themes.find(item => item.id === themeId);
  if (!theme) return;

  const hasTasks = tasks.some(task => task.themeId === themeId);

  const confirmation = hasTasks
    ? "Delete the theme '" + theme.name +
      "' and all tasks inside it?"
    : "Delete the theme '" + theme.name + "'?";

  if (!confirm(confirmation)) return;

  themes = themes.filter(item => item.id !== themeId);
  tasks = tasks.filter(task => task.themeId !== themeId);

  if (activeTheme === themeId) activeTheme = "all";

  renderAll();
}

function addTask(event) {
  event.preventDefault();

  const title = taskInput.value.trim();

  if (!title) {
    showMessage(taskMessage, "Please enter the task.");
    taskInput.focus();
    return;
  }

  if (!themes.length) {
    showMessage(taskMessage, "Please create a theme first.");
    return;
  }

  const themeId = taskTheme.value;
  if (!themes.some(theme => theme.id === themeId)) {
    showMessage(taskMessage, "Please choose a valid theme.");
    return;
  }

  const task = {
    id: makeId(),
    title,
    themeId,
    createdAt: new Date().toISOString(),
    completed: false,
    completedAt: null,
    dueAt: dueDate.value
      ? new Date(dueDate.value).toISOString()
      : null
  };

  tasks.unshift(task);
  taskInput.value = "";
  dueDate.value = "";
  activeTheme = "all";

  clearMessage(taskMessage);
  renderAll();
  taskInput.focus();
}

function toggleTask(taskId, checked) {
  const task = tasks.find(item => item.id === taskId);
  if (!task) return;

  task.completed = checked;
  task.completedAt = checked ? new Date().toISOString() : null;

  saveData();
  renderTasks();
}

function deleteTask(taskId) {
  tasks = tasks.filter(task => task.id !== taskId);
  saveData();
  renderTasks();
}

function renderTasks() {
  taskList.replaceChildren();

  const visibleTasks = tasks.filter(task =>
    activeTheme === "all" || task.themeId === activeTheme
  );

  const completedCount = visibleTasks.filter(task =>
    task.completed
  ).length;

  counter.textContent =
    completedCount + " of " + visibleTasks.length + " tasks done";

  if (visibleTasks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = tasks.length === 0
      ? "No tasks yet. Add your first task above!"
      : "No tasks in this theme yet.";
    taskList.appendChild(empty);
    return;
  }

  visibleTasks.forEach(task => {
    const card = document.createElement("article");
    card.className = "task" + (task.completed ? " completed" : "");
    card.style.setProperty("--theme-color",
      getThemeColor(task.themeId));

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label",
      "Mark " + task.title + " as completed");
    checkbox.addEventListener("change", () =>
      toggleTask(task.id, checkbox.checked)
    );

    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const created = document.createElement("div");
    created.textContent = "Added: " + formatDate(task.createdAt);
    meta.appendChild(created);

    const due = document.createElement("div");
    due.textContent = "Due: " + formatDate(task.dueAt);
    meta.appendChild(due);

    if (task.completed && task.completedAt) {
      const completed = document.createElement("div");
      completed.textContent =
        "Completed: " + formatDate(task.completedAt);
      meta.appendChild(completed);
    }

    const category = document.createElement("span");
    category.className = "task-category";
    category.textContent = getThemeName(task.themeId);

    content.append(title, meta, category);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-task";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete task";
    deleteButton.setAttribute("aria-label",
      "Delete task " + task.title);
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    card.append(checkbox, content, deleteButton);
    taskList.appendChild(card);
  });
}

function renderAll() {
  renderThemes();
  renderTasks();
  saveData();
}

document.getElementById("addThemeBtn")
  .addEventListener("click", addTheme);

themeNameInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    addTheme();
  }
});

taskForm.addEventListener("submit", addTask);

filterTheme.addEventListener("change", () => {
  activeTheme = filterTheme.value;
  renderAll();
});

loadData();
renderAll();