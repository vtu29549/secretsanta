# Database Schema (Amazon DynamoDB)

**Table:** `secret-santa-sorted-main` (name from SAM stack; see stack outputs)  
**Primary key:** `PK` (partition key, string) + `SK` (sort key, string)  
**GSI:** `GSI1` with `GSI1PK` / `GSI1SK` (reserved for lookups; invite lookup also uses a dedicated item)  
**Billing:** On-demand (PAY_PER_REQUEST)

This project uses a single-table DynamoDB design to keep related group data together and support transactional writes.

## Entity Types

### 1. Group (metadata)
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `GROUP#<groupId>` |
| SK | S | `META` |
| entityType | S | `GROUP` |
| groupId | S | Unique group ID |
| groupName | S | Group name |
| budget | N | Budget in INR |
| exchangeDate | S | `YYYY-MM-DD` |
| description | S | Optional note |
| organiserId | S | Cognito user `sub` |
| organiserEmail | S | Organiser email (normalized) |
| inviteCode | S | e.g. `SANTA-7K4M` |
| drawStatus | S | `NOT_DRAWN` \| `DRAWN` |
| drawVersion | N | Incremented on each draw/reassignment |
| createdAt / updatedAt | S | ISO timestamps |
| GSI1PK / GSI1SK | S | Invite/group lookup support |

### 2. Participant
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `GROUP#<groupId>` |
| SK | S | `PARTICIPANT#<participantId>` |
| entityType | S | `PARTICIPANT` |
| groupId | S | Group ID |
| participantId | S | Group-scoped participant ID |
| userId | S \| null | Cognito `sub` once joined (null for invited-only) |
| email | S | Normalized email |
| name | S | Display name |
| status | S | `INVITED` \| `JOINED` \| `WITHDRAWN` |
| role | S | `organiser` \| `member` |
| invitedAt / joinedAt / withdrawnAt | S | Timestamps |
| createdAt / updatedAt | S | ISO timestamps |

### 3. Restriction
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `GROUP#<groupId>` |
| SK | S | `RESTRICTION#<restrictionId>` |
| entityType | S | `RESTRICTION` |
| restrictionId | S | Restriction ID |
| groupId | S | Group ID |
| participantA | S | participantId |
| participantB | S | participantId (undirected pair) |
| createdAt | S | ISO timestamp |

### 4. Wishlist (private)
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `GROUP#<groupId>` |
| SK | S | `WISHLIST#<participantId>` |
| entityType | S | `WISHLIST` |
| groupId | S | Group ID |
| participantId | S | Owner participant ID |
| ownerUserId | S | Cognito `sub` of owner |
| giftIdeas | S | Free text |
| preferences | S | Free text |
| notes | S | Free text |
| createdAt / updatedAt | S | ISO timestamps |

**Privacy rule:** only the wishlist owner (for editing) or the authenticated assigned giver (for viewing their recipient) can access wishlist content. The API never returns other wishlists.

### 5. Assignment (private)
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `GROUP#<groupId>` |
| SK | S | `ASSIGNMENT#<giverParticipantId>` |
| entityType | S | `ASSIGNMENT` |
| groupId | S | Group ID |
| assignmentId | S | Assignment record ID |
| giverId | S | participantId of giver |
| recipientId | S | participantId of recipient |
| drawVersion | N | Version of draw that created it |
| createdAt / updatedAt | S | ISO timestamps |

**Privacy rule:** the API only returns the assignment for the authenticated caller's own participant record (`giverId = me.participantId`). The full assignment list is never returned.

### 6. Membership (user-to-group index)
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `USER#<userId>` |
| SK | S | `GROUP#<groupId>` |
| entityType | S | `MEMBERSHIP` |
| userId | S | Cognito `sub` |
| groupId | S | Group ID |
| groupName / budget / exchangeDate | mixed | Denormalized summary for dashboard |
| drawStatus | S | Synced on draw |
| role | S | `organiser` \| `member` |
| inviteCode | S | Group invite code |

### 7. Invite Lookup
| Attribute | Type | Notes |
|---|---|---|
| PK | S | `INVITE#<inviteCode>` |
| SK | S | `META` |
| entityType | S | `INVITE` |
| inviteCode | S | Code |
| groupId | S | Group ID |
| groupName | S | Display name |
| createdAt | S | ISO timestamp |

## Access Patterns

- Get group by ID: `GetItem PK=GROUP#<id>, SK=META`
- List participants: `Query PK=GROUP#<id>, SK begins_with PARTICIPANT#`
- List restrictions: `Query PK=GROUP#<id>, SK begins_with RESTRICTION#`
- List assignments (internal only): `Query PK=GROUP#<id>, SK begins_with ASSIGNMENT#`
- Get my assignment (internal): `GetItem PK=GROUP#<id>, SK=ASSIGNMENT#<myParticipantId>`
- Get/save my wishlist: `GetItem/PutItem PK=GROUP#<id>, SK=WISHLIST#<myParticipantId>`
- List my groups: `Query PK=USER#<userId>, SK begins_with GROUP#`
- Resolve invite code: `GetItem PK=INVITE#<code>, SK=META`

## Consistency & Safety

- **Conditional writes** prevent duplicate invite/group records.
- **DynamoDB transactions (`TransactWriteItems`)** are used for:
  - Group creation (group + organiser participant + membership + invite lookup)
  - Join/claim invited participant (participant update + membership)
  - Post-draw withdrawal reassignment (mark withdrawn + replace assignments + bump draw version)
  - Draw save (assignment puts + group meta update) when within transaction limits
- **Validation before save** ensures no self-assignment, no duplicate recipients, and no restricted-pair violations.
- The full assignment list is never exposed by the API.
