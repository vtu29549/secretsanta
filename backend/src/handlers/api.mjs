import crypto from 'node:crypto';
import {
  ddb, TABLE, GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand, TransactWriteCommand, BatchWriteCommand,
  queryAll, getItem, putItem
} from '../lib/db.mjs';
import {
  ok, created, badRequest, unauthorized, forbidden, notFound, conflict, serverError,
  parseBody, requireAuth, makeId, makeInviteCode, nowIso, normalizeEmail, isValidEmail
} from '../lib/utils.mjs';
import {
  pk, sk, getGroup, listGroupParticipants, listGroupRestrictions, listGroupAssignments,
  getMyParticipant, getAnyParticipantByUser, getParticipantById, publicGroup, safeParticipant
} from '../lib/model.mjs';

/**
 * Secret Santa, Sorted - Lambda handler (HTTP API / API Gateway v2)
 * Routes:
 * POST   /groups
 * GET    /groups
 * GET    /groups/{groupId}
 * POST   /groups/join
 * POST   /groups/{groupId}/participants
 * DELETE /groups/{groupId}/participants/{participantId}
 * POST   /groups/{groupId}/participants/{participantId}/withdraw
 * POST   /groups/{groupId}/restrictions
 * DELETE /groups/{groupId}/restrictions/{restrictionId}
 * PUT    /groups/{groupId}/wishlist
 * POST   /groups/{groupId}/draw
 * GET    /groups/{groupId}/my-assignment
 */

export async function handler(event) {
  try {
    const method = event.requestContext?.http?.method || event.httpMethod;
    const rawPath = event.rawPath || event.path || '/';
    const path = rawPath.replace(/^\/prod/, ''); // handle stage prefix if any
    const pathParams = event.pathParameters || {};

    // CORS preflight
    if (method === 'OPTIONS') {
      return ok({ ok: true });
    }

    const route = `${method} ${normalizePath(path)}`;

    switch (route) {
      case 'POST /groups': return await createGroup(event);
      case 'GET /groups': return await listMyGroups(event);
      case 'GET /groups/{groupId}': return await getGroupDetails(event, pathParams.groupId);
      case 'POST /groups/join': return await joinGroup(event);
      case 'POST /groups/{groupId}/participants': return await addParticipant(event, pathParams.groupId);
      case 'DELETE /groups/{groupId}/participants/{participantId}': return await removeParticipant(event, pathParams.groupId, pathParams.participantId);
      case 'POST /groups/{groupId}/participants/{participantId}/withdraw': return await withdrawParticipant(event, pathParams.groupId, pathParams.participantId);
      case 'POST /groups/{groupId}/restrictions': return await addRestriction(event, pathParams.groupId);
      case 'DELETE /groups/{groupId}/restrictions/{restrictionId}': return await removeRestriction(event, pathParams.groupId, pathParams.restrictionId);
      case 'PUT /groups/{groupId}/wishlist': return await saveWishlist(event, pathParams.groupId);
      case 'POST /groups/{groupId}/draw': return await runDraw(event, pathParams.groupId);
      case 'GET /groups/{groupId}/my-assignment': return await getMyAssignment(event, pathParams.groupId);
      default:
        return notFound(`Route not found: ${method} ${path}`);
    }
  } catch (err) {
    console.error('Handler error', err);
    const status = err.statusCode || 500;
    const message = status === 500 ? 'Something went wrong. Please try again.' : err.message;
    return { statusCode: status, headers: corsHeaders(), body: JSON.stringify({ message }) };
  }
}

function corsHeaders() {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };
}

function normalizePath(path) {
  // convert /groups/abc/participants/def -> /groups/{groupId}/participants/{participantId}
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 1 && parts[0] === 'groups') return '/groups';
  if (parts.length === 2 && parts[0] === 'groups' && parts[1] === 'join') return '/groups/join';
  if (parts.length === 2 && parts[0] === 'groups') return '/groups/{groupId}';
  if (parts.length === 3 && parts[0] === 'groups' && parts[2] === 'participants') return '/groups/{groupId}/participants';
  if (parts.length === 3 && parts[0] === 'groups' && parts[2] === 'restrictions') return '/groups/{groupId}/restrictions';
  if (parts.length === 3 && parts[0] === 'groups' && parts[2] === 'wishlist') return '/groups/{groupId}/wishlist';
  if (parts.length === 3 && parts[0] === 'groups' && parts[2] === 'draw') return '/groups/{groupId}/draw';
  if (parts.length === 3 && parts[0] === 'groups' && parts[2] === 'my-assignment') return '/groups/{groupId}/my-assignment';
  if (parts.length === 4 && parts[0] === 'groups' && parts[2] === 'participants') return '/groups/{groupId}/participants/{participantId}';
  if (parts.length === 5 && parts[0] === 'groups' && parts[2] === 'participants' && parts[4] === 'withdraw') return '/groups/{groupId}/participants/{participantId}/withdraw';
  if (parts.length === 4 && parts[0] === 'groups' && parts[2] === 'restrictions') return '/groups/{groupId}/restrictions/{restrictionId}';
  return path;
}

