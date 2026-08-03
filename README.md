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

Each site lives in its own folder with its own `Dockerfile`, static assets, and code:

```
web-app-build-image/
├── default-website/
│   ├── css/
│   │   └── style.css
│   ├── images/
│   ├── js/
│   │   └── app.js
│   ├── index.html
│   └── Dockerfile
├── simple-front-end-website-display-drinks/
│   ├── css/
│   │   └── style.css
│   ├── images/
│   ├── js/
│   │   └── app.js
│   ├── index.html
│   └── Dockerfile
└── Simple-front-end-website-display-food/
    ├── css/
    │   └── style.css
    ├── images/
    ├── js/
    │   └── app.js
    ├── index.html
    └── Dockerfile
```

## 1. Build the Images

Run each build command from **inside the folder that contains the corresponding `Dockerfile`**. The trailing `.` tells Docker to use the current directory as the build context.

```bash
# from inside default-website/
docker build -t hossam22elabayati/main-website:v1.0 .

# from inside simple-front-end-website-display-drinks/
docker build -t hossam22elabayati/drinks-website:v1.0 .

# from inside Simple-front-end-website-display-food/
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

## 4. Create a Docker Hub Pull Secret

Since the images live in your Docker Hub account, the cluster needs credentials to pull them (even for public repos, it's good practice to test with a private-style pull secret so the flow works if you switch a repo to private later).

Create a Kubernetes secret of type `docker-registry`:

```bash
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=hossam22elabayati \
  --docker-password='<your-personal-access-token>' \
  --docker-email='<your-email>' \
  -n default
```

**Notes:**
- Use a Docker Hub **personal access token** (Account Settings → Security → New Access Token) rather than your actual account password — tokens can be scoped and revoked independently.
- Never commit the real token/password into the repo or this markdown file. Keep the command above as a template and fill in your real values only when running it locally.
- `-n default` targets the `default` namespace — change this if you're deploying into a different one.

Verify the secret was created:

```bash
kubectl get secret dockerhub-secret -n default
kubectl describe secret dockerhub-secret -n default
```

## 5. Create a Test Pod

Before writing full Deployment manifests, spin up a single pod to confirm the image pulls correctly using the secret.

`main-website-pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: main-website
  namespace: default
spec:
  imagePullSecrets:
    - name: dockerhub-secret
  containers:
    - name: main-website
      image: hossam22elabayati/main-website:v1.0
      imagePullPolicy: Always
      ports:
        - containerPort: 80
```

Apply it:

```bash
kubectl apply -f main-website-pod.yaml
```

Check that it pulled the image and is running:

```bash
kubectl get pods -n default
kubectl describe pod main-website -n default
```

If you see `ErrImagePull` or `ImagePullBackOff`, double-check:
- The secret name matches (`dockerhub-secret`)
- The image name/tag is correct and was actually pushed (`docker images` / check Docker Hub)
- The token in the secret hasn't expired or been revoked

Once confirmed working, clean up the test pod before moving to the full Deployment:

```bash
kubectl delete pod main-website -n default
```

## 6. Create Deployments (2 Replicas Each)

Each site gets its own Deployment running **2 replicas**.

`deployment-main-website.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: main-website
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: main-website
  template:
    metadata:
      labels:
        app: main-website
    spec:
      imagePullSecrets:
        - name: dockerhub-secret
      containers:
        - name: main-website
          image: hossam22elabayati/main-website:v1.0
          imagePullPolicy: Always
          ports:
            - containerPort: 80
```

`deployment-food-website.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: food-website
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: food-website
  template:
    metadata:
      labels:
        app: food-website
    spec:
      imagePullSecrets:
        - name: dockerhub-secret
      containers:
        - name: food-website
          image: hossam22elabayati/food-website:v1.0
          imagePullPolicy: Always
          ports:
            - containerPort: 80
```

`deployment-drinks-website.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: drinks-website
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: drinks-website
  template:
    metadata:
      labels:
        app: drinks-website
    spec:
      imagePullSecrets:
        - name: dockerhub-secret
      containers:
        - name: drinks-website
          image: hossam22elabayati/drinks-website:v1.0
          imagePullPolicy: Always
          ports:
            - containerPort: 80
```

## 7. Create ClusterIP Services

Each Deployment gets a matching `ClusterIP` Service, exposing container port `80` through service port `8080` (this is the port the Ingress will forward to).

`svc-main-website.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: main-website-svc
  namespace: default
spec:
  type: ClusterIP
  selector:
    app: main-website
  ports:
    - port: 8080
      targetPort: 80
