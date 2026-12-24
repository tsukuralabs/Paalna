# **E-Commerce API Documentation**

Based on your current Express + TypeScript + Sequelize implementation, here's the API documentation for your authentication and recipe routes.

I'll include the HTTP methods, endpoints, authentication requirements, request bodies, responses, status codes, and important backend concepts such as `bcrypt`, `Op.or`, `isDeepStrictEqual`, JSON, JWT, and Sequelize transactions.



Current implementation

API documentation



## **1. Base URL**

```http
http://localhost:PORT/api/v1
```

Replace `PORT` with the port configured in your Express server.

## **2. API Endpoints Overview**

| Method | Endpoint          | Description     | Auth |
| ------ | ----------------- | --------------- | ---- |
| POST   | `/users/signup`   | Register a user | No   |
| POST   | `/users/login`    | Login a user    | No   |
| POST   | `/recipes/create` | Create a recipe | Yes  |

# **3. Authentication APIs**

## **3.1 User Signup**

POST

` /api/v1/users/signup`

**Description:** Registers a new user with username, email, phone number, and password.

**Authentication:** Not required.

**Request Body (JSON)**

```json
{
  "username": "rohit",
  "email": "rohit@example.com",
  "phoneNumber": "+919876543210",
  "password": "Rohit@123"
}
```

**Success Response — 201 Created**

```json
{
  "success": true,
  "message": "User registered successfully.",
  "token": "JWT_TOKEN",
  "user": {
    "userId": 1,
    "username": "rohit",
    "email": "rohit@example.com",
    "phoneNumber": "+919876543210"
  }
}
```

**Error Responses**

| Status | Description                                         |
| ------ | --------------------------------------------------- |
| 400    | Invalid or missing input fields (validation helper) |
| 409    | Email or phone number already exists                |
| 500    | Internal server error                               |

**Important implementation details:**

- `validateUser(req)` validates the incoming signup request.
- `trim()` removes unnecessary whitespace.
- `toLowerCase()` normalizes email addresses.
- `Op.or` checks whether either email or phone number already exists.
- `bcrypt.hash(password, 10)` hashes the password using 10 salt rounds.
- `sequelize.transaction()` ensures the database operation is transactional.
- `generateJwtToken()` generates a JWT after successful database commit.
- Password hashes are never returned in the response.

## **3.2 User Login**

POST

`/api/v1/users/login`

**Description:** Authenticates a user using email or phone number and password.

**Authentication:** Not required.

**Request Body (JSON) — Email Login**

```json
{
  "email": "rohit@example.com",
  "password": "Rohit@123"
}
```

**Request Body (JSON) — Phone Login**

```json
{
  "phoneNumber": "+919876543210",
  "password": "Rohit@123"
}
```

**Success Response — 200 OK**

```json
{
  "message": "Login successful",
  "token": "JWT_TOKEN"
}
```

**Error Responses**

| Status | Description                                |
| ------ | ------------------------------------------ |
| 400    | Missing credentials or invalid field types |
| 401    | Invalid email/phone number or password     |
| 500    | Internal server error                      |

**Important implementation details:**

- `req.body ?? {}` provides an empty object when the request body is nullish.
- `typeof` checks ensure that credentials have the correct data types.
- Email is normalized using `trim().toLowerCase()`.
- `findOne()` retrieves the matching user.
- `bcrypt.compare()` compares the entered password with the stored hash.
- A JWT is generated after successful authentication.

**Important login behavior in your implementation:**

| Provided credentials | Lookup behavior                |
| -------------------- | ------------------------------ |
| Email only           | Matches email                  |
| Phone only           | Matches phone number           |
| Both                 | Matches email AND phone number |
| Neither              | Returns 400                    |

Notice that when both email and phone number are supplied, your code uses `AND` matching, not `OR` matching.

# **4. Recipe APIs**

## **4.1 Create Recipe**

POST

`/api/v1/recipes/create`

Protected

**Description:** Creates a new recipe for the authenticated user.

**Authentication:** Required (JWT).

**Request Headers**

```http
Authorization: Bearer JWT_TOKEN
Content-Type: application/json
```

**Request Body**

The exact JSON request body depends on your `createRecipe` controller and recipe model. It isn't included in the code shared here, so I won't invent its fields.

**Authentication flow:**

1. Client sends a JWT in the Authorization header.
2. `authMiddleware` extracts the token.
3. Middleware verifies the JWT.
4. Authenticated user information is made available to the controller.
5. `createRecipe` handles recipe creation.

**Expected status codes**

The exact response codes depend on your controller implementation. Common possibilities include:

| Status | Meaning                          |
| ------ | -------------------------------- |
| 201    | Recipe created                   |
| 400    | Invalid recipe data              |
| 401    | Missing or invalid JWT           |
| 409    | Duplicate recipe, if implemented |
| 500    | Internal server error            |

