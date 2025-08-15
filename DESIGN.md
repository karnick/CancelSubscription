## Next.js + AWS Amplify: Email Registration (DynamoDB)

### Goal
Build a Next.js app with a single form that accepts an email, checks DynamoDB, inserts it if not present, and shows a clear confirmation. Must be deployable on AWS Amplify.

### Tech stack and versions
- Next.js 14 (App Router), React 18
- Node.js 18.x (local and Lambda runtime)
- AWS Amplify CLI v12+
- AWS SDK for JavaScript v3 (DynamoDB DocumentClient)
- TypeScript 5+
- Optional libs: `zod` or `validator` for email validation, `@aws-lambda-powertools/logger` for structured logs

### High-level architecture
- **Frontend**: Next.js (App Router), hosted via AWS Amplify Hosting with CI/CD
- **Backend (API)**: Next.js Route Handler (`/api/email/register`) running on Amplify’s server runtime (AWS Lambda under the hood)
- **Data**: DynamoDB table storing emails (PK: `email`)
- **Access**: Frontend calls the internal route (`/api/email/register`) to avoid CORS
- **Observability**: CloudWatch Logs for the Amplify SSR/Server function; Amplify build/access logs

### User stories (revised)
- **Submit email**: As a user, I can submit my email on a simple page.
- **Validate format**: The system validates the email format before processing.
- **Insert if new**: If the email does not exist in DynamoDB, the system inserts it.
- **Confirm if existing**: If the email already exists, the system does not insert and instead confirms it is already registered.
- **Show confirmation**: I see a confirmation that the email has been registered (new) or is already registered (existing).
- **Graceful errors**: Errors are handled gracefully with a friendly message.

### Data model
- DynamoDB table: `Subscribers`
  - Partition key: `email` (String, lowercase)
  - Attributes stored per item:
    - `email` (String, lowercase) — partition key
    - `requestId` (String, UUID v4) — generated per request for traceability
    - `firstName` (String)
    - `lastName` (String)
    - `product` (String) — value from UI `Vertragsart`
    - `status` (String: "registered")
    - `createdAt` (ISO8601), `updatedAt` (ISO8601)
  - Billing mode: On-demand (PAY_PER_REQUEST)
  - TTL: optional `expiresAt` (Unix epoch seconds) if future cleanup is needed (disabled by default)

### API design
- **Method**: `POST /email/register`
- **Request body**:
  ```json
  {
    "email": "user@example.com",
    "firstName": "Max",
    "lastName": "Mustermann",
    "product": "Yahoo Mail Pro"
  }
  ```
- **Successful responses**:
  - `200` `{ "status": "registered", "exists": false }` when newly inserted
  - `200` `{ "status": "exists", "exists": true }` when already in table
- **Error responses**:
  - `400` `{ "error": "Invalid email" }` or `{ "error": "Missing required fields" }`
  - `429` `{ "error": "Too many requests" }` (if throttling)
  - `500` `{ "error": "Internal server error" }`
- **DynamoDB access pattern**:
  - Normalize email to lowercase
  - First attempt a conditional `PutItem` with `ConditionExpression attribute_not_exists(email)` to atomically insert-on-miss
  - If conditional check fails, treat as already registered and return `status: "exists"`
- **IAM permissions**: Least-privilege policy granting `dynamodb:PutItem` (with condition) and optional `dynamodb:GetItem` on the specific table ARN
  - Example policy snippet:
    ```json
    {
      "Version": "2012-10-17",
      "Statement": [
        {
          "Effect": "Allow",
          "Action": ["dynamodb:PutItem", "dynamodb:GetItem"],
          "Resource": [
            "arn:aws:dynamodb:${region}:${account}:table/Subscribers-*"
          ]
        }
      ]
    }
    ```

#### OpenAPI (contract)
```yaml
openapi: 3.0.3
info:
  title: Email Registration API
  version: 1.0.0
paths:
  /email/register:
    post:
      operationId: registerEmail
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              additionalProperties: false
              required: [email, firstName, lastName, product]
              properties:
                email:
                  type: string
                  format: email
                firstName:
                  type: string
                lastName:
                  type: string
                product:
                  type: string
      responses:
        '200':
          description: Registration result
          content:
            application/json:
              schema:
                type: object
                required: [status, exists]
                properties:
                  status:
                    type: string
                    enum: [registered, exists]
                  exists:
                    type: boolean
        '400': { description: Invalid email }
        '429': { description: Too many requests }
        '500': { description: Internal server error }
```

