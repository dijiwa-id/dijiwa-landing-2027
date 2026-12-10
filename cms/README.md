# CMS setup (DatoCMS / Sanity) — TDD §05

The default provider is the built-in SQLite database (`db`, with the `/admin` dashboard). This page is only for the optional DatoCMS provider (`NUXT_CMS_PROVIDER=dato`).
To switch to DatoCMS:

1. Create models in DatoCMS matching `cms/schema.graphql` (Project, Category).
   - `spatialConfig`, `canvasMedia`, `caseStudy` can be modelled as JSON fields or modular/linked blocks;
     the adapter in `server/utils/cms.ts` expects the field names shown in `DATO_QUERY`.
   - Validators: posX/posY −5000…5000, posZ −200…200, cardAspectRatio ∈ {16:9, 4:5, 1:1}.
2. Create a **read-only** API token (Settings → API tokens → "Read-only"). Never use a full-access token.
3. Set `NUXT_CMS_PROVIDER=dato` and `NUXT_DATO_API_TOKEN=…` in the host's env.
4. Add a DatoCMS webhook → host deploy hook (or purge the edge cache) so editors see changes within the SWR window (5 min).

Sanity is a drop-in alternative: implement the same `getCatalog` contract in `server/utils/cms.ts`.

Admin access: there is no custom admin. Editors use the DatoCMS dashboard (`https://<project-subdomain>.admin.datocms.com`) with their own accounts; see the main README, section "Content management & admin access".
