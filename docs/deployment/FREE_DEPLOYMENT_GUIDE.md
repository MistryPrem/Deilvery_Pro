# DeliveryPro — Free-Tier Deployment & Account Setup Guide

This guide strictly uses **free-tier** hosting and services with zero paid subscriptions.

## 1. Required & Optional Accounts
| Service | Tier | Required? | Purpose |
| :--- | :--- | :--- | :--- |
| **GitHub** | Free (Public Repo) | Required | Source code, GitHub Actions CI, Android APK Releases |
| **Cloudflare Pages** | Free Plan | Required | React.js Web App (`*.pages.dev`) |
| **Render** | Free Docker Web Service | Required | ASP.NET Core Web API (`PORT` bound to `0.0.0.0`) |
| **Microsoft Azure** | Azure SQL Database Free Offer | Required | Serverless SQL Server with **auto-pause** enabled |
| **Cloudinary** | Free Plan | Required | Proof of Delivery & package image storage |
| **Firebase** | Spark Plan (No-cost) | Optional | Android FCM Push Notifications |
| **MapTiler** | Free Plan | Optional | Map tiles (coordinate fallback works without it) |

> [!IMPORTANT]
> **Cost Control:** On Azure SQL Database Free, enable **auto-pause when monthly free limit is reached** and **do not enable paid overages**. Never upgrade Render, Cloudinary, or Firebase to paid tiers.

## 2. Deployment Steps
1. **Azure SQL Database Free:** Create a Serverless General Purpose database using the Free Offer. Copy the TLS-encrypted ADO.NET connection string.
2. **Render Free Web Service:** Connect your GitHub repo, set Root Directory to `backend`, Dockerfile Path to `backend/Dockerfile`, and add environment variables from `.env.example` (`ConnectionStrings__DefaultConnection`, `Jwt__SigningKey`, `Cors__AllowedOrigins__0`, `Cloudinary__*`).
3. **Cloudflare Pages:** Connect your GitHub repo, set Root Directory to `web`, Build command `npm run build`, Output directory `dist`, and set `VITE_API_BASE_URL` and `VITE_SIGNALR_HUB_URL` to your Render URL.
4. **Android APK:** Build locally (`cd mobile/android && ./gradlew assembleRelease`) and upload to **GitHub Releases**.
