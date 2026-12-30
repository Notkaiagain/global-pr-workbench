# Release review

Scope includes the application source, bundled assets, optional collector, examples, tests, licence notices and release archive. This is a source review with targeted regression tests. It is not an independent security certification.

| Area | Result |
| --- | --- |
| Storage | Session-only edits leave existing saved copies untouched. Failed saves preserve earlier data. Stale writes and malformed saved records are guarded. |
| Imports | Validate the whole batch before adding records. Reject unknown fields and invalid dates, enforce limits, deduplicate URLs and escape displayed text. |
| External links | Accept HTTPS, reject embedded credentials and common secret parameters, discard fragments and suppress referrals. |
| Search | The browser uses bundled assets. Network search is a separate command requiring confirmation. RSS accepts local UTF-8 files and rejects document type declarations. |
| Release | Explicit file list, synthetic examples, no repository history, private settings or build cache. Bundled library notices retained. |

## Reproducing the checks

Run the two test commands in the README. Six JavaScript tests and five Python tests cover offline paths. The JavaScript suite simulates storage and page elements. The separate full browser test and live search are outside this verification run.

Remaining limits include unencrypted storage, no cross-device backup, manual content review and reliance on third-party availability for optional search. Review the privacy guidance before deploying for client work.
