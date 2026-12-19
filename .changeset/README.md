# Changesets and releases

todos releases the way [brain](https://github.com/acmelabs-15/brain) does (DEC-030).

1. A change that people notice gets a changeset: `bun run changeset`, answer the two prompts, commit the file.
2. On a push to main with changesets waiting, the release workflow opens a pull request named `ci: Version Packages`. It raises the version in `package.json`, writes `CHANGELOG.md`, and runs `version:sync`, so that the plugin's manifest and the marketplace file agree.
3. Merging it leaves no changesets. The workflow then cuts the tag `v<version>` and a GitHub release with that version's part of the changelog, and moves the tag `latest` to the same commit. A pre-release, whose version has a hyphen, does not move `latest`.

The entry in the ACMElabs marketplace follows `latest`, so a release reaches people when `latest` moves.
