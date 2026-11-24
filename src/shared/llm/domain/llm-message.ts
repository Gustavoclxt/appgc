export type LlmRole = "system" | "user";

export interface LlmMessage {
  role: LlmRole;
  content: string;
}
