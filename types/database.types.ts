/**
 * Placeholder Supabase database types.
 *
 * TODO: regenerate after `momorph.database` lands the first migration:
 *   npx supabase gen types typescript --project-id <ID> > types/database.types.ts
 *
 * Per constitution §II — generated Supabase types MUST be committed.
 */
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
