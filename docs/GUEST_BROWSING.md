# Guest browsing

Select **Browse as guest** on onboarding. Guests can read public posts, view their images, and search loaded post text and author names. Load more fetches another 100 public posts. Search is local to loaded posts, not a full-text database index.

Like, comment, share, follow, create, messages, AI and profile controls prompt the guest to sign in or create an account. Guest screens never mount authenticated stores, create anonymous Firebase accounts, or call write APIs. Signing in mounts the normal authenticated app.

Deploy `firestore.rules` to your own Firebase project before using live guests. Only documents explicitly marked `audience: public` permit unauthenticated reads. Existing posts without an audience remain private to signed-in users; do not bulk mark old posts public without their authors' consent. New posts now persist the selected audience; previously the adapter dropped it.

Firebase placeholder configuration must be replaced before live browsing works. Errors show a retry option. Demo mode displays only explicitly public demo posts and is labelled.

Validation: app TypeScript and guest regression test cover public-only visibility, local search without sign-in, and login gating for interaction. Live rules still require Firebase emulator/deployment verification.
