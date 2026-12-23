// Centralized role logic for board-level RBAC.
// Roles: "owner" (implicit, board.owner) > "admin" > "member" > "viewer"

function getRole(board, userId) {
  if (String(board.owner) === String(userId)) return "owner";
  const member = board.members.find((m) => String(m.user) === String(userId));
  return member ? member.role : null;
}

function isBoardMember(board, userId) {
  return getRole(board, userId) !== null;
}

// Can create/edit/move/delete lists and cards
function canEditContent(role) {
  return role === "owner" || role === "admin" || role === "member";
}

// Can add/remove members and change their roles
function canManageMembers(role) {
  return role === "owner" || role === "admin";
}

// Can rename/describe the board itself
function canEditBoard(role) {
  return role === "owner" || role === "admin";
}

// Only the owner can delete the whole board or remove/demote another admin
function isOwner(role) {
  return role === "owner";
}

// An admin can manage members whose role is "member" or "viewer", but not other admins.
// Only the owner can manage another admin (promote/demote/remove).
function canManageThisMember(actorRole, targetRole) {
  if (actorRole === "owner") return true;
  if (actorRole === "admin") return targetRole !== "admin";
  return false;
}

module.exports = {
  getRole,
  isBoardMember,
  canEditContent,
  canManageMembers,
  canEditBoard,
  isOwner,
  canManageThisMember,
};
