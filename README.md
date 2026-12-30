# vx

## Project setup
```
npm install
```

### Compiles and hot-reloads for development
```
npm run serve
```

### Compiles and minifies for production
```
npm run build
```

### Lints and fixes files
```
npm run lint
```

### Customize configuration
See [Configuration Reference](https://cli.vuejs.org/config/).

## Presigned uploads

Keep `config.upload_mode` absent or set it to `direct` in the VX bootstrap
response for existing multipart uploads. Set it to `presigned` only after the
API and form handlers below are deployed. Unknown modes and failed presigned
requests stop the upload. The client never retries these as multipart uploads.

### API contract

1. VX sends an authenticated JSON POST to `/FileManager/presignUpload` relative
   to the configured API endpoint. File Manager sends the following fields.

   ```json
   {"source":"manager","path":"/gallery","name":"photo.jpg","size":12345,"content_type":"image/jpeg"}
   ```

   Forms use `"source":"form"` with `action` and `field` in place of `path`.
   The server must authorize the destination and choose the final object key.
   Return HTTP 200 with a JSON body like this.

   ```json
   {"upload_id":"opaque-id","url":"https://bucket.example.test/key?signature=example","headers":{"Content-Type":"image/jpeg","If-None-Match":"*","x-amz-meta-vx":"opaque-marker"}}
   ```

2. The browser sends the raw file via HTTPS PUT without the API client's
   cookies or authorization header. Set R2 CORS to allow the frontend origin,
   PUT, Content-Type, If-None-Match and x-amz-meta-vx. Use a short-lived URL. Keep storage
   credentials on the server.
3. VX posts `{"upload_id":"opaque-id"}` to `/FileManager/completeUpload`.
   Check ownership, destination, size and the upload marker via HEAD. Return a 2xx JSON response such as `{"path":"/gallery/photo.jpg"}`.
   On public buckets the file is accessible as soon as PUT succeeds, even
   without confirmation. HEAD does not inspect file contents. Only allow
   trusted publishers. File Manager refreshes after the batch finishes.
4. Forms send the original JSON fields plus `"vx_uploads":{"photos":["opaque-id"]}`
   to the form action. Each field holds an ordered array of completed IDs.
   Validate ownership, action and field when consuming the IDs. Existing
   PHP handlers reading uploaded files need to support this contract first.

For R2-only deployments, reject multipart file writes server-side too.
This option covers File Manager and file inputs handled by vx-form.
Independent upload widgets need their own integration.

Run `node --test tests/upload.test.js` to exercise the mocked upload workflow.

## Publishing the frontend

Use Node 24, run `npm ci --ignore-scripts` and `npm test`, then run
`NODE_OPTIONS=--openssl-legacy-provider npm run build` for a local Vue CLI 4
build. Output stays in `dist/`. Building leaves the package version unchanged.

GitHub Actions tests and builds pushes and pull requests. Once checks pass
on the latest main commit, it publishes a numeric tag and GitHub Release.
The default bump is one patch above the highest stable tag. To choose a
higher version, run `npm version --no-git-tag-version 1.1.0` with the desired
version and commit both package files. Pull with `git pull --ff-only` after
an automatic version commit. You can retry from the Actions tab on main.

The
[vx-www-dist workflow](https://github.com/mathsgod/vx-www-dist/actions/workflows/publish.yml)
receives the released tag immediately through the mathsgod-vx-release GitHub App.
The main-only vx-dist-publish environment holds VX_DIST_CLIENT_ID (variable)
and VX_DIST_PRIVATE_KEY (secret). The job requests Actions write access only
for mathsgod/vx-www-dist. An hourly check picks up missed releases.

## Rendering pages in VX 1.1

Top-level pages and lazy tabs send `Accept: application/vnd.puxt-vx.schema+json, text/html`.
The dispatcher uses the response content type and the structure of the body.
Existing `text/html` pages keep their Twig output, Vue mount points and inline
scripts. Only trusted application endpoints should return this HTML.
Schema responses can use the vendor media type or `application/json` and
contain a node or an array of nodes. Ordinary record data, an empty body
or an HTTP error produces a visible message. Data requests and named
entries keep the JSON contract.

Each node declares exactly one of `$cmp`, `$el` and `$formkit`. Child text is
rendered as text. Bindings read paths such as `$row.body` and `$form.email`.
Expressions, event attributes and remote Vue component URLs are unsupported.
Use `window.vx.registerSchemaComponent(name, component, allowedProps)` from
trusted application JS to register a local Vue component.

```json
[
  {"$cmp":"el-card","props":{"header":"Contact"},"children":[
    {"$formkit":"vxForm","action":"/Profile","changes-only":true,"children":[
      {"$formkit":"el-input","name":"email","label":"Email","validation":"required|email"}
    ]}
  ]}
]
```

Forms support text, password, numbers, options, switches, dates, trees,
TinyMCE and direct file inputs. The form action must be a local API path.
An unsupported field disables submit. The server remains responsible for
authorization and validation. An iframe preview runs in a sandbox with
scripts and network resources blocked by its content policy.

For paginated data, use `vx-table` with a module query and `vx-column` children.
The client preserves explicit fields, sort and relation parameters. It sends
the visible fields, filters and pagination to the model endpoint. A row action
requires both an enabled action column and the corresponding server flag
(`__canRead`, `__canUpdate` or `__canDelete`). Element tables also accept local
data and expandable columns. The built-in Quasar adapters cover common
cards, lists, actions, tabs and local tables using Element UI and Vue Router.

Run `npm test` for the dispatcher, form, table, asset loading, authentication
and upload checks. Use `NODE_OPTIONS=--openssl-legacy-provider npm run build`
for the production bundle on Node 24.

## Icons

Use `<vx-icon :icon="item.icon" />` for module icons and `<vx-icon name="heart" />` for legacy Feather SVGs. The distinction matters for names such as `list` that exist in both fonts. Menu icons are decorative and should accompany a visible label.

- Bare names such as `add` and `list` use Material Icons. Quasar prefixes `o_`, `r_`, `s_` and `t_` select outlined, round, sharp and two-tone fonts. Symbols names such as `sym_o_person` use their Material Icons equivalents.
- Font Awesome 5 classes such as `fas fa-user` and Element UI classes such as `el-icon-user` use the bundled CSS fonts. Missing menu icons default to a link.
- Schema pages accept `q-icon` and `vx-icon` with a `name` prop, including in table cells. Set `icon` on a schema `q-btn` or `el-button` to prepend an icon to its label.
