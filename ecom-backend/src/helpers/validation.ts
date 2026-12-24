import type { Request } from "express";
import validator from "validator";
import type { SignupBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

export const validateUser = (req: Request): void => {
    const { username, email, password, phoneNumber } = (req.body ?? {}) as Partial<SignupBody>;

    if (
        !username ||
        typeof username !== "string" ||
        validator.isEmpty(username.trim())
    ) {
        throw new ErrorHandler(400, "Username is required");
    }

    if (
        !email ||
        typeof email !== "string" ||
        !validator.isEmail(email.trim())
    ) {
        throw new ErrorHandler(400, "Valid email is required");
    }

    if (
        !password ||
        typeof password !== "string" ||
        !validator.isStrongPassword(password)
    ) {
        throw new ErrorHandler(
            400,
            "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol",
        );
    }

    if (
        !phoneNumber ||
        typeof phoneNumber !== "string" ||
        validator.isEmpty(phoneNumber.trim())
    ) {
        throw new ErrorHandler(400, "Phone number is required");
    }
};
