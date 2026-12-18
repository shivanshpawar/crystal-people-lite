# REST API

The API is implemented with Next.js Route Handlers. Requests use the signed-in Supabase SSR cookie session. Every response is JSON with `Cache-Control: private, no-store`.

## Response envelope

Successful requests use:

```json
{
  "success": true,
  "data": {}
}
```

Errors use safe messages and stable codes:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request."
  }
}
```

The server does not return raw database errors, secrets or stack traces. The shared TypeScript definitions are in [src/types/api.types.ts](../src/types/api.types.ts).

## Endpoints

| Method and path                                     | Access                                      | Purpose                                          |
| --------------------------------------------------- | ------------------------------------------- | ------------------------------------------------ |
| `GET /api/me`                                       | Any authenticated user with a valid profile | Return the caller's profile                      |
| `GET /api/manager/overview`                         | Manager                                     | Monthly completion, ratings and trend            |
| `GET /api/manager/employees`                        | Manager                                     | Searchable employee directory and monthly status |
| `GET /api/manager/employees/{employeeId}/reviews`   | Manager                                     | One employee's review history                    |
| `POST /api/manager/reviews`                         | Manager                                     | Create a monthly review                          |
| `GET /api/employee/reviews`                         | Employee                                    | The caller's review history and trend            |
| `POST /api/manager/employees/{employeeId}/insights` | Manager                                     | Generate coaching for a selected employee        |
| `POST /api/employee/insights`                       | Employee                                    | Generate coaching from the caller's history      |

Unauthorized callers receive `401 UNAUTHENTICATED`. Authenticated users without the required role receive `403 FORBIDDEN`. A missing or non-employee review target returns `404 EMPLOYEE_NOT_FOUND`. Invalid UUIDs and query parameters return `400 VALIDATION_ERROR`.

## Query parameters

`GET /api/manager/overview` accepts `month=YYYY-MM`. If omitted, the API uses the current calendar month in Asia/Kolkata.

`GET /api/manager/employees` accepts:

- `month=YYYY-MM`, defaulting to the current month in Asia/Kolkata.
- `search`, a case-insensitive substring of employee name or code, up to 100 characters.
- `department`, a case-insensitive exact department name, up to 100 characters.
- `status=completed` or `status=pending`.

Unknown or repeated query parameters are rejected. The directory is ordered by employee code. `totalEmployees` is the number of employees before filters; `count` and `employees` reflect the filters.

## Profile

Names, IDs, timestamps and score values in these examples are illustrative; live responses use database records.

`GET /api/me` returns the authenticated user's necessary profile fields:

```http
GET /api/me
Cookie: <Supabase SSR session>
```

```json
{
  "success": true,
  "data": {
    "id": "ab30a207-15f0-44ab-b905-7f143f38ad49",
    "fullName": "Vikram Sen",
    "employeeCode": "MGR001",
    "department": "Operations",
    "jobTitle": "Department Manager",
    "role": "manager"
  }
}
```

## Manager overview

`GET /api/manager/overview?month=2026-12` returns six trend points, oldest first. Averages are rounded to two decimal places and are `null` when there are no submitted ratings. Completion is `0` when the directory is empty.

```json
{
  "success": true,
  "data": {
    "month": "2026-12",
    "totalEmployees": 20,
    "completedReviews": 12,
    "pendingReviews": 8,
    "completionPercentage": 60,
    "averageOverallRating": 4.17,
    "averageOutputQuality": 4.25,
    "averageAttendance": 4.08,
    "averageTeamwork": 4.17,
    "pendingEmployees": [
      {
        "id": "ab30a207-15f0-44ab-b905-7f143f38ad49",
        "fullName": "Aditi Kulkarni",
        "employeeCode": "EMP020",
        "department": "Engineering",
        "jobTitle": "Software Engineer"
      }
    ],
    "trend": [
      {
        "month": "2026-07",
        "averageOverallRating": 4.1,
        "averageOutputQuality": 4.2,
        "averageAttendance": 4,
        "averageTeamwork": 4.1
      },
      {
        "month": "2026-08",
        "averageOverallRating": 4.1,
        "averageOutputQuality": 4.2,
        "averageAttendance": 4,
        "averageTeamwork": 4.1
      },
      {
        "month": "2026-09",
        "averageOverallRating": 4.1,
        "averageOutputQuality": 4.2,
        "averageAttendance": 4,
        "averageTeamwork": 4.1
      },
      {
        "month": "2026-10",
        "averageOverallRating": 4.1,
        "averageOutputQuality": 4.2,
        "averageAttendance": 4,
        "averageTeamwork": 4.1
      },
      {
        "month": "2026-11",
        "averageOverallRating": 4.1,
        "averageOutputQuality": 4.2,
        "averageAttendance": 4,
        "averageTeamwork": 4.1
      },
      {
        "month": "2026-12",
        "averageOverallRating": 4.17,
        "averageOutputQuality": 4.25,
        "averageAttendance": 4.08,
        "averageTeamwork": 4.17
      }
    ]
  }
}
```

The values are illustrative; the API calculates them from the current database records.

## Employee directory and history

`GET /api/manager/employees?month=2026-12&search=emp&department=Engineering&status=completed` returns:

```json
{
  "success": true,
  "data": {
    "month": "2026-12",
    "totalEmployees": 20,
    "count": 1,
    "employees": [
      {
        "id": "ab30a207-15f0-44ab-b905-7f143f38ad49",
        "fullName": "Kavya Iyer",
        "employeeCode": "EMP014",
        "department": "Engineering",
        "jobTitle": "Software Engineer",
        "status": "completed",
        "review": {
          "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
          "reviewMonth": "2026-12",
          "outputQuality": 4,
          "attendance": 5,
          "teamwork": 4,
          "overallRating": 4.33
        }
      }
    ]
  }
}
```

A pending employee has `"status": "pending"` and `"review": null`.

`GET /api/manager/employees/{employeeId}/reviews` returns the target's basic profile and reviews ordered by month descending. Each review contains the individual scores, calculated overall rating, comment, and creation/update timestamps.

```http
GET /api/manager/employees/ab30a207-15f0-44ab-b905-7f143f38ad49/reviews
Cookie: <manager Supabase SSR session>
```

```json
{
  "success": true,
  "data": {
    "employee": {
      "id": "ab30a207-15f0-44ab-b905-7f143f38ad49",
      "fullName": "Kavya Iyer",
      "employeeCode": "EMP014",
      "department": "Engineering",
      "jobTitle": "Software Engineer"
    },
    "reviews": [
      {
        "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
        "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
        "reviewMonth": "2026-12",
        "outputQuality": 4,
        "attendance": 5,
        "teamwork": 4,
        "overallRating": 4.33,
        "comment": "Consistently delivers reliable work and supports colleagues.",
        "createdAt": "2026-12-12T09:00:00+00:00",
        "updatedAt": "2026-12-12T09:00:00+00:00"
      }
    ]
  }
}
```

`GET /api/employee/reviews` has no query parameters. It derives the employee ID from the authenticated session and returns that employee's profile, latest review or `null`, newest-first history, and a chronological trend.

```http
GET /api/employee/reviews
Cookie: <employee Supabase SSR session>
```

```json
{
  "success": true,
  "data": {
    "employee": {
      "id": "ab30a207-15f0-44ab-b905-7f143f38ad49",
      "fullName": "Arjun Kumar",
      "employeeCode": "EMP013",
      "department": "Engineering",
      "jobTitle": "Software Engineer",
      "role": "employee"
    },
    "latestReview": {
      "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
      "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
      "reviewMonth": "2026-12",
      "outputQuality": 4,
      "attendance": 5,
      "teamwork": 4,
      "overallRating": 4.33,
      "comment": "Consistently delivers reliable work and supports colleagues.",
      "createdAt": "2026-12-12T09:00:00+00:00",
      "updatedAt": "2026-12-12T09:00:00+00:00"
    },
    "reviews": [
      {
        "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
        "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
        "reviewMonth": "2026-12",
        "outputQuality": 4,
        "attendance": 5,
        "teamwork": 4,
        "overallRating": 4.33,
        "comment": "Consistently delivers reliable work and supports colleagues.",
        "createdAt": "2026-12-12T09:00:00+00:00",
        "updatedAt": "2026-12-12T09:00:00+00:00"
      }
    ],
    "trend": [
      {
        "month": "2026-12",
        "outputQuality": 4,
        "attendance": 5,
        "teamwork": 4,
        "overallRating": 4.33
      }
    ]
  }
}
```

For a user without a submitted review, `latestReview` is `null` and `reviews` and `trend` are empty arrays.

## Create a review

A manager sends all required fields from the trusted application origin:

```http
POST /api/manager/reviews
Origin: https://people.example.com
Content-Type: application/json
Cookie: <manager Supabase SSR session>

