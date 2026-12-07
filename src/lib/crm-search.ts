// Strip PostgREST grammar, while retaining ordinary names and contact search terms.
export function crmSearchFilter(query: string) {
  const term = query.replace(/[^\p{L}\p{N}\s@.+-]/gu, " ").trim();
  if (!term) return "";
  return ["full_name", "email", "phone", "skills", "education", "designation", "location", "extracted_text"].map(key => `${key}.ilike.%${term}%`).join(",");
}