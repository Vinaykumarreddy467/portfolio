/** An Indian mobile number, with or without +91 and spaces. Nothing public may contain one. */
export const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/;
