/**
 * Who a paid result belongs to. Results made from a note carry its id, and results made for
 * an episode carry that id, so deleting either one can delete everything made from it.
 */
export type Scope = {
  familyId: string;
  noteId?: string;
  episodeId?: string;
  /** The result mixes several notes, so deleting one could not find it again. Never stored. */
  isTemporary?: boolean;
};

export const scopeKey = (scope: Scope) =>
  [scope.familyId, scope.noteId ?? "", scope.episodeId ?? ""].join("/");

export const scopeColumns = (scope: Scope) => ({
  family_id: scope.familyId, note_id: scope.noteId, episode_id: scope.episodeId,
});
