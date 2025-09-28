const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-title");
const dateInput = document.getElementById("todo-date");
const tagsInput = document.getElementById("todo-tags");
const priorityInput = document.getElementById("todo-priority");
const addBtn = document.getElementById("add-todo");
const todoList = document.getElementById("todo-list");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");
const searchInput = document.getElementById("search-todo");
const resetBtn = document.getElementById("reset-todo");
const sortSelect = document.getElementById("sort-todo");

// Array untuk menyimpan todo dengan timestamp untuk urutan
let todos = JSON.parse(localStorage.getItem("todos")) || [];
// Tambah timestamp jika belum ada
todos = todos.map((todo) => ({
  ...todo,
  timestamp: todo.timestamp || Date.now(),
}));

// State untuk undo/redo
let undoStack = [];
let redoStack = [];

// Fungsi untuk menyimpan state untuk undo
function saveState() {
  undoStack.push(JSON.stringify(todos));
  redoStack = []; // Reset redo stack ketika ada perubahan baru
  if (undoStack.length > 10) undoStack.shift(); // Batasi history
}

// Fungsi untuk undo
function undo() {
  if (undoStack.length > 0) {
    redoStack.push(JSON.stringify(todos));
    todos = JSON.parse(undoStack.pop());
    saveTodos();
    renderTodos();
  }
}

// Fungsi untuk redo
function redo() {
  if (redoStack.length > 0) {
    undoStack.push(JSON.stringify(todos));
    todos = JSON.parse(redoStack.pop());
    saveTodos();
    renderTodos();
  }
}

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

  if (e.ctrlKey && e.key === "z") {
    e.preventDefault();
    undo();
  } else if (e.ctrlKey && e.key === "y") {
    e.preventDefault();
    redo();
  }
});

// Simpan ke localStorage
function saveTodos() {
  localStorage.setItem("todos", JSON.stringify(todos));
}

