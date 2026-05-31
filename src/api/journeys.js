import { req } from "./_request.js";

// ── Journeys ──────────────────────────────────────────────────────────────────

export async function listJourneys(userId) {
  return req("GET", `/users/${userId}/journeys`);
}

export async function createJourney({ user_id, title }) {
  return req("POST", `/users/${user_id}/journeys`, { title });
}

export async function setPublished(id, published) {
  return req("PUT", `/journeys/${id}`, { published });
}

export async function updateJourney(id, fields) {
  return req("PUT", `/journeys/${id}`, fields);
}

export async function deleteJourney(id) {
  return req("DELETE", `/journeys/${id}`);
}

// ── Steps ─────────────────────────────────────────────────────────────────────

export async function addStep({ journey_id, ...fields }) {
  return req("POST", `/journeys/${journey_id}/steps`, fields);
}

export async function updateStep(id, fields) {
  return req("PUT", `/steps/${id}`, fields);
}

export async function deleteStep(id) {
  return req("DELETE", `/steps/${id}`);
}

// ── Friend journeys ───────────────────────────────────────────────────────────

export async function listFriendJourneys(friendId) {
  return req("GET", `/users/${friendId}/public-journeys`);
}
