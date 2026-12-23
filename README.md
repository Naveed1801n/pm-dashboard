# Project Management Dashboard (BoardFlow)

A Trello-style project management app: boards, drag-and-drop lists and cards, role-based
access control, and persistent ordering — built with React, Express, and MongoDB.

## Project Structure
```
pm-dashboard/
├── backend/     # Express + MongoDB + JWT auth + full RBAC + drag-and-drop persistence
└── frontend/    # React (Vite) + @hello-pangea/dnd + Context API
```

## Features

- **Boards** — create boards, invite people by email with a specific role
- **Role-based access control**, four levels per board:
  - **Owner** (the creator) — full control, including deleting the board
  - **Admin** — manages content and most members, but cannot touch another admin or delete the board
  - **Member** — full content editing (lists/cards), no member management
  - **Viewer** — read-only, but can still comment on cards
- **Lists and cards** with drag-and-drop reordering — both within a list and across lists —
  and the new order is saved to the database, not just the screen
- **Card details** — description, due date, priority label, multiple assignees
- **Comments** on cards, from any board member
- **Ticket-style structure** — everything is scoped to a board, so your boards, and other
  people's boards you're invited to, stay cleanly separated

## Setup (Windows / PowerShell)

### 1. Backend
```powershell
cd C:\Projects\pm-dashboard\backend
npm install
Copy-Item .env.example .env
code .env
```
Set:
```
PORT=5005
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/pm_dashboard
JWT_SECRET=any_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5176
```
Run:
```powershell
npm start
```

### 2. Frontend
New PowerShell window:
```powershell
cd C:\Projects\pm-dashboard\frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open `http://localhost:5176`.

## Using the app

1. **Sign up**, then create a board from the **Your boards** page.
2. Inside a board, click **+ Add another list** to create columns (e.g. "To Do", "In Progress", "Done").
3. Click **+ Add a card** inside any list to create a task card.
4. **Drag cards** between lists, or reorder them within a list — the new position is saved
   automatically as soon as you drop it.
5. **Drag whole lists** by their header to reorder the columns themselves.
6. Click any card to open its detail view: edit the title/description, set a due date, pick a
   priority label, assign teammates, and leave comments.
7. Click **Members** (top right) to invite people by email and assign their role.

## Testing the role-based access control

This is the core "bells and whistles" feature, worth testing deliberately:

1. Log in as **User A**, create a board — you're the **Owner**.
2. Register a second account, **User B**, in a separate browser (or an incognito window).
3. As User A, open **Members** → add User B's email as **Viewer**.
4. Log in as User B → open the board. You'll see the lists and cards, but:
   - No "+ Add a card" / "+ Add another list" buttons
   - Cards can't be dragged
   - You *can* still open a card and leave a comment
5. Back as User A, change User B's role to **Member** → User B can now create/edit/move
   cards and lists, but still can't invite or manage other members.
6. Change User B's role to **Admin** → User B can now manage members too — except they
   still can't touch another admin's role, remove another admin, or delete the board. Only
   the owner can do those.

## API Endpoints (for Postman testing)

| Method | Endpoint                                   | Who                        | Description |
|--------|----------------------------------------------|-----------------------------|--------------|
| POST   | /api/auth/register                           | Anyone                      | Register |
| POST   | /api/auth/login                              | Anyone                      | Login, get JWT |
| GET    | /api/auth/search?email=...                   | Any logged-in user          | Find users to invite |
| GET    | /api/boards                                  | Logged in                   | List your boards |
| POST   | /api/boards                                  | Logged in                   | Create a board |
| GET    | /api/boards/:boardId                         | Board member                | Full board incl. lists + cards |
| PUT    | /api/boards/:boardId                         | Owner/Admin                 | Rename/describe board |
| DELETE | /api/boards/:boardId                         | Owner only                  | Delete board (cascades) |
| POST   | /api/boards/:boardId/members                 | Owner/Admin                 | Invite a member by email |
| PUT    | /api/boards/:boardId/members/:userId         | Owner (any) / Admin (non-admin only) | Change a member's role |
| DELETE | /api/boards/:boardId/members/:userId         | Owner (any) / Admin (non-admin only) | Remove a member |
| POST   | /api/boards/:boardId/lists                   | Owner/Admin/Member          | Create a list |
| PUT    | /api/boards/:boardId/lists/reorder           | Owner/Admin/Member          | Persist list drag order |
| PUT    | /api/lists/:listId                           | Owner/Admin/Member          | Rename a list |
| DELETE | /api/lists/:listId                           | Owner/Admin/Member          | Delete a list (+ its cards) |
| POST   | /api/lists/:listId/cards                     | Owner/Admin/Member          | Create a card |
| PUT    | /api/cards/:cardId                           | Owner/Admin/Member          | Edit card details |
| DELETE | /api/cards/:cardId                           | Owner/Admin/Member          | Delete a card |
| PUT    | /api/cards/:cardId/move                      | Owner/Admin/Member          | Persist drag move (list + position) |
| GET    | /api/cards/:cardId/comments                  | Any board member            | List comments |
| POST   | /api/cards/:cardId/comments                  | Any board member            | Add a comment |
| DELETE | /api/comments/:commentId                     | Comment author, or Owner/Admin | Delete a comment |

All routes except register/login require `Authorization: Bearer <token>`.

## How drag-and-drop persistence works

Each card and list has a numeric `position` field. When you drop a card:
- If it's reordered within the same list, the backend re-numbers every card in that list
  (0, 1, 2, ...) to match the new order.
- If it's moved to a different list, the backend re-numbers the cards left behind in the old
  list, *and* re-numbers the cards in the new list with the moved card inserted at the right
  spot — so both lists stay cleanly ordered with no gaps or duplicate positions.

The frontend updates instantly (optimistic UI) and then confirms with the server; if the
server call fails, it re-fetches the board to correct any mismatch.

## Common issues

- **CORS error** → confirm `CLIENT_URL` in the backend `.env` matches the frontend's actual URL.
- **"You are not a member of this board"** → you're logged in as a user who was never invited
  to that board; check you're using the right account, or ask the owner to add you.
- **Buttons for adding lists/cards are missing** → you're logged in as a **Viewer** — this is
  expected; ask the board owner/admin to upgrade your role to **Member** if you need to edit.
- **Drag-and-drop doesn't seem to save** → check the browser console/network tab for a failed
  request; if the backend is unreachable, the UI will optimistically show the move but then
  snap back after a failed save.
