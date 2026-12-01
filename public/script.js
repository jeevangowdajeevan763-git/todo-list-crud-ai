// ============================================================================
// SUPABASE CONFIGURATION
// Paste your Supabase Project URL and anon/public key below.
// Find them in: Supabase Dashboard -> Project Settings -> API
//
// SECURITY NOTE:
// - ONLY use the "anon" (public) key in frontend JavaScript.
// - NEVER put the "service_role" key in frontend code.
// ============================================================================
const SUPABASE_URL = "https://okekwxhpsqlsrcuiklnf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Cu2GiaGZIFxMWsTFHLD3IQ_hCbPod1P";

// Initialize the Supabase JavaScript client
const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ============================================================================
// DOM ELEMENTS
// ============================================================================
const todoForm = document.getElementById("todoForm");
const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");
const todoTableBody = document.getElementById("todoTableBody");
const taskCount = document.getElementById("taskCount");
const emptyState = document.getElementById("emptyState");
const loadingState = document.getElementById("loadingState");
const messageBox = document.getElementById("messageBox");

// Edit Modal Elements
const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editTaskId = document.getElementById("editTaskId");
const editTaskInput = document.getElementById("editTaskInput");
const editStatusSelect = document.getElementById("editStatusSelect");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// Delete Confirmation Modal Elements
const deleteModal = document.getElementById("deleteModal");
const deleteTaskPreview = document.getElementById("deleteTaskPreview");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

let pendingDeleteId = null;
let messageTimer = null;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
function showMessage(text, type = "info") {
  messageBox.textContent = text;
  messageBox.className = `message-box ${type}`;

  if (messageTimer) {
    clearTimeout(messageTimer);
  }

  messageTimer = setTimeout(() => {
    messageBox.classList.add("hidden");
  }, 4000);
}