// Render list
function renderTodos() {
  todoList.innerHTML = "";

  let filtered = todos.filter((todo) => {
    if (filterStatus.value !== "all" && todo.status !== filterStatus.value)
      return false;
    if (
      filterPriority.value !== "all" &&
      todo.priority !== filterPriority.value
    )
      return false;
    if (!todo.title.toLowerCase().includes(searchInput.value.toLowerCase()))
      return false;
    return true;
  });

  // Sorting logic
  const [sortBy, sortOrder] = sortSelect.value.split("-");
  filtered.sort((a, b) => {
    switch (sortBy) {
      case "timestamp":
        return sortOrder === "asc"
          ? a.timestamp - b.timestamp
          : b.timestamp - a.timestamp;
      case "date":
        return sortOrder === "asc"
          ? new Date(a.date) - new Date(b.date)
          : new Date(b.date) - new Date(a.date);
      case "priority":
        const priorityValues = { high: 3, medium: 2, low: 1 };
        return sortOrder === "asc"
          ? priorityValues[a.priority] - priorityValues[b.priority]
          : priorityValues[b.priority] - priorityValues[a.priority];
      case "title":
        return sortOrder === "asc"
          ? a.title.localeCompare(b.title)
          : b.title.localeCompare(a.title);
      case "status":
        return sortOrder === "asc"
          ? (a.status === "completed") - (b.status === "completed")
          : (b.status === "completed") - (a.status === "completed");
      default:
        return 0;
    }
  });

  filtered.forEach((todo) => {
    const index = todos.indexOf(todo); // Get actual index in original array
    const li = document.createElement("li");
    li.className = `todo-item ${
      todo.status === "completed" ? "completed" : ""
    }`;
    li.setAttribute("data-id", index);
    li.setAttribute("data-priority", todo.priority);

    // Animasi untuk item baru
    if (todo.timestamp > Date.now() - 1000) {
      li.style.animation = "fadeIn 0.3s ease";
    }
    li.innerHTML = `
      <div class="todo-content">
        <span>${todo.title} (${todo.priority}) ${
      todo.tags.length ? "[" + todo.tags.join(", ") + "]" : ""
    }</span>
        <div class="todo-date">${todo.date || ""}</div>
      </div>
      <div class="actions">
        <button class="edit">Edit</button>
        <button class="delete">Hapus</button>
        <button class="toggle">${
          todo.status === "completed" ? "Undo" : "Selesai"
        }</button>
      </div>
    `;

    // Aksi
    li.querySelector(".delete").onclick = () => {
      if (confirm("Apakah Anda yakin ingin menghapus todo ini?")) {
        todos.splice(index, 1);
        saveTodos();
        renderTodos();
      }
    };

    li.querySelector(".edit").onclick = () => {
      const newTitle = prompt("Edit todo:", todo.title);
      if (newTitle && newTitle.trim()) {
        const trimmedTitle = newTitle.trim();
        if (!todos.some((t) => t.title === trimmedTitle && t !== todo)) {
          todo.title = trimmedTitle;
          saveTodos();
          renderTodos();
        } else {
          alert("Judul todo sudah ada!");
        }
      } else if (newTitle !== null) {
        alert("Judul tidak boleh kosong!");
      }
    };

    li.querySelector(".toggle").onclick = () => {
      todo.status = todo.status === "completed" ? "pending" : "completed";
      saveTodos();
      renderTodos();
    };

    todoList.appendChild(li);
  });

  // Inisialisasi Sortable.js untuk drag & drop
  new Sortable(todoList, {
    animation: 150,
    ghostClass: "sortable-ghost",
    chosenClass: "sortable-chosen",
    onEnd: function (evt) {
      const fromIndex = parseInt(evt.item.getAttribute("data-id"));
      const toIndex = parseInt(
        evt.item.nextSibling
          ? evt.item.nextSibling.getAttribute("data-id")
          : todos.length
      );
      const item = todos[fromIndex];

      todos.splice(fromIndex, 1);
      todos.splice(toIndex > fromIndex ? toIndex - 1 : toIndex, 0, item);
      saveTodos();
      renderTodos();
    },
  });

  updateStats();
}

// Validasi form
function validateTodoForm() {
  let isValid = true;

  // Reset validasi
  todoInput.classList.remove("is-invalid");
  dateInput.classList.remove("is-invalid");

  // Validasi judul
  if (!todoInput.value.trim()) {
    todoInput.classList.add("is-invalid");
    isValid = false;
  } else if (
    todos.some(
      (t) => t.title.toLowerCase() === todoInput.value.trim().toLowerCase()
    )
  ) {
    todoInput.classList.add("is-invalid");
    todoInput.nextElementSibling.textContent =
      "Todo dengan judul yang sama sudah ada!";
    isValid = false;
  }

  // Validasi tanggal
  const selectedDate = new Date(dateInput.value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!dateInput.value) {
    dateInput.classList.add("is-invalid");
    isValid = false;
  } else if (selectedDate < today) {
    dateInput.classList.add("is-invalid");
    dateInput.nextElementSibling.textContent = "Tanggal tidak boleh lampau";
    isValid = false;
  }

  return isValid;
}

// Handler untuk input title (live validation)
todoInput.oninput = () => {
  if (todoInput.value.trim()) {
    if (
      todos.some(
        (t) => t.title.toLowerCase() === todoInput.value.trim().toLowerCase()
      )
    ) {
      todoInput.classList.add("is-invalid");
      todoInput.nextElementSibling.textContent =
        "Todo dengan judul yang sama sudah ada!";
    } else {
      todoInput.classList.remove("is-invalid");
    }
  } else {
    todoInput.classList.add("is-invalid");
    todoInput.nextElementSibling.textContent = "Judul todo tidak boleh kosong";
  }
};

