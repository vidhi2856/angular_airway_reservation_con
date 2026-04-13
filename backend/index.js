// Entry point for the backend server
require("dotenv").config();

const { createServer } = require("http");
const app = require("./src/app");
const { connectToDatabase } = require("./src/config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectToDatabase();
    const server = createServer(app);
    server.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Backend server listening on port ${PORT}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