function err(statusCode, message) {
  const e = new Error(message);
  e.statusCode = statusCode;
  return e;
}

async function createGroup(event) {
  const auth = requireAuth(event);
  const body = parseBody(event);
  const groupName = String(body.groupName || '').trim();
  const budget = Number(body.budget);
  const exchangeDate = String(body.exchangeDate || '').trim();
  const description = String(body.description || '').trim().slice(0, 500);

  if (!groupName || groupName.length < 2) throw err(400, 'Please provide a group name.');
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1000000) throw err(400, 'Please provide a valid budget amount.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exchangeDate)) throw err(400, 'Please provide a valid exchange date.');

  const groupId = makeId('g_');
  const inviteCode = makeInviteCode();
  const now = nowIso();
  const organiserParticipantId = makeId('p_');

  const groupItem = {
    PK: pk.group(groupId),
    SK: sk.meta(),
    entityType: 'GROUP',
    groupId,
    groupName,
    budget,
    exchangeDate,
    description,
    organiserId: auth.userId,
    organiserEmail: normalizeEmail(auth.email),
    inviteCode,
    drawStatus: 'NOT_DRAWN',
    drawVersion: 0,
    createdAt: now,
    updatedAt: now,
    GSI1PK: `INVITE#${inviteCode}`,
    GSI1SK: `GROUP#${groupId}`
  };

  const organiserParticipant = {
    PK: pk.group(groupId),
    SK: sk.participant(organiserParticipantId),
    entityType: 'PARTICIPANT',
    groupId,
    participantId: organiserParticipantId,
    userId: auth.userId,
    email: normalizeEmail(auth.email),
    name: auth.name || auth.email?.split('@')[0] || 'Organiser',
    status: 'JOINED',
    role: 'organiser',
    invitedAt: now,
    joinedAt: now,
    createdAt: now,
    updatedAt: now
  };

  const membership = {
    PK: pk.user(auth.userId),
    SK: sk.memberGroup(groupId),
    entityType: 'MEMBERSHIP',
    userId: auth.userId,
    groupId,
    groupName,
    budget,
    exchangeDate,
    drawStatus: 'NOT_DRAWN',
    role: 'organiser',
    inviteCode,
    createdAt: now,
    updatedAt: now,
    GSI1PK: pk.user(auth.userId),
    GSI1SK: `GROUP#${groupId}`
  };

  const inviteLookup = {
    PK: `INVITE#${inviteCode}`,
    SK: sk.meta(),
    entityType: 'INVITE',
    inviteCode,
    groupId,
    groupName,
    createdAt: now
  };

  await ddb.send(new TransactWriteCommand({
    TransactItems: [
      { Put: { TableName: TABLE, Item: groupItem, ConditionExpression: 'attribute_not_exists(PK)' } },
      { Put: { TableName: TABLE, Item: organiserParticipant } },
      { Put: { TableName: TABLE, Item: membership } },
      { Put: { TableName: TABLE, Item: inviteLookup, ConditionExpression: 'attribute_not_exists(PK)' } }
    ]
  }));

  return created({ group: publicGroup(groupItem, 1, 'organiser') });
}

async function listMyGroups(event) {
  const auth = requireAuth(event);
  const memberships = await queryAll({
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': pk.user(auth.userId), ':sk': 'GROUP#' }
  });

  // enrich with participant counts (small N; acceptable for MVP)
  const groups = [];
  for (const m of memberships) {
    const group = await getGroup(m.groupId);
    if (!group) continue;
    const participants = await listGroupParticipants(m.groupId);
    const activeCount = participants.filter(p => p.status !== 'WITHDRAWN').length;
    groups.push(publicGroup(group, activeCount, m.role));
  }

  groups.sort((a, b) => (a.exchangeDate || '').localeCompare(b.exchangeDate || ''));
  return ok({ groups });
}

