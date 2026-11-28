/** Whether the card was put off for `offer`. */
export function isPutOff(
	storageKey: string,
	offer: string,
	storage: Storage = localStorage,
): boolean {
	try {
		return storage.getItem(storageKey) === offer
	} catch {
		return false
	}
}

/** Puts the card off until it offers something other than `offer`. */
export function putOff(storageKey: string, offer: string, storage: Storage = localStorage): void {
	try {
		storage.setItem(storageKey, offer)
	} catch {
		// Storage is blocked, as in a private window, so nothing is kept.
	}
}