function formatDate(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ensureSupabaseReady() {
  if (!supabaseClient) {
    showMessage(
      "Supabase client failed to initialize. Please refresh the page.",
      "error"
    );
    return false;
  }
  return true;
}

// ============================================================================
// READ: Retrieve all todos from Supabase and display them
// ============================================================================
async function loadTodos() {
  if (!ensureSupabaseReady()) {
    emptyState.classList.remove("hidden");
    return;
  }

  loadingState.classList.remove("hidden");
  emptyState.classList.add("hidden");

  try {
    const { data, error } = await supabaseClient
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    renderTodos(data || []);
  } catch (err) {
    console.error("Error loading todos:", err);
    showMessage(`Error loading tasks: ${err.message}`, "error");
  } finally {
    loadingState.classList.add("hidden");
  }
}

function renderTodos(todos) {
  todoTableBody.innerHTML = "";
  taskCount.textContent = `${todos.length} ${todos.length === 1 ? "task" : "tasks"}`;

  if (todos.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  todos.forEach((todo) => {
    const tr = document.createElement("tr");

    // Task column
    const taskTd = document.createElement("td");
    taskTd.textContent = todo.task;
    if (todo.status === "Completed") {
      taskTd.classList.add("task-completed");
    }

    // Status column (click to toggle Pending <-> Completed)
    const statusTd = document.createElement("td");
    const statusBtn = document.createElement("button");
    statusBtn.type = "button";
    statusBtn.textContent = todo.status;
    statusBtn.title = "Click to toggle status";
    statusBtn.className =
      todo.status === "Completed"
        ? "status-btn status-completed"
        : "status-btn status-pending";
    statusBtn.addEventListener("click", () => updateStatus(todo.id, todo.status));
    statusTd.appendChild(statusBtn);

    // Created At column
    const dateTd = document.createElement("td");
    dateTd.className = "date-text";
    dateTd.textContent = formatDate(todo.created_at);

    // Actions column (Edit & Delete buttons)
    const actionsTd = document.createElement("td");
    const actionDiv = document.createElement("div");
    actionDiv.className = "action-buttons";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.className = "btn btn-edit";
    editBtn.addEventListener("click", () => editTodo(todo));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.addEventListener("click", () => openDeleteConfirmation(todo));

    actionDiv.appendChild(editBtn);
    actionDiv.appendChild(deleteBtn);
    actionsTd.appendChild(actionDiv);

    tr.appendChild(taskTd);
    tr.appendChild(statusTd);
    tr.appendChild(dateTd);
    tr.appendChild(actionsTd);

    todoTableBody.appendChild(tr);
  });
}

// ============================================================================
// CREATE: Add a new todo and save it to Supabase
// ============================================================================
async function addTodo(event) {
  event.preventDefault();

  if (!ensureSupabaseReady()) return;

  const taskText = taskInput.value.trim();

  // Prevent empty tasks from being submitted
  if (taskText === "") {
    showMessage("Please enter a task before submitting.", "error");
    taskInput.focus();
    return;
  }

  addTaskBtn.disabled = true;
  addTaskBtn.textContent = "Adding...";

  try {
    const { error } = await supabaseClient
      .from("todos")
      .insert([{ task: taskText, status: "Pending" }]);

    if (error) {
      throw error;
    }

    taskInput.value = "";
    showMessage("Task added successfully!", "success");
    await loadTodos();
  } catch (err) {
    console.error("Error adding todo:", err);
    showMessage(`Error adding task: ${err.message}`, "error");
  } finally {
    addTaskBtn.disabled = false;
    addTaskBtn.textContent = "Add Task";
  }
}

// ============================================================================
// UPDATE: Open edit modal, update task details, or toggle status in Supabase
// ============================================================================
function editTodo(todo) {
  editTaskId.value = todo.id;
  editTaskInput.value = todo.task;
  editStatusSelect.value = todo.status;
  editModal.classList.remove("hidden");
  editTaskInput.focus();
}

function closeEditModal() {
  editModal.classList.add("hidden");
  editForm.reset();
}

async function updateTodo(event) {
  event.preventDefault();

  if (!ensureSupabaseReady()) return;

  const rawId = editTaskId.value;
  const id = /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  const updatedTask = editTaskInput.value.trim();
  const updatedStatus = editStatusSelect.value;

  if (updatedTask === "") {
    showMessage("Task cannot be empty.", "error");
    editTaskInput.focus();
    return;
  }

  try {
    const { error } = await supabaseClient
      .from("todos")
      .update({ task: updatedTask, status: updatedStatus })
      .eq("id", id);

    if (error) {
      throw error;
    }

    closeEditModal();
    showMessage("Task updated successfully!", "success");
    await loadTodos();
  } catch (err) {
    console.error("Error updating todo:", err);
    showMessage(`Error updating task: ${err.message}`, "error");
  }
}

async function updateStatus(id, currentStatus) {
  if (!ensureSupabaseReady()) return;

  const newStatus = currentStatus === "Pending" ? "Completed" : "Pending";

  try {
    const { error } = await supabaseClient
      .from("todos")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      throw error;
    }

    showMessage(`Status changed to ${newStatus}.`, "success");
    await loadTodos();
  } catch (err) {
    console.error("Error updating status:", err);
    showMessage(`Error changing status: ${err.message}`, "error");
  }
}

// ============================================================================
// DELETE: Ask confirmation and delete a todo from Supabase
// ============================================================================
function openDeleteConfirmation(todo) {
  pendingDeleteId = todo.id;
  deleteTaskPreview.textContent = todo.task;
  deleteModal.classList.remove("hidden");
}

function closeDeleteModal() {
  pendingDeleteId = null;
  deleteModal.classList.add("hidden");
}

async function deleteTodo() {
  if (!ensureSupabaseReady() || pendingDeleteId === null) return;

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting...";

  try {
    const { error } = await supabaseClient
      .from("todos")
      .delete()
      .eq("id", pendingDeleteId);

    if (error) {
      throw error;
    }

    closeDeleteModal();
    showMessage("Task deleted successfully!", "success");
    await loadTodos();
  } catch (err) {
    console.error("Error deleting todo:", err);
    showMessage(`Error deleting task: ${err.message}`, "error");
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete";
  }
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================
todoForm.addEventListener("submit", addTodo);
editForm.addEventListener("submit", updateTodo);
cancelEditBtn.addEventListener("click", closeEditModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
confirmDeleteBtn.addEventListener("click", deleteTodo);

editModal.addEventListener("click", (event) => {
  if (event.target === editModal) closeEditModal();
});
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

// Load tasks from Supabase when the page opens
document.addEventListener("DOMContentLoaded", loadTodos);
