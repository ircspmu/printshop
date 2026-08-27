# PrintShop Manager

A full-featured print shop management system — static web app, deployable to GitHub Pages.

## Features

| Module | Description |
|---|---|
| 🏠 Dashboard | KPIs, revenue chart, recent orders, quick actions, low-stock alerts |
| 📋 Print Jobs | Create, track, and update all customer print orders |
| 🛒 POS System | Walk-in sales with cart, checkout, and receipt |
| 🖼️ Products & Services | Manage your full service catalog |
| 💰 Price List | Professional pricing displayed by category |
| 🎟️ Coupons & Discounts | Create and manage promo codes |
| 📦 Inventory | Track paper, ink, media, and supplies with restock alerts |
| 👥 Customers | Customer profiles with order history |
| 💳 Payments | Track paid, partial, unpaid, and pay-later transactions |
| 📊 Sales Analytics | Revenue charts, top services, top customers |

## Deploy to GitHub Pages

1. Create a new GitHub repository (e.g. `printshop-manager`)
2. Push this folder's contents to the **root** of the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: PrintShop Manager"
   git remote add origin https://github.com/YOUR_USERNAME/printshop-manager.git
   git push -u origin main
   ```
3. Go to **Settings → Pages** in your GitHub repo
4. Under **Source**, select `Deploy from a branch` → `main` → `/ (root)`
5. Click **Save** — your app will be live at:
   ```
   https://YOUR_USERNAME.github.io/printshop-manager/
   ```

> The `.nojekyll` file ensures GitHub Pages serves all files correctly without Jekyll processing.

## Run Locally

Just open `index.html` in any browser — no server or build step required.
