import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = require('./app');
const sequelize = require('./src/config/db');

require('./src/models/associations');

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET?.trim()) {
      throw new Error(
        "JWT_SECRET is not configured. Set JWT_SECRET in ecom-backend/.env or environment variables.",
      );
    }

    await sequelize.authenticate();
    console.log('Database connected successfully!');

    await sequelize.sync();
    console.log('Database synced successfully!');

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    await sequelize.close();
    process.exit(1);
  }
};

startServer();

//? Why use export {} ?
/**
 * * Suppose we have 2 files:
 * * server.ts
 * * const app = require('./app');
 * * 
 * * app.ts
 * * const app = require('express')();
 * *
 * * If TypeScript treats both files as global scripts (files without imports or 
 * * exports), both app declarations can exist in the same global scope.
 * * 
 * * We'll get --> Cannot redeclare block-scoped variable 'app'.ts(2451)
 * *
 */

//? What does export {} do?
/**
 * * It tells typescript:
 * * Treat this file as an independent module.
 * * Keep its top-level variables scoped to this file.
 * * Don't expose it's ariables to global scope.
 * *
 */

export { };