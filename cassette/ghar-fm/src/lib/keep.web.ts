/** Small things kept in this browser. */
export const keep = {
  read: async (name: string) => {
    try { return localStorage.getItem(name); } catch { return null; }
  },
  write: async (name: string, value: string) => localStorage.setItem(name, value),
  forget: async (name: string) => localStorage.removeItem(name),
};
