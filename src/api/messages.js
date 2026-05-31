import { req } from "./_request.js";

export async function listMessages(friendId) {
  return req("GET", `/messages/${friendId}`);
}

export async function sendMessage(friendId, content) {
  return req("POST", `/messages/${friendId}`, { content });
}
