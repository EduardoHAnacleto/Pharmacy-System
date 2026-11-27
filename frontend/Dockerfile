# =====================
# BUILD
# =====================
# Node 22, not 20: vue-i18n 11.4 and its @intlify packages declare node >= 22,
# and lint-staged >= 22.22.1. Node 20 still built the bundle, but with an
# EBADENGINE warning per package and on a runtime those packages no longer test.
# Keep in step with .github/workflows/ci.yml and "engines" in package.json.
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Nothing shop-specific at build time. Everything about a shop — including the
# WhatsApp number — is fetched from /api/v1/store-settings at runtime, so one
# image serves every shop and changing a number needs no rebuild.
#
# One fact about the deployment is: which languages it offers. ENABLED_LOCALES
# in .env reaches here as a build arg (docker-compose.yml), so the page is in
# the default language from its first paint - its <html lang>, its title, the
# link preview, the installed app's name - instead of Portuguese until the API
# answers. Empty: every language. A language with no translations fails here.
# Changing it means rebuilding this image; the API enforces the list at runtime
# either way.
ARG VITE_ENABLED_LOCALES=
RUN npm run build

# =====================
# RUNTIME
# =====================
FROM nginx:alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
