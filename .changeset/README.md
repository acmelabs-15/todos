# Changesets and releases

todos releases the way [brain](https://github.com/acmelabs-15/brain) does (DEC-030).

1. A change that people notice gets a changeset: `bun run changeset`, answer the two prompts, commit the file.
2. On a push to main with changesets waiting, the release workflow opens a pull request named `ci: Version Packages`. It raises the version in `package.json`, writes `CHANGELOG.md`, and runs `version:sync`, so that the plugin's manifest has the same version.
3. Merging it leaves no changesets. The workflow then cuts the tag `v<version>` and a GitHub release with that version's part of the changelog, and moves the tag `latest` to the same commit. A pre-release, whose version has a hyphen, does not move `latest`.

The entry in the ACMElabs marketplace follows `latest`, so a release reaches people when `latest` moves. It is the only way in (DEC-068).

## Taking a release back

`latest` is what people install. Move it back to the version before, and nobody new gets the broken one:

```
git push -f origin 'v0.1.0^{}:refs/tags/latest'
```

Who has it already keeps it until a newer version comes, so fix what is wrong and release that. When the release gave the plugin another name, take the marketplace entry back too.
