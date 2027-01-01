const API_URL = "http://localhost:5000/api/students";

const studentForm = document.getElementById("studentForm");
const message = document.getElementById("message");

let students = [];
let editingId = null;

// Fetch student records from MySQL through Express
async function loadStudents() {
  try {
    const response = await fetch(API_URL);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load students");
    }

    students = data.students;
    renderAll();
  } catch (error) {
    console.error("Loading students failed:", error);
    students = [];
    renderAll();
    showMessage(
      "Unable to connect to the backend. Please check your server.",
      "error",
    );
  }
}

// Display a page
function showPage(pageName) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  document.getElementById(pageName + "Page").classList.add("active");

  document.querySelectorAll(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  const titles = {
    dashboard: "Dashboard",
    students: "Students",
    registration: "Register Student",
  };

  document.getElementById("pageHeading").textContent = titles[pageName];
  document.getElementById("breadcrumbPage").textContent = titles[pageName];

  if (pageName === "registration" && editingId === null) {
    resetForm();
  }

  renderAll();
}

// Navigation buttons
document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.getElementById("topRegisterBtn").addEventListener("click", () => {
  resetForm();
  showPage("registration");
});

document.getElementById("viewAllBtn").addEventListener("click", () => {
  showPage("students");
});

document.getElementById("cancelBtn").addEventListener("click", () => {
  resetForm();
  showPage("students");
});

// Dashboard statistics


function renderDashboard() {
  // Total students
  document.getElementById("totalStudents").textContent = students.length;

  // Total departments
  const departments = new Set(students.map((student) => student.department));

  document.getElementById("totalDepartments").textContent = departments.size;

  // First-year students
  document.getElementById("firstYearStudents").textContent = students.filter(
    (student) => student.year === "1st Year",
  ).length;

  // Recent registrations
  const recent = students.slice(0, 5);

  const recentTable = document.getElementById("recentStudents");
  recentTable.innerHTML = "";

  if (recent.length === 0) {
    recentTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-row">
          No students registered yet.
        </td>
      </tr>
    `;
    return;
  }

  recent.forEach((student) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <div class="student-name">${escapeHTML(student.name)}</div>
      </td>
      <td>${escapeHTML(student.email)}</td>
      <td>${escapeHTML(student.department)}</td>
      <td>
        <span class="year-badge">${escapeHTML(student.year)}</span>
      </td>
    `;

    recentTable.appendChild(row);
  });
}



// Escape user-provided text
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

// Display student records
function renderStudents() {
  const table = document.getElementById("studentsTable");

  const search = document
    .getElementById("searchInput")
    .value.trim()
    .toLowerCase();

  const department = document.getElementById("departmentFilter").value;
  const year = document.getElementById("yearFilter").value;

  const filtered = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search) ||
      student.email.toLowerCase().includes(search) ||
      String(student.phone || "").includes(search);

    const matchesDepartment = !department || student.department === department;

    const matchesYear = !year || student.year === year;

    return matchesSearch && matchesDepartment && matchesYear;
  });

  table.innerHTML = "";

  if (filtered.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="5" class="empty-row">
          No matching student records found.
        </td>
      </tr>
    `;
  }

  filtered.forEach((student) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <div class="student-name">${escapeHTML(student.name)}</div>
        <div class="student-email">${escapeHTML(student.email)}</div>
      </td>

      <td>${escapeHTML(student.phone || "")}</td>
      <td>${escapeHTML(student.department)}</td>

      <td>
        <span class="year-badge">
          ${escapeHTML(student.year)}
        </span>
      </td>

      <td>
        <button class="action-btn edit-btn"
          data-action="edit" data-id="${student.id}">
          Edit
        </button>

        <button class="action-btn delete-btn"
          data-action="delete" data-id="${student.id}">
          Delete
        </button>
      </td>
    `;

    table.appendChild(row);
  });

  document.getElementById("tableCount").textContent =
    `Showing ${filtered.length} of ${students.length} students`;
}

// Handle Edit and Delete buttons
document.getElementById("studentsTable").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  if (action === "edit") {
    editStudent(id);
  }

  if (action === "delete") {
    deleteStudent(id);
  }
});

// Edit student
function editStudent(id) {
  const student = students.find((item) => Number(item.id) === id);

  if (!student) return;

  editingId = id;

  document.getElementById("name").value = student.name;
  document.getElementById("email").value = student.email;
  document.getElementById("phone").value = student.phone || "";
  document.getElementById("department").value = student.department;
  document.getElementById("year").value = student.year;

  document.getElementById("formHeading").textContent = "Edit Student Details";

  document.getElementById("submitBtn").textContent = "Update Student";

  showPage("registration");
}

// Delete student through backend API
async function deleteStudent(id) {
  const student = students.find((item) => Number(item.id) === id);

  if (!student) return;

  const confirmed = confirm(`Are you sure you want to delete ${student.name}?`);

  if (!confirmed) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to delete student");
    }

    await loadStudents();
    alert("Student deleted successfully!");
  } catch (error) {
    console.error("Delete failed:", error);
    alert(error.message || "Unable to delete student.");
  }
}

// Reset registration form
function resetForm() {
  studentForm.reset();
  editingId = null;

  document.getElementById("formHeading").textContent = "Student Registration";

  document.getElementById("submitBtn").textContent = "Register Student";

  message.textContent = "";
  message.className = "message";
}

// Register or update student through backend API
studentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const student = {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    department: document.getElementById("department").value,
    year: document.getElementById("year").value,
  };

  if (
    !student.name ||
    !student.email ||
    !student.phone ||
    !student.department ||
    !student.year
  ) {
    showMessage("Please complete all fields.", "error");
    return;
  }

  if (!/^[0-9]{10}$/.test(student.phone)) {
    showMessage("Please enter a valid 10-digit phone number.", "error");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    showMessage("Please enter a valid email address.", "error");
    return;
  }

  const submitButton = document.getElementById("submitBtn");
  const currentEditingId = editingId;

  submitButton.disabled = true;

  try {
    const url =
      currentEditingId !== null ? `${API_URL}/${currentEditingId}` : API_URL;

    const response = await fetch(url, {
      method: currentEditingId !== null ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(student),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save student");
    }

    resetForm();

    showMessage(
      currentEditingId !== null
        ? "Student details updated successfully!"
        : "Student registered successfully!",
      "success",
    );

    await loadStudents();
  } catch (error) {
    console.error("Student save failed:", error);
    showMessage(error.message || "Something went wrong.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

// Display feedback
function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
}

// Search and filters
document
  .getElementById("searchInput")
  .addEventListener("input", renderStudents);

document
  .getElementById("departmentFilter")
  .addEventListener("change", renderStudents);

document
  .getElementById("yearFilter")
  .addEventListener("change", renderStudents);

// Export student records to CSV
document.getElementById("exportBtn").addEventListener("click", () => {
  if (students.length === 0) {
    alert("There are no student records to export.");
    return;
  }

  const headers = ["Name", "Email", "Phone", "Department", "Year"];

  const rows = students.map((student) => [
    student.name,
    student.email,
    student.phone || "",
    student.department,
    student.year,
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "student-records.csv";
  link.click();

  URL.revokeObjectURL(url);
});

// Refresh displayed information
function renderAll() {
  renderDashboard();
  renderStudents();
}

// Load actual MySQL records when the page opens
loadStudents();
