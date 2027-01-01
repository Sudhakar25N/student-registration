const API_URL = "https://studenthub-backend-hmlm.onrender.com/api/students";

const studentForm = document.getElementById("studentForm");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitBtn");

let students = [];
let editingId = null;
let isLoadingStudents = true;
let loadError = null;

/* =====================================
   API RESPONSE HANDLING
===================================== */

async function getResponseData(response) {
  try {
    return await response.json();
  } catch (error) {
    throw new Error("The server returned an invalid response.");
  }
}

/* =====================================
   LOAD STUDENTS FROM MYSQL
===================================== */

async function loadStudents() {
  isLoadingStudents = true;
  loadError = null;
  renderAll();

  try {
    const response = await fetch(API_URL);
    const data = await getResponseData(response);

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load students.");
    }

    students = Array.isArray(data.students) ? data.students : [];
  } catch (error) {
    console.error("Loading students failed:", error);
    loadError = error.message || "Unable to connect to the backend.";
    showMessage(
      "Unable to connect to the backend. Please check that your server is running.",
      "error",
    );
  } finally {
    isLoadingStudents = false;
    renderAll();
  }
}

/* =====================================
   PAGE NAVIGATION
===================================== */

function showPage(pageName) {
  const titles = {
    dashboard: "Dashboard",
    students: "Students",
    registration: "Register Student",
  };

  // Check whether the requested page exists
  if (!titles[pageName]) {
    console.error("Invalid page:", pageName);
    return;
  }

  // Hide all pages and show selected page
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageName + "Page");

  if (!selectedPage) {
    console.error("Page element not found:", pageName);
    return;
  }

  selectedPage.classList.add("active");

  // Update sidebar navigation
  document.querySelectorAll(".nav-link").forEach((button) => {
    const isActive = button.dataset.page === pageName;

    button.classList.toggle("active", isActive);

    if (isActive) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  // Update page heading and breadcrumb
  document.getElementById("pageHeading").textContent = titles[pageName];

  document.getElementById("breadcrumbPage").textContent = titles[pageName];

  // Reset form when opening registration normally
  if (pageName === "registration" && editingId === null) {
    resetForm();
  }

  renderAll();
}

/* =====================================
   NAVIGATION BUTTON EVENTS
===================================== */

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// Top registration button
document.getElementById("topRegisterBtn").addEventListener("click", () => {
  resetForm();
  showPage("registration");
});

// View all students
document.getElementById("viewAllBtn").addEventListener("click", () => {
  showPage("students");
});

// Cancel registration
document.getElementById("cancelBtn").addEventListener("click", () => {
  resetForm();
  showPage("students");
});

/* =====================================
   DASHBOARD STATISTICS
===================================== */

function getLatestStudents(limit = students.length) {
  return [...students]
    .sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;

      if (dateA && dateB && dateA !== dateB) {
        return dateB - dateA;
      }

      return Number(b.id) - Number(a.id);
    })
    .slice(0, limit);
}

function renderDashboard() {
  const totalStudents = document.getElementById("totalStudents");
  const totalDepartments = document.getElementById("totalDepartments");
  const firstYearStudents = document.getElementById("firstYearStudents");
  const recentTable = document.getElementById("recentStudents");

  if (isLoadingStudents) {
    totalStudents.textContent = "…";
    totalDepartments.textContent = "…";
    firstYearStudents.textContent = "…";
    recentTable.setAttribute("aria-busy", "true");
    recentTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-row">Loading recent registrations…</td>
      </tr>
    `;
    return;
  }

  recentTable.setAttribute("aria-busy", "false");

  if (loadError) {
    totalStudents.textContent = "—";
    totalDepartments.textContent = "—";
    firstYearStudents.textContent = "—";
    recentTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-row">
          Unable to load registrations. Check your backend connection and refresh the page.
        </td>
      </tr>
    `;
    return;
  }

  totalStudents.textContent = students.length;

  const departments = new Set(
    students
      .map((student) =>
        String(student.department || "")
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean),
  );
  totalDepartments.textContent = departments.size;

  const firstYearCount = students.filter(
    (student) =>
      String(student.year || "")
        .trim()
        .toLowerCase() === "1st year",
  ).length;
  firstYearStudents.textContent = firstYearCount;

  const recent = getLatestStudents(5);
  recentTable.innerHTML = "";

  if (recent.length === 0) {
    recentTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-row">No students registered yet.</td>
      </tr>
    `;
    return;
  }

  recent.forEach((student) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><div class="student-name">${escapeHTML(student.name)}</div></td>
      <td>${escapeHTML(student.email)}</td>
      <td>${escapeHTML(student.department)}</td>
      <td><span class="year-badge">${escapeHTML(student.year)}</span></td>
    `;
    recentTable.appendChild(row);
  });
}

