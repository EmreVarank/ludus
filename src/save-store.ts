import type { GameSave } from './model';
import { decodeSave, newGame } from './save-format.ts';

export const saveKey = 'ludus-1';
type Issue = 'unreadable' | 'damaged' | 'changed' | 'write' | null;
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>;

// Keep the exact source until an explicit recovery or a successful write.
// Read access itself may throw, so defer even the localStorage getter.
export function openSave(slots: number[], getStorage: () => StorageAccess = () => localStorage) {
  let source: string | null = null;
  let issue: Issue = null;
  let backup: string | null = null;
  let damaged: string | null = null;
  const parse = (text: string) => decodeSave(text, slots);
  function preserve(storage: StorageAccess, raw: string) {
    const prefix = saveKey + '-corrupt';
    for (let n = 1; ; n++) {
      const key = n === 1 ? prefix : prefix + '-' + n;
      const existing = storage.getItem(key);
      if (existing === raw) return key;
      if (existing === null) {
        storage.setItem(key, raw);
        return storage.getItem(key) === raw ? key : null;
      }
    }
  }
  function load() {
    let storage: StorageAccess;
    try {
      storage = getStorage();
      source = storage.getItem(saveKey);
    } catch {
      issue = 'unreadable';
      return newGame();
    }
    if (source === null) return newGame();
    try {
      return parse(source);
    } catch {
      issue = 'damaged';
      damaged = source;
      try {
        backup = preserve(storage, source);
      } catch {
        /* Leave the original locked, including when storage is full. */
      }
      return newGame();
    }
  }
  const initial = load();

  function write(state: GameSave, confirmed = false) {
    if (issue === 'unreadable' || issue === 'changed' || (damaged !== null && !confirmed)) return false;
    try {
      const storage = getStorage();
      if (storage.getItem(saveKey) !== source) {
        issue = 'changed';
        return false;
      }
      if (damaged !== null) {
        backup = preserve(storage, damaged);
        if (!backup) return false;
      }
      const text = JSON.stringify(state);
      storage.setItem(saveKey, text);
      source = text;
      damaged = null;
      issue = null;
      return true;
    } catch {
      if (damaged === null) issue = 'write';
      return false;
    }
  }
  return {
    initial,
    parse,
    save: (state: GameSave) => write(state),
    // Validate again at the commit boundary. The preview never touches storage.
    replace: (text: string) => write(parse(text), true),
    get issue() {
      return issue;
    },
    get damaged() {
      return damaged;
    },
    get backup() {
      return backup;
    },
  };
}
