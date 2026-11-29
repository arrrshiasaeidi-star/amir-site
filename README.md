# AMIR website files

Static website files: index.html, style.css, app.js. API Worker code: worker.js. SQL schema: schema.sql.

Before deploying the API Worker, run schema.sql against the D1 database and configure Worker secrets `ADMIN_PASSWORD` and `TOKEN_SALT`. This project is a prototype and needs the API Worker deployment and static site deployment/configuration completed. The API CORS origin is currently configured for the existing Cloudflare static site.