async function getGroupDetails(event, groupId) {
  const auth = requireAuth(event);
  const group = await getGroup(groupId);
  if (!group) throw err(404, 'Group not found.');

  const participants = await listGroupParticipants(groupId);
  const me = participants.find(p => p.userId === auth.userId);
  if (!me) throw err(403, 'You are not a member of this group.');

  // privacy: only return wishlist metadata for self; never return others' wishlists
  const myWishlist = await getItem({ PK: pk.group(groupId), SK: sk.wishlist(me.participantId) });

  let restrictions = [];
  let assignmentsCount = 0;
  if (me.role === 'organiser') {
    restrictions = await listGroupRestrictions(groupId);
  } else {
    // members don't need restriction details, but it's harmless to show names? better hide to keep simple.
    // Still return empty list for members.
    restrictions = [];
  }

  const assignments = await listGroupAssignments(groupId);
  assignmentsCount = assignments.length;

  return ok({
    group: {
      ...publicGroup(group, participants.filter(p => p.status !== 'WITHDRAWN').length, me.role),
      participants: participants.map(safeParticipant).map(p => ({
        ...p,
        // never expose other users' internal IDs beyond what's needed; userId is ok for "you" marker on client
        // but we keep it simple; no sensitive data here.
      })),
      restrictions: restrictions.map(r => ({
        restrictionId: r.restrictionId,
        participantA: r.participantA,
        participantB: r.participantB,
        createdAt: r.createdAt
      })),
      assignmentCount: assignmentsCount
    },
    me: safeParticipant(me),
    myWishlist: myWishlist ? {
      giftIdeas: myWishlist.giftIdeas || '',
      preferences: myWishlist.preferences || '',
      notes: myWishlist.notes || '',
      updatedAt: myWishlist.updatedAt
    } : null
  });
}

async function joinGroup(event) {
  const auth = requireAuth(event);
  const body = parseBody(event);
  const inviteCode = String(body.inviteCode || '').trim().toUpperCase();
  if (!inviteCode) throw err(400, 'Please provide an invite code.');

  const invite = await getItem({ PK: `INVITE#${inviteCode}`, SK: sk.meta() });
  if (!invite) throw err(404, 'Invite code not found. Please check and try again.');

  const group = await getGroup(invite.groupId);
  if (!group) throw err(404, 'This group could not be found.');

  const participants = await listGroupParticipants(group.groupId);
  const existingByUser = participants.find(p => p.userId === auth.userId);
  if (existingByUser && existingByUser.status !== 'WITHDRAWN') {
    return ok({ groupId: group.groupId, alreadyMember: true });
  }

  const now = nowIso();
  const email = normalizeEmail(auth.email);
  const existingInvited = participants.find(p => !p.userId && normalizeEmail(p.email) === email && p.status !== 'WITHDRAWN');

  if (existingInvited) {
    // claim invited participant record
    await ddb.send(new TransactWriteCommand({
      TransactItems: [
        {
          Update: {
            TableName: TABLE,
            Key: { PK: pk.group(group.groupId), SK: sk.participant(existingInvited.participantId) },
            UpdateExpression: 'SET #userId = :uid, #status = :joined, #name = :name, #email = :email, joinedAt = :now, updatedAt = :now',
            ConditionExpression: 'attribute_exists(PK) AND (attribute_not_exists(#userId) OR #userId = :uid)',
            ExpressionAttributeNames: { '#userId': 'userId', '#status': 'status', '#name': 'name', '#email': 'email' },
            ExpressionAttributeValues: { ':uid': auth.userId, ':joined': 'JOINED', ':name': auth.name || existingInvited.name || email.split('@')[0], ':email': email, ':now': now }
          }
        },
        {
          Put: {
            TableName: TABLE,
            Item: {
              PK: pk.user(auth.userId),
              SK: sk.memberGroup(group.groupId),
              entityType: 'MEMBERSHIP',
              userId: auth.userId,
              groupId: group.groupId,
              groupName: group.groupName,
              budget: group.budget,
              exchangeDate: group.exchangeDate,
              drawStatus: group.drawStatus,
              role: 'member',
              inviteCode: group.inviteCode,
              createdAt: now,
              updatedAt: now,
              GSI1PK: pk.user(auth.userId),
              GSI1SK: `GROUP#${group.groupId}`
            }
          }
        }
      ]
    }));
    return ok({ groupId: group.groupId, joined: true, claimedInvite: true });
  }

  // If the user was previously withdrawn, reactivate as a new active participant record? safer to block after draw.
  if (existingByUser && existingByUser.status === 'WITHDRAWN') {
    if (group.drawStatus === 'DRAWN') {
      throw err(409, 'This group has already completed its draw and your previous participation was withdrawn. Please ask the organiser to add you back.');
    }
    // reactivate before draw
    await ddb.send(new UpdateCommand({
      TableName: TABLE,
      Key: { PK: pk.group(group.groupId), SK: sk.participant(existingByUser.participantId) },
      UpdateExpression: 'SET #status = :joined, updatedAt = :now, joinedAt = :now REMOVE withdrawnAt',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':joined': 'JOINED', ':now': now }
    }));
    return ok({ groupId: group.groupId, rejoined: true });
  }

  if (group.drawStatus === 'DRAWN') {
    throw err(409, 'This group has already completed its draw. Ask the organiser to add you if needed.');
  }

  const participantId = makeId('p_');
  await ddb.send(new TransactWriteCommand({
    TransactItems: [
      {
        Put: {
          TableName: TABLE,
          Item: {
            PK: pk.group(group.groupId),
            SK: sk.participant(participantId),
            entityType: 'PARTICIPANT',
            groupId: group.groupId,
            participantId,
            userId: auth.userId,
            email,
            name: auth.name || email.split('@')[0],
            status: 'JOINED',
            role: 'member',
            invitedAt: now,
            joinedAt: now,
            createdAt: now,
            updatedAt: now
          }
        }
      },
      {
        Put: {
          TableName: TABLE,
          Item: {
            PK: pk.user(auth.userId),
            SK: sk.memberGroup(group.groupId),
            entityType: 'MEMBERSHIP',
            userId: auth.userId,
            groupId: group.groupId,
            groupName: group.groupName,
            budget: group.budget,
            exchangeDate: group.exchangeDate,
            drawStatus: group.drawStatus,
            role: 'member',
            inviteCode: group.inviteCode,
            createdAt: now,
            updatedAt: now,
            GSI1PK: pk.user(auth.userId),
            GSI1SK: `GROUP#${group.groupId}`
          }
        }
      }
    ]
  }));

  return created({ groupId: group.groupId, joined: true });
}

