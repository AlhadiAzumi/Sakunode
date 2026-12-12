const WA_LINKED_KEY = 'sakunode-wa-linked'

export function isWhatsAppLinked() {
  try {
    return localStorage.getItem(WA_LINKED_KEY) === '1'
  } catch {
    return false
  }
}

export function markWhatsAppLinked() {
  try {
    localStorage.setItem(WA_LINKED_KEY, '1')
  } catch {
    // Abaikan jika storage diblokir.
  }
}

export function readChecklistDismissed(mode) {
  try {
    return localStorage.getItem(`sakunode-onboarding-dismissed:${mode}`) === '1'
  } catch {
    return false
  }
}

export function dismissChecklist(mode) {
  try {
    localStorage.setItem(`sakunode-onboarding-dismissed:${mode}`, '1')
  } catch {
    // Abaikan jika storage diblokir.
  }
}
