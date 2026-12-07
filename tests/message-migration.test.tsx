import assert from "node:assert/strict";
import test from "node:test";

import { planMigration, type OldMessage } from "../src/lib/message-migration";

const M = "bbbbbbbbbbbbbbbbbbbbbbbb";
const S1 = "111111111111111111111111";
const S2 = "222222222222222222222222";
const U = "aaaaaaaaaaaaaaaaaaaaaaaa";
let n = 0;
const msg = (memberId: string, senderId: string, minutes: number, extra: Partial<OldMessage> = {}): OldMessage => ({
  id: `m${++n}`.padEnd(24, "0"),
  memberId,
  senderId,
  body: "x",
  replyToId: null,
  editedAt: null,
  deletedAt: null,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, minutes)),
  readByMember: false,
  readByStaff: false,
  ...extra,
});

test("staff messages go to (member, sender); member replies go to the staff who last wrote", () => {
  const plan = planMigration([msg(M, S1, 1), msg(M, M, 2), msg(M, S2, 3), msg(M, M, 4)], U);
  assert.equal(plan.totalMessages, 4);
  assert.equal(plan.conversations.length, 2);
  const withS1 = plan.conversations.find((c) => [c.userAId, c.userBId].includes(S1))!;
  const withS2 = plan.conversations.find((c) => [c.userAId, c.userBId].includes(S2))!;
  assert.equal(withS1.messages.length, 2);
  assert.equal(withS2.messages.length, 2);
});

test("a member-only thread falls back to the first Ustadhji; with none it is skipped, not lost", () => {
  assert.equal(planMigration([msg(M, M, 1)], U).conversations[0].messages.length, 1);
  const none = planMigration([msg(M, M, 1)], null);
  assert.equal(none.skipped.length, 1);
  assert.equal(none.conversations.length, 0);
});

test("a quote pointing into another conversation is dropped", () => {
  const a = msg(M, S1, 1);
  const b = msg(M, S2, 2, { replyToId: a.id });
  const plan = planMigration([a, b], U);
  assert.equal(plan.conversations.flatMap((c) => c.messages).find((m) => m.id === b.id)!.replyToId, null);
});