### Frontend UX (German layout)
- **Locale**: `de-DE`; set `<html lang="de">` and use German copy throughout
- **Page title (H1)**: `Vertragskündigung`
- **Sections**:
  - `Persönliche Daten`
    - `Vorname` (Text, required for UI)
    - `Nachname` (Text, required for UI)
    - `E‑Mail Adresse` (Email, required; the only field sent to the backend)
  - `Kündigung`
    - `Vertragsart` (Select, required for UI; default `Yahoo Mail Pro`)
    - `Art der Kündigung` (Select, required for UI; default `sofortige Kündigung`)
  - `Bitte beachten Sie Folgendes` (informational block)
    - Static explanatory text indicating a confirmation email will be sent and a support phone number `00 800 6633 2222`
- **Primary action button**: `Jetzt Kündigung abschicken`
  - Disabled until required UI fields are non-empty and `E‑Mail Adresse` is valid
  - On submit, only the normalized email is posted to the API; other fields are not persisted (UI-only, to mirror the provided layout)
- **Behavior**:
  - Client-side validation: trim and lowercase email prior to submission
  - Loading state: disable button and show spinner inside the button
  - Success states (ARIA live region):
    - New registration: `E‑Mail wurde registriert.`
    - Existing email: `E‑Mail ist bereits registriert.`
  - Error states (ARIA live region):
    - Invalid email: `Ungültige E‑Mail‑Adresse.`
    - Generic/network: `Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.`
- **Accessibility**:
  - Associate labels with inputs; use proper fieldset/legend for the two sections
  - Keyboard submit via Enter on email field and on the form
  - Use `aria-live="polite"` region for status/confirmation messages
  - Provide visible and programmatic required-field indicators
- **i18n**:
  - All copy stored in a `de-DE` messages object for future localization
  - Validation messages and button labels sourced from the same messages object

#### German copy (messages)
```ts
export const messagesDe = {
  title: 'Vertragskündigung',
  sections: {
    personal: 'Persönliche Daten',
    cancellation: 'Kündigung',
    notice: 'Bitte beachten Sie Folgendes',
  },
  fields: {
    firstName: 'Vorname',
    lastName: 'Nachname',
    email: 'E‑Mail Adresse',
    contractType: 'Vertragsart',
    cancelType: 'Art der Kündigung',
  },
  defaults: {
    contractType: 'Yahoo Mail Pro',
    cancelType: 'sofortige Kündigung',
  },
  actions: {
    submit: 'Jetzt Kündigung abschicken',
  },
  info: {
    notice:
      'Sobald Sie die Kündigung abschicken, erhalten Sie eine Bestätigungsnachricht in Ihrem E‑Mail Postfach... Bei Problemen kontaktieren Sie bitte: 00 800 6633 2222.',
  },
  success: {
    registered: 'E‑Mail wurde registriert.',
    exists: 'E‑Mail ist bereits registriert.',
  },
  errors: {
    invalidEmail: 'Ungültige E‑Mail‑Adresse.',
    generic: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.',
  },
} as const;
```

### Validation
- Client-side: RFC 5322–compatible regex; trim whitespace; lowercase normalization (display original as typed if desired)
- Server-side: same validation to prevent bypass
- Reject requests that are missing or have invalid fields; limit payload size

### Security
- IAM least privilege for Lambda to only required DynamoDB actions
- All table access via Lambda; no direct client access or secrets in client
- CORS restricted to Amplify app domain(s)
- Environment variables managed by Amplify environment (not committed)

### Environments
- Environments: `dev`, `prod`
- Separate DynamoDB tables: `Subscribers-dev`, `Subscribers-prod`
- Branch-based deploys map to Amplify environments

### Deployment & CI/CD
- Connect Git repo to Amplify Hosting for automatic builds on push/PRs
- Manage environment variables in Amplify Console
- After first deploy, attach DynamoDB IAM permissions to the Amplify SSR function role

### Amplify hosting + IAM setup (Next.js route handler)
1. **Create DynamoDB table**
   - Name: `Subscribers-<env>` (e.g., `Subscribers-dev`)
   - Partition key: `email` (String)
   - Billing mode: On-demand
   - CLI example:
     ```bash
     aws dynamodb create-table \
       --table-name Subscribers-dev \
       --attribute-definitions AttributeName=email,AttributeType=S \
       --key-schema AttributeName=email,KeyType=HASH \
       --billing-mode PAY_PER_REQUEST \
       --region <your-region>
     ```
