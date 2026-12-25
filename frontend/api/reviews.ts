import { endpoints } from "./endpoints";
import { sendJson } from "./json";

export const listReviews = () => fetch(endpoints.reviews, {cache: "no-store"});
export const getReview = (id: number) => fetch(endpoints.review(id));
export const setShortlisted = (id: number, shortlisted: boolean) => sendJson(endpoints.shortlist(id), "PUT", {shortlisted});
export const setRejected = (id: number, rejected: boolean) => sendJson(endpoints.rejection(id), "PUT", {rejected});
export const updateReview = (id: number, status: string, notes?: string) => sendJson(endpoints.review(id), "PATCH", {status, notes});
export const getEmailPreview = (id: number, rejection: boolean, signal?: AbortSignal) =>
  fetch(endpoints.email(id, rejection), {cache: "no-store", signal});
export const sendEmail = (id: number, rejection: boolean, payload: {recipient?: string | null; subject: string; body: string}) =>
  sendJson(endpoints.email(id, rejection), "POST", payload);
