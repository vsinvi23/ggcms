# GAP-LRV review: previously "not viewed" images

Agent key: GAP-LRV. Source: `_Review\LRV.md` list of images not viewed. Images from `c:\tmp\md\LearnRevisit\assets\`. Date: 2026-11-04.

Totals: 30 images viewed (all in scope), 20 embedded, 10 not embedded. Sections were added before the `## Example` heading of each doc as "Figure: ..." subsections.

| Image | Viewed? | Decision | Doc | Reason |
|---|---|---|---|---|
| p013_img08 | Yes | Embedded (data-structures-language-equivalents.png) | 01/02-complexity-and-core-data-structures | Maps hash table to C#/Java/Python/C++ names |
| p013_img09 | Yes | Embedded (hashset-vs-list-unique-ip-benchmark.png) | 01/02 | Concrete benchmark, 36.6 s vs 0.04 s |
| p013_img11 | Yes | Embedded (hash-table-chaining-and-rehash.png) | 01/02 | Chaining and 75% rehash rule |
| p013_img12 | Yes | Embedded (hash-table-complexity-analysis.png) | 01/02 | Add/find/remove complexity |
| p013_img14 | Yes | Embedded (investment-analyzer-data-structure-use-case.png) | 01/02 | Use case combining heap, list, dictionary |
| p015_img02 | Yes | Embedded (dfs-postorder-expression-tree.png) | 01/04-graph-traversal-bfs-dfs | Postorder was not covered visually |
| p015_img04 | Yes | Skipped | - | BFS slide; duplicate of existing p015_img05 (BFS with queue) |
| p017_img02 | Yes | Skipped | - | Earlier build of the quicksort slide; duplicate of existing p017_img03 |
| p017_img04 | Yes | Embedded (divide-and-conquer-other-examples.png) | 01/05-algorithm-paradigms | Merge sort, binary search, multiplication, closest pair |
| p033_img02 | Yes | Embedded (kmp-lps-increase-by-at-most-one.png) | 01/08-string-matching-lps-kmp | Proof of the +1 bound |
| p033_img04 | Yes | Embedded (kmp-lps-fallback-while-loop.png) | 01/08 | Fallback loop and trace; missing `x>0` guard noted |
| p036_img02 | Yes | Not embedded | - | Internal corporate slide (Payment HSMs); excluded by brief |
| p036_img03 | Yes | Not embedded | - | Same internal deck (General Purpose HSMs); excluded by brief |
| p036_img04 | Yes | Not embedded | - | Same internal deck (Luna client/HSM deployment); excluded by brief |
| p048_img04 | Yes | Embedded (docker-cli-remote-engine-h-flag.png) | 02/02-docker-engine-runc-containerd | Not a duplicate: shows `-H` remote engine, with a security note added |
| p049_img04 | Yes | Embedded (kubernetes-control-plane-components.png) | 02/11-orchestration-swarm-and-kubernetes | Component names |
| p049_img05 | Yes | Embedded (kubectl-basic-commands.png) | 02/11 | kubectl commands (last line is cut off in the image) |
| p050_img02 | Yes | Embedded (docker-lifecycle-exec-cp-wrap-up.png) | 02/04-running-and-managing-containers | Command wrap-up |
| p051_img01 | Yes | Not embedded; explained in text | 02/04 | Terminal prompt shows lab user and hostname; text table added instead |
| p051_img02 | Yes | Not embedded; explained in text | 02/04 | Same prompt/hostname issue |
| p051_img04 | Yes | Not embedded; explained in text | 02/04 | Same prompt/hostname issue |
| p052_img01 | Yes | Not embedded; explained in text | 02/04 | Same prompt/hostname issue |
| p052_img04 | Yes | Not embedded; explained in text | 02/04 | Same prompt/hostname issue |
| p055_img02 | Yes | Embedded (cmd-vs-entrypoint-startup-command.png) | 02/05-dockerfile-and-building-images | CMD vs ENTRYPOINT startup command |
| p056_img02 | Yes | Embedded (container-layer-read-write-vs-image-read-only.png) | 02/06-image-layers-and-copy-on-write | RW vs RO layers |
| p056_img04 | Yes | Embedded (layer-cache-reuse-two-dockerfiles.png) | 02/06 | Layer sizes and cache reuse |
| p056_img05 | Yes | Embedded (image-layers-plus-container-layer-build-run.png) | 02/06 | Build vs run layers |
| p057_img03 | Yes | Embedded (named-volume-data-volume-mysql.png) | 02/07-volumes-and-bind-mounts | Named volume location and mount |
| p058_img02 | Yes | Embedded (docker-embedded-dns.png) | 02/08-docker-networking-model | Embedded DNS at 127.0.0.11 |
| p058_img04 | Yes | Embedded (user-defined-bridge-network.png) | 02/08 | User-defined bridge; shows a generic `root@osboxes` VM prompt (default name, no real host), embedded |

## Checks
- Credentials, tokens, real hostnames, IPs, personal data: none found in the embedded images. IPs visible (172.17.0.x, 182.18.0.x, 127.0.0.11, 10.123.2.1) are course examples or Docker defaults.
- The Pluralsight browser screenshots (p013, p015, p017, p033) include browser tabs and a download name; no credentials. Judged acceptable. The p033 login credential image was not among these and was not embedded.

## Still unviewed
- From the brief list: none.
- Outside the brief (still marked "not viewed" in LRV.md): p059 img01/02/06, p061 img02/04, p062 img02/04, p063 img02/03, p064 img02/03. Not in this task's scope; left for a later pass.
- p036_img02-04 were viewed to confirm they are internal slides, and deliberately not used.

## Docs edited
01-Programming-DSA-Cpp: 02, 04, 05, 08. 02-Cloud-Containers-Docker: 02, 04, 05, 06, 07, 08, 11. 20 assets copied into the module `assets\` folders.