// Handler untuk input date (live validation)
dateInput.onchange = () => {
  const selectedDate = new Date(dateInput.value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!dateInput.value) {
    dateInput.classList.add("is-invalid");
    dateInput.nextElementSibling.textContent = "Tanggal tidak boleh kosong";
  } else if (selectedDate < today) {
    dateInput.classList.add("is-invalid");
    dateInput.nextElementSibling.textContent = "Tanggal tidak boleh lampau";
  } else {
    dateInput.classList.remove("is-invalid");
  }
};

// Set min date untuk input tanggal
dateInput.min = new Date().toISOString().split("T")[0];

// Event listeners untuk filter, search, dan sorting
filterStatus.addEventListener("change", renderTodos);
filterPriority.addEventListener("change", renderTodos);
searchInput.addEventListener("input", renderTodos);
sortSelect.addEventListener("change", renderTodos);

// Fungsi untuk toggle loading state
function toggleLoading(isLoading) {
  const buttonText = addBtn.querySelector(".button-text");
  const loadingSpinner = addBtn.querySelector(".loading-spinner");

  if (isLoading) {
    buttonText.classList.add("d-none");
    loadingSpinner.classList.remove("d-none");
    addBtn.disabled = true;
  } else {
    buttonText.classList.remove("d-none");
    loadingSpinner.classList.add("d-none");
    addBtn.disabled = false;
  }
}

// Tambah todo
todoForm.onsubmit = async (e) => {
  e.preventDefault();

  if (!validateTodoForm()) return;

  toggleLoading(true);

  // Simulasi loading untuk UX yang lebih baik
  await new Promise((resolve) => setTimeout(resolve, 500));
  const title = todoInput.value.trim();
  const date = dateInput.value;
  const tags = tagsInput.value
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t)
    .filter((tag, index, self) => self.indexOf(tag) === index); // Remove duplicate tags

  // Validasi judul
  if (!title) {
    alert("Judul tidak boleh kosong!");
    todoInput.focus();
    return;
  }

  // Validasi judul duplikat (case insensitive)
  if (todos.some((t) => t.title.toLowerCase() === title.toLowerCase())) {
    alert("Todo dengan judul yang sama sudah ada!");
    todoInput.focus();
    return;
  }

  // Tambah todo baru
  try {
    const timestamp = Date.now();
    todos.push({
      title: todoInput.value.trim(),
      date: dateInput.value,
      tags: tagsInput.value
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t),
      priority: priorityInput.value,
      status: "pending",
      timestamp,
      id: `todo-${timestamp}`, // Unique ID untuk setiap todo
    });

    saveTodos();
    renderTodos();

    // Notifikasi sukses
    const toast = document.createElement("div");
    toast.className = "toast success";
    toast.textContent = "Todo berhasil ditambahkan!";
    document.body.appendChild(toast);

    // Hapus toast setelah 3 detik
    setTimeout(() => {
      toast.remove();
    }, 3000);
  } catch (error) {
    console.error("Error adding todo:", error);
    alert("Terjadi kesalahan saat menambahkan todo. Silakan coba lagi.");
  } finally {
    toggleLoading(false);
  }

  // Reset form
  todoForm.reset();
  todoInput.classList.remove("is-invalid");
  dateInput.classList.remove("is-invalid");
  todoInput.focus(); // Focus kembali ke input judul
};

// Statistik
function updateStats() {
  document.getElementById("total-todo").textContent = todos.length;
  document.getElementById("completed-todo").textContent = todos.filter(
    (t) => t.status === "completed"
  ).length;
  document.getElementById("pending-todo").textContent = todos.filter(
    (t) => t.status === "pending"
  ).length;
  document.getElementById("total-tags").textContent = new Set(
    todos.flatMap((t) => t.tags)
  ).size;
}

// Reset
resetBtn.onclick = () => {
  if (confirm("Yakin reset semua todo?")) {
    todos = [];
    saveTodos();
    renderTodos();
  }
};

// Event filter & search
filterStatus.onchange = renderTodos;
filterPriority.onchange = renderTodos;
searchInput.oninput = renderTodos;

// Init
renderTodos();
