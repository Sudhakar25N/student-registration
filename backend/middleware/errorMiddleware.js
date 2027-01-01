const errorMiddleware = (err, req, res, next) => {
  console.error("Backend Error:", err.message);

  // Duplicate email error
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "This email is already registered.",
    });
  }

  // Invalid JSON error
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format.",
    });
  }

  // General server error
  res.status(500).json({
    success: false,
    message: "Internal server error. Please try again later.",
  });
};

module.exports = errorMiddleware;
