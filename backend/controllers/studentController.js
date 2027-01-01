const db = require("../config/db");

// GET: Fetch all students
const getStudents = (req, res, next) => {
  const sql = "SELECT * FROM students ORDER BY created_at DESC";

  db.query(sql, (err, results) => {
    if (err) return next(err);

    res.status(200).json({
      success: true,
      count: results.length,
      students: results,
    });
  });
};

// POST: Register a new student
const createStudent = (req, res, next) => {
  const { name, email, phone, department, year } = req.body;

  if (!name || !email || !department || !year) {
    return res.status(400).json({
      success: false,
      message: "Name, email, department and year are required.",
    });
  }

  const sql = `
        INSERT INTO students (name, email, phone, department, year)
        VALUES (?, ?, ?, ?, ?)
    `;

  const values = [
    name.trim(),
    email.trim(),
    phone ? phone.trim() : null,
    department.trim(),
    year.trim(),
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "This email is already registered.",
        });
      }

      return next(err);
    }

    res.status(201).json({
      success: true,
      message: "Student registered successfully!",
      studentId: result.insertId,
    });
  });
};

// PUT: Update an existing student
const updateStudent = (req, res, next) => {
  const { id } = req.params;
  const { name, email, phone, department, year } = req.body;

  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID.",
    });
  }

  if (!name || !email || !department || !year) {
    return res.status(400).json({
      success: false,
      message: "Name, email, department and year are required.",
    });
  }

  const sql = `
        UPDATE students
        SET name = ?, email = ?, phone = ?, department = ?, year = ?
        WHERE id = ?
    `;

  const values = [
    name.trim(),
    email.trim(),
    phone ? phone.trim() : null,
    department.trim(),
    year.trim(),
    Number(id),
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "This email is already registered.",
        });
      }

      return next(err);
    }

    if (result.affectedRows === 0) {
      return db.query(
        "SELECT id FROM students WHERE id = ?",
        [Number(id)],
        (checkErr, rows) => {
          if (checkErr) return next(checkErr);

          if (rows.length === 0) {
            return res.status(404).json({
              success: false,
              message: "Student not found.",
            });
          }

          res.status(200).json({
            success: true,
            message: "Student details are already up to date.",
          });
        },
      );
    }

    res.status(200).json({
      success: true,
      message: "Student updated successfully!",
    });
  });
};

// DELETE: Delete a student
const deleteStudent = (req, res, next) => {
  const { id } = req.params;

  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID.",
    });
  }

  const sql = "DELETE FROM students WHERE id = ?";

  db.query(sql, [Number(id)], (err, result) => {
    if (err) return next(err);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Student deleted successfully!",
    });
  });
};

module.exports = {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};