async function assertOrganiser(groupId, auth) {
  const group = await getGroup(groupId);
  if (!group) throw err(404, 'Group not found.');
  if (group.organiserId !== auth.userId) throw err(403, 'Only the organiser can do this.');
  return group;
}

async function addParticipant(event, groupId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);
  const body = parseBody(event);
  const email = normalizeEmail(body.email);
  const name = String(body.name || '').trim().slice(0, 80);

  if (!email || !isValidEmail(email)) throw err(400, 'Please provide a valid email address.');

  const participants = await listGroupParticipants(groupId);
  const existing = participants.find(p => normalizeEmail(p.email) === email);
  const now = nowIso();

  if (existing) {
    if (existing.status === 'WITHDRAWN') {
      if (group.drawStatus === 'DRAWN') {
        throw err(409, 'This person was withdrawn after the draw. Use a fresh draw/re-add flow carefully; for now re-run a full draw after re-adding is not supported automatically. Please re-run the full draw after confirming.');
      }
      await ddb.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: pk.group(groupId), SK: sk.participant(existing.participantId) },
        UpdateExpression: 'SET #status = :invited, #name = :name, updatedAt = :now REMOVE withdrawnAt',
        ExpressionAttributeNames: { '#status': 'status', '#name': 'name' },
        ExpressionAttributeValues: { ':invited': existing.userId ? 'JOINED' : 'INVITED', ':name': name || existing.name || email.split('@')[0], ':now': now }
      }));
      return ok({ participant: { ...safeParticipant({ ...existing, status: existing.userId ? 'JOINED' : 'INVITED', name: name || existing.name }), reactivated: true } });
    }
    throw err(409, 'This person is already in the group.');
  }

  if (group.drawStatus === 'DRAWN') {
    // Adding after draw is allowed but requires re-running draw; we allow adding as invited/joined but mark draw stale? simpler: block.
    throw err(409, 'The draw has already been completed. To add someone now, re-run the full draw after adding them (or create a new group).');
  }

  const participantId = makeId('p_');
  const participant = {
    PK: pk.group(groupId),
    SK: sk.participant(participantId),
    entityType: 'PARTICIPANT',
    groupId,
    participantId,
    userId: null,
    email,
    name: name || email.split('@')[0],
    status: 'INVITED',
    role: 'member',
    invitedAt: now,
    createdAt: now,
    updatedAt: now
  };

  await putItem(participant, 'attribute_not_exists(PK)');
  // NOTE: A real email invite would be sent via SES. For this MVP we provide the invite code/link.
  return created({ participant: safeParticipant(participant), inviteCode: group.inviteCode });
}

async function removeParticipant(event, groupId, participantId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);
  const participant = await getParticipantById(groupId, participantId);
  if (!participant) throw err(404, 'Participant not found.');
  if (participant.userId === group.organiserId) throw err(400, 'The organiser cannot be removed.');
  if (group.drawStatus === 'DRAWN') throw err(409, 'The draw has already been completed. Use "Mark withdrawn" instead so assignments can be handled safely.');

  await ddb.send(new TransactWriteCommand({
    TransactItems: [
      { Delete: { TableName: TABLE, Key: { PK: pk.group(groupId), SK: sk.participant(participantId) }, ConditionExpression: 'attribute_exists(PK)' } },
      ...(participant.userId ? [{ Delete: { TableName: TABLE, Key: { PK: pk.user(participant.userId), SK: sk.memberGroup(groupId) } } }] : [])
    ]
  }));

  // also clean up restrictions referencing this participant
  const restrictions = await listGroupRestrictions(groupId);
  const toDelete = restrictions.filter(r => r.participantA === participantId || r.participantB === participantId);
  for (const r of toDelete) {
    await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { PK: pk.group(groupId), SK: sk.restriction(r.restrictionId) } }));
  }

  return ok({ removed: true });
}