{
  "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
  "reviewMonth": "2026-12",
  "outputQuality": 4,
  "attendance": 5,
  "teamwork": 4,
  "comment": "Consistently delivers reliable work and supports colleagues."
}
```

The server rejects malformed UUIDs, invalid months and future months. It accepts current or past valid calendar months. Ratings must be integers from 1 to 5. The comment is trimmed and must contain 1 to 2,000 characters. Unknown fields are rejected. The manager ID and timestamps come from the authenticated server context and database. PostgreSQL enforces uniqueness for each employee and month. The endpoint returns `201 Created`.

```json
{
  "success": true,
  "data": {
    "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
    "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
    "reviewMonth": "2026-12",
    "outputQuality": 4,
    "attendance": 5,
    "teamwork": 4,
    "overallRating": 4.33,
    "comment": "Consistently delivers reliable work and supports colleagues.",
    "createdAt": "2026-12-12T09:00:00+00:00",
    "updatedAt": "2026-12-12T09:00:00+00:00"
  }
}
```

Overall rating is the arithmetic mean of the three original scores, rounded to two decimal places. It is not stored in PostgreSQL. The API has no review update or delete endpoint.

## Crystal Insights

Both insight endpoints accept only a same-origin JSON `POST` with body `{}`, no query parameters and a 16 KiB request limit:

- `POST /api/manager/employees/{employeeId}/insights`: manager-only; employee UUID is in the path.
- `POST /api/employee/insights`: employee-only; identity comes from the session; supplied IDs are rejected.

A nonempty history returns `audience`, `generatedAt`, `analytics`, `insufficientData` and `insights`. Empty history returns `insufficientData: true` and `insights: null` without calling Gemini. See [Architecture and Security](ARCHITECTURE.md#crystal-insights) for data handling and model boundaries.

Both requests use an empty JSON object and require a valid same-origin session:

```http
POST /api/manager/employees/ab30a207-15f0-44ab-b905-7f143f38ad49/insights
Origin: https://people.example.com
Content-Type: application/json
Cookie: <manager Supabase SSR session>

