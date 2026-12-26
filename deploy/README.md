# Automatic deployment

Optional. On every push to `main`, GitHub Actions tests the changed part, builds its image, pushes
it to GHCR and calls `nko-nto-deploy` on your server over SSH. That script backs up the database
before a backend update, waits for the health check and restores the previous version if it fails.
Forks without the settings below only run the tests.

Changes to `docker-compose.yml` and `nko-nto-deploy` are not deployed: copy them to the server by hand.

## Server setup

You need Docker with Compose, and a reverse proxy that handles HTTPS. Run as root, with this folder
copied to the server:

1. Install the script and a user that can run nothing else:

   ```sh
   install -m 755 nko-nto-deploy /usr/local/sbin/nko-nto-deploy
   adduser --system --group --shell /bin/sh --home /home/nko-nto-deploy nko-nto-deploy
   echo 'nko-nto-deploy ALL=(root) NOPASSWD: /usr/local/sbin/nko-nto-deploy' > /etc/sudoers.d/nko-nto-deploy
   chmod 440 /etc/sudoers.d/nko-nto-deploy && visudo -cf /etc/sudoers.d/nko-nto-deploy
   ```

2. Put the public half of a new SSH key in `/home/nko-nto-deploy/.ssh/authorized_keys`, on one line.
   The folder and file must belong to `nko-nto-deploy`, with modes 700 and 600:

   ```
   restrict,command="sudo /usr/local/sbin/nko-nto-deploy \"$SSH_ORIGINAL_COMMAND\"" ssh-ed25519 AAAA... github-actions
   ```

3. Copy `docker-compose.yml` to `/opt/nko-nto` and create `.env` there from `.env.example`, with mode
   600. To use another folder, put `DIR=/your/folder` in `/etc/nko-nto-deploy.conf`.

4. Start the database: `docker compose up -d --wait postgres`

5. Forward your domain to `127.0.0.1:8050` and allow request bodies of at least 20 MB.

## GitHub setup

| Kind | Name | Value |
|---|---|---|
| Secret | `DEPLOY_SSH_KEY` | Private half of the SSH key |
| Secret | `DEPLOY_HOST` | Server address |
| Secret | `DEPLOY_KNOWN_HOSTS` | The server's `known_hosts` line |
| Variable | `VITE_COGNITO_USER_POOL_ID` | Cognito user pool ID |
| Variable | `VITE_COGNITO_CLIENT_ID` | Cognito app client ID |
| Variable | `DEPLOY_ENABLED` | `true`, once everything else is ready |

## Rolling back

Run the **Deploy** workflow by hand with the service and an older commit SHA. Database migrations are
not undone; backups from before each backend update are in `backups/` on the server.

## Off-site backups

Those backups stay on the server. For a daily copy elsewhere, fill in the backup settings in `.env`
and run `docker compose up -d backup`. Old copies are kept until you delete them; use a lifecycle
rule on the bucket to expire them. To make a backup right away, or restore the latest one:

```sh
docker compose exec backup sh backup.sh
docker compose stop backend
docker compose exec backup sh restore.sh   # replaces the current data
docker compose start backend
```
