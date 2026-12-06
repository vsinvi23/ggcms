# Dockerfile instructions and CMD versus ENTRYPOINT

## Why it matters
A Dockerfile is the repeatable recipe for an image. The most common interview confusion in this area is the difference between `CMD` and `ENTRYPOINT`, and between shell and exec form.

## Core ideas
- **`FROM <image|scratch>`**: parent image to build on; `scratch` is an empty base.
- **`RUN <command>`**: executes a command at build time and commits the result as a layer.
- **`WORKDIR <path>`**: sets the working directory for later instructions.
- **`COPY [--chown=<user>] <src> <dest>`**: copies files from the build context.
- **`ADD <src> <dest>`**: like COPY but can also fetch URLs (and auto-extract local tar archives) [added background].
- **`USER <user>`**: switches the user for subsequent instructions and the container process.
- **`EXPOSE <port>`**: documents a port the container listens on (does not publish it).
- **`CMD [...]`**: the default command (or default arguments) when the container starts.
- **`ENTRYPOINT [...]`**: the executable that always runs; run-time arguments are appended to it.

## How it works
![FROM, RUN, WORKDIR, COPY, ADD](assets/dockerfile-instructions-from-run-workdir-copy-add.png)
![USER, EXPOSE, CMD](assets/dockerfile-instructions-user-expose-cmd.png)

The two slides list those instructions with their syntax: `FROM <image|scratch>`, `RUN <command>`, `WORKDIR <directory/path>`, `COPY --chown <user> <source> <destination>`, `ADD <source> <destination>`, `USER <user>`, `EXPOSE <port>` and `CMD ["<executable>", "<param1>", "<param2>"]`.

Build and run: `docker build -t myimage:1.0 .` then `docker run myimage:1.0`. Each instruction adds a layer (see [06-image-layers-and-copy-on-write.md](06-image-layers-and-copy-on-write.md)).

**CMD.** `FROM Ubuntu` + `CMD sleep 5` starts `sleep 5`. Anything given after the image name on `docker run` **replaces** the whole CMD. The JSON (exec) form `CMD ["command","param1"]` is preferred; the shell form `CMD command param1` runs through `/bin/sh -c`.

![CMD shell form and exec form](assets/cmd-shell-vs-exec-form.png)

**ENTRYPOINT with CMD.** With `ENTRYPOINT ["sleep"]` and `CMD ["5"]`, the startup command is `sleep 5`. `docker run ubuntu-sleeper 10` gives `sleep 10` (CMD replaced, ENTRYPOINT kept). With no CMD and no argument, `docker run ubuntu-sleeper` fails: "sleep: missing operand". The entrypoint itself is overridden with `--entrypoint`.

![ENTRYPOINT sleep with CMD default 5, overrides](assets/entrypoint-with-cmd-default.png)

The slide shows the Dockerfile and the resulting startup commands: `sleep 5`, `sleep 10`, and, with `docker run --entrypoint sleep2.0 ubuntu-sleeper 10`, `sleep2.0 10`.

| You write | You run `docker run img X` | Startup command |
|---|---|---|
| `CMD ["sleep","5"]` | `docker run img sleep 10` | `sleep 10` (CMD replaced) |
| `ENTRYPOINT ["sleep"]` | `docker run img 10` | `sleep 10` |
| `ENTRYPOINT ["sleep"]` + `CMD ["5"]` | `docker run img` | `sleep 5` |

### Figure: CMD versus ENTRYPOINT at startup

![CMD sleep 5 versus ENTRYPOINT sleep, with docker run arguments](assets/cmd-vs-entrypoint-startup-command.png)

Top: `FROM Ubuntu` with `CMD sleep 5`; running `docker run ubuntu-sleeper sleep 10` gives startup command `sleep 10`, because the whole CMD is replaced by what you type. Middle: `ENTRYPOINT ["sleep"]`; `docker run ubuntu-sleeper 10` gives `sleep 10`, because your argument is appended. Bottom: the same image run with no argument prints `sleep: missing operand` and the startup command is just `sleep`. Take from it: CMD is a replaceable default command; ENTRYPOINT is the fixed executable that arguments are appended to (use both together for a default argument).

## Example
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER 1000
EXPOSE 5000
ENTRYPOINT ["python", "app.py"]
CMD ["--port", "5000"]
```

Build and use:

```bash
docker build -t demo-app:1.0 .
docker run -p 5000:5000 demo-app:1.0               # python app.py --port 5000
docker run -p 6000:6000 demo-app:1.0 --port 6000   # python app.py --port 6000
```

Copying `requirements.txt` before the rest of the code lets the dependency layer be cached when only source changes [added background].

## Pitfalls and misconceptions
- `EXPOSE` does not publish a port; `-p` does.
- Shell-form `CMD`/`ENTRYPOINT` wraps in `/bin/sh -c`, so signals like SIGTERM may not reach your process. Prefer exec form.
- Only the last `CMD` (and last `ENTRYPOINT`) in a Dockerfile counts.
- `RUN apt-get update` and `apt-get install` should be in the same `RUN` to avoid stale caches [added background].
- Running as root by default is a security risk; set `USER`.
- Never put secrets in `ENV`, `ARG` or `COPY`: they remain in image layers.

## Interview questions
1. **CMD vs ENTRYPOINT?** CMD is replaceable defaults; ENTRYPOINT is the fixed executable that receives run arguments.
2. **When use both?** ENTRYPOINT for the program, CMD for default arguments.
3. **COPY vs ADD?** COPY is plain copy; ADD adds URL fetch and tar extraction, so prefer COPY.
4. **Shell form vs exec form?** Shell form runs via `/bin/sh -c`; exec form runs the binary directly and handles signals correctly.
5. **How do you override ENTRYPOINT?** `docker run --entrypoint <cmd> image`.

## Recap
- Dockerfile instructions build layers top to bottom.
- CMD gives defaults; run arguments replace it.
- ENTRYPOINT fixes the program; arguments are appended.
- Use exec (JSON) form.
- Order instructions for cache efficiency; run as non-root.

## Sources
- LearnRevisit p.054 "Make docker image" (instruction slides; the page title says "10 steps"; the two slides seen show eight instructions).
- LearnRevisit p.055 "CMD and ENTRYPOINT" (images p055_img01, img03; img02 not viewed).
