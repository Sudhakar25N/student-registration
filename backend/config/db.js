const mysql = require("mysql2");

// Enable TLS for hosted databases such as TiDB Cloud.
// Local MySQL connections continue to work without TLS.
const isLocalDatabase = ["localhost", "127.0.0.1"].includes(
  process.env.DB_HOST,
);

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 4000,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  ssl: isLocalDatabase
    ? undefined
    : {
        minVersion: "TLSv1.2",
      },
});

// Test database connection
db.getConnection((err, connection) => {
  if (err) {
    console.error("Database connection failed:", err.message);
    return;
  }

  console.log("TiDB/MySQL database connected successfully!");

  connection.release();
});

module.exports = db;