async function withdrawParticipant(event, groupId, participantId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);
  const participant = await getParticipantById(groupId, participantId);
  if (!participant) throw err(404, 'Participant not found.');
  if (participant.userId === group.organiserId) throw err(400, 'The organiser cannot be withdrawn.');
  if (participant.status === 'WITHDRAWN') return ok({ withdrawn: true, already: true });

  const now = nowIso();

  if (group.drawStatus !== 'DRAWN') {
    // Before draw: mark as withdrawn (no assignments to fix).
    await ddb.send(new UpdateCommand({
      TableName: TABLE,
      Key: { PK: pk.group(groupId), SK: sk.participant(participantId) },
      UpdateExpression: 'SET #status = :w, withdrawnAt = :now, updatedAt = :now',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':w': 'WITHDRAWN', ':now': now }
    }));
    return ok({ withdrawn: true, reassigned: false });
  }

  // After draw: recalculate ONLY affected assignments where possible.
  // Never reveal assignments. Never save an invalid draw.
  const participants = await listGroupParticipants(groupId);
  const active = participants.filter(p => p.status !== 'WITHDRAWN' && p.participantId !== participantId);
  if (active.length < 2) throw err(409, 'Not enough active participants remain to keep a valid exchange.');

  const restrictions = await listGroupRestrictions(groupId);
  const assignments = await listGroupAssignments(groupId);
  const finalList = active.map(p => p.participantId);
  const remainingIds = new Set(finalList);

  // Minimal repair attempt: if A -> withdrawn and withdrawn -> B, try A -> B.
  const assignmentToWithdrawn = assignments.find(a => a.recipientId === participantId); // A -> withdrawn
  const assignmentFromWithdrawn = assignments.find(a => a.giverId === participantId);   // withdrawn -> B
  let solvedPairs = null;
  let minimal = false;

  if (assignmentToWithdrawn && assignmentFromWithdrawn) {
    const giverA = assignmentToWithdrawn.giverId;
    const recipientB = assignmentFromWithdrawn.recipientId;
    if (remainingIds.has(giverA) && remainingIds.has(recipientB) && giverA !== recipientB && isAllowedPair(giverA, recipientB, restrictions)) {
      // Keep all other assignments unchanged.
      const candidate = [];
      let ok = true;
      for (const a of assignments) {
        if (a.giverId === participantId || a.recipientId === participantId) continue;
        if (!remainingIds.has(a.giverId) || !remainingIds.has(a.recipientId)) { ok = false; break; }
        candidate.push({ giverId: a.giverId, recipientId: a.recipientId });
      }
      candidate.push({ giverId: giverA, recipientId: recipientB });
      if (ok && !validateAssignments(candidate, finalList, restrictions)) {
        solvedPairs = candidate;
        minimal = true;
      }
    }
  }

  // Fallback: recompute a full valid assignment for remaining participants (still safe, no reveal).
  if (!solvedPairs) {
    solvedPairs = computeAssignments(finalList, restrictions);
  }

  if (!solvedPairs) {
    throw err(409, 'Could not find a valid reassignment after this dropout. No changes were saved. Please adjust restrictions or participant list, then re-run the draw.');
  }

  const validationError = validateAssignments(solvedPairs, finalList, restrictions);
  if (validationError) throw err(409, `Could not save reassignment: ${validationError}`);

  // Persist transactionally: mark withdrawn, replace assignments, bump version.
  const now2 = nowIso();
  const txItems = [];

  txItems.push({
    Update: {
      TableName: TABLE,
      Key: { PK: pk.group(groupId), SK: sk.participant(participantId) },
      UpdateExpression: 'SET #status = :w, withdrawnAt = :now, updatedAt = :now',
      ConditionExpression: 'attribute_exists(PK)',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':w': 'WITHDRAWN', ':now': now2 }
    }
  });

  for (const a of assignments) {
    txItems.push({
      Delete: {
        TableName: TABLE,
        Key: { PK: pk.group(groupId), SK: sk.assignment(a.giverId) }
      }
    });
  }

  const newVersion = (group.drawVersion || 0) + 1;
  for (const pair of solvedPairs) {
    txItems.push({
      Put: {
        TableName: TABLE,
        Item: {
          PK: pk.group(groupId),
          SK: sk.assignment(pair.giverId),
          entityType: 'ASSIGNMENT',
          groupId,
          assignmentId: makeId('a_'),
          giverId: pair.giverId,
          recipientId: pair.recipientId,
          drawVersion: newVersion,
          createdAt: now2,
          updatedAt: now2
        }
      }
    });
  }

  txItems.push({
    Update: {
      TableName: TABLE,
      Key: { PK: pk.group(groupId), SK: sk.meta() },
      UpdateExpression: 'SET drawVersion = :v, updatedAt = :now, lastDrawAt = :now',
      ConditionExpression: 'attribute_exists(PK) AND drawStatus = :drawn',
      ExpressionAttributeValues: { ':v': newVersion, ':now': now2, ':drawn': 'DRAWN' }
    }
  });

  // DynamoDB TransactWrite limit is 100 items. Typical Secret Santa groups are small.
  if (txItems.length > 100) {
    throw err(409, 'This group is too large for a single safe reassignment transaction. Please re-run the full draw.');
  }

  await ddb.send(new TransactWriteCommand({ TransactItems: txItems }));

  return ok({
    withdrawn: true,
    reassigned: true,
    minimalReassignment: minimal,
    message: minimal
      ? 'Participant withdrawn. Only the affected assignment was safely updated. No assignments were revealed.'
      : 'Participant withdrawn and assignments were safely recalculated. No assignments were revealed.'
  });
}

