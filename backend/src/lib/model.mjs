import { queryAll, getItem } from './db.mjs';

export const pk = {
  group: (groupId) => `GROUP#${groupId}`,
  user: (userId) => `USER#${userId}`,
};

export const sk = {
  meta: () => 'META',
  participant: (participantId) => `PARTICIPANT#${participantId}`,
  restriction: (restrictionId) => `RESTRICTION#${restrictionId}`,
  wishlist: (participantId) => `WISHLIST#${participantId}`,
  assignment: (giverId) => `ASSIGNMENT#${giverId}`,
  invite: (code) => `INVITE#${code}`,
  memberGroup: (groupId) => `GROUP#${groupId}`,
};

export async function getGroup(groupId) {
  return getItem({ PK: pk.group(groupId), SK: sk.meta() });
}

export async function listGroupParticipants(groupId) {
  return queryAll({
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': pk.group(groupId), ':sk': 'PARTICIPANT#' }
  });
}

export async function listGroupRestrictions(groupId) {
  return queryAll({
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': pk.group(groupId), ':sk': 'RESTRICTION#' }
  });
}

export async function listGroupAssignments(groupId) {
  return queryAll({
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': pk.group(groupId), ':sk': 'ASSIGNMENT#' }
  });
}

export async function getMyParticipant(groupId, userId) {
  const participants = await listGroupParticipants(groupId);
  return participants.find(p => p.userId === userId && p.status !== 'WITHDRAWN') || null;
}

export async function getAnyParticipantByUser(groupId, userId) {
  const participants = await listGroupParticipants(groupId);
  return participants.find(p => p.userId === userId) || null;
}

export async function getParticipantById(groupId, participantId) {
  return getItem({ PK: pk.group(groupId), SK: sk.participant(participantId) });
}

export function publicGroup(group, participantCount, role) {
  return {
    groupId: group.groupId,
    groupName: group.groupName,
    budget: group.budget,
    exchangeDate: group.exchangeDate,
    description: group.description || '',
    organiserId: group.organiserId,
    drawStatus: group.drawStatus,
    inviteCode: group.inviteCode,
    participantCount,
    role,
    createdAt: group.createdAt
  };
}

export function safeParticipant(p) {
  return {
    participantId: p.participantId,
    groupId: p.groupId,
    userId: p.userId || null,
    name: p.name || '',
    email: p.email,
    status: p.status,
    role: p.role,
    joinedAt: p.joinedAt || null,
    invitedAt: p.invitedAt || null,
    withdrawnAt: p.withdrawnAt || null
  };
}
