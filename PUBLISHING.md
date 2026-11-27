# Publishing Guide (GitHub, Open VSX & VS Code Marketplace)

Follow these steps to publish **Antigravity Quota Monitor (Multi-AI · JMC)** to the real registries so anyone can install it directly from **Antigravity IDE**, **VS Code**, or **GitHub Releases**.

---

## 1. Push the repository to GitHub

Create a new public repository named `antigravity-quota-monitor` under your GitHub account (`jmcaamanog`):

```bash
# Using GitHub CLI (already authenticated on this machine):
gh repo create jmcaamanog/antigravity-quota-monitor --public --source=. --remote=origin --push
```

Or push manually after creating the empty repo on GitHub:

```bash
git remote add origin https://github.com/jmcaamanog/antigravity-quota-monitor.git
git push -u origin main
```

---

## 2. Publish to Open VSX Registry (used by Antigravity IDE!)

Antigravity IDE and open-source VS Code forks pull extensions from **[open-vsx.org](https://open-vsx.org/)**.

1. Sign in at [https://open-vsx.org/](https://open-vsx.org/) with your GitHub account (`jmcaamanog`).
2. Accept the Eclipse Open VSX Publisher Agreement in your profile settings.
3. Create your namespace (`jmcaamanog`) and generate an Access Token (**Settings → Access Tokens**):
   ```bash
   npx ovsx create-namespace jmcaamanog -p <YOUR_OVSX_TOKEN>
   ```
4. Publish the extension:
   ```bash
   npm run build
   npx ovsx publish -p <YOUR_OVSX_TOKEN>
   ```

---

## 3. Publish to Visual Studio Code Marketplace (optional, for official VS Code)

1. Sign in to [https://dev.azure.com/](https://dev.azure.com/) and create a Personal Access Token (**Marketplace → Manage** scope, Organization: **All accessible organizations**).
2. Create the `jmcaamanog` publisher at [https://marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage).
3. Publish from the CLI:
   ```bash
   npx vsce login jmcaamanog
   npx vsce publish
   ```

---

## 4. Automated Releases via GitHub Actions

This repository includes `.github/workflows/release.yml`. Whenever you push a version tag (e.g. `v1.0.0`):

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions will automatically:
1. Run typechecking, build, and all unit tests.
2. Package the `.vsix` file and attach it to a **GitHub Release**.
3. Automatically publish to **Open VSX** if you add repository secret `OVSX_PAT` (under GitHub Repo → *Settings → Secrets and variables → Actions*).
4. Automatically publish to **VS Code Marketplace** if you add repository secret `VSCE_PAT`.
