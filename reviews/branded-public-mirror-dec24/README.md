# Branded public mirror / legacy browser compatibility

Official public origin: https://funnyroom.aquazal.com/; preserve GitHub old public HTTP 200 and native base-element compatibility. Private Owner files and Stage invite are never copied. Apply only to public download tree. Source manifest binds 133 reviewed public source files, all exact blob SHA and byte size; 14 loader origin guards remain restricted. Build with:

`node reviews/branded-public-mirror-dec24/prepare-branded-public-mirror.mjs /path/to/owner-repo /new/output brand <exact-reviewed-source-commit>`

The output must contain only public files and explicit aliases, including generic 404. The builder refuses unknown paths by using an exact manifest and refuses missing/changed reviewed bytes. Review any future public source additions/removals as manifest changes before deployment; never use the whole repository as output. Store provider credentials only in approved CI secret, no credentials in public files. Deploy to the designated existing free Pages project only after source CI and static route audit; no DNS/plan/owner panel changes.

Legacy browser compatibility is same-origin old HTTP 200 with module-based browser-only redirect. Native HTML reader injects a base element: skip redirect when present. Exact top-level legacy public landing/invite paths only, known hash and one ref OR room, known selected locale, no tokens/unknown queries, no Stage/Owner routes. Branded page consumes validated explicit locale, including RTL/language display. The old actual Play privacy endpoint is unchanged. The final detached ZIP manifest records the candidate prior to old GitHub activation; hosted release proof belongs to the deployment receipt, not this source document.
