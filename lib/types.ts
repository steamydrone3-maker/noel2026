export type Member = { user_id: string; display_name: string };
export type Row = { page_id: string; slot: string; data: Record<string, unknown>; sealed: boolean };
export type SaveStatus = "idle" | "saving" | "saved" | "offline" | "error";
/** Tout ce qu'une page doit savoir : le livre, moi, et l'autre (null tant qu'il n'a pas rejoint). */
export type Session = { bookId: string; me: Member; partner: Member | null };

export type Stroke = { c: string; s: number; p: number[][] };
export type Drop = { id: string; text: string; by: string; at: string };
export type Photo = { path: string; caption: string };
export type Texts = Record<string, string>;
