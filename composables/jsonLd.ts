/** schema.org JSON-LD script tag. `<` is escaped so editable text can never close the script element. */
export const jsonLd = (data: unknown) => ({ type: 'application/ld+json', innerHTML: JSON.stringify(data).replace(/</g, '\\u003c') })
