export interface StoredCard {
  kind: 'birthday' | 'love' | 'thanks' | 'justbecause';
  to: string;
  message: string;
  from: string;
}
export function createCard(input: StoredCard): Promise<{ id: string; expiresAt: number }>;
export function readCard(id: string): Promise<{ card: StoredCard; expiresAt: number } | null>;
export function purgeExpired(): Promise<void>;
export function handleCardApi(req: any, res: any): Promise<boolean>;
