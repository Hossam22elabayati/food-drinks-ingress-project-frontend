# food-drinks-ingress-project-frontend
# Step 1: Build and Push Docker Images

This guide covers building the three frontend site images (`main-website`, `food-website`, `drinks-website`) and pushing them to Docker Hub, so anyone cloning this repo can reproduce the same images.

## Prerequisites

- Docker installed and running (`docker --version` to confirm)
- A Docker Hub account (this project uses the namespace `hossam22elabayati`)
- Logged in to Docker Hub locally:

```bash
docker login
```

You'll be prompted for your Docker Hub username and password (or access token).

## Repo Layout

Each site lives in its own folder with its own `Dockerfile` and static content:

```
k8s-ingress-demo/
├── default-site/
│   ├── index.html
│   └── Dockerfile
├── food-site/
│   ├── index.html
│   └── Dockerfile
└── drinks-site/
    ├── index.html
    └── Dockerfile
```

## 1. Build the Images

Run each build command from **inside the folder that contains the corresponding `Dockerfile`**. The trailing `.` tells Docker to use the current directory as the build context.

```bash
# from inside default-site/
docker build -t hossam22elabayati/main-website:v1.0 .

# from inside drinks-site/
docker build -t hossam22elabayati/drinks-website:v1.0 .

# from inside food-site/
docker build -t hossam22elabayati/food-website:v1.0 .
```

**Tag format explained:** `<dockerhub-username>/<image-name>:<tag>`
- `hossam22elabayati` — Docker Hub namespace (username)
- `main-website` / `drinks-website` / `food-website` — image name
- `v1.0` — version tag (bump this on future changes, e.g. `v1.1`)

## 2. Verify the Images Were Built

```bash
docker images
```

You should see all three images listed with the `hossam22elabayati/` prefix and `v1.0` tag.

Optional sanity check — run a container locally before pushing:

```bash
docker run --rm -p 8080:80 hossam22elabayati/main-website:v1.0
```

Then visit `http://localhost:8080` to confirm the site loads correctly. Stop it with `Ctrl+C`.

## 3. Push the Images to Docker Hub

```bash
docker push hossam22elabayati/main-website:v1.0
docker push hossam22elabayati/drinks-website:v1.0
docker push hossam22elabayati/food-website:v1.0
```

Once pushed, each image is publicly viewable at:
- https://hub.docker.com/r/hossam22elabayati/main-website
- https://hub.docker.com/r/hossam22elabayati/drinks-website
- https://hub.docker.com/r/hossam22elabayati/food-website

## Troubleshooting

| Issue | Fix |
|---|---|
| `denied: requested access to the resource is denied` | Run `docker login` again and make sure you're pushing under your own namespace |
| Build works but push fails | Double-check the image tag matches your Docker Hub username exactly |
| Old cached layers causing stale content | Rebuild with `docker build --no-cache -t <image>:<tag> .` |

## Next Step

Once all three images are pushed, move on to writing the Kubernetes **Deployment** manifests that reference these images, followed by **Service** and **Ingress** resources to route traffic by host/path.
