# Put the Anetazo website and AutoSEO on one AWS server

This guide runs both apps on **one EC2 server**:

- the Anetazo website, for example on `anetazo.com`
- AutoSEO, for example on `seo.anetazo.com`

The example domains are used all the way through; replace them with your real ones.

```
                         one EC2 server (Ubuntu 24.04, Docker)
                ┌──────────────────────────────────────────────────────────────┐
anetazo.com ───►│ Caddy ──► /opt/anetazo/dist            the Anetazo website   │
                │   │                                                          │
seo.anetazo.com►│   └────► web (Next.js) + api (FastAPI) ──► worker ──► Ollama  │──► Neon (database,
                └──────────────────────────────────────────────────────────────┘     hosted by Neon)
```

How the pieces fit:

- **Caddy** is the web server. It gets the HTTPS certificates for both domains by itself.
- **AutoSEO** runs in Docker. Its AI models run on the server (Ollama), so there is no per-request AI bill.
- **The database** is on [Neon](https://neon.tech), outside AWS.
- **The Anetazo website** is plain files. Caddy serves them from the `dist/` folder that `deploy/build_site.py` builds.

Allow about an hour, most of it waiting for installs.

## Before you start

- An AWS account.
- Access to the DNS settings of both domains, at the registrar or in Route 53.
- A Neon account. The free plan is enough to start.
- Read access to this GitHub repo. If the repo is private, create a GitHub personal access token with read access to it, and paste it when `git clone` asks for a password.

## 1. Create the server

In the AWS console, go to **EC2 → Launch instance**:

| Setting | Value |
| --- | --- |
| Region (top right) | Near your users and your Neon database, for example **Asia Pacific (Mumbai)** |
| Name | `anetazo` |
| Image (AMI) | **Ubuntu Server 24.04 LTS**, 64-bit (x86) |
| Instance type | **m7i.xlarge** (4 vCPU, 16 GB RAM). See the note below. |
| Key pair | Create one and download the `.pem` file. You need it to log in, so keep it safe. |
| Network settings | Allow **SSH** from **My IP**. Allow **HTTP** and **HTTPS** from the internet. |
| Storage | **100 GiB**, type **gp3** |

About the instance type:

- AutoSEO's own guide is written for a server with 4 vCPU and 16 GB RAM, the size of m7i.xlarge.
- t3.xlarge has the same size and is cheaper. But it is a "burstable" type: AutoSEO's AI writing keeps the CPU busy for minutes, and on t3 that costs extra.
- Neither size is in the free tier. Check the monthly price in the AWS Pricing Calculator first.

## 2. Give it a fixed IP address

1. Go to **EC2 → Elastic IPs → Allocate Elastic IP address**.
2. Choose **Actions → Associate** and pick the `anetazo` instance.
3. Write down the IP address.

Without an Elastic IP, the address changes every time the server stops.

## 3. Point the domains at the server

Where the domains' DNS is managed, add these records, using the Elastic IP from step 2:

| Name | Type | Value |
| --- | --- | --- |
| `anetazo.com` (often written `@`) | A | the Elastic IP |
| `seo.anetazo.com` (often written `seo`) | A | the Elastic IP |

When `nslookup anetazo.com` and `nslookup seo.anetazo.com` both show the Elastic IP, the records are working. This can take from a few minutes to an hour.

Two warnings:

- Caddy can only get the HTTPS certificates once the records point at the server.
- Pointing `anetazo.com` here replaces whatever that domain shows today, so do it when you are ready to switch.

## 4. Create the database

Follow section 1 of [seo-platform/docs/setup/neon.md](../../seo-platform/docs/setup/neon.md):

1. Create a Neon project in a region near the server, for example AWS Mumbai or Singapore.
2. Create a database named `autoseo`.
3. Copy the two connection strings, **pooled** and **direct**. Step 6 asks for them.

## 5. Log in and download the code

From your computer (on Windows, use PowerShell):

```bash
ssh -i anetazo.pem ubuntu@YOUR_ELASTIC_IP
```

Then on the server:

```bash
sudo -i                                     # everything below runs as root, as in AutoSEO's own guide
git clone https://github.com/yassudicoder/anetazo.git /opt/anetazo
cd /opt/anetazo
python3 deploy/build_site.py                # builds the website into /opt/anetazo/dist
```

Build the website **before** step 6. Otherwise Docker creates an empty `dist/` folder for Caddy, and the site shows nothing.

## 6. Install AutoSEO

```bash
cd /opt/anetazo/seo-platform
bash scripts/vps/install.sh
```

It asks five questions:

| Question | Answer |
| --- | --- |
| Domain for AutoSEO | `seo.anetazo.com` |
| Neon POOLED connection string | the pooled string from step 4 (it contains `-pooler`) |
| Neon DIRECT connection string | the direct string from step 4 |
| Admin email / password | the login for the AutoSEO dashboard (password: 10 or more characters, no `'`) |

The first run takes 15 to 30 minutes, because it builds the apps and downloads the AI models. It also:

- turns on the firewall (only ports 22, 80 and 443 stay open);
- adds swap memory;
- sets everything to start again after a reboot;
- schedules a daily backup.

You can run it again safely. What it does, step by step, is in [seo-platform/docs/setup/vps-kvm4.md](../../seo-platform/docs/setup/vps-kvm4.md). That guide was written for a Hostinger server of the same size; the steps are the same here.

## 7. Switch on the Anetazo website

Open AutoSEO's settings file:

```bash
cd /opt/anetazo/seo-platform
nano .env
```

Find these two lines and set them:

```
SITE_DOMAIN=anetazo.com
NEXT_PUBLIC_SITE_URL=https://seo.anetazo.com
```

- `SITE_DOMAIN` tells Caddy to serve the Anetazo website on that domain.
  - To also serve `www.anetazo.com`, write `SITE_DOMAIN="anetazo.com, www.anetazo.com"` and add an A record for `www` in step 3.
- `NEXT_PUBLIC_SITE_URL` is AutoSEO's public address. The installer leaves it at an example value, and the AutoSEO landing page uses it for its links, sitemap and robots.txt.

Save and close `nano` with **Ctrl+O**, **Enter**, **Ctrl+X**. Then restart those two parts:

```bash
docker compose -f docker-compose.yml up -d --build web caddy
```

## 8. Check that it works

```bash
curl -sI https://anetazo.com/ | head -1                   # HTTP/2 200
curl -sI https://anetazo.com/agents/improved | head -1    # HTTP/2 200
curl -sI https://anetazo.com/seo | grep -i location        # location: https://seo.anetazo.com/
curl -s https://seo.anetazo.com/api/v1/health              # {"status":"ok",...}
```

Then open both sites in a browser, check that the booking form opens and the contact form sends, and open `https://anetazo.com/agents` on a phone; it should show the mobile version.

The Anetazo website part of the setup has not been tested on a real server yet. That part is the block at the end of `seo-platform/Caddyfile` plus the `SITE_DOMAIN` setting. Check this step carefully the first time.

If a site does not load over HTTPS, look at Caddy's log:

```bash
docker compose -f docker-compose.yml logs --tail 100 caddy
```

The usual cause is DNS that does not point at the server yet. Caddy keeps retrying, so fix the record and wait a few minutes.

## Updating later

Always log in and run `sudo -i` first.

**Website only.** This causes no downtime, and the changes are live as soon as the build finishes:

```bash
cd /opt/anetazo && git pull && python3 deploy/build_site.py
```

**AutoSEO**, which also updates the website. AutoSEO is offline for 20 to 60 seconds:

```bash
bash /opt/anetazo/seo-platform/scripts/vps/update.sh    # backup, git pull, rebuild, restart
python3 /opt/anetazo/deploy/build_site.py
```

**After a change to `seo-platform/Caddyfile`:**

```bash
cd /opt/anetazo/seo-platform && docker compose -f docker-compose.yml restart caddy
```

## Where things are on the server

| What | Where |
| --- | --- |
| The website files Caddy serves | `/opt/anetazo/dist` |
| AutoSEO settings and secrets | `/opt/anetazo/seo-platform/.env` (never put this file in git) |
| Web server rules (domains, short addresses) | `/opt/anetazo/seo-platform/Caddyfile` |
| Logs | `cd /opt/anetazo/seo-platform && docker compose -f docker-compose.yml logs -f caddy` (or `web`, `api`, `worker`) |
| State of every part | `docker compose -f docker-compose.yml ps` |
| Backups | daily at 02:00 in `/opt/anetazo/seo-platform/data/backups`; Neon also keeps its own history |

## Good to know

- **The home page links to the old AutoSEO address.** The "SEO Websites" menu item, its tile and the footer links point to `https://seo.layerflow.dev/`. Once AutoSEO is live on its new domain:
  1. Search for `seo.layerflow.dev` in `anetazo-website/index.html` and replace it with the new domain.
  2. Make the same change in `deploy/vercel/vercel.json`.
  3. Push, then update the website as shown above.
- **Auto-deploy does not run from this repo.** AutoSEO's docs describe auto-deploy on every push to GitHub, but GitHub only runs the workflows in a repo's top-level `.github` folder, and AutoSEO's are inside `seo-platform/`. Update by hand as shown above.
- **Disk snapshots (optional but cheap insurance).** In **EC2 → Lifecycle Manager**, create a policy that snapshots the server's disk every day.
