const studentForm = document.getElementById("studentForm");
const message = document.getElementById("message");

studentForm.addEventListener("submit", function (event) {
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
    message.textContent = "Please complete all fields.";
    message.style.color = "red";
    return;
  }

  const students = JSON.parse(localStorage.getItem("students") || "[]");

  students.push({
    ...student,
    id: Date.now(),
  });

  localStorage.setItem("students", JSON.stringify(students));

  message.textContent = "Registration successful!";
  message.style.color = "green";

  studentForm.reset();

  console.log("Registered student:", student);
});
