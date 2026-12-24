# Dynamic policy publication UI — held review only

These three exact reviewed blobs are deliberately not imported by the deployed Owner Panel. The unchanged runtime `owner-public-site-visibility.mjs` remains authoritative until both applicable server lanes have verified owner preview/publication RPCs and returned read/notice-control receipts. Do not move this review into production or call publication/notification methods without verified backend admission. No notice or publication was sent by adding these files.

Reviewed proposed root paths: `owner-dynamic-policy-publication.mjs` and `owner-public-site-visibility.mjs`; proposed runnable test `reviews/policy-dynamic-publication-dec24/ui.test.mjs`. To run isolated fixtures, project these exact artifacts into a disposable checkout at those paths. No public static mirror may include this review directory or private Owner Panel source.