```

`svc-food-website.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: food-website-svc
  namespace: default
spec:
  type: ClusterIP
  selector:
    app: food-website
  ports:
    - port: 8080
      targetPort: 80
```

`svc-drinks-website.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: drinks-website-svc
  namespace: default
spec:
  type: ClusterIP
  selector:
    app: drinks-website
  ports:
    - port: 8080
      targetPort: 80
```

## 8. Validate and Apply

Always dry-run first to catch schema/syntax errors before touching the cluster:

```bash
kubectl apply --dry-run=client -f deployment-main-website.yml
kubectl apply --dry-run=client -f deployment-food-website.yml
kubectl apply --dry-run=client -f deployment-drinks-website.yml
kubectl apply --dry-run=client -f svc-main-website.yml
kubectl apply --dry-run=client -f svc-food-website.yml
kubectl apply --dry-run=client -f svc-drinks-website.yml
```

Once the dry run is clean, apply for real:

```bash
kubectl apply -f deployment-main-website.yml -n default
kubectl apply -f deployment-food-website.yml -n default
kubectl apply -f deployment-drinks-website.yml -n default
kubectl apply -f svc-main-website.yml -n default
kubectl apply -f svc-food-website.yml -n default
kubectl apply -f svc-drinks-website.yml -n default
```

Confirm everything is up:

```bash
kubectl get deployments -n default
kubectl get pods -n default -o wide
kubectl get svc -n default
```

## 9. Install the NGINX Ingress Controller

This lab uses the bare-metal manifest for `ingress-nginx`:

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.15.1/deploy/static/provider/baremetal/deploy.yaml
```

On bare metal, the ingress controller's Service is exposed as a **NodePort**, not a cloud LoadBalancer. NodePorts are allocated from the range **30000–32767**, and any client hitting the cluster from outside must include that port explicitly (unless something else is proxying standard ports 80/443 in front of it).

Check which NodePort was assigned:

```bash
kubectl get svc -n ingress-nginx
```

In this setup, the assigned port was **32177**.

## 10. Create the Ingress Rules

One Ingress resource routes all four hostnames to their respective Services, based on the `Host` header.

`ingress-entrypoint.yml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: hossam-ingress
  namespace: default
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  ingressClassName: nginx
  rules:
    - host: hossam.corp
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: main-website-svc
                port:
                  number: 8080
    - host: www.hossam.corp
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: main-website-svc
                port:
                  number: 8080
    - host: food.hossam.corp
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: food-website-svc
                port:
                  number: 8080
    - host: drinks.hossam.corp
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: drinks-website-svc
                port:
                  number: 8080
```

Apply it:

```bash
kubectl apply -f ingress-entrypoint.yml
```

Verify:

```bash
kubectl get ingress -n default
kubectl describe ingress hossam-ingress -n default
```

## 11. Traffic Flow (Bare-Metal NodePort → Ingress → Service → Pod)

```
Browser
http://food.hossam.corp:32177
             |
             | hosts file resolves name
             v
192.168.198.145:32177
             |
             | NodePort Service
             v
ingress-nginx-controller:80
             |
             | Ingress checks Host header
             | Host: food.hossam.corp
             v
food-website-svc:8080
             |
             v
Food Pod:80
```

- **32177** — external NodePort (auto-assigned in the 30000–32767 range)
- **80** — Ingress Controller Service port
- **8080** — your application Service port
- **80** — container application port

## 12. Update the Hosts File

On the client machine (Windows: `C:\Windows\System32\drivers\etc\hosts`, Linux/macOS: `/etc/hosts`), map the cluster node IP to each hostname:

```
192.168.198.145 hossam.corp
192.168.198.145 www.hossam.corp
192.168.198.145 food.hossam.corp
192.168.198.145 drinks.hossam.corp
```

## 13. Test from the Client

Since the ingress controller is exposed via NodePort, include the port explicitly in every request:

```
http://www.hossam.corp:32177/
http://hossam.corp:32177/
http://food.hossam.corp:32177/
http://drinks.hossam.corp:32177/
```

Each hostname should route to its matching site — `food.hossam.corp` to the food frontend, `drinks.hossam.corp` to the drinks frontend, and both `hossam.corp` / `www.hossam.corp` to the default/main site.

## Next Step

With routing confirmed working end-to-end, you now have a full path from Docker image → Docker Hub → Deployment → Service → Ingress → hosts file → browser. From here you could explore TLS termination on the Ingress, path-based (instead of host-based) routing, or moving the manifests into a Helm chart for reuse.
