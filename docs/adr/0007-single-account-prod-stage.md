# One AWS account, one CDK stage (prod)

One AWS account hosts a single CDK stage, `prod` (api + web: RDS Multi-AZ, ElastiCache, WAF, blue/green, always-on). Multi-account isolation (Control Tower) was rejected: stage isolation plus a $100 budget alarm covers the risk at a fraction of the running cost.

File storage stays on Cloudflare R2 — the SDK code is already written against it and S3 migration buys nothing. Email goes through Resend over its SMTP interface, keeping Nodemailer config-shaped and dropping the SES sandbox wait. DNS: `webdevstudio.resonance.io.vn` delegates from the parent Cloudflare zone to a Route 53 hosted zone via NS records, so ACM uses DNS validation and the edge stays pure AWS (CloudFront + WAF); CI assumes roles via GitHub OIDC with a manual approval gate on the `production` environment.