2. **Connect repo to Amplify Hosting** and deploy once.
3. **Set environment variables** in Amplify → App → Environment → Variables:
   - `SUBSCRIBERS_TABLE=Subscribers-<env>`
   - `DYNAMO_REGION=<your-region>` (Amplify blocks `AWS_*` prefixes for env vars)
4. **Grant DynamoDB permissions** to the Amplify SSR function role:
   - In AWS Console → Amplify app → Backend environments → find the SSR/Server Lambda function → open its Execution role.
   - Attach an inline policy granting only `dynamodb:PutItem` (and optional `GetItem`) to your table ARN(s). Example policy:
     ```json
     {
       "Version": "2012-10-17",
       "Statement": [
         {
           "Effect": "Allow",
           "Action": ["dynamodb:PutItem", "dynamodb:GetItem", "dynamodb:DescribeTable"],
           "Resource": ["arn:aws:dynamodb:<region>:<account-id>:table/Subscribers-<env>"]
         }
       ]
     }
     ```
5. **Redeploy** from Amplify to apply the new environment variables/permissions.

#### IAM role and policy notes (Amplify Gen 2)
- The SSR Lambda is created per branch; its execution role typically looks like `amplify-<appId>-<branch>-server-role`.
- Attach the inline policy to THIS execution role (not the build role).
- Keep least privilege: only `PutItem` (and optional `GetItem`, `DescribeTable`) on your exact table ARN.

### DynamoDB queries (AWS CLI)
```bash
# All items (simple)
aws dynamodb scan \
  --table-name Subscribers-dev \
  --region us-east-1

# PartiQL (supports WHERE/LIMIT)
aws dynamodb execute-statement \
  --statement 'SELECT email, firstName, lastName, product, status, requestId, createdAt FROM "Subscribers-dev" LIMIT 25' \
  --region us-east-1

# Count only
aws dynamodb scan \
  --table-name Subscribers-dev \
  --select COUNT \
  --region us-east-1

# One item by key
aws dynamodb get-item \
  --table-name Subscribers-dev \
  --key '{"email":{"S":"test@example.com"}}' \
  --region us-east-1

# Tip: add --profile <your-aws-profile> if you use named profiles.
```

### Next.js structure (non-code)
- `app/page.tsx`: renders form and handles submit/result state
- `components/EmailRegistrationForm.tsx`: form UI + validation
- `app/api/email/register/route.ts`: server route that validates and writes to DynamoDB
- `lib/api.ts`: client wrapper calling the internal route
- `.env.local`: for local dev only; in Amplify use environment variables

### Error handling
- Map API errors to user-friendly messages
- Fallback: "Something went wrong. Please try again."
- Handle network errors and timeouts; allow retry

### Observability
- CloudWatch Logs with structured entries: `{ requestId, emailHash, outcome }`
- Basic metrics: invocations, error count, p95 latency via CloudWatch
- Amplify build and access logs enabled

### Testing
- Unit: email validation util; Lambda handler logic (mock DynamoDB)
- Integration: Lambda against DynamoDB Local or via `amplify mock`
- E2E (optional): Playwright test submits the form and asserts responses

### Non-functional requirements
- Performance: API p95 < 300ms warm in-region
- Scalability: DynamoDB on-demand capacity
- Availability: AWS managed services; Amplify hosting guarantees

### Risks and mitigations
- Cold starts: keep Lambda small; Node.js 18; provisioned concurrency if needed
- Email normalization: consistently lowercase to avoid duplicates
- CORS: restrict to Amplify domain; validate early

### Acceptance criteria
- Deployed Amplify-hosted URL for the app
- Submitting a valid email:
  - Inserts into DynamoDB if not present and returns `status: "registered"`
  - If present, does not insert and returns `status: "exists"`
- Clear confirmation messaging for both outcomes
- Invalid emails rejected client- and server-side
- Separate `dev` and `prod` environments with distinct tables

### Deliverables
- Next.js repo with Amplify backend configured
- Amplify environment(s) and hosting set up
- DynamoDB table(s) created and wired to Lambda/API
- Minimal documentation with env variables and deploy steps

### Timeline (indicative)
- Day 1: Repo setup, Next.js scaffold, Amplify init, add API/Function/Storage
- Day 2: Implement Lambda logic; front-end form + validation; connect API
- Day 3: Tests, error handling, observability, CI/CD wiring, finalize docs

### Out of scope (this iteration)
- Authentication/authorization
- Email sending or advanced subscription workflows
- Admin UI


