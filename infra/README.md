# Infrastructure

The whole store in AWS, written with the CDK. One stack has everything.

```mermaid
flowchart LR
    browser([Browser]) -- HTTPS --> endpoint[API Gateway]
    endpoint -- VPC link --> nginx
    subgraph vpc [VPC]
        subgraph server [EC2]
            nginx[nginx: web app] -- "/api" --> api[API]
        end
        subgraph isolated [Subnets without internet]
            db[(RDS: PostgreSQL 18)]
        end
        api -- TLS --> db
    end
    api -- HTTPS --> gateway([Payment gateway])
    browser -- "card, HTTPS" --> gateway
```

- **One address:** the web app and the API are together, so there's no CORS between them. API Gateway
  gives it HTTPS without buying a domain.
- **Server:** nothing can reach it from the internet, only API Gateway from inside the network. There's
  no SSH: Session Manager opens a console.
- **Database:** it has no route to the internet, and it only accepts the server.
- **Secrets:** AWS generates the password of the database. The keys of the payment gateway are encrypted
  in Parameter Store. None of them is in the code or in the template.
- **Security headers:** nginx adds them to the web app, and the API adds its own.

A CDN would be better for the web app, with the files in S3 and CloudFront in front. AWS doesn't let new
accounts use CloudFront until its support verifies them, so for now nginx serves the files.

## Deploy it

You need AWS credentials in your terminal, like `export AWS_PROFILE=<name>`, and the sandbox keys in
`apps/api/.env` and `apps/web/.env`. From the repository root:

```bash
pnpm install
pnpm --filter infra run bootstrap:aws   # only once for each account and region
pnpm --filter infra run secrets         # copies the keys of the gateway to Parameter Store
pnpm --filter infra run deploy:aws
```

The first time takes several minutes, because of the database. At the end it prints `StoreUrl`, the
address of the store, and `ApiDocsUrl`.

When the API starts, it creates or updates the tables and adds the products. Doing it again keeps the
units already sold.

A new version of the web app or the API is a new machine. CloudFormation keeps the previous one until
the new one responds, and if it never does, it goes back by itself.

If you change the keys, save them again for the next machines. The one that's running read them when it was
created, so change them there too, in `/etc/api.env`, and run `sudo systemctl restart api`.

## See what is happening

```bash
aws ssm start-session --target <ServerId>
sudo journalctl -u api -f                   # the logs of the API
sudo tail /var/log/nginx/error.log          # the ones of nginx
sudo cat /var/log/cloud-init-output.log     # what happened when the machine started
```

## Remove it

```bash
pnpm --filter infra run destroy:aws
```

It also deletes the database and its backups. The parameters stay, because the stack doesn't create
them.

## What it doesn't have

It's a demo, so it saves where a real store shouldn't:

- One machine and one database, so a failure in their zone stops the store.
- API Gateway talks to the server over HTTP, but inside the private network.
- The logs stay in the machine, and they're lost when it's replaced.

## Test it

```bash
pnpm --filter infra test
```

The tests check the rules that matter in the generated template, without an AWS account.
