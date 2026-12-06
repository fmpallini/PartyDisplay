## Release Guidelines

Trunk-based: `master` is the only long-lived branch and is always releasable. A release is a version bump plus a tag on `master`.

Quality work (tests for new code, `/code-review`, `/security-review`) belongs on each feature PR, not here. CI's Tests workflow is the test gate.

> The binary in every release is built by GitHub Actions from the tag, never on a local machine. Users can verify provenance with `gh attestation verify party-display-vX.Y.Z.zip --repo fmpallini/PartyDisplay`.

**1. Sync**
- `git switch master && git pull` — the working tree must be clean. Stop if not.
- `git log --oneline <last-tag>..HEAD` — confirm there are unreleased commits. Stop if none.

**2. Version and docs**
- If tag `v<version in app/package.json>` already exists, bump per [`VERSION_BUMP.md`](VERSION_BUMP.md).
- If features changed since the last tag, update `README.md` and `docs/docs for release/README.txt`.
- Do **not** edit `site/index.html`: its version and checksum are filled in at deploy.
- `README.txt`'s title line (`Party Display vX.Y.Z`) is stamped with the tag's version when the zip is built; keep that line's shape.

**3. Commit, tag, push**
```
git commit -am "chore: release vX.Y.Z"
git tag vX.Y.Z
git push origin master vX.Y.Z
```
The push to `master` runs Tests. The tag runs `.github/workflows/release.yml`, which builds `party-display.exe`, zips it with the presets and docs, attests provenance and creates a **draft** release with the zip and `checksums.txt`. Wait for both (`gh run watch`) and stop if either fails.

**4. Test the CI-built zip**
```
gh release download vX.Y.Z --dir <scratch dir>
```
Run the smoke test in [`docs/testing/release-checklist.md`](../testing/release-checklist.md), plus the full sections for areas that changed.

**5. Publish**
Review the auto-generated notes, then `gh release edit vX.Y.Z --draft=false`.

Publishing runs the **VirusTotal Scan** workflow, which appends the scan result to the release notes and then deploys the landing page with this release's version and SHA-256. Watch it with `gh run watch`, then open https://fmpallini.github.io/PartyDisplay/ and confirm the download button fetches `party-display-vX.Y.Z.zip` and the VirusTotal link opens its report.

To redeploy the page by hand: `gh workflow run pages.yml` (it uses the latest published release).