/* =====================================
   ESCAPE HTML
===================================== */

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

/* =====================================
   DISPLAY STUDENT RECORDS
===================================== */

function renderStudents() {
  const table = document.getElementById("studentsTable");
  const count = document.getElementById("tableCount");
  const search = document
    .getElementById("searchInput")
    .value.trim()
    .toLowerCase();
  const department = document.getElementById("departmentFilter").value;
  const year = document.getElementById("yearFilter").value;
  const exportButton = document.getElementById("exportBtn");

  table.setAttribute("aria-busy", String(isLoadingStudents));

  if (isLoadingStudents) {
    table.innerHTML = `
      <tr><td colspan="5" class="empty-row">Loading student records…</td></tr>
    `;
    count.textContent = "Loading student records…";
    exportButton.disabled = true;
    return;
  }

  if (loadError) {
    table.innerHTML = `
      <tr>
        <td colspan="5" class="empty-row">
          Unable to load student records. Check your backend connection and refresh the page.
        </td>
      </tr>
    `;
    count.textContent = "Student records are currently unavailable.";
    exportButton.disabled = true;
    return;
  }

  const filtered = getLatestStudents().filter((student) => {
    const name = String(student.name || "").toLowerCase();
    const email = String(student.email || "").toLowerCase();
    const phone = String(student.phone || "").toLowerCase();

    const matchesSearch =
      name.includes(search) || email.includes(search) || phone.includes(search);
    const matchesDepartment = !department || student.department === department;
    const matchesYear = !year || student.year === year;

    return matchesSearch && matchesDepartment && matchesYear;
  });

  table.innerHTML = "";
  exportButton.disabled = students.length === 0;

  if (filtered.length === 0) {
    const emptyText =
      students.length === 0
        ? "No students registered yet."
        : "No matching student records found.";

    table.innerHTML = `
      <tr><td colspan="5" class="empty-row">${emptyText}</td></tr>
    `;
  } else {
    filtered.forEach((student) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>
          <div class="student-name">${escapeHTML(student.name)}</div>
          <div class="student-email">${escapeHTML(student.email)}</div>
        </td>
        <td>${escapeHTML(student.phone || "")}</td>
        <td>${escapeHTML(student.department)}</td>
        <td><span class="year-badge">${escapeHTML(student.year)}</span></td>
        <td>
          <button
            type="button"
            class="action-btn edit-btn"
            data-action="edit"
            data-id="${escapeHTML(student.id)}"
            aria-label="Edit ${escapeHTML(student.name)}"
          >Edit</button>
          <button
            type="button"
            class="action-btn delete-btn"
            data-action="delete"
            data-id="${escapeHTML(student.id)}"
            aria-label="Delete ${escapeHTML(student.name)}"
          >Delete</button>
        </td>
      `;
      table.appendChild(row);
    });
  }

  count.textContent = `Showing ${filtered.length} of ${students.length} students`;
}

/* =====================================
   EDIT AND DELETE BUTTON EVENTS
===================================== */

document.getElementById("studentsTable").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const id = Number(button.dataset.id);

  const action = button.dataset.action;

  if (!Number.isInteger(id) || id <= 0) {
    return;
  }

  if (action === "edit") {
    editStudent(id);
  }

  if (action === "delete") {
    deleteStudent(id, button);
  }
});

/* =====================================
   EDIT STUDENT
===================================== */

function editStudent(id) {
  if (isLoadingStudents || loadError) return;

  const student = students.find((item) => Number(item.id) === id);

  if (!student) return;

  editingId = id;

  document.getElementById("name").value = student.name;

  document.getElementById("email").value = student.email;

  document.getElementById("phone").value = student.phone || "";

  document.getElementById("department").value = student.department;

  document.getElementById("year").value = student.year;

  document.getElementById("formHeading").textContent = "Edit Student Details";

  submitButton.textContent = "Update Student";

  showPage("registration");
}

/* =====================================
   DELETE STUDENT
===================================== */

async function deleteStudent(id, button) {
  if (isLoadingStudents || loadError) return;

  const student = students.find((item) => Number(item.id) === id);

  if (!student) return;

  const confirmed = confirm(`Are you sure you want to delete ${student.name}?`);

  if (!confirmed) return;

  button.disabled = true;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    const data = await getResponseData(response);

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to delete student.");
    }

    await loadStudents();

    alert("Student deleted successfully!");
  } catch (error) {
    console.error("Delete failed:", error);

    alert(error.message || "Unable to delete student.");

    button.disabled = false;
  }
}

/* =====================================
   RESET REGISTRATION FORM
===================================== */

function resetForm() {
  studentForm.reset();

  editingId = null;

  document.getElementById("formHeading").textContent = "Student Registration";

  submitButton.textContent = "Register Student";

  submitButton.disabled = false;

  message.textContent = "";

  message.className = "message";
}

/* =====================================
   REGISTER OR UPDATE STUDENT
===================================== */

studentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Read form values
  const student = {
    name: document.getElementById("name").value.trim(),

    email: document.getElementById("email").value.trim(),

    phone: document.getElementById("phone").value.trim(),

    department: document.getElementById("department").value,

    year: document.getElementById("year").value,
  };

  // Required field validation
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

  // Name validation
  if (student.name.length < 2) {
    showMessage("Name must contain at least 2 characters.", "error");

    return;
  }

  // Phone validation
  if (!/^[0-9]{10}$/.test(student.phone)) {
    showMessage("Please enter a valid 10-digit phone number.", "error");

    return;
  }

  // Email validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    showMessage("Please enter a valid email address.", "error");

    return;
  }

  const currentEditingId = editingId;

  // Prevent duplicate submissions
  submitButton.disabled = true;

  submitButton.textContent = "Saving...";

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

    const data = await getResponseData(response);

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save student.");
    }

    // Reset form after successful save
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

    if (editingId !== null) {
      submitButton.textContent = "Update Student";
    } else {
      submitButton.textContent = "Register Student";
    }
  }
});

/* =====================================
   DISPLAY FORM FEEDBACK
===================================== */

function showMessage(text, type) {
  message.textContent = text;

  message.className = `message ${type}`;
}

/* =====================================
   SEARCH AND FILTERS
===================================== */

document
  .getElementById("searchInput")
  .addEventListener("input", renderStudents);

document
  .getElementById("departmentFilter")
  .addEventListener("change", renderStudents);

document
  .getElementById("yearFilter")
  .addEventListener("change", renderStudents);

/* =====================================
   CSV EXPORT
===================================== */

// Protect exported CSV cells against spreadsheet formula injection
function escapeCSV(value) {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

document.getElementById("exportBtn").addEventListener("click", () => {
  if (isLoadingStudents || loadError) return;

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

    .map((row) => row.map(escapeCSV).join(","))

    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = "student-records.csv";

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
});

/* =====================================
   REFRESH ALL DISPLAYED INFORMATION
===================================== */

function renderAll() {
  renderDashboard();

  renderStudents();
}

/* =====================================
   INITIAL APPLICATION LOAD
===================================== */

// Load actual student records from MySQL
loadStudents();