function isAllowedPair(giverId, recipientId, restrictions) {
  if (giverId === recipientId) return false;
  return !restrictions.some(r =>
    (r.participantA === giverId && r.participantB === recipientId) ||
    (r.participantA === recipientId && r.participantB === giverId)
  );
}

function createsConflict(giverId, recipientId, assignmentMap, remainingIds) {
  if (!remainingIds.has(giverId) || !remainingIds.has(recipientId)) return true;
  if (giverId === recipientId) return true;
  for (const [g, r] of assignmentMap.entries()) {
    if (g === giverId) return true; // giver already assigned
    if (r === recipientId) return true; // recipient already taken
  }
  return false;
}

function isCompleteAssignment(assignmentMap, participantIds, restrictions) {
  if (assignmentMap.size !== participantIds.length) return false;
  const recipients = new Set();
  for (const id of participantIds) {
    const r = assignmentMap.get(id);
    if (!r) return false;
    if (r === id) return false;
    if (!participantIds.includes(r)) return false;
    if (recipients.has(r)) return false;
    if (!isAllowedPair(id, r, restrictions)) return false;
    recipients.add(r);
  }
  return recipients.size === participantIds.length;
}

function validateAssignments(pairs, participantIds, restrictions) {
  if (pairs.length !== participantIds.length) return 'Assignment count does not match participant count.';
  const givers = new Set();
  const recipients = new Set();
  const idSet = new Set(participantIds);
  for (const p of pairs) {
    if (!p.giverId || !p.recipientId) return 'Assignment is missing a giver or recipient.';
    if (!idSet.has(p.giverId) || !idSet.has(p.recipientId)) return 'Assignment references an unknown participant.';
    if (p.giverId === p.recipientId) return 'A participant was assigned to themselves.';
    if (givers.has(p.giverId)) return 'A participant was assigned more than once.';
    if (recipients.has(p.recipientId)) return 'A recipient was assigned more than once.';
    if (!isAllowedPair(p.giverId, p.recipientId, restrictions)) return 'An assignment violates a restricted pair.';
    givers.add(p.giverId);
    recipients.add(p.recipientId);
  }
  if (givers.size !== participantIds.length || recipients.size !== participantIds.length) return 'Not every participant was assigned.';
  return null;
}

/**
 * Randomized backtracking assignment.
 * Returns array of {giverId, recipientId} or null if impossible.
 */
function computeAssignments(participantIds, restrictions) {
  const ids = [...participantIds];
  if (ids.length < 2) return null;

  // Build allowed recipients per giver
  const allowed = new Map();
  for (const g of ids) {
    const options = ids.filter(r => isAllowedPair(g, r, restrictions));
    allowed.set(g, options);
    if (options.length === 0) return null; // impossible early
  }

  // MRV heuristic: order givers by fewest options first
  const givers = [...ids].sort((a, b) => allowed.get(a).length - allowed.get(b).length);

  const usedRecipients = new Set();
  const result = new Map();

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function backtrack(index) {
    if (index === givers.length) return true;
    const giver = givers[index];
    const options = shuffle(allowed.get(giver).filter(r => !usedRecipients.has(r)));

    // forward-check: ensure remaining givers still have at least one option
    for (const recipient of options) {
      result.set(giver, recipient);
      usedRecipients.add(recipient);

      let ok = true;
      for (let k = index + 1; k < givers.length; k++) {
        const g2 = givers[k];
        const hasOption = allowed.get(g2).some(r => !usedRecipients.has(r));
        if (!hasOption) { ok = false; break; }
      }

      if (ok && backtrack(index + 1)) return true;

      usedRecipients.delete(recipient);
      result.delete(giver);
    }
    return false;
  }

  const success = backtrack(0);
  if (!success) return null;

  const pairs = ids.map(giverId => ({ giverId, recipientId: result.get(giverId) }));
  const validationError = validateAssignments(pairs, ids, restrictions);
  if (validationError) return null;
  return pairs;
}