{}
```

```http
POST /api/employee/insights
Origin: https://people.example.com
Content-Type: application/json
Cookie: <employee Supabase SSR session>

{}
```

```json
{
  "success": true,
  "data": {
    "audience": "employee",
    "generatedAt": "2026-12-18T10:15:00.000Z",
    "insufficientData": false,
    "analytics": {
      "reviewCount": 3,
      "analyzedReviewCount": 3,
      "reviewPeriod": { "from": "2026-10", "to": "2026-12" },
      "latestOverall": 4.33,
      "averageOverall": 4.11,
      "averageOutputQuality": 4,
      "averageAttendance": 4.33,
      "averageTeamwork": 4,
      "latestCriteria": {
        "outputQuality": 4,
        "attendance": 5,
        "teamwork": 4
      },
      "criterionAverages": {
        "outputQuality": 4,
        "attendance": 4.33,
        "teamwork": 4
      },
      "historical": [
        {
          "month": "2026-10",
          "outputQuality": 4,
          "attendance": 4,
          "teamwork": 4,
          "overallRating": 4
        },
        {
          "month": "2026-11",
          "outputQuality": 4,
          "attendance": 4,
          "teamwork": 4,
          "overallRating": 4
        },
        {
          "month": "2026-12",
          "outputQuality": 4,
          "attendance": 5,
          "teamwork": 4,
          "overallRating": 4.33
        }
      ],
      "change": {
        "overall": 0.33,
        "outputQuality": 0,
        "attendance": 1,
        "teamwork": 0,
        "consecutiveCalendarMonths": true
      },
      "strongestCriteria": ["attendance"],
      "weakestCriteria": ["outputQuality", "teamwork"],
      "limitedHistory": true
    },
    "insights": {
      "summary": "The latest results show steady performance across the reviewed areas.",
      "trendInterpretation": "Attendance improved in the latest consecutive month.",
      "strengths": [
        {
          "title": "Consistent delivery",
          "explanation": "Recent output ratings remained steady.",
          "evidenceMonths": ["2026-11", "2026-12"]
        }
      ],
      "developmentAreas": [
        {
          "title": "Build on attendance progress",
          "explanation": "Recent ratings show room for continued consistency.",
          "evidenceMonths": ["2026-11"],
          "recommendedAction": "Review routines that support consistent attendance."
        }
      ],
      "developmentPlan": {
        "days30": ["Agree on one practical routine."],
        "days60": ["Review progress with a manager."],
        "days90": ["Assess whether the routine remains useful."]
      },
      "recommendations": ["Discuss the plan with a manager."],
      "limitations": ["Use these suggestions as coaching prompts."]
    }
  }
}
```

The exact generated prose varies. Zod checks the output contract and evidence months before returning it.

## Request security and errors

Mutation requests require `Origin` to equal the configured `APP_ORIGIN` and the request `Host` to match that origin. The body must be `application/json` and no larger than 16 KiB. Duplicate query parameters are rejected. Success and error responses are private and uncached.

| HTTP | Code                                   | Meaning                                               |
| ---- | -------------------------------------- | ----------------------------------------------------- |
| 400  | `VALIDATION_ERROR`                     | Invalid path, query, JSON body, month, score or field |
| 401  | `UNAUTHENTICATED`                      | Missing or invalid session                            |
| 403  | `FORBIDDEN` / `INVALID_ORIGIN`         | Insufficient role/profile access or untrusted origin  |
| 404  | `EMPLOYEE_NOT_FOUND`                   | Target does not exist as an employee                  |
| 409  | `DUPLICATE_REVIEW`                     | A review already exists for that employee and month   |
| 413  | `PAYLOAD_TOO_LARGE`                    | Request body exceeds 16 KiB                           |
| 415  | `UNSUPPORTED_MEDIA_TYPE`               | Request is not JSON                                   |
| 429  | `AI_RATE_LIMITED`                      | Insight rate limit reached                            |
| 500  | `INTERNAL_ERROR`                       | Unexpected application error                          |
| 502  | `UPSTREAM_ERROR`                       | Authentication/data service failure                   |
| 502  | `AI_INVALID_OUTPUT` / `AI_UNAVAILABLE` | Invalid model response or provider failure            |
| 503  | `AI_NOT_CONFIGURED`                    | Gemini settings are unavailable                       |
| 504  | `AI_TIMEOUT`                           | Gemini request timed out                              |
