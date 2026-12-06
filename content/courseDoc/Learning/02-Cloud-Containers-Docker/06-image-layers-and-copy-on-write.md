# Image layers and copy-on-write

## Why it matters
Layers explain why images share disk space, why builds are cached, why a file you deleted in a later layer still bloats an image, and why container data disappears when the container is removed.

## Core ideas
- **Image layer**: a read-only filesystem change set created by a Dockerfile instruction. Layers stack to form the image.
- **Container layer**: a thin writable layer added on top when a container starts. Its life lasts as long as the container.
- **Copy-on-write (CoW)**: when a container modifies a file that lives in a read-only image layer, Docker first copies the file up into the container layer and modifies the copy.
- **Storage driver**: the component that implements the layered filesystem. Listed in the notes: AUFS, ZFS, BTRFS, Device Mapper, Overlay, Overlay2.

## How it works
The layered architecture example builds an image `my-custom-app` with five read-only layers: base Ubuntu, changes in apt packages, changes in pip packages, source code, and an updated entrypoint (`flask`). `docker run` adds layer 6, the container layer, which is read-write.

![Image layers 1-5 read-only, container layer 6 read-write](assets/image-layers-and-container-layer.png)

The diagram shows a green "Read Write" box (Layer 6, container layer) above an orange "Read Only" box containing layers 1 to 5, with `docker build Dockerfile -t mmumshad/my-custom-app` and `docker run mmumshad/my-custom-app` as captions.

Properties:
- Layers are shared. Two images with the same base reuse that layer on disk and during pulls; a build reuses cached layers until an instruction changes.
- Image layers never change; only the container layer is writable.
- When the container is destroyed, its layer, and the data written there, is gone.

**Copy-on-write in action.** If the image contains `app.py` and you modify it inside a running container, Docker copies `app.py` into the container layer; the image layer's copy stays unchanged. New files such as `temp.txt` are simply created in the container layer.

![app.py copied into container layer; temp.txt created there](assets/copy-on-write-app-py.png)

The picture shows a Read Write box holding `app.py` (the modified copy) and `temp.txt`, and a Read Only box holding the original `app.py`.

```mermaid
flowchart TB
    subgraph Container["Container layer (read-write)"]
        A2["app.py (modified copy)"]
        T["temp.txt (new)"]
    end
    subgraph Image["Image layers (read-only)"]
        A1["app.py (original)"]
    end
    Container -.-> Image
```

To keep data past the container's life, use a volume ([07-volumes-and-bind-mounts.md](07-volumes-and-bind-mounts.md)).

### Figure: layer reuse between two Dockerfiles

![Two Dockerfiles sharing the first three layers; second adds only 229 B](assets/layer-cache-reuse-two-dockerfiles.png)

Two Dockerfiles both start `FROM Ubuntu`, run `apt-get update && apt-get -y install python`, run `pip install flask flask-mysql`, then differ at `COPY` (`.` versus `app2.py`) and the ENTRYPOINT. Built separately, the first image shows layer sizes 120 MB (base Ubuntu), 306 MB (apt packages), 6.3 MB (pip packages), 229 B (source), 0 B (entrypoint). For the second image, the first three layers show 0 MB (reused from cache) and only the source layer, 229 B, is new. Take from it: put rarely changing steps first and source code last so rebuilds and extra images reuse cached layers and cost almost no disk.

### Figure: build time versus run time

![Five read-only image layers produced by docker build, a sixth container layer added by docker run](assets/image-layers-plus-container-layer-build-run.png)

`docker build` produces layers 1 to 5 (base Ubuntu, apt changes, pip changes, source code, entrypoint update with the flask command), all marked read-only. `docker run` then adds layer 6, the container layer, on top. Take from it: build creates image layers once; every run adds only a thin writable layer.

![Container layer is read-write; image layers are read-only](assets/container-layer-read-write-vs-image-read-only.png)

A simpler view of the same split: `app.py` lives in the read-only image layers, while `temp.txt` created at run time sits in the read-write container layer.

## Example
Inspect the layers and the writable diff:

```bash
docker history nginx:1.27              # one row per layer, with the instruction that created it
docker run -d --name demo alpine sh -c "echo hi > /tmp/new.txt; sleep 300"
docker diff demo                       # A /tmp/new.txt  (A=added, C=changed, D=deleted)
docker rm -f demo                      # the file is gone
```

Size effect of layers:

```dockerfile
RUN curl -O https://example.com/big.tgz     # layer holds 200 MB
RUN rm big.tgz                              # the earlier layer still holds the 200 MB
RUN curl -O https://example.com/big.tgz && tar xzf big.tgz && rm big.tgz   # one layer, nothing left behind
```

## Pitfalls and misconceptions
- Deleting a file in a later layer does not shrink the image; combine steps or use multi-stage builds [added background].
- Large writes into the container layer are slower than into a volume because of the storage driver.
- Order matters for cache: put rarely changing instructions first.
- Modifying a file in a running container never changes the image; `docker commit` is needed to capture it.
- "Overlay2" is the usual driver on modern Linux hosts; AUFS is legacy [added background].

## Interview questions
1. **How are images built from layers?** Each Dockerfile instruction yields a read-only layer; layers are stacked with a union filesystem.
2. **What happens to data in the container layer on `docker rm`?** It is lost.
3. **What is copy-on-write?** Files from read-only layers are copied to the writable layer on first modification.
4. **Why do images share layers?** Layers are content-addressed and reused across images and pulls.
5. **Name some storage drivers.** overlay2, AUFS, devicemapper, btrfs, zfs.

## Recap
- Image layers are read-only and shared.
- A thin writable container layer sits on top.
- Copy-on-write copies a file before the first modification.
- Container layer data is ephemeral.
- Keep layers lean; use volumes for state.

## Sources
- LearnRevisit p.056 "Layerd architechture" (images p056_img01, img03; img02, img04, img05 not viewed).
- LearnRevisit p.057 "Volume" (storage drivers list p057_img02).
