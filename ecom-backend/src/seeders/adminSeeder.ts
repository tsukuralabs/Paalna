import "dotenv/config";
import bcrypt from "bcryptjs";

const sequelize = require("../config/db");
const User = require("../models/userModels");

const createAdmin = async () => {
  try {
    const username = process.env.ADMIN_USERNAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const phoneNumber = process.env.ADMIN_PHONE_NUMBER?.trim();

    // Validate environment variables
    if (!username || !email || !password || !phoneNumber) {
      throw new Error("Missing admin environment variables.");
    }

    // Validate database connection
    await sequelize.authenticate();

    // Check whether admin already exists
    const existingAdmin = await User.findOne({
      where: { email },
    });

    if (existingAdmin) {
      if (!existingAdmin.isAdmin) {
        throw new Error(
          "This email already belongs to a regular user. No changes made.",
        );
      }

      console.log("Admin account already exists.");
      return;
    }

    // Hash admin password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create initial admin
    await User.create({
      username,
      email,
      password: hashedPassword,
      phoneNumber,
      isAdmin: true,
    });

    console.log("Admin account created successfully.");
  } catch (error) {
    console.error("Admin Seeder Error:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

createAdmin();