async function addRestriction(event, groupId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);
  if (group.drawStatus === 'DRAWN') throw err(409, 'Restrictions are locked after the draw. Re-run the full draw if you need to change rules.');

  const body = parseBody(event);
  const a = String(body.participantA || '').trim();
  const b = String(body.participantB || '').trim();
  if (!a || !b) throw err(400, 'Please select two participants.');
  if (a === b) throw err(400, 'Please choose two different participants.');

  const participants = await listGroupParticipants(groupId);
  const ids = new Set(participants.filter(p => p.status !== 'WITHDRAWN').map(p => p.participantId));
  if (!ids.has(a) || !ids.has(b)) throw err(400, 'One or both participants were not found in this group.');

  const existing = await listGroupRestrictions(groupId);
  const dup = existing.find(r => (r.participantA === a && r.participantB === b) || (r.participantA === b && r.participantB === a));
  if (dup) throw err(409, 'This restriction already exists.');

  // Quick feasibility check: make sure each person still has at least one possible match
  const testRestrictions = [...existing, { participantA: a, participantB: b }];
  for (const p of ids) {
    const options = [...ids].filter(x => isAllowedPair(p, x, testRestrictions));
    if (options.length === 0) {
      throw err(409, 'This restriction would make a valid draw impossible for at least one participant.');
    }
  }

  const now = nowIso();
  const restriction = {
    PK: pk.group(groupId),
    SK: sk.restriction(makeId('r_')),
    entityType: 'RESTRICTION',
    restrictionId: makeId('r_'),
    groupId,
    participantA: a,
    participantB: b,
    createdAt: now
  };
  // fix: ensure restrictionId consistent
  restriction.SK = sk.restriction(restriction.restrictionId);

  await putItem(restriction);
  return created({ restriction: { restrictionId: restriction.restrictionId, participantA: a, participantB: b, createdAt: now } });
}

async function removeRestriction(event, groupId, restrictionId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);
  if (group.drawStatus === 'DRAWN') throw err(409, 'Restrictions are locked after the draw.');
  await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { PK: pk.group(groupId), SK: sk.restriction(restrictionId) } }));
  return ok({ removed: true });
}

async function saveWishlist(event, groupId) {
  const auth = requireAuth(event);
  const group = await getGroup(groupId);
  if (!group) throw err(404, 'Group not found.');
  const me = await getAnyParticipantByUser(groupId, auth.userId);
  if (!me || me.status === 'WITHDRAWN') throw err(403, 'You are not an active member of this group.');

  const body = parseBody(event);
  const giftIdeas = String(body.giftIdeas || '').trim().slice(0, 1000);
  const preferences = String(body.preferences || '').trim().slice(0, 1000);
  const notes = String(body.notes || '').trim().slice(0, 1000);
  const now = nowIso();

  const item = {
    PK: pk.group(groupId),
    SK: sk.wishlist(me.participantId),
    entityType: 'WISHLIST',
    groupId,
    participantId: me.participantId,
    ownerUserId: auth.userId,
    giftIdeas,
    preferences,
    notes,
    createdAt: now,
    updatedAt: now
  };

  // preserve createdAt on update
  const existing = await getItem({ PK: pk.group(groupId), SK: sk.wishlist(me.participantId) });
  if (existing?.createdAt) item.createdAt = existing.createdAt;

  await putItem(item);
  return ok({ wishlist: { giftIdeas, preferences, notes, updatedAt: now } });
}

