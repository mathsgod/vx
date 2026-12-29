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