# **5. Important Backend Concepts**

These are particularly important because they appear in your implementation or recipe-creation logic.

## **5.1 JSON**

JSON stands for JavaScript Object Notation.

It is a lightweight data-interchange format used for communication between frontend and backend.

Example:

```json
{
  "username": "rohit",
  "email": "rohit@example.com"
}
```

**In Express:**

```typescript
app.use(express.json());
```

This middleware parses incoming JSON request bodies and makes the parsed data available through:

```typescript
req.body
```

Without JSON middleware, Express won't automatically parse JSON request bodies.

## **5.2 bcrypt**

`bcryptjs` is a library used for securely hashing passwords.

**Hashing:**

```typescript
const hashedPassword = await bcrypt.hash(password, 10);
```

- `password`: Original password.
- `10`: Salt rounds.
- `hashedPassword`: Stored password hash.

**Comparing passwords:**

```typescript
const isPasswordValid = await bcrypt.compare(
  password,
  user.password
);
```

You don't decrypt a bcrypt hash. Instead, bcrypt compares the supplied password against the stored hash.

## **5.3 Op.or — Sequelize**

`Op.or` is an operator provided by Sequelize to perform OR-based database queries.

Example:

```typescript
const existingUser = await User.findOne({
  where: {
    [Op.or]: [
      { email: normalizedEmail },
      { phoneNumber: normalizedPhoneNumber }
    ]
  }
});
```

Equivalent SQL:

```sql
SELECT *
FROM Users
WHERE email = 'rohit@example.com'
   OR phoneNumber = '+919876543210'
LIMIT 1;
```

**Meaning:** If either email or phone number matches an existing user, the query returns that user.

## **5.4 Sequelize Transactions**

Transactions help maintain database consistency.

```typescript
const newUser = await sequelize.transaction(
  async (transaction: Transaction) => {
    const user = await User.create(
      {
        username,
        email,
        phoneNumber,
        password: hashedPassword
      },
      { transaction }
    );

    return user;
  }
);
```

A managed transaction automatically:

- Commits when the callback completes successfully.
- Rolls back when an error is thrown.

This prevents partially completed database operations.

## **5.5 JWT — JSON Web Token**

JWT is used for authentication between the client and server.

Your implementation:

```typescript
const token = generateJwtToken({
  userId: user.userId,
  email: user.email
});
```

The token contains claims identifying the authenticated user.

Typical flow:

**Client sends login credentials**

**Backend validates credentials**

**JWT generated and returned**

**Client sends Bearer token**

**authMiddleware verifies token**

**Protected API executes**

## **5.6 isDeepStrictEqual**

`isDeepStrictEqual` is a function from Node.js's built-in `util` module.

```typescript
import { isDeepStrictEqual } from "node:util";
```

It compares two JavaScript values deeply, including nested objects and arrays.

Example:

```typescript
const recipe1 = {
  name: "Pasta",
  ingredients: ["Tomato", "Cheese"]
};

const recipe2 = {
  name: "Pasta",
  ingredients: ["Tomato", "Cheese"]
};

console.log(isDeepStrictEqual(recipe1, recipe2));
// true
```

Unlike reference equality (`===`), it checks the contents of objects.

**Important distinction:**

| Comparison                          | Result |
| ----------------------------------- | ------ |
| `{a: 1} === {a: 1}`                 | false  |
| `isDeepStrictEqual({a: 1}, {a: 1})` | true   |

In recipe creation, this can help compare nested recipe data, such as ingredients and instructions.

However, it only checks structural equality. It does not determine whether two recipes are conceptually the same.

# **6. HTTP Status Codes Reference**

| Code | Meaning               | Usage in your APIs              |
| ---- | --------------------- | ------------------------------- |
| 200  | OK                    | Successful login                |
| 201  | Created               | Successful signup               |
| 400  | Bad Request           | Invalid request data            |
| 401  | Unauthorized          | Invalid credentials or JWT      |
| 403  | Forbidden             | Authenticated but not permitted |
| 404  | Not Found             | Resource doesn't exist          |
| 409  | Conflict              | Duplicate email/phone           |
| 500  | Internal Server Error | Unexpected server failure       |

# **7. Testing Checklist**

Use Postman to verify your APIs.

**API testing progress**

# **0/10**

Signup with valid credentials → 201

Signup with existing email → 409

Signup with existing phone number → 409

Signup with invalid data → 400

Login using email → 200

Login using phone number → 200

Login using incorrect password → 401

Login without credentials → 400

Create recipe without JWT → 401

Create recipe with valid JWT → 201

Reset checklist

**One important note:** Your documentation currently covers only the routes and controller behavior you shared. Recipe request/response schemas, edit, delete, and fetch APIs should be documented when those implementations are available.

I recommend keeping this documentation in a root-level `API_DOCUMENTATION.md` file so it stays alongside your backend project.