async function runDraw(event, groupId) {
  const auth = requireAuth(event);
  const group = await assertOrganiser(groupId, auth);

  const participants = await listGroupParticipants(groupId);
  const active = participants.filter(p => p.status !== 'WITHDRAWN');
  if (active.length < 3) throw err(400, 'You need at least 3 active participants to run a Secret Santa draw.');

  const restrictions = await listGroupRestrictions(groupId);
  const ids = active.map(p => p.participantId);

  // preflight: every participant must have at least one option
  for (const g of ids) {
    const options = ids.filter(r => isAllowedPair(g, r, restrictions));
    if (options.length === 0) {
      const name = active.find(p => p.participantId === g)?.name || 'A participant';
      throw err(409, `${name} has no possible match with the current restrictions. Please adjust restrictions and try again.`);
    }
  }

  const pairs = computeAssignments(ids, restrictions);
  if (!pairs) {
    throw err(409, 'No valid Secret Santa assignment is possible with the current participants and restrictions. Please adjust restrictions or participant list and try again.');
  }

  // validate before saving
  const validationError = validateAssignments(pairs, ids, restrictions);
  if (validationError) throw err(409, `Assignment validation failed: ${validationError}`);

  const now = nowIso();
  const newVersion = (group.drawVersion || 0) + 1;

  // Replace existing assignments atomically where possible. 
  // Strategy: delete old assignments, then write new ones in a transaction (chunked if needed).
  const existingAssignments = await listGroupAssignments(groupId);

  // Delete old assignments (batch)
  for (let i = 0; i < existingAssignments.length; i += 25) {
    const chunk = existingAssignments.slice(i, i + 25);
    await ddb.send(new BatchWriteCommand({
      RequestItems: {
        [TABLE]: chunk.map(a => ({ DeleteRequest: { Key: { PK: pk.group(groupId), SK: sk.assignment(a.giverId) } } }))
      }
    }));
  }

  // Write new assignments in a transaction (<=100 items total; pairs + group meta update)
  const txItems = [];
  for (const pair of pairs) {
    txItems.push({
      Put: {
        TableName: TABLE,
        Item: {
          PK: pk.group(groupId),
          SK: sk.assignment(pair.giverId),
          entityType: 'ASSIGNMENT',
          groupId,
          assignmentId: makeId('a_'),
          giverId: pair.giverId,
          recipientId: pair.recipientId,
          drawVersion: newVersion,
          createdAt: now,
          updatedAt: now
        }
      }
    });
  }
  txItems.push({
    Update: {
      TableName: TABLE,
      Key: { PK: pk.group(groupId), SK: sk.meta() },
      UpdateExpression: 'SET drawStatus = :s, drawVersion = :v, updatedAt = :now, lastDrawAt = :now',
      ExpressionAttributeValues: { ':s': 'DRAWN', ':v': newVersion, ':now': now }
    }
  });

  // also update memberships drawStatus for convenience
  // (non-critical, do separately)
  if (txItems.length <= 100) {
    await ddb.send(new TransactWriteCommand({ TransactItems: txItems }));
  } else {
    // For very large groups, write assignments then update meta. (Unusual for Secret Santa.)
    for (const item of txItems.slice(0, -1)) {
      await ddb.send(new PutCommand(item.Put));
    }
    const metaUpdate = txItems[txItems.length - 1].Update;
    await ddb.send(new UpdateCommand({ TableName: TABLE, ...metaUpdate }));
  }

  // Update membership records (best effort)
  for (const p of participants) {
    if (p.userId) {
      try {
        await ddb.send(new UpdateCommand({
          TableName: TABLE,
          Key: { PK: pk.user(p.userId), SK: sk.memberGroup(groupId) },
          UpdateExpression: 'SET drawStatus = :s, updatedAt = :now',
          ExpressionAttributeValues: { ':s': 'DRAWN', ':now': now }
        }));
      } catch (e) { /* ignore */ }
    }
  }

  // IMPORTANT: do NOT return assignments.
  return ok({ ok: true, drawStatus: 'DRAWN', drawVersion: newVersion, participantCount: ids.length });
}

async function getMyAssignment(event, groupId) {
  const auth = requireAuth(event);
  const group = await getGroup(groupId);
  if (!group) throw err(404, 'Group not found.');

  // Authorize based on authenticated identity (Cognito sub), NOT client-supplied userId/email
  const me = await getAnyParticipantByUser(groupId, auth.userId);
  if (!me || me.status === 'WITHDRAWN') throw err(403, 'You are not an active member of this group.');

  if (group.drawStatus !== 'DRAWN') {
    return ok({ assignment: null, drawStatus: group.drawStatus });
  }

  const assignment = await getItem({ PK: pk.group(groupId), SK: sk.assignment(me.participantId) });
  if (!assignment) {
    return ok({ assignment: null, message: 'No assignment found for you. The organiser may need to re-run the draw.' });
  }

  const recipient = await getParticipantById(groupId, assignment.recipientId);
  if (!recipient || recipient.status === 'WITHDRAWN') {
    return ok({ assignment: null, message: 'Your assigned recipient is no longer active. Please ask the organiser to update the draw.' });
  }

  // Only return the recipient's wishlist to the assigned giver (authorized here)
  const wishlist = await getItem({ PK: pk.group(groupId), SK: sk.wishlist(recipient.participantId) });

  return ok({
    assignment: {
      recipientName: recipient.name || recipient.email?.split('@')[0] || 'Your match',
      recipientId: recipient.participantId, // safe to return; it's just the group-scoped id
      wishlist: wishlist ? {
        giftIdeas: wishlist.giftIdeas || '',
        preferences: wishlist.preferences || '',
        notes: wishlist.notes || ''
      } : null
    },
    drawStatus: group.drawStatus,
    group: {
      budget: group.budget,
      exchangeDate: group.exchangeDate,
      groupName: group.groupName
    }
  });
}
