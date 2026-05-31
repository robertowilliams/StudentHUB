import { req, upload } from "./_request.js";

export async function getProfile(userId) {
  return req("GET", `/users/${userId}/profile`);
}

export async function upsertProfile(userId, fields) {
  return req("POST", `/users/${userId}/profile`, fields);
}

export async function uploadResume(userId, file) {
  const formData = new FormData();
  formData.append("resume", file);
  return upload(`/users/${userId}/resume`, formData);
}

export async function listResumes(userId) {
  return req("GET", `/users/${userId}/resume`);
}

export async function parseResume(userId, resumeId) {
  return req("POST", `/users/${userId}/resume/${resumeId}/parse`);
}

export async function getLinkedInProfile(userId) {
  return req("GET", `/users/${userId}/profile/linkedin`);
}

export async function updateLinkedInProfile(userId, fields) {
  return req("PATCH", `/users/${userId}/profile/linkedin`, fields);
}

export async function uploadAvatar(userId, file) {
  const formData = new FormData();
  formData.append("avatar", file);
  return upload(`/users/${userId}/avatar`, formData);
}

export async function deleteAvatar(userId) {
  return req("DELETE", `/users/${userId}/avatar`);
}

export async function downloadPhotoFromUrl(userId, url) {
  return req("POST", `/users/${userId}/profile/photo-from-url`, { url });
}
