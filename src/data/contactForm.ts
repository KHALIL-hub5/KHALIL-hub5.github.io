export const contactEmail = 'khalildjaidja510@gmail.com'
export const productionOrigin = 'https://khalil-djaidja.vercel.app'
export const pagesOrigin = 'https://khalil-hub5.github.io'

export const inquiryTypes = [
  'Research Internship / PFE',
  'Job Opportunity',
  'AI & Machine Learning Collaboration',
  'Software Engineering Project',
  'Freelance Opportunity',
  'Other',
] as const

export const contactLimits = { name: 100, email: 254, message: 5000 } as const

type ContactFields = {
  name: string
  email: string
  inquiry: (typeof inquiryTypes)[number]
  message: string
}

function hasControlCharacters(value: string, multiline = false) {
  return [...value].some((character) => {
    const code = character.charCodeAt(0)
    return (code < 32 || (code >= 127 && code <= 159)) &&
      !(multiline && (character === '\n' || character === '\t'))
  })
}

export function validateContactFields(input: Record<string, unknown>):
  { value: ContactFields } | { field: keyof ContactFields; error: string } {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const email = typeof input.email === 'string' ? input.email.trim() : ''
  const inquiry = inquiryTypes.find((type) => type === input.inquiry)
  const message = typeof input.message === 'string' ? input.message.replace(/\r\n?/g, '\n').trim() : ''

  if (!name || name.length > contactLimits.name || hasControlCharacters(name)) {
    return { field: 'name', error: 'Enter your full name on one line (up to 100 characters).' }
  }
  if (email.length > contactLimits.email || !/^[a-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z0-9!#$%&'*+\-/=?^_`{|}~]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email) ||
      email.indexOf('@') > 64) {
    return { field: 'email', error: 'Enter a valid email address.' }
  }
  if (!inquiry) return { field: 'inquiry', error: 'Choose an inquiry category.' }
  if (!message || message.length > contactLimits.message || hasControlCharacters(message, true)) {
    return { field: 'message', error: 'Enter a message of up to 5,000 characters using plain text.' }
  }

  return { value: { name, email, inquiry, message } }
}
