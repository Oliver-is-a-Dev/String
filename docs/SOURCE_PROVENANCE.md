# Source provenance and repository separation

String was adapted from https://github.com/dubiSuar/Harbor at commit 50f365669f2b04884077262a63b830a78180cad3. This acknowledgment records source provenance; it is not application branding. No license grant was found in the source checkout. Confirm redistribution permission before public distribution.

The previous local checkout pointed to that template repository. Commit bbbdec613307ff5deda2ccd7e3a1bc03f18d22ac (`STRING (THREADS)`) was recorded on its origin/main tracking branch. The original shared repository has not been reset, rewritten, or deleted. Coordinate any revert of that commit with its owner, checking subsequent changes first.

String now uses https://github.com/Oliver-is-a-Dev/String as its sole origin. It is a private standalone repository, not a GitHub fork. A clean initial history avoids republishing credentials exposed in the template history. The old Git metadata was preserved outside this project at `B:\OBSIMEM\Memory of Cheese\String-git-history-backup-20261102`. Treat that backup as sensitive because it includes the original history. Do not upload it.

Before pushing, run `git remote -v` and confirm both URLs point to `Oliver-is-a-Dev/String`. The original credential owner still needs to revoke exposed credentials; removing local history does not revoke them or remove them from the original repository.
