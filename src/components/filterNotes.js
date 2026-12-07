// The notes whose title or body contains the search text, ignoring case. The
// text is matched literally, so characters such as "(" or "+" need no escaping.
export function filterNotes(notes, query) {
  if (query === "") return notes;
  const needle = query.toLowerCase();
  return notes.filter(
    (note) =>
      (note.title ?? "").toLowerCase().includes(needle) ||
      (note.content ?? "").toLowerCase().includes(needle)
  );
}
