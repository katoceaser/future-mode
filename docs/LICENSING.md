# Licensing assessment before adoption

MiroFish upstream: https://github.com/666ghj/MiroFish, commit `7657031ac01184afe2cb220f5ee3545573b5e843`. The checked LICENSE is GNU AGPL version 3. GitHub reports AGPL-3.0. Preserve original notices and the full license in any reused source. This is an engineering assessment, not legal clearance for a proprietary launch.

AGPL permits commercial activity; it is not a noncommercial license. Private local use does not itself require public publication. Distribution of covered modifications/combined works can trigger corresponding-source and licensing obligations (sections 5–6). Section 13 requires a modified network-interactive version to prominently offer its Corresponding Source to remote users. Running an unmodified service and modifying that service have different facts; do not treat all hosting as categorically identical.

An HTTP process boundary is useful operational isolation but is not an automatic exemption from copyleft. Whether a tightly coupled combination is one covered work requires assessment of the actual integration. Notices, build/install instructions and applicable source must accompany any distribution as required; dependencies retain their own licenses.

Options:

1. Keep this evaluation local, preserve all source, and review the eventual distribution/hosting model before release. This is the current decision.
2. Release the combined covered application under compatible AGPL terms with a complete source offer.
3. Obtain a separate commercial license from the relevant rightsholders if offered; no such license has been verified.
4. Keep truly independent components or replace the engine after legal review. Do not assume separation alone resolves the question.

No MiroFish source is included. The MiroFish file parser that earlier versions reused was replaced on 12 December 2026 by original code (`chunking.py`), written without reference to the MiroFish source. `mirofish_adapter.py` only calls a separately run MiroFish service over HTTP and is not used unless one is approved; connecting one would bring the questions above back.

Future Mode's own code is released under the MIT License (`LICENSE`). Bundled third-party code keeps its own terms: Paper Shaders (Apache-2.0) and GSAP (GSAP Standard License, https://gsap.com/standard-license) in `extension/motion-vendor.js` and the prototypes' `vendor/` folders, with notices in `extension/MOTION-NOTICES.txt`. The files in `docs/research/` are copies of other projects' READMEs and licences kept for reference; they are not part of the software. Git history before 12 December 2026 contains the removed AGPL MiroFish parser; publish only a history that starts after that point, or review it first, if the repository is ever made public.

Playwright: Apache-2.0. Browser Harness, Stagehand, Astryx, Hallmark, OpenBot, OpenDuet and AnyScene: MIT in the retrieved root licenses. Mesh LLM: Apache-2.0. Cosmos: root LICENSE is OpenMDW-1.1; GitHub's NOASSERTION is not a license grant. Review model weights, assets, submodules and transitives independently before adoption. These are root-license checks, not a transitive legal/security audit.

Primary text: https://www.gnu.org/licenses/agpl-3.0.html and the pinned upstream LICENSE snapshot in `research/666ghj__MiroFish__LICENSE`.
