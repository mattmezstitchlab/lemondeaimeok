import type { Person, SeatingTable, WeddingCfg } from './types';

export const seatingPeople = (people: Record<string, Person>) => Object.values(people).filter(p => p.universe === 'wedding' && !p.remote && p.kind !== 'provider');
export const seatCount = (p: Person) => p.rsvp === 'declined' ? 0 : p.plusOne ? 2 : 1;
export const occupancy = (people: Person[], number: number) => people.filter(p => p.table === number).reduce((n,p) => n + seatCount(p), 0);
export const tableNumbers = (people: Person[]) => [...new Set(people.map(p => p.table).filter((n): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0))].sort((a,b) => a-b);

/** Les anciens numéros de table restent lisibles. Leur capacité est inconnue tant que le couple ne l'a pas confirmée. */
export function seatingTables(w: WeddingCfg, people: Person[]): SeatingTable[] {
  const saved = (w.seatingTables || []).filter(t => Number.isSafeInteger(t.number) && t.number > 0);
  const known = new Map(saved.map(t => [t.number, t]));
  for (const number of tableNumbers(people)) if (!known.has(number)) known.set(number, { number, name: '', shape: 'round', capacity: null });
  return [...known.values()].sort((a,b) => a.number-b.number);
}

export function placementError(p: Person, target: SeatingTable, people: Person[]): string | null {
  if (p.rsvp === 'declined') return 'Cette personne a décliné l’invitation.';
  if (p.table === target.number) return null;
  if (target.capacity == null) return 'Définissez d’abord le nombre de chaises de cette table.';
  if (occupancy(people.filter(x => x.id !== p.id), target.number) + seatCount(p) > target.capacity) return 'Cette table n’a pas assez de places libres.';
  return null;
}
