# Expense Splitter (Backend + Minimal Frontend)

A small, self-contained demo app for splitting group expenses, computing balances, and suggesting settlements. The backend is a Node/Express in-memory service. The frontend is a static HTML/JS page for quickly exercising the API.

## Tech Stack
- Backend: Node.js, Express, CORS, body-parser
- Frontend: Static HTML + vanilla JS
- Data store: In-memory Maps (no DB)

## Project Structure
```
expense-splitter-backend/
  index.js                 # Express server entry
  dataStore.js             # In-memory data and sample loader
  models/                  # Expense, Group, Transaction
  services/                # GroupService, ExpenseService, BalanceService
  utils/                   # splitUtils (splits, balances, settlements), currency helpers
  routes/                  # Express routers for groups, expenses, balances/settlements
  tests/                   # Jest tests (basic)

expense-splitter-frontend/
  index.html               # Minimal UI to call the backend
  app.js                   # Fetch calls + simple state/wiring
  styles.css               # Light styling
```

## Amounts (no cents fields)
- All monetary values are represented as `amount` (number), rounded to 2 decimals via `round2` in `utils/currency.js`.
- Backend still accepts legacy payloads with `amountCents` for compatibility, but internally everything uses `amount`.

## Run the Backend
From the project root:

```bash
cd expense-splitter-backend
npm install
npm start
```

- Server starts on `http://localhost:4000`.
- CORS is enabled for the static frontend.

Optional: Load sample data (users, one group, a few expenses):
- Using curl: `curl -X POST http://localhost:4000/api/dev/load-sample`
- Or press “Load Sample Data” in the frontend UI.

## Use the Frontend
You can open the static page directly or serve it locally.

- Easiest: open `expense-splitter-frontend/index.html` in a browser.
- Or serve it:

```bash
# from repo root
npx serve expense-splitter-frontend --listen 5173
# then visit http://localhost:5173
```

### Group selection
- The UI uses the `groupId` query parameter: `index.html?groupId=g1`.
- You can also edit the group inline in the endpoint previews next to “Add Expense” and “Get Suggested Payments”; changes update the URL automatically and all API calls use the same value.

### Headers
- `X-User-Id` is not shown or sent from the UI. Backend will accept it if needed for dev/test tooling but it’s not required by the basic flows here.

## API Reference
Base URL: `http://localhost:4000`

### Groups
- Create group
  - POST `/api/groups`
  - Body:
    ```json
    {
      "name": "Roommates",
      "ownerId": "u-alice",
      "members": ["u-bob", "u-carol"],
      "currency": "USD",
      "defaultSplitType": "equal"
    }
    ```
  - Response: `201 Created` with the group object

- Get group by id
  - GET `/api/groups/:groupId`
  - Response: group object or `404`

- Add/remove members
  - POST `/api/groups/:groupId/members` { "userId": "u-bob" }
  - DELETE `/api/groups/:groupId/members/:userId`

### Expenses
- Add expense
  - POST `/api/groups/:groupId/expenses`
  - Body (preferred):
    ```json
    {
      "payerId": "u-alice",
      "amount": 25.5,
      "currency": "USD",
      "note": "Snacks",
      "splitType": "equal",
      "participants": [
        { "memberId": "u-alice" },
        { "memberId": "u-bob" },
        { "memberId": "u-carol" }
      ]
    }
    ```
  - Notes:
    - `splitType`: `equal | percentage | fixed | weight`
    - For `percentage|fixed|weight`, each participant may provide `value` accordingly
    - Validation:
      - `payerId` must be a member of the group
      - each participant must have a `memberId` that belongs to the group
      - `percentage` values sum to 100; `fixed` values cannot exceed total amount
  - Response: `201 Created` with the computed expense (includes `computedShares`)

- List expenses
  - GET `/api/groups/:groupId/expenses`

- Delete expense
  - DELETE `/api/groups/:groupId/expenses/:expenseId`

### Balances
- Get balances for a group
  - GET `/api/groups/:groupId/balances`
  - Response:
    ```json
    {
      "groupId": "g1",
      "balances": {
        "u-alice": 12.5,
        "u-bob": -8.25,
        "u-carol": -4.25
      }
    }
    ```

### Settlements
- Get suggested payments
  - GET `/api/groups/:groupId/settlements`
  - Returns a greedy set of payments that settle the balances (amounts rounded to 2 decimals):
    ```json
    {
      "groupId": "g1",
      "payments": [
        { "from": "u-bob", "to": "u-alice", "amount": 8.25 },
        { "from": "u-carol", "to": "u-alice", "amount": 4.25 }
      ]
    }
    ```

- Apply payments (dev-only)
  - POST `/api/groups/:groupId/settlements`
  - Body:
    ```json
    { "payments": [ { "from": "u-bob", "to": "u-alice", "amount": 8.25 } ] }
    ```
  - Response: `201 Created` with recorded transactions

## Implementation Notes
- Splitting logic lives in `utils/splitUtils.js`:
  - `computeShares(expense)`: computes participant shares for equal/percentage/fixed/weight
  - `computeBalances(expenses, members)`: payer credited by expense amount; each participant debited by their share
  - `suggestSettlements(balancesMap)`: greedy match debtors to creditors until all are near zero
- Services:
  - `ExpenseService`: validates payloads, ensures payer/participants are group members, computes shares
  - `BalanceService`: aggregates balances and produces settlements; can record them as transactions
  - `GroupService`: simple create/get/add/remove members
- Data is ephemeral (in-memory). Restarting the server clears it unless you load sample data again.

## Development & Testing
- Linting is minimal; code is formatted for clarity.
- Tests (Jest):

```bash
cd expense-splitter-backend
npm test
```

## Troubleshooting
- CORS: already enabled in `index.js` on the backend.
- 400 errors when adding expenses usually indicate validation issues:
  - `payerId` or participant not in group, invalid `splitType`, `percentage` sum not 100, or `fixed` shares exceed amount.
- If the frontend endpoint preview shows the wrong group, edit the inline group ID next to the endpoint, or add `?groupId=...` to the page URL.

---

MIT License